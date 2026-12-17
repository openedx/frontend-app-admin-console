import {
  useInfiniteQuery, useMutation, useQuery, useQueryClient,
} from '@tanstack/react-query';
import { appId } from '@src/constants';
import { invalidateAuthzCatalog } from '@src/authz-module/catalog';
import type { Role } from '@src/authz-module/catalog';
import {
  assignTeamMembersRole, AssignTeamMembersRoleRequest, getTeamMembersAssignments,
  GetTeamMembersAssignmentsResponse, getOrgs, GetOrgsResponse,
  getScopes, GetScopesResponse, QuerySettings, revokeUserRoles,
  RevokeUserRolesRequest, getUserAssignedRoles, GetUserAssignmentsResponse,
  validateUsers, ValidateUsersRequest, GetScopesParams, validateRoleName,
  getCourseAuthoringFlagStates, CourseAuthoringFlagStates,
  getRoleOptions, GetRoleOptionsParams, GetRoleOptionsResponse,
  getRoleAssignments, GetRoleAssignmentsResponse, deleteRole, DeleteRoleRequest, getRole,
} from './api';

const authzQueryKeys = {
  all: [appId, 'authz'] as const,
  teamMembersAssignments: (querySettings?: QuerySettings) => [...authzQueryKeys.all, 'teamMembersAssignments', querySettings] as const,
  role: (roleId: string) => [...authzQueryKeys.all, 'role', roleId] as const,
  roleAssignments: (role: string, querySettings?: QuerySettings) => [...authzQueryKeys.all, 'roleAssignments', role, querySettings] as const,
  orgs: (search?: string, page?: number, pageSize?: number) => [...authzQueryKeys.all, 'organizations', search, page, pageSize] as const,
  scopes: (params?: Omit<GetScopesParams, 'page'>) => [...authzQueryKeys.all, 'scopes', params] as const,
  // Nested under the catalog key so `invalidateAuthzCatalog` also refreshes it when a role changes.
  roleOptions: (params?: Omit<GetRoleOptionsParams, 'page'>) => [...authzQueryKeys.all, 'catalog', 'roleOptions', params] as const,
  userRoles: (username?: string, querySettings?: QuerySettings) => [...authzQueryKeys.all, 'userRoles', username, querySettings] as const,
  courseAuthoringFlagStates: () => [...authzQueryKeys.all, 'courseAuthoringFlagStates'] as const,
};

/**
 * React Query hook to add new team members to a specific scope or manage the corresponding roles.
 * It provides a mutation function to add users with specified roles to the team or assign new roles.
 *
 * @example
 * const { mutate: assignTeamMembersRole } = useAssignTeamMembersRole();
 * assignTeamMembersRole({ data: { libraryId: 'lib:123', users: ['jdoe'], role: 'editor' } });
 */
export const useAssignTeamMembersRole = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ data }: {
      data: AssignTeamMembersRoleRequest;
    }) => assignTeamMembersRole(data),
    onSettled: (_data, error) => {
      if (!error) {
        queryClient.invalidateQueries({ queryKey: [...authzQueryKeys.all, 'userRoles'] });
        queryClient.invalidateQueries({
          predicate: (query) => query.queryKey.includes('teamMembersAssignments'),
        });
        queryClient.invalidateQueries({ queryKey: [...authzQueryKeys.all, 'roleAssignments'] });
        // The roles table and the role detail page count each role's members.
        invalidateAuthzCatalog(queryClient);
      }
    },
  });
};

/**
 * React Query hook to validate users exist without assigning roles.
 * It checks if the provided usernames/email addresses are valid.
 *
 * @example
 * const { mutate: validateUsers } = useValidateUsers();
 * validateUsers({ data: { users: ['jdoe', 'jane@example.com'] } });
 */
export const useValidateUsers = () => useMutation({
  mutationFn: async ({ data }: {
    data: ValidateUsersRequest;
  }) => validateUsers(data),
});

/**
 * React Query hook to check whether a custom role name is available.
 *
 * @example
 * const { mutateAsync: validateRoleName } = useValidateRoleName();
 * const { available, reason } = await validateRoleName('Library Designer');
 */
export const useValidateRoleName = () => useMutation({
  mutationFn: (displayName: string) => validateRoleName(displayName),
});

/**
 * React Query hook to remove roles for a specific team member within a scope.
 *
 * @example
 * const { mutate: revokeUserRoles } = useRevokeUserRoles();
 * revokeUserRoles({ data: { libraryId: 'lib:123', users: ['jdoe'], role: 'editor' } });
 */
