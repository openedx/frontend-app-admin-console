import { useContext } from 'react';
import { useIntl } from '@openedx/frontend-base';
import {
  Button, Chip, DataTableContext, Stack,
} from '@openedx/paragon';
import { Close } from '@openedx/paragon/icons';

import MultipleChoiceFilter from '@src/authz-module/components/TableControlBar/MultipleChoiceFilter';
import SearchFilter from '@src/authz-module/components/TableControlBar/SearchFilter';
import componentMessages from '@src/authz-module/components/messages';
import { SCOPE_TYPE_DISPLAY } from '@src/authz-module/catalog';
import { ROLES_TABLE_COLUMNS } from '@src/authz-module/roles-management/constants';
import messages from '@src/authz-module/roles-management/messages';

interface RolesTableControlBarProps {
  // The scope types the user can view, offered as scope type filter choices.
  scopeTypes: string[];
}

/**
 * Search, scope type filter and applied-filter chips of the roles table. The shared
 * TableControlBar builds a "Search by X or Y" placeholder from two text columns, while this
 * table searches a single column with a plain "Search", so it has its own bar.
 *
 * The filters set react-table column filters; with the table in manual mode they reach the
 * server through `fetchData` and `useRolesQuerySettings`, so the count is the server's.
 */
const RolesTableControlBar = ({ scopeTypes }: RolesTableControlBarProps) => {
  const { formatMessage } = useIntl();
  const {
    columns, page, itemCount,
  // @ts-expect-error - Paragon's DataTableContext is not typed
  } = useContext<DataTableContext>(DataTableContext);
  const nameColumn = columns.find((column) => column.id === ROLES_TABLE_COLUMNS.NAME);
  const scopeTypeColumn = columns.find((column) => column.id === ROLES_TABLE_COLUMNS.SCOPE_TYPE);

  const getScopeTypeName = (scopeType: string) => {
    const label = SCOPE_TYPE_DISPLAY[scopeType]?.label;
    return label ? formatMessage(label) : scopeType;
  };

  const scopeTypeChoices = scopeTypes.map((value) => ({ value, displayName: getScopeTypeName(value) }));

  // The filter value already keeps selections in click order, so the chips read from it
  // directly instead of mirroring it in state the way TableControlBar does.
  const appliedScopeTypes: string[] = scopeTypeColumn?.filterValue ?? [];
  const setScopeTypes = (value: string[]) => scopeTypeColumn?.setFilter(value.length ? value : undefined);
  const removeScopeType = (value: string) => setScopeTypes(appliedScopeTypes.filter((item) => item !== value));

  return (
    <div className="authz-table-control-bar pgn__data-table-status-bar">
      <Stack className="mb-2 flex-wrap" gap={2} direction="horizontal">
        <SearchFilter
          filterValue={nameColumn?.filterValue}
          setFilter={nameColumn?.setFilter}
          placeholder={formatMessage(messages['authz.roles.table.search.placeholder'])}
        />
        <MultipleChoiceFilter
          filterButtonText={formatMessage(messages['authz.roles.table.column.scope.type.title'])}
          filterChoices={scopeTypeChoices}
          filterValue={appliedScopeTypes}
          setFilter={setScopeTypes}
        />
        {/* The results load from the server after a search, filter, sort or page change, so the
            count is a status: screen readers announce it when the new results arrive. Only this
            copy is a status; the footer repeats the text and would announce it twice. */}
        <span role="status" className="ml-auto small">
          {formatMessage(messages['authz.roles.table.showing.roles.text'], { pageSize: page.length, itemCount })}
        </span>
      </Stack>

      {appliedScopeTypes.length > 0 && (
        <Stack gap={1} direction="horizontal" className="flex-wrap mb-2">
          <span>{formatMessage(componentMessages['authz.table.controlbar.filterby.label'])}</span>
          {appliedScopeTypes.map((value) => (
            <Chip
              key={value}
              iconBefore={SCOPE_TYPE_DISPLAY[value]?.icon}
              iconAfter={Close}
              iconAfterAlt={formatMessage(messages['authz.roles.table.filter.remove.alt'], { filter: getScopeTypeName(value) })}
              onIconAfterClick={() => removeScopeType(value)}
            >
              {getScopeTypeName(value)}
            </Chip>
          ))}
          {appliedScopeTypes.length > 1 && (
            <Button className="py-0" variant="link" onClick={() => setScopeTypes([])}>
              {formatMessage(componentMessages['authz.table.controlbar.clearFilters'])}
            </Button>
          )}
        </Stack>
      )}
    </div>
  );
};

export default RolesTableControlBar;
