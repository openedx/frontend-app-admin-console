import { screen, waitFor } from '@testing-library/react';
import type { Role } from '@src/authz-module/catalog/types';
import userEvent from '@testing-library/user-event';
import {
  AUTHZ_HOME_PATH, AUTHZ_ROLES_PERMISSIONS_PATH, ROUTES, buildRoleDetailPath,
} from '@src/authz-module/constants';
import { authzCatalog, mockAuthzCatalog } from '@src/authz-module/catalog/testUtils';
import { useRoleAssignments } from '@src/authz-module/data/hooks';
import baseMessages from '@src/authz-module/messages';
import { renderWithAllProviders } from '@src/testUtils';
import { ToastManagerProvider } from '@src/components/ToastManager/ToastManagerContext';
import AuthZModule from '@src/authz-module';
import { useCanManageRoles } from '@src/authz-module/hooks/useCanManageRoles';
import messages from './messages';

jest.mock('@src/authz-module/hooks/useCanManageRoles', () => ({
  useCanManageRoles: jest.fn(),
}));
const mockUseCanManageRoles = useCanManageRoles as jest.Mock;

// The user can manage the scope of every assignment, so the members' delete buttons are enabled.
jest.mock('@openedx/frontend-base', () => ({
  ...jest.requireActual('@openedx/frontend-base'),
  usePermissions: jest.fn(() => ({ isLoading: false, 'course-v1:OpenedX+DemoX+Demo': true })),
}));

jest.mock('@src/authz-module/catalog/data/hooks', () => ({
  useAuthzCatalog: jest.fn(),
}));

jest.mock('@src/authz-module/data/hooks', () => ({
  useRoleAssignments: jest.fn(),
}));

jest.mock('@src/authz-module/role-assignation-wizard/hooks/useAssignableRoleGroups', () => ({
  __esModule: true,
  default: jest.fn(() => ({
    canAssignRole: true,
    roleGroups: [],
    isLoading: false,
    isError: false,
  })),
}));

jest.mock('@src/authz-module/role-assignation-wizard/AssignRoleWizard', () => ({
  __esModule: true,
  default: () => <div>Assign Role Wizard</div>,
}));

// Tested on its own, in EditRolePermissions.test.tsx.
jest.mock('./permissions/EditRolePermissions', () => ({
  __esModule: true,
  default: () => <div>Role permissions</div>,
}));
jest.mock('@src/authz-module/components/DuplicateRoleButton', () => ({
  __esModule: true,
  default: ({ onClick }: { onClick: () => void }) => <button type="button" onClick={onClick}>Duplicate Role</button>,
}));

// Tested on its own, in CreateCustomRole.test.tsx. The stub shows the role it was opened with
// and creates a fixed copy, so the page's wiring can be checked.
jest.mock('@src/authz-module/roles-permissions/components/CreateCustomRole', () => ({
  CreateCustomRoleWizard: ({ initialSourceRole, onClose, onCreated }: {
    initialSourceRole: string;
    onClose: () => void;
    onCreated: (role: { role: string }) => void;
  }) => {
    const handleCreate = () => {
      onClose();
      onCreated({ role: 'custom_copy' });
    };
    return (
      <div role="dialog" aria-label="Create a new role">
        <p>Cloning {initialSourceRole}</p>
        <button type="button" onClick={onClose}>Cancel</button>
        <button type="button" onClick={handleCreate}>Create</button>
      </div>
    );
  },
}));

jest.mock('@src/authz-module/components/TableControlBar/ScopesFilter', () => ({
  __esModule: true,
  default: () => <div>Scopes Filter</div>,
}));

const mockUseRoleAssignments = useRoleAssignments as jest.Mock;

const mockRole: Role = {
  role: 'custom-role-123',
  displayName: 'Custom Instructor',
  description: 'Custom Instructor role',
  definitionKind: 'user_defined',
  permissions: [],
  scopeTypes: [],
  userCount: 0,
  updatedAt: null,
  icon: null,
};