export const useRevokeUserRoles = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ data }: {
      data: RevokeUserRolesRequest;
    }) => revokeUserRoles(data),
    onSettled: () => {
      queryClient.invalidateQueries({
        predicate: (query) => query.queryKey.includes('userRoles'),
      });
      queryClient.invalidateQueries({
        predicate: (query) => query.queryKey.includes('teamMembersAssignments'),
      });
      queryClient.invalidateQueries({ queryKey: [...authzQueryKeys.all, 'roleAssignments'] });
      // The roles table and the role detail page count each role's members.
      invalidateAuthzCatalog(queryClient);
    },
  });
};

/**
 * React Query hook to fetch one role by role id with its live data.
 * Stays idle while `enabled` is false.
 *
 * @example
 * const { data: role, isPending } = useRole('custom_designer', isOpen);
 */
export const useRole = (roleId: string, enabled = true) => (
  useQuery<Role, Error>({
    queryKey: authzQueryKeys.role(roleId),
    enabled: enabled && !!roleId,
    queryFn: () => getRole(roleId),
    staleTime: 0,
    gcTime: 0,
  })
);
/**
 * React Query hook to remove a custom role. A role with members needs `revokeAssignments`,
 * which also revokes their access.
 *
 * @example
 * const { mutate: removeRole } = useDeleteRole();
 * removeRole({ role: 'custom_designer', revokeAssignments: true });
 */
export const useDeleteRole = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: DeleteRoleRequest) => deleteRole(data),
    onSettled: () => {
      queryClient.invalidateQueries({
        predicate: (query) => query.queryKey.includes('userRoles'),
      });
      queryClient.invalidateQueries({
        predicate: (query) => query.queryKey.includes('teamMembersAssignments'),
      });
      queryClient.invalidateQueries({ queryKey: [...authzQueryKeys.all, 'roleAssignments'] });
      invalidateAuthzCatalog(queryClient);
    },
  });
};

/**
 * React Query hook to fetch team members grouped by user, with support for
 * filtering, sorting, and pagination. Each result is one user carrying the first few of
 * their role assignments plus how many there are; see `getTeamMembersAssignments` for
 * how filters narrow both.
 *
 * @param querySettings - Parameters for filtering by roles, scopes,
 * organizations, search term, sorting, and pagination.
 * @param enabled - Whether to fetch; false while the query settings aren't complete yet.
 *
 * @example
 * const { data: teamMembers } = useTeamMembersAssignments({ roles: 'editor', pageSize: 20 });
 */
export const useTeamMembersAssignments = (querySettings: QuerySettings, enabled = true) => (
  useQuery<GetTeamMembersAssignmentsResponse, Error>({
    queryKey: authzQueryKeys.teamMembersAssignments(querySettings),
    enabled,
    queryFn: () => getTeamMembersAssignments(querySettings),
    staleTime: 1000 * 60 * 30, // refetch after 30 minutes
  })
);

/**
 * React Query hook to fetch the assignments of one role, one entry per assignment, with
 * support for filtering, sorting, and pagination; see `getRoleAssignments`.
 *
 * Stays idle without a `role`: the endpoint would otherwise list every role's assignments.
 *
 * @example
 * const { data } = useRoleAssignments('course_staff', querySettings);
 */
export const useRoleAssignments = (role: string, querySettings: QuerySettings) => (
  useQuery<GetRoleAssignmentsResponse, Error>({
    queryKey: authzQueryKeys.roleAssignments(role, querySettings),
    enabled: !!role,
    queryFn: () => getRoleAssignments(role, querySettings),
    staleTime: 1000 * 60 * 30, // refetch after 30 minutes
  })
);

/**
 * React Query hook to fetch a paginated, searchable list of organizations.
 * Results are cached for 30 minutes — suitable for both filter dropdowns and full listings.
 *
 * @param search - Optional text filter applied to organization names.
 * @param page - 1-based page number; defaults to the first page when omitted.
 * @param pageSize - Items per page; defaults to the API default when omitted.
 * @returns A `QueryResult<GetOrgsResponse>` with `results`, `count`, `next`, and `previous`.
 *
 * @example
 * ```tsx
 * const { data } = useOrgs('edX');
 * const orgs = data?.results ?? [];
 * ```
 */
export const useOrgs = (search?: string, page?: number, pageSize?: number) => useQuery<GetOrgsResponse, Error>({
  queryKey: authzQueryKeys.orgs(search, page, pageSize),
  queryFn: () => getOrgs(search, page, pageSize),
  staleTime: 1000 * 60 * 30,
  refetchOnWindowFocus: false,
});

