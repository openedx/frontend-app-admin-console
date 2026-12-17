import {
  Org, RoleAssignment, Scope, TeamMember, UserRole,
} from '@src/types';
import { camelCaseObject, getAuthenticatedHttpClient } from '@openedx/frontend-base';
import { getApiUrl } from '@src/data/utils';
import type { Role } from '@src/authz-module/catalog';

export interface QuerySettings {
  roles: string | null;
  scopes: string | null;
  organizations: string | null;
  search: string | null;
  order: string | null;
  sortBy: string | null;
  pageSize: number;
  pageIndex: number;
}

export interface GetUserAssignmentsResponse {
  results: UserRole[];
  count: number;
  next: string | null;
  previous: string | null;
}

export interface RevokeUserRolesRequest {
  users: string;
  role: string;
  scope: string;
  querySettings?: QuerySettings;
}

export interface DeleteRoleRequest {
  role: string;
  revokeAssignments?: boolean;
}

export interface DeleteRevokeUserRolesResponse {
  completed: {
    userIdentifiers: string;
    status: string;
  }[];
  errors: {
    userIdentifiers: string;
    error: string;
  }[];
}

export interface PutAssignTeamMembersRoleResponse {
  completed: { userIdentifier: string; status: string }[];
  errors: { userIdentifier: string; scope: string; error: string }[];
}

export interface AssignTeamMembersRoleRequest {
  users: string[];
  role: string;
  scopes: string[];
}

export interface GetTeamMembersAssignmentsResponse {
  results: TeamMember[];
  count: number;
  next: string | null;
  previous: string | null;
}

export interface GetRoleAssignmentsResponse {
  results: RoleAssignment[];
  count: number;
  next: string | null;
  previous: string | null;
}

export interface GetOrgsResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: Org[];
}

export interface GetScopesResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: Scope[];
}
export interface RoleOption {
  role: string;
  displayName: string;
  definitionKind: 'static' | 'user_defined';
  scopeTypes: string[];
}

export interface GetRoleOptionsResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: RoleOption[];
}

export interface GetRoleOptionsParams {
  scopeTypes?: string[];
  search?: string;
  page?: number;
  pageSize?: number;
}

export interface ValidateUsersRequest {
  users: string[];
}

export interface ValidateUsersResponse {
  validUsers: string[];
  invalidUsers: string[];
  summary: {
    total: number;
    validCount: number;
    invalidCount: number;
  };
}

export interface ValidateRoleNameResponse {
  displayName: string;
  available: boolean;
  // `taken` when another role already uses the name, `invalid` when it breaks the name rules.
  reason: 'taken' | 'invalid' | null;
  message: string | null;
}

export interface GetScopesParams {
  scopeType?: string;
  search?: string;
  orgs?: string[];
  page?: number;
  pageSize?: number;
  managementPermissionOnly?: boolean;
}

export interface WaffleFlagOverrides {
  on: string[];
  off: string[];
}

/**
 * Enablement state of the course-authoring waffle flag across scopes.
 * `orgOverrides`/`courseOverrides` list the org short names / course ids whose
 * override differs from `global` (explicitly forced `on` or `off`).
 */
export interface CourseAuthoringFlagStates {
  global: boolean;
  orgOverrides: WaffleFlagOverrides;
  courseOverrides: WaffleFlagOverrides;
}

export const assignTeamMembersRole = async (
  data: AssignTeamMembersRoleRequest,
): Promise<PutAssignTeamMembersRoleResponse> => {
  const res = await getAuthenticatedHttpClient().put(getApiUrl('/api/authz/v1/roles/users/'), data);
  return camelCaseObject(res.data);
};

export const validateUsers = async (
  data: ValidateUsersRequest,
): Promise<ValidateUsersResponse> => {
  const res = await getAuthenticatedHttpClient().post(
    getApiUrl('/api/authz/v1/users/validate/'),
    data,
  );
  return camelCaseObject(res.data);
};

