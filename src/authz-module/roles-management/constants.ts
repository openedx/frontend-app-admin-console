import type { RolesSortBy } from '@src/authz-module/catalog';

// Ids of the roles table columns that search, filter or sort on the server.
export const ROLES_TABLE_COLUMNS = {
  NAME: 'name',
  SCOPE_TYPE: 'scopeType',
  MEMBERS: 'members',
  LAST_UPDATED: 'lastUpdated',
} as const;

/**
 * The `sort_by` value of each sortable column. Explicit, since the column ids don't match the
 * API names; a column missing here sends no sort, so the endpoint's default (display name) applies.
 */
export const ROLES_SORT_BY: Partial<Record<string, RolesSortBy>> = {
  [ROLES_TABLE_COLUMNS.NAME]: 'display_name',
  [ROLES_TABLE_COLUMNS.SCOPE_TYPE]: 'scope_type',
  [ROLES_TABLE_COLUMNS.MEMBERS]: 'user_count',
  [ROLES_TABLE_COLUMNS.LAST_UPDATED]: 'updated_at',
};