/**
 * React Query hook to fetch a paginated, filterable list of scopes (courses or libraries).
 * Uses infinite query to support infinite scroll — call `fetchNextPage` to load more results.
 *
 * @param params - Filter parameters (all optional):
 *   - `search` — text filter applied to scope names
 *   - `scopeType` — filter by `course-v1` (`SCOPE_TYPES.COURSE`) or `lib` (`SCOPE_TYPES.LIBRARY`)
 *   - `orgs` — filter by organization short names
 *   - `pageSize` — number of items per page
 *   - `managementPermissionOnly` — when true, returns only scopes the requester can manage
 * @returns An `InfiniteQueryResult` whose `data.pages` contains the accumulated `GetScopesResponse` pages.
 *
 * @example
 * ```tsx
 * import { SCOPE_TYPES } from '@src/authz-module/constants';
 *
 * const { data, fetchNextPage, hasNextPage } = useScopes({
 *   search: 'intro', scopeType: SCOPE_TYPES.COURSE, orgs: ['edX'],
 * });
 * const scopes = data?.pages.flatMap((p) => p.results) ?? [];
 * ```
 */
export const useScopes = (params: Omit<GetScopesParams, 'page'> = {}) => useInfiniteQuery<GetScopesResponse, Error>({
  queryKey: authzQueryKeys.scopes(params),
  queryFn: ({ pageParam }) => getScopes({ ...params, page: pageParam as number }),
  getNextPageParam: (lastPage) => {
    if (!lastPage.next) return undefined;
    try {
      const nextUrl = new URL(lastPage.next);
      const page = nextUrl.searchParams.get('page');
      return page ? parseInt(page, 10) : undefined;
    } catch {
      return undefined;
    }
  },
  initialPageParam: 1,
  staleTime: 1000 * 60 * 5,
  refetchOnWindowFocus: false,
});

/*
  * React Query hook to fetch all the roles assigned to a specific user.
  * It retrieves the full list of roles with the corresponding permissions.
  * @param username - The username of the user
  * @param querySettings - Optional query parameters for filtering, sorting, and pagination
  * @param enabled - Whether to fetch; false while the query settings aren't complete yet
  *
  * @example
  * ```tsx
  * const { data: userRoles } = useUserAssignedRoles('jdoe', querySettings);
  * ```
*/
export const useUserAssignedRoles = (
  username?: string,
  querySettings?: QuerySettings,
  enabled = true,
) => useQuery<GetUserAssignmentsResponse, Error>({
  queryKey: authzQueryKeys.userRoles(username, querySettings),
  queryFn: () => getUserAssignedRoles(username, querySettings),
  staleTime: 1000 * 60 * 30, // refetch after 30 minutes
  enabled: !!username && enabled,
  refetchOnWindowFocus: false,
});

/**
 * React Query hook to fetch the enablement state of the course-authoring waffle flag
 * across scopes (global, org overrides, course overrides).
 *
 * Follows the same caching rules as the permission-validation hooks.
 *
 * @example
 * ```tsx
 * const { data } = useCourseAuthoringFlagStates();
 * ```
 */
export const useCourseAuthoringFlagStates = () => useQuery<CourseAuthoringFlagStates, Error>({
  queryKey: authzQueryKeys.courseAuthoringFlagStates(),
  queryFn: () => getCourseAuthoringFlagStates(),
  staleTime: 1000 * 60 * 30,
  refetchOnWindowFocus: false,
  retry: false,
});

/**
 * React Query infinite hook to fetch the roles that can be picked in the roles filter, one page
 * at a time and searchable by display name. Call `fetchNextPage` to load more results.
 *
 * @param params - Optional `search`, `scopeTypes` (defaults to the ones the user can view) and `pageSize`.
 * @param enabled - When false, no request is sent. Defaults to true.
 * @returns An `InfiniteQueryResult` whose `data.pages` contains the accumulated `GetRoleOptionsResponse` pages.
 *
 * @example
 * ```tsx
 * const { data } = useRoleOptions({ search: 'admin', scopeTypes: [SCOPE_TYPES.LIBRARY] });
 * const roles = data?.pages.flatMap((p) => p.results) ?? [];
 * ```
 */
export const useRoleOptions = (
  params: Omit<GetRoleOptionsParams, 'page'> = {},
  enabled = true,
) => useInfiniteQuery<GetRoleOptionsResponse, Error>({
  enabled,
  queryKey: authzQueryKeys.roleOptions(params),
  queryFn: ({ pageParam }) => getRoleOptions({ ...params, page: pageParam as number }),
  getNextPageParam: (lastPage) => {
    if (!lastPage.next) return undefined;
    try {
      const page = new URL(lastPage.next).searchParams.get('page');
      return page ? parseInt(page, 10) : undefined;
    } catch {
      return undefined;
    }
  },
  initialPageParam: 1,
  staleTime: 1000 * 60 * 5,
  refetchOnWindowFocus: false,
});
