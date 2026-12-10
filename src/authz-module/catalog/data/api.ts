import { camelCaseObject, getAuthenticatedHttpClient } from '@openedx/frontend-base';
import { getApiUrl } from '@src/data/utils';
import { CATALOG_PAGE_SIZE } from '../constants';
import type {
  AuthzCatalog, Category, Permission, Role,
} from '../types';

export interface GetAuthzCatalogResponse {
  count: number;
  next: string | null;
  previous: string | null;
  scopeTypes: string[];
  categories: Category[];
  permissions: Permission[];
  results: Role[];
}

export type RolesSortBy = 'display_name' | 'scope_type' | 'user_count' | 'updated_at';

export type RolesSortOrder = 'asc' | 'desc';

/** One page of roles to ask the roles endpoint for. */
export interface RolesQueryParams {
  // Required by the endpoint: the roles with grants in any of them are listed.
  scopeTypes: string[];
  // Case-insensitive substring of the role display name.
  search?: string | null;
  // Without both, the endpoint sorts by display name, ascending, ties by role id.
  sortBy?: RolesSortBy | null;
  order?: RolesSortOrder | null;
  pageIndex: number;
  pageSize: number;
}

/** A custom role to create: its name, its description, its one resource type and the permissions it grants. */
export interface CreateCustomRoleRequest {
  displayName: string;
  description?: string;
  scopeType: string;
  permissions: string[];
}

/**
 * Creates a custom role through the roles endpoint (openedx-authz ADR 0036) and returns it in the
 * format of a roles list item, so it can join the catalog as is.
 *
 * The endpoint takes the resource type as a one-item list, which leaves room for roles that span
 * several. A taken name rejects with status 409 and any other invalid role with 400; the caller
 * reads the status with `getHttpErrorStatus`.
 */
export const createCustomRole = async (request: CreateCustomRoleRequest): Promise<Role> => {
  const { data } = await getAuthenticatedHttpClient().post(getApiUrl('/api/authz/v1/roles/'), {
    display_name: request.displayName,
    description: request.description ?? '',
    scope_types: [request.scopeType],
    permissions: request.permissions,
  });
  return camelCaseObject(data);
};

/**
 * The changes to a custom role. Only the fields given are sent; the name can't be changed after
 * creation, so it isn't one of them.
 */
export interface UpdateCustomRoleRequest {
  roleId: string;
  description?: string;
  // Replaces the visible permissions; the server keeps the hidden ones the role already grants.
  permissions?: string[];
}

/**
 * Edits the description and/or the permissions of a custom role through the roles endpoint
 * (openedx-authz ADR 0036) and returns the role in the format of a roles list item.
 *
 * A static role or a set of permissions missing a dependency rejects with 400, a user who is
 * neither staff nor a superuser with 403, and a removed role with 404.
 */
export const updateCustomRole = async (
  { roleId, description, permissions }: UpdateCustomRoleRequest,
): Promise<Role> => {
  const { data } = await getAuthenticatedHttpClient().patch(
    getApiUrl(`/api/authz/v1/roles/${encodeURIComponent(roleId)}/`),
    {
      ...(description !== undefined && { description }),
      ...(permissions !== undefined && { permissions }),
    },
  );
  return camelCaseObject(data);
};

/**
 * Gives a permission empty dependency lists when the response has none. openedx-authz only lists
 * dependencies since openedx-authz#658; on an older backend the wizard then grants exactly what
 * was chosen instead of failing on a missing field.
 */
const withDependencies = (permission: Permission): Permission => ({
  ...permission,
  dependsOn: permission.dependsOn ?? [],
  allDependsOn: permission.allDependsOn ?? [],
});

/**
 * Fetches one page of roles from the roles endpoint, the one request behind both the roles table
 * and the complete catalog. Search, sort and pagination run on the server, so `count`, `next`
 * and `previous` already reflect the search; an empty search or an unset sort is left out so
 * the endpoint's defaults apply. The categories and permissions come complete on every page,
 * whatever the search or page.
 */
export const getAuthzCatalogPage = async (params: RolesQueryParams): Promise<GetAuthzCatalogResponse> => {
  const url = new URL(getApiUrl('/api/authz/v1/roles/'));
  url.searchParams.set('scope_types', params.scopeTypes.join(','));
  if (params.search) {
    url.searchParams.set('search', params.search);
  }
  if (params.sortBy && params.order) {
    url.searchParams.set('sort_by', params.sortBy);
    url.searchParams.set('order', params.order);
  }
  url.searchParams.set('page', (params.pageIndex + 1).toString());
  url.searchParams.set('page_size', params.pageSize.toString());
  const { data } = await getAuthenticatedHttpClient().get(url);
  const page: GetAuthzCatalogResponse = camelCaseObject(data);
  return { ...page, permissions: page.permissions.map(withDependencies) };
};

/**
 * Fetches the complete roles, permissions and categories catalog of the given scope types.
 *
 * Only the roles are paginated; categories and permissions are complete on every page, so they
 * are taken from the first one. The first page is requested at the maximum page size and, if
 * there are more, the remaining pages are fetched in parallel and their roles appended in order.
 * No search or sort is sent, so every role comes back in the endpoint's default order, whose
 * tie-break by role id keeps the pages fetched in parallel free of gaps and repeats.
 */
export const getAuthzCatalog = async (scopeTypes: string[]): Promise<AuthzCatalog> => {
  const getPage = (pageIndex: number) => getAuthzCatalogPage({ scopeTypes, pageIndex, pageSize: CATALOG_PAGE_SIZE });
  const firstPage = await getPage(0);
  const pages = [firstPage];

  if (firstPage.next) {
    const totalPages = Math.ceil(firstPage.count / CATALOG_PAGE_SIZE);
    const remainingPages = await Promise.all(
      Array.from({ length: totalPages - 1 }, (_, index) => getPage(index + 1)),
    );
    pages.push(...remainingPages);
  }

  return {
    scopeTypes: firstPage.scopeTypes,
    categories: firstPage.categories,
    permissions: firstPage.permissions,
    roles: pages.flatMap((page) => page.results),
  };
};
