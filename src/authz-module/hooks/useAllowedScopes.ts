import { useMemo } from 'react';
import { usePermissions, type PermissionValidationQuery } from '@openedx/frontend-base';

/**
 * Runs a permission query keyed by scope and returns the scopes whose check passed.
 *
 * `usePermissions` returns a new object on every render, so the allowed scopes are joined into
 * a string first: the returned Set keeps its identity while the answer does not change, and
 * memos that depend on it don't recompute every render.
 */
export const useAllowedScopes = (query: PermissionValidationQuery) => {
  // Authz checks are always enabled in the admin console.
  const permissions = usePermissions(query, true);
  const allowedScopesKey = Object.keys(query)
    .filter((scope) => permissions[scope] === true)
    .join('\n');
  const allowedScopes = useMemo<ReadonlySet<string>>(
    () => new Set(allowedScopesKey ? allowedScopesKey.split('\n') : []),
    [allowedScopesKey],
  );

  return {
    allowedScopes,
    isLoading: permissions.isLoading,
    isError: permissions.isError,
    error: permissions.error,
  };
};
