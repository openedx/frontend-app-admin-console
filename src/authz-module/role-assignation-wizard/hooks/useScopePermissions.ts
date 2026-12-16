import { useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { permissionsQueryKeys, usePermissions } from '@openedx/frontend-base';
import {
  getOrgAggregateScopeKey, getPlatformAggregateScopeKey, MANAGE_TEAM_ACTIONS,
} from '@src/authz-module/constants';

interface UseScopePermissionsParams {
  scopeType: string | undefined;
  orderedOrgs: string[];
}

interface UseScopePermissionsResult {
  hasPlatformPermission: boolean;
  orgHasPermission: Record<string, boolean>;
  isLoading: boolean;
  /** The check failed: every aggregate stays hidden (fail closed) until a retry passes. */
  isError: boolean;
  error: unknown;
  retry: () => void;
}

const useScopePermissions = ({
  scopeType,
  orderedOrgs,
}: UseScopePermissionsParams): UseScopePermissionsResult => {
  // Validate the platform-wide aggregate (course-v1:* / lib:*) and one org-level
  // aggregate (course-v1:Org+* / lib:Org:*) per org in a single request; `action`
  // is the same for every scope. The query is keyed by scope, so each answer is
  // read back under its scope.
  const permissionsQuery = useMemo(() => {
    if (!scopeType) return {};

    const action = MANAGE_TEAM_ACTIONS[scopeType];
    const scopes = [
      getPlatformAggregateScopeKey(scopeType),
      ...orderedOrgs.map((org) => getOrgAggregateScopeKey(scopeType, org)),
    ];

    return Object.fromEntries(scopes.map((scope) => [scope, { action, scope }]));
  }, [orderedOrgs, scopeType]);

  // Authz checks are always enabled in the admin console.
  const permissions = usePermissions(permissionsQuery, true);
  const queryClient = useQueryClient();
  // `usePermissions` has no refetch, so a retry invalidates the query it reads.
  const retry = () => queryClient.invalidateQueries({ queryKey: permissionsQueryKeys.validate(permissionsQuery) });
  // Joined because `usePermissions` returns a new object on every render, and a string keeps the
  // org map below stable while the answer does not change.
  const allowedScopesKey = Object.keys(permissionsQuery)
    .filter((scope) => permissions[scope] === true)
    .join('\n');

  // The query is keyed by the orgs, so a new org (from a later page or the orgs list) starts a
  // new check with no answer. Until it answers, keep the last answer for the same scope type,
  // so the list already shown does not drop back to loading. Updated during render, the
  // pattern React documents for state derived from a previous render.
  const [lastAnswer, setLastAnswer] = useState<{ scopeType: string; allowedScopesKey: string } | null>(null);
  if (scopeType && !permissions.isLoading
    && (lastAnswer?.scopeType !== scopeType || lastAnswer.allowedScopesKey !== allowedScopesKey)) {
    setLastAnswer({ scopeType, allowedScopesKey });
  }
  const hasLastAnswer = !!scopeType && lastAnswer?.scopeType === scopeType;
  const isLoading = permissions.isLoading && !hasLastAnswer;
  const answeredScopesKey = hasLastAnswer ? lastAnswer.allowedScopesKey : '';

  const { hasPlatformPermission, orgHasPermission } = useMemo(() => {
    const allowedScopes = new Set(answeredScopesKey.split('\n'));
    const result: Record<string, boolean> = {};
    if (scopeType) {
      orderedOrgs.forEach((org) => {
        result[org] = allowedScopes.has(getOrgAggregateScopeKey(scopeType, org));
      });
    }
    return {
      hasPlatformPermission: !!scopeType && allowedScopes.has(getPlatformAggregateScopeKey(scopeType)),
      orgHasPermission: result,
    };
  }, [orderedOrgs, scopeType, answeredScopesKey]);

  return {
    hasPlatformPermission,
    orgHasPermission,
    isLoading,
    isError: permissions.isError,
    error: permissions.error,
    retry,
  };
};

export default useScopePermissions;