/**
 * Checks whether a custom role name is free. It is not a reservation: creating the role can
 * still conflict if someone else takes the name first.
 */
export const validateRoleName = async (displayName: string): Promise<ValidateRoleNameResponse> => {
  const res = await getAuthenticatedHttpClient().post(
    getApiUrl('/api/authz/v1/roles/validate-name/'),
    { display_name: displayName },
  );
  return camelCaseObject(res.data);
};

export const revokeUserRoles = async (
  data: RevokeUserRolesRequest,
): Promise<DeleteRevokeUserRolesResponse> => {
  const url = new URL(getApiUrl('/api/authz/v1/roles/users/'));
  url.searchParams.append('users', data.users);
  url.searchParams.append('role', data.role);
  url.searchParams.append('scope', data.scope);

  // If this is not transformed to string, it shows a 404 with the token CSRF acquisition request
  const res = await getAuthenticatedHttpClient().delete(url.toString());
  return camelCaseObject(res.data);
};

/**
 * Fetches one role, with `userCount` as it is on the server right now.
 */
export const getRole = async (role: string): Promise<Role> => {
  const url = new URL(getApiUrl(`/api/authz/v1/roles/${encodeURIComponent(role)}/`));
  const { data } = await getAuthenticatedHttpClient().get(url.toString());
  return camelCaseObject(data);
};
/**
 * Removes a custom role (openedx-authz ADR 0036). A role with members is only removed when
 * `revokeAssignments` is set, which also revokes their access.
 *  * Static roles answer 400 and unknown roles 404.
 */
export const deleteRole = async ({ role, revokeAssignments = false }: DeleteRoleRequest): Promise<void> => {
  const url = new URL(getApiUrl(`/api/authz/v1/roles/${encodeURIComponent(role)}/`));
  if (revokeAssignments) {
    url.searchParams.set('assignments', 'revoke');
  }
  await getAuthenticatedHttpClient().delete(url.toString());
};

/**
 * Fetches team members grouped by user: one entry per user carrying the first few of
 * their role assignments plus `assignmentCount`, the number behind that slice.
 *
 * The role, org and scope filters apply to assignments before they are grouped, so they
 * decide both which users come back and which of each user's assignments are listed and
 * counted.
 */
export const getTeamMembersAssignments = async (querySettings: QuerySettings): Promise<GetTeamMembersAssignmentsResponse> => {
  const url = new URL(getApiUrl('/api/authz/v1/users/'));

  if (querySettings.roles) {
    url.searchParams.set('roles', querySettings.roles);
  }
  if (querySettings.scopes) {
    url.searchParams.set('scopes', querySettings.scopes);
  }
  if (querySettings.organizations) {
    url.searchParams.set('orgs', querySettings.organizations);
  }
  if (querySettings.search) {
    url.searchParams.set('search', querySettings.search);
  }
  if (querySettings.sortBy && querySettings.order) {
    url.searchParams.set('sort_by', querySettings.sortBy);
    url.searchParams.set('order', querySettings.order);
  }
  // The endpoint defaults `assignments_limit` to 3; set it only to change that default.
  url.searchParams.set('page_size', querySettings.pageSize.toString());
  url.searchParams.set('page', (querySettings.pageIndex + 1).toString());

  const { data } = await getAuthenticatedHttpClient().get(url);
  return camelCaseObject(data);
};

/**
 * Fetches the assignments of one role: one entry per assignment, paginated, counted and
 * sorted by assignment, so a user holding the role in several scopes appears once per scope.
 *
 * `role` is required and always sent as the `roles` filter, overriding any `roles` in
 * `querySettings`: without it the endpoint lists the assignments of every role.
 */
