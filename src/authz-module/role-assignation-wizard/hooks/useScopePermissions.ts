import { useMemo } from 'react';
import { usePermissions } from '@openedx/frontend-base';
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
  // Joined because `usePermissions` returns a new object on every render, and a string keeps the
  // org map below stable while the answer does not change.
  const allowedScopesKey = Object.keys(permissionsQuery)
    .filter((scope) => permissions[scope] === true)
    .join('\n');

  const hasPlatformPermission = !!scopeType
    && permissions[getPlatformAggregateScopeKey(scopeType)] === true;

  const orgHasPermission = useMemo(() => {
    const allowedScopes = new Set(allowedScopesKey.split('\n'));
    const result: Record<string, boolean> = {};
    if (scopeType) {
      orderedOrgs.forEach((org) => {
        result[org] = allowedScopes.has(getOrgAggregateScopeKey(scopeType, org));
      });
    }
    return result;
  }, [orderedOrgs, scopeType, allowedScopesKey]);

  return { hasPlatformPermission, orgHasPermission, isLoading: permissions.isLoading };
};

export default useScopePermissions;