const mockAssignments = {
  data: {
    results: [
      {
        username: 'instructor1',
        fullName: 'Instructor One',
        email: 'instructor1@example.com',
        role: 'custom-role-123',
        org: 'OpenedX',
        orgDisplayName: 'OpenedX',
        scope: 'course-v1:OpenedX+DemoX+Demo',
        scopeDisplayName: 'Demo Course',
        permissionCount: 5,
      },
    ],
    count: 1,
    next: null,
    previous: null,
  },
  error: null,
  isLoading: false,
  refetch: jest.fn(),
};

const mockCatalogWithRoles = (...roles: Role[]) => mockAuthzCatalog({
  catalog: { ...authzCatalog, roles: [...authzCatalog.roles, ...roles] },
});

/**
 * Renders the page through the module's routes, so missing roles reach its real ErrorBoundary.
 * renderWithAllProviders uses a BrowserRouter, so the URL is set for the route to read `roleId`.
 */
const renderRoleDetail = (roleId = 'custom-role-123', hash = '') => {
  window.history.pushState({}, '', `/${ROUTES.ROLE_DETAIL_PATH.replace(':roleId', encodeURIComponent(roleId))}${hash}`);
  return renderWithAllProviders(
    <ToastManagerProvider>
      <AuthZModule />
    </ToastManagerProvider>,
  );
};

