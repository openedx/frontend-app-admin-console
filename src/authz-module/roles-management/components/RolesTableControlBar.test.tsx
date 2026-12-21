import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DataTableContext } from '@openedx/paragon';
import { SCOPE_TYPES } from '@src/authz-module/constants';
import { renderWrapper } from '@src/testUtils';
import { ROLES_TABLE_COLUMNS } from '@src/authz-module/roles-management/constants';
import RolesTableControlBar from './RolesTableControlBar';

// A scope type the catalog may return before the console knows how to show it.
const UNKNOWN_SCOPE_TYPE = 'unknown-type';

const mockSetScopeTypeFilter = jest.fn();

const renderControlBar = (scopeTypes: string[], appliedScopeTypes: string[] = []) => renderWrapper(
  <DataTableContext.Provider value={{
    columns: [
      { id: ROLES_TABLE_COLUMNS.NAME, filterValue: undefined, setFilter: jest.fn() },
      { id: ROLES_TABLE_COLUMNS.SCOPE_TYPE, filterValue: appliedScopeTypes, setFilter: mockSetScopeTypeFilter },
    ],
    page: [],
    itemCount: 0,
  }}
  >
    <RolesTableControlBar scopeTypes={scopeTypes} />
  </DataTableContext.Provider>,
);

describe('RolesTableControlBar', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('names a known scope type by its label in the filter and its chip', async () => {
    renderControlBar([SCOPE_TYPES.LIBRARY], [SCOPE_TYPES.LIBRARY]);

    expect(screen.getByRole('button', { name: 'Remove Libraries filter' })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /Type of resource/ }));
    expect(screen.getByRole('checkbox', { name: 'Libraries' })).toBeInTheDocument();
  });

  it('names an unknown scope type by its raw value in the filter and its chip', async () => {
    renderControlBar([UNKNOWN_SCOPE_TYPE], [UNKNOWN_SCOPE_TYPE]);

    expect(screen.getByRole('button', { name: `Remove ${UNKNOWN_SCOPE_TYPE} filter` })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /Type of resource/ }));
    expect(screen.getByRole('checkbox', { name: UNKNOWN_SCOPE_TYPE })).toBeInTheDocument();
  });

  it('clears every scope type filter at once when more than one is applied', async () => {
    const scopeTypes = [SCOPE_TYPES.COURSE, SCOPE_TYPES.LIBRARY];
    renderControlBar(scopeTypes, scopeTypes);

    await userEvent.click(screen.getByRole('button', { name: 'Clear filters' }));

    // An empty selection removes the column filter instead of filtering by nothing.
    expect(mockSetScopeTypeFilter).toHaveBeenCalledWith(undefined);
  });

  it('offers no clear-all action for a single scope type filter', () => {
    renderControlBar([SCOPE_TYPES.LIBRARY], [SCOPE_TYPES.LIBRARY]);

    expect(screen.queryByRole('button', { name: 'Clear filters' })).not.toBeInTheDocument();
  });
});
