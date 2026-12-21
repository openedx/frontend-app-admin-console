import type { IntlShape, MessageDescriptor } from '@openedx/frontend-base';
import { Icon } from '@openedx/paragon';
import { FilterList } from '@openedx/paragon/icons';
import { SCOPE_TYPE_DISPLAY } from './catalog';
import { RESOURCE_ICONS } from './components/constants';
import {
  getAggregateScopeType, getScopeType, MANAGE_TEAM_ACTIONS,
} from './constants';

/**
 * Returns a header value for a DataTable column that shows a filter icon
 * when the column has an active filter.
 *
 * When a filter is active, returns a **component function** with a custom
 * toString() override. This is necessary because Paragon's TableRow builds
 * cell keys via: `${cell.column.Header}${row.id}`
 *
 * - A JSX element stringifies to "[object Object]", causing duplicate keys.
 * - A function with a custom toString() produces a unique string per column.
 *
 * react-table's render('Header') calls the function as a component, so the
 * JSX is still rendered correctly in the table header.
 */
export const getCellHeader = (columnId: string, columnTitle: string, filtersApplied: string[]) => {
  if (filtersApplied.includes(columnId)) {
    const FilteredHeader = () => (
      <span className="d-flex flex-row align-items-center">
        <Icon src={FilterList} size="sm" className="mr-2" />
        {columnTitle}
      </span>
    );
    FilteredHeader.displayName = `FilteredHeader_${columnId}`;
    FilteredHeader.toString = () => `FilteredHeader_${columnId}`;
    return FilteredHeader;
  }
  return columnTitle;
};

/**
 * Picks the icon of a scope's type from the scope key itself. Unrecognised scopes get the course icon.
 */
export const getScopeResourceIcon = (scope: string) => (
  SCOPE_TYPE_DISPLAY[getScopeType(scope)]?.icon ?? RESOURCE_ICONS.COURSE
);

/** Unrecognised scopes fall back to the course permission, as `getScopeType` does. */
export const getScopeManageAction = (scope: string) => MANAGE_TEAM_ACTIONS[getScopeType(scope)];

export const getScopeManageActionPermission = (scope: string) => {
  const action = getScopeManageAction(scope);
  return {
    action,
    scope,
  };
};

/** One wording per kind of scope an assignment can hold. */
export interface AssignmentScopeMessages {
  /** A single course or library; receives `{scope}`. */
  single: MessageDescriptor;
  /** Every course or library of an organization. */
  org: MessageDescriptor;
  /** Every course or library of the platform. */
  platform: MessageDescriptor;
}

/**
 * Formats a sentence about an assignment's scope. A wildcard scope names no single resource,
 * so the org or platform wording says what it reaches instead. Every wording receives
 * `{scopeType}` for its courses/libraries select; the single wording also receives `{scope}`,
 * the display name or, when there is none, the key.
 */
export const formatAssignmentScopeMessage = (
  intl: IntlShape,
  scopeMessages: AssignmentScopeMessages,
  { scope, scopeDisplayName, org }: { scope: string; scopeDisplayName?: string; org?: string },
  values: Record<string, unknown>,
) => {
  const scopeValues = { ...values, scopeType: getScopeType(scope) };
  const aggregateType = getAggregateScopeType(scope, org);
  if (aggregateType) {
    return intl.formatMessage(scopeMessages[aggregateType], scopeValues);
  }
  return intl.formatMessage(scopeMessages.single, { ...scopeValues, scope: scopeDisplayName || scope });
};

// "md" is mapped to undefined because Paragon's Form.Control has no "md" size.
export const validateSizeFormControl = (size) =>
  size === 'md' ? undefined : size;