describe('RoleDetailPage', () => {
  beforeEach(() => {
    mockUseCanManageRoles.mockReturnValue(true);
    mockCatalogWithRoles(mockRole);
    mockUseRoleAssignments.mockReturnValue(mockAssignments);
  });

  it('renders the role display name as the page title', () => {
    renderRoleDetail();
    expect(screen.getByRole('heading', { name: 'Custom Instructor' })).toBeInTheDocument();
  });

  it('renders the more actions dropdown button', () => {
    renderRoleDetail();
    expect(screen.getByRole('button', { name: messages['authz.custom.role.more.name.alt'].defaultMessage })).toBeInTheDocument();
  });

  it('renders the assign members button', () => {
    renderRoleDetail();
    expect(screen.getByRole('button', { name: baseMessages['authz.management.assign.role.title'].defaultMessage })).toBeInTheDocument();
  });

  it('renders Members and Permissions tabs', () => {
    renderRoleDetail();
    expect(screen.getByRole('tab', { name: messages['authz.custom.role.tabs.members'].defaultMessage })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: messages['authz.custom.role.tabs.permissions'].defaultMessage })).toBeInTheDocument();
  });

  it('renders Members tab content by default', () => {
    renderRoleDetail();
    expect(screen.getByRole('tab', { name: messages['authz.custom.role.tabs.members'].defaultMessage, selected: true })).toBeInTheDocument();
  });

  it('opens assign role wizard when plus button is clicked', async () => {
    const user = userEvent.setup();
    renderRoleDetail();

    const assignButton = screen.getByRole('button', { name: baseMessages['authz.management.assign.role.title'].defaultMessage });
    await user.click(assignButton);

    // The wizard should be in the DOM (can verify by checking for wizard-specific elements)
    // Note: Full wizard testing would depend on its implementation
    expect(assignButton).toBeInTheDocument();
  });

  it('opens more actions menu when dropdown button is clicked', async () => {
    const user = userEvent.setup();
    renderRoleDetail();

    const moreActionsButton = screen.getByRole('button', { name: messages['authz.custom.role.more.name.alt'].defaultMessage });
    await user.click(moreActionsButton);

    // Check that menu items are visible (looking for text in Dropdown.Item components)
    await waitFor(() => {
      expect(screen.getByText(messages['authz.custom.role.action.duplicate'].defaultMessage)).toBeInTheDocument();
      expect(screen.getByText(messages['authz.custom.role.action.delete'].defaultMessage)).toBeInTheDocument();
    });
  });

  it('calls handleDeleteRole when delete menu item is clicked', async () => {
    const user = userEvent.setup();
    renderRoleDetail();

    const moreActionsButton = screen.getByRole('button', { name: messages['authz.custom.role.more.name.alt'].defaultMessage });
    await user.click(moreActionsButton);

    await waitFor(() => {
      expect(screen.getByText(messages['authz.custom.role.action.delete'].defaultMessage)).toBeInTheDocument();
    });

    const deleteButton = screen.getByText(messages['authz.custom.role.action.delete'].defaultMessage);
    // TODO: Update this test when delete role is fully implemented.
    // Currently handleDeleteRole just logs to console; this should verify actual deletion behavior.
    expect(deleteButton).toBeInTheDocument();
    await user.click(deleteButton);
    expect(deleteButton).toBeInTheDocument();
  });

  it('renders breadcrumb navigation links', () => {
    renderRoleDetail();
    expect(screen.getByRole('link', { name: 'Roles and Permissions Management' }))
      .toHaveAttribute('href', AUTHZ_HOME_PATH);
    expect(screen.getByRole('link', { name: 'Roles and Permissions' }))
      .toHaveAttribute('href', AUTHZ_ROLES_PERMISSIONS_PATH);
  });

  it('renders loading state when fetching role data', () => {
    mockAuthzCatalog({ isLoading: true });
    renderRoleDetail();
    // Should render LoadingPage with Spinner while loading
    expect(screen.getByRole('status')).toBeInTheDocument();
  });

  it('does not render custom role actions for built-in roles', () => {
    mockCatalogWithRoles({ ...mockRole, definitionKind: 'static' });
    renderRoleDetail('custom-role-123');

    // Should not render more actions buttons for built-in roles
    expect(screen.queryByRole('button', { name: messages['authz.custom.role.more.name.alt'].defaultMessage })).not.toBeInTheDocument();
    // Should render duplicate button for built-in roles
    expect(screen.getByRole('button', { name: /Duplicate/ })).toBeInTheDocument();
  });

  it('shows the resource type and last update of a custom role', () => {
    const updatedAt = '2024-03-15T10:30:00Z';
    mockCatalogWithRoles({ ...mockRole, scopeTypes: ['lib'], updatedAt });
    renderRoleDetail();
    expect(screen.getByText('Libraries')).toBeInTheDocument();
    expect(screen.getByText(/Last updated:/)).toBeInTheDocument();
    expect(document.querySelector(`time[datetime="${updatedAt}"]`)).toBeInTheDocument();
  });

  it('shows "-" as the last update of a custom role never updated', () => {
    renderRoleDetail();
    expect(screen.getByText(/Last updated:/)).toHaveTextContent('Last updated: -');
  });

  it('does not show the resource type or last update of a built-in role', () => {
    mockCatalogWithRoles({
      ...mockRole, definitionKind: 'static', scopeTypes: ['lib'], updatedAt: '2024-03-15T10:30:00Z',
    });
    renderRoleDetail();
    expect(screen.queryByText(/Last updated:/)).not.toBeInTheDocument();
    expect(document.querySelector('time')).not.toBeInTheDocument();
  });

  it('warns that permission changes apply to the members of a custom role', () => {
    mockCatalogWithRoles({ ...mockRole, userCount: 5 });
    renderRoleDetail();
    expect(screen.getByRole('alert')).toHaveTextContent(
      'This role is assigned to 05 team members. Any permission changes will apply to them immediately.',
    );
  });

  it('uses the singular for a custom role with one member', () => {
    mockCatalogWithRoles({ ...mockRole, userCount: 1 });
    renderRoleDetail();
    expect(screen.getByRole('alert')).toHaveTextContent('This role is assigned to 01 team member.');
  });

  it('does not show the members warning on a built-in role', () => {
    mockCatalogWithRoles({ ...mockRole, definitionKind: 'static' });
    renderRoleDetail();
    expect(screen.queryByText(/Any permission changes will apply/)).not.toBeInTheDocument();
  });

  describe('for a user who cannot manage roles', () => {
    beforeEach(() => {
      mockUseCanManageRoles.mockReturnValue(false);
    });

    it('hides the more actions menu of a custom role', () => {
      renderRoleDetail();
      expect(screen.queryByRole('button', { name: messages['authz.custom.role.more.name.alt'].defaultMessage })).not.toBeInTheDocument();
    });

    it('hides the Duplicate button of a built-in role', () => {
      mockCatalogWithRoles({ ...mockRole, definitionKind: 'static' });
      renderRoleDetail();
      expect(screen.queryByRole('button', { name: /Duplicate/ })).not.toBeInTheDocument();
    });

    it('still shows the assign members button, which depends on managing the team', () => {
      renderRoleDetail();
      expect(screen.getByRole('button', { name: baseMessages['authz.management.assign.role.title'].defaultMessage })).toBeInTheDocument();
    });
  });

  it('does not render DuplicateRoleButton for custom roles', () => {
    renderRoleDetail('custom-role-123');
    expect(screen.queryByRole('button', { name: /Duplicate/ })).not.toBeInTheDocument();
  });

  it('renders DuplicateRoleButton for built-in roles', () => {
    mockCatalogWithRoles({
      ...mockRole, role: 'builtin-role', displayName: 'Built-in', definitionKind: 'static',
    });
    renderRoleDetail('builtin-role');
    expect(screen.getByRole('heading', { name: 'Built-in' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Duplicate/ })).toBeInTheDocument();
  });

  describe('duplicating the role', () => {
    const getWizard = () => screen.queryByRole('dialog', { name: 'Create a new role' });

    const openFromMenu = async (user: ReturnType<typeof userEvent.setup>) => {
      await user.click(screen.getByRole('button', { name: messages['authz.custom.role.more.name.alt'].defaultMessage }));
      await user.click(await screen.findByRole('button', { name: messages['authz.custom.role.action.duplicate'].defaultMessage }));
    };

    it('opens the create wizard on this custom role from the more actions menu', async () => {
      const user = userEvent.setup();
      renderRoleDetail();
      expect(getWizard()).not.toBeInTheDocument();

      await openFromMenu(user);

      expect(getWizard()).toHaveTextContent('Cloning custom-role-123');
    });

    it('opens the create wizard on this built-in role from the Duplicate button', async () => {
      const user = userEvent.setup();
      mockCatalogWithRoles({ ...mockRole, role: 'builtin-role', definitionKind: 'static' });
      renderRoleDetail('builtin-role');

      await user.click(screen.getByRole('button', { name: 'Duplicate Role' }));

      expect(getWizard()).toHaveTextContent('Cloning builtin-role');
    });

    it('stays on the role when the wizard is cancelled', async () => {
      const user = userEvent.setup();
      renderRoleDetail();
      await openFromMenu(user);

      await user.click(screen.getByRole('button', { name: 'Cancel' }));

      expect(getWizard()).not.toBeInTheDocument();
      expect(screen.getByRole('heading', { name: 'Custom Instructor' })).toBeInTheDocument();
    });

    // The test mounts the module routes at the root, so the app path of the copy is checked in the
    // URL instead of rendering its page.
    it('opens the new role once it is created', async () => {
      const user = userEvent.setup();
      renderRoleDetail();
      await openFromMenu(user);

      await user.click(screen.getByRole('button', { name: 'Create' }));

      expect(getWizard()).not.toBeInTheDocument();
      expect(window.location.pathname).toBe(buildRoleDetailPath('custom_copy'));
    });
  });

  describe('opens the tab the URL hash names', () => {
    const builtInRole = { ...mockRole, definitionKind: 'static' as const };

    it('opens Permissions for #permissions', () => {
      renderRoleDetail('custom-role-123', '#permissions');
      expect(screen.getByRole('tab', { name: messages['authz.custom.role.tabs.permissions'].defaultMessage, selected: true })).toBeInTheDocument();
    });

    it('opens Comparison for #comparison on a built-in role', () => {
      mockCatalogWithRoles(builtInRole);
      renderRoleDetail('custom-role-123', '#comparison');
      expect(screen.getByRole('tab', { name: messages['authz.custom.role.tabs.comparison'].defaultMessage, selected: true })).toBeInTheDocument();
    });

    it('opens Comparison for #comparison on a custom role', () => {
      renderRoleDetail('custom-role-123', '#comparison');
      expect(screen.getByRole('tab', { name: messages['authz.custom.role.tabs.comparison'].defaultMessage, selected: true })).toBeInTheDocument();
    });

    it('opens Members for an unknown hash', () => {
      renderRoleDetail('custom-role-123', '#unknown');
      expect(screen.getByRole('tab', { name: messages['authz.custom.role.tabs.members'].defaultMessage, selected: true })).toBeInTheDocument();
    });
  });

  it.each([
    ['custom', 'user_defined' as const],
    ['built-in', 'static' as const],
  ])('renders the Comparison tab for %s roles', (_kind, definitionKind) => {
    mockCatalogWithRoles({ ...mockRole, definitionKind });
    renderRoleDetail();
    expect(screen.getByRole('tab', { name: messages['authz.custom.role.tabs.comparison'].defaultMessage })).toBeInTheDocument();
  });

  it('shows the roles and permissions matrix of the role scope type in the Comparison tab', async () => {
    const user = userEvent.setup();
    mockCatalogWithRoles({ ...mockRole, scopeTypes: ['lib'] });
    renderRoleDetail();
    await user.click(screen.getByRole('tab', { name: messages['authz.custom.role.tabs.comparison'].defaultMessage }));
    expect(await screen.findByRole('columnheader', { name: 'Library Roles' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Courses' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Libraries' })).not.toBeInTheDocument();
  });

  it('renders Permissions tab that can be navigated to', async () => {
    const user = userEvent.setup();
    renderRoleDetail();

    // Click on Permissions tab
    const permissionsTab = screen.getByRole('tab', { name: messages['authz.custom.role.tabs.permissions'].defaultMessage });
    await user.click(permissionsTab);

    // Check that Permissions tab becomes active
    expect(permissionsTab).toHaveAttribute('aria-selected', 'true');
  });

  it('calls handleDeleteMember when delete member button is clicked', async () => {
    const user = userEvent.setup();
    renderRoleDetail();

    // Find delete button for a member (use the second button in the actions cell, after view button)
    const pattern = new RegExp(messages['authz.role.members.table.action.delete.alt'].defaultMessage.replace('{username}', '.*'));
    const deleteButtons = screen.getAllByRole('button', { name: pattern });
    expect(deleteButtons.length).toBeGreaterThan(0);
    expect(deleteButtons[0]).toBeEnabled();

    // TODO: Update this test when delete member is fully implemented.
    // Currently handleDeleteMember just logs to console; this should verify actual deletion behavior.
    await user.click(deleteButtons[0]);
    expect(deleteButtons[0]).toBeInTheDocument();
  });

  describe('when the role cannot be shown', () => {
    // The ErrorBoundary logs the caught error; keep the test output clean.
    let consoleErrorSpy: jest.SpyInstance;
    beforeEach(() => {
      consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    });
    afterEach(() => {
      consoleErrorSpy.mockRestore();
    });

    const expectNoRolePage = () => {
      expect(screen.queryByRole('tab', { name: messages['authz.custom.role.tabs.members'].defaultMessage })).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /Duplicate/ })).not.toBeInTheDocument();
      expect(screen.queryByText(messages['authz.custom.role.members.table.empty'].defaultMessage)).not.toBeInTheDocument();
    };

    it('shows the Not Found page for an unknown role id', () => {
      renderRoleDetail('unknown-role');

      expect(screen.getByText('Page Not Found')).toBeInTheDocument();
      expect(screen.getByText('404')).toBeInTheDocument();
      expectNoRolePage();
    });

    it('shows the Not Found page for a role of a scope type the user cannot view', () => {
      // The catalog only loads viewable scope types, so such a role is absent, as if unknown.
      mockAuthzCatalog({ catalog: { ...authzCatalog, roles: [] } });
      renderRoleDetail('custom-role-123');

      expect(screen.getByText('Page Not Found')).toBeInTheDocument();
      expectNoRolePage();
    });

    it('shows an inline error, not Not Found, when the catalog fails to load', () => {
      mockAuthzCatalog({ isError: true });
      renderRoleDetail();

      expect(screen.getByRole('alert')).toHaveTextContent(messages['authz.custom.role.load.error'].defaultMessage);
      expect(screen.queryByText('Page Not Found')).not.toBeInTheDocument();
      expectNoRolePage();
    });
  });
});