export const getRoleAssignments = async (
  role: string,
  querySettings: QuerySettings,
): Promise<GetRoleAssignmentsResponse> => {
  const url = new URL(getApiUrl('/api/authz/v1/assignments/'));

  url.searchParams.set('roles', role);
  if (querySettings.scopes) {
    url.searchParams.set('scopes', querySettings.scopes);
  }
  if (querySettings.organizations) {
    url.searchParams.set('orgs', querySettings.organizations);
  }
  if (querySettings.search) {
    url.searchParams.set('search', querySettings.search);
  }
  if (querySettings.sortBy && querySettings.order) {
    url.searchParams.set('sort_by', querySettings.sortBy);
    url.searchParams.set('order', querySettings.order);
  }
  url.searchParams.set('page_size', querySettings.pageSize.toString());
  url.searchParams.set('page', (querySettings.pageIndex + 1).toString());

  const { data } = await getAuthenticatedHttpClient().get(url);
  return camelCaseObject(data);
};

export const getOrgs = async (search?: string, page?: number, pageSize?: number): Promise<GetOrgsResponse> => {
  const url = new URL(getApiUrl('/api/authz/v1/orgs/'));
  if (search !== undefined) {
    url.searchParams.set('search', search);
  }
  if (page !== undefined) {
    url.searchParams.set('page', page.toString());
  }
  if (pageSize !== undefined) {
    url.searchParams.set('page_size', pageSize.toString());
  }
  const { data } = await getAuthenticatedHttpClient().get(url);
  return camelCaseObject(data);
};

export const getScopes = async (params: GetScopesParams): Promise<GetScopesResponse> => {
  const url = new URL(getApiUrl('/api/authz/v1/scopes/'));
  if (params.search) url.searchParams.set('search', params.search);
  if (params.scopeType) url.searchParams.set('scope_type', params.scopeType);
  if (params.orgs?.length) url.searchParams.set('orgs', params.orgs.join(','));
  if (params.managementPermissionOnly) url.searchParams.set('management_permission_only', 'true');
  url.searchParams.set('page', (params.page ?? 1).toString());
  url.searchParams.set('page_size', (params.pageSize ?? 10).toString());
  const { data } = await getAuthenticatedHttpClient().get(url);
  return camelCaseObject(data);
};

/**
 * Lists the roles that can be picked in a filter, with only the fields needed to pick one.
 * Without `scopeTypes`, the backend defaults to the scope types the user can view.
 */
export const getRoleOptions = async (params: GetRoleOptionsParams): Promise<GetRoleOptionsResponse> => {
  const url = new URL(getApiUrl('/api/authz/v1/role-options/'));
  if (params.search) url.searchParams.set('search', params.search);
  if (params.scopeTypes?.length) url.searchParams.set('scope_types', params.scopeTypes.join(','));
  url.searchParams.set('page', (params.page ?? 1).toString());
  url.searchParams.set('page_size', (params.pageSize ?? 10).toString());
  const { data } = await getAuthenticatedHttpClient().get(url);
  return camelCaseObject(data);
};

export const getCourseAuthoringFlagStates = async (): Promise<CourseAuthoringFlagStates> => {
  const { data } = await getAuthenticatedHttpClient().get(getApiUrl('/api/authz/v1/waffle-flag-states/'));
  return camelCaseObject(data);
};

export const getUserAssignedRoles = async (username?: string, querySettings?: QuerySettings): Promise<GetUserAssignmentsResponse> => {
  const url = new URL(getApiUrl(`/api/authz/v1/users/${username}/assignments/`));

  if (querySettings?.roles) {
    url.searchParams.set('roles', querySettings.roles);
  }
  if (querySettings?.organizations) {
    url.searchParams.set('orgs', querySettings.organizations);
  }
  if (querySettings?.search) {
    url.searchParams.set('search', querySettings.search);
  }
  if (querySettings?.sortBy && querySettings?.order) {
    url.searchParams.set('sort_by', querySettings.sortBy);
    url.searchParams.set('order', querySettings?.order || '');
  }
  url.searchParams.set('page_size', querySettings?.pageSize?.toString() || '');
  url.searchParams.set('page', ((querySettings?.pageIndex ?? 0) + 1).toString());

  const { data } = await getAuthenticatedHttpClient().get(url);
  return camelCaseObject(data);
};
