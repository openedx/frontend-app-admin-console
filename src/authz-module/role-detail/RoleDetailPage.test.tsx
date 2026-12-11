import { screen, waitFor, within } from '@testing-library/react';
import type { Role } from '@src/authz-module/catalog/types';
import userEvent from '@testing-library/user-event';
import {
  AUTHZ_HOME_PATH, AUTHZ_ROLES_PERMISSIONS_PATH, ROUTES, buildRoleDetailPath,
} from '@src/authz-module/constants';
import { authzCatalog, mockAuthzCatalog } from '@src/authz-module/catalog/testUtils';
import {
  useDeleteRole, useRevokeUserRoles, useRole, useRoleAssignments,
} from '@src/authz-module/data/hooks';
import deleteRoleMessages from '@src/authz-module/components/messages';
import baseMessages from '@src/authz-module/messages';
import { renderWithDataRouter } from '@src/testUtils';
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
  usePermissions: jest.fn((permissions: Record<string, unknown>) => ({
    isLoading: false,
    ...Object.fromEntries(Object.keys(permissions).map((key) => [key, true])),
  })),
}));

jest.mock('@src/authz-module/catalog/data/hooks', () => ({
  useAuthzCatalog: jest.fn(),
  useUpdateCustomRole: jest.fn(() => ({ mutateAsync: jest.fn(), isPending: false })),
}));

jest.mock('@src/authz-module/data/hooks', () => ({
  useRoleAssignments: jest.fn(),
  useDeleteRole: jest.fn(),
  useRole: jest.fn(),
  useRevokeUserRoles: jest.fn(),
  useUpdateRole: jest.fn(() => ({ mutateAsync: jest.fn(), isPending: false })),
}));

jest.mock('@src/authz-module/hooks/useCourseAuthoringFlag', () => ({
  useCourseAuthoringFlag: () => ({ isCourseEnabled: () => true }),
}));

// The user can assign the role on the page, in courses.
jest.mock('@src/authz-module/role-assignation-wizard/hooks/useAssignableRoleGroups', () => ({
  __esModule: true,
  default: jest.fn(() => ({
    canAssignRole: true,
    roleGroups: [{ scopeType: 'course-v1', roles: [{ role: 'custom-role-123' }] }],
    getAssignableScopeType: ({ role }) => (role === 'custom-role-123' ? 'course-v1' : undefined),
    isLoading: false,
    isError: false,
  })),
}));

jest.mock('@src/authz-module/role-assignation-wizard/AssignRoleWizard', () => ({
  __esModule: true,
  // Shows what the wizard is opened with, so the preset role can be checked.
  default: ({ initialRole, isRoleLocked }) => (
    <div>
      Assign Role Wizard
      <span data-testid="wizard-initial-role">{initialRole ? `${initialRole.scopeType}:${initialRole.role}` : ''}</span>
      <span data-testid="wizard-role-locked">{String(!!isRoleLocked)}</span>
    </div>
  ),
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
const mockUseDeleteRole = useDeleteRole as jest.Mock;
const mockUseRole = useRole as jest.Mock;
const mockRemoveRole = jest.fn();
const mockRevokeUserRoles = jest.fn();
(useRevokeUserRoles as jest.Mock).mockReturnValue({ mutateAsync: mockRevokeUserRoles, isPending: false });

const mockRole: Role = {
  role: 'custom-role-123',
  displayName: 'Custom Instructor',
  description: 'Custom Instructor role',
  definitionKind: 'user_defined',
  permissions: [],
  scopeTypes: ['course-v1'],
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

// The role the delete modal loads when it opens, with its live member count.
const mockLiveRole = (liveRole: Role) => mockUseRole.mockReturnValue({
  data: liveRole, isFetching: false, isError: false, error: null, refetch: jest.fn(),
});
const mockCatalogWithRoles = (...roles: Role[]) => mockAuthzCatalog({
  catalog: { ...authzCatalog, roles: [...authzCatalog.roles, ...roles] },
});

/**
 * Renders the page through the module's routes, so missing roles reach its real ErrorBoundary.
 * renderWithDataRouter uses a browser data router, as the shell does, so the URL is set for the
 * route to read `roleId`.
 */
const renderRoleDetail = (roleId = 'custom-role-123', hash = '') => {
  window.history.pushState({}, '', `/${ROUTES.ROLE_DETAIL_PATH.replace(':roleId', encodeURIComponent(roleId))}${hash}`);
  return renderWithDataRouter(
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
    mockLiveRole(mockRole);
    mockRemoveRole.mockReset().mockResolvedValue(undefined);
    mockUseDeleteRole.mockReturnValue({
      mutateAsync: mockRemoveRole, isPending: false, error: null, reset: jest.fn(),
    });
  });

  it('renders the role display name as the page title', () => {
    renderRoleDetail();
    expect(screen.getByRole('heading', { name: 'Custom Instructor' })).toBeInTheDocument();
  });

  it('renders the role description with an edit button on a custom role', () => {
    renderRoleDetail();
    expect(screen.getByText('Custom Instructor role')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: messages['authz.custom.role.description.edit.alt'].defaultMessage })).toBeInTheDocument();
  });

  it('renders the description of a static role without an edit button', () => {
    mockCatalogWithRoles({
      ...mockRole, role: 'static-role', displayName: 'Static role', description: 'A built-in role', definitionKind: 'static',
    });
    renderRoleDetail('static-role');
    expect(screen.getByText('A built-in role')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: messages['authz.custom.role.description.edit.alt'].defaultMessage })).not.toBeInTheDocument();
  });

  it('hides the description edit button from users who cannot manage roles', () => {
    mockUseCanManageRoles.mockReturnValue(false);
    renderRoleDetail();
    expect(screen.getByText('Custom Instructor role')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: messages['authz.custom.role.description.edit.alt'].defaultMessage })).not.toBeInTheDocument();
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

    expect(screen.getByText('Assign Role Wizard')).toBeInTheDocument();
  });

  it('opens the assign role wizard with the role on the page selected and locked', async () => {
    const user = userEvent.setup();
    renderRoleDetail();
    await user.click(screen.getByRole('button', { name: baseMessages['authz.management.assign.role.title'].defaultMessage }));
    expect(screen.getByTestId('wizard-initial-role')).toHaveTextContent('course-v1:custom-role-123');
    expect(screen.getByTestId('wizard-role-locked')).toHaveTextContent('true');
  });

  it('hides the assign members button when the user cannot assign the role on the page', () => {
    mockCatalogWithRoles({ ...mockRole, role: 'other-role', displayName: 'Other role' });
    renderRoleDetail('other-role');
    expect(screen.getByRole('heading', { name: 'Other role' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: baseMessages['authz.management.assign.role.title'].defaultMessage })).not.toBeInTheDocument();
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

  describe('leaving with unsaved changes', () => {
    const editDescription = async (user: ReturnType<typeof userEvent.setup>) => {
      await user.click(screen.getByRole('button', { name: messages['authz.custom.role.description.edit.alt'].defaultMessage }));
      await user.type(
        screen.getByRole('textbox', { name: messages['authz.custom.role.description.input.label'].defaultMessage }),
        ' changed',
      );
    };
    const leaveToRolesList = (user: ReturnType<typeof userEvent.setup>) => (
      user.click(screen.getByRole('link', { name: 'Roles and Permissions' }))
    );

    it('asks before leaving with an unsaved description, and stays on Cancel', async () => {
      const user = userEvent.setup();
      renderRoleDetail();
      await editDescription(user);
      await leaveToRolesList(user);
      expect(await screen.findByRole('dialog', { name: deleteRoleMessages['authz.unsaved.changes.modal.title'].defaultMessage }))
        .toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: deleteRoleMessages['authz.unsaved.changes.modal.cancel'].defaultMessage }));
      expect(window.location.pathname).toContain('custom-role-123');
      expect(screen.getByRole('textbox', { name: messages['authz.custom.role.description.input.label'].defaultMessage }))
        .toHaveValue(`${mockRole.description} changed`);
    });

    it('leaves without saving on Leave', async () => {
      const user = userEvent.setup();
      renderRoleDetail();
      await editDescription(user);
      await leaveToRolesList(user);
      await user.click(await screen.findByRole('button', { name: deleteRoleMessages['authz.unsaved.changes.modal.leave'].defaultMessage }));
      await waitFor(() => expect(`${window.location.pathname}${window.location.hash}`).toBe(AUTHZ_ROLES_PERMISSIONS_PATH));
    });

    it('does not ask after deleting the role', async () => {
      const user = userEvent.setup();
      renderRoleDetail();
      await editDescription(user);
      await user.click(screen.getByRole('button', { name: messages['authz.custom.role.more.name.alt'].defaultMessage }));
      await user.click(await screen.findByText(messages['authz.custom.role.action.delete'].defaultMessage));
      await user.click(screen.getByRole('button', { name: deleteRoleMessages['authz.delete.role.modal.button.delete'].defaultMessage }));
      await waitFor(() => expect(`${window.location.pathname}${window.location.hash}`).toBe(AUTHZ_ROLES_PERMISSIONS_PATH));
      expect(screen.queryByText(deleteRoleMessages['authz.unsaved.changes.modal.title'].defaultMessage)).not.toBeInTheDocument();
    });
  });

  describe('deleting the role', () => {
    const openDeleteModal = async (user: ReturnType<typeof userEvent.setup>) => {
      await user.click(screen.getByRole('button', { name: messages['authz.custom.role.more.name.alt'].defaultMessage }));
      await user.click(await screen.findByText(messages['authz.custom.role.action.delete'].defaultMessage));
    };

    it('deletes a role without members after one confirmation, then returns to the roles list', async () => {
      const user = userEvent.setup();
      renderRoleDetail();

      await openDeleteModal(user);
      expect(screen.getByText(deleteRoleMessages['authz.delete.role.modal.body.empty'].defaultMessage)).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: deleteRoleMessages['authz.delete.role.modal.button.delete'].defaultMessage }));

      await waitFor(() => expect(mockRemoveRole).toHaveBeenCalledWith({ role: 'custom-role-123', revokeAssignments: false }));
      expect(await screen.findByText('The role "Custom Instructor" was deleted.')).toBeInTheDocument();
      await waitFor(() => expect(`${window.location.pathname}${window.location.hash}`).toBe(AUTHZ_ROLES_PERMISSIONS_PATH));
    });

    it('asks to revoke the members of a role that has them', async () => {
      const user = userEvent.setup();
      mockCatalogWithRoles({ ...mockRole, userCount: 3 });
      mockLiveRole({ ...mockRole, userCount: 3 });
      renderRoleDetail();

      await openDeleteModal(user);
      expect(screen.getByText(/role is currently assigned to 03 team members/)).toBeInTheDocument();
      await user.click(screen.getByRole('checkbox'));
      await user.click(screen.getByRole('button', { name: deleteRoleMessages['authz.delete.role.modal.button.delete.anyway'].defaultMessage }));

      await waitFor(() => expect(mockRemoveRole).toHaveBeenCalledWith({ role: 'custom-role-123', revokeAssignments: true }));
    });

    it('closes without deleting on cancel', async () => {
      const user = userEvent.setup();
      renderRoleDetail();

      await openDeleteModal(user);
      await user.click(screen.getByRole('button', { name: deleteRoleMessages['authz.manage.cancel.button'].defaultMessage }));

      expect(mockRemoveRole).not.toHaveBeenCalled();
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    });

    it('keeps the modal open and stays on the page when the request fails', async () => {
      const user = userEvent.setup();
      mockRemoveRole.mockRejectedValue({ customAttributes: { httpErrorStatus: 403 } });
      renderRoleDetail();

      await openDeleteModal(user);
      await user.click(screen.getByRole('button', { name: deleteRoleMessages['authz.delete.role.modal.button.delete'].defaultMessage }));

      await waitFor(() => expect(mockRemoveRole).toHaveBeenCalled());
      expect(screen.getByRole('dialog')).toBeInTheDocument();
      expect(window.location.pathname).toContain('custom-role-123');
    });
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

  describe('revoking a member', () => {
    const revokeAltName = messages['authz.role.members.table.action.delete.alt'].defaultMessage
      .replace('{username}', 'instructor1');

    beforeEach(() => {
      mockRevokeUserRoles.mockReset().mockResolvedValue({ completed: [], errors: [] });
    });

    it.each([
      ['custom', 'user_defined' as const],
      ['built-in', 'static' as const],
    ])('revokes the clicked assignment of a %s role', async (_kind, definitionKind) => {
      const user = userEvent.setup();
      mockCatalogWithRoles({ ...mockRole, definitionKind });
      renderRoleDetail();

      await user.click(screen.getByRole('button', { name: revokeAltName }));
      const dialog = screen.getByRole('dialog', { name: messages['authz.role.members.revoke.modal.title'].defaultMessage });
      expect(dialog).toHaveTextContent(
        'Are you sure you want to remove instructor1 from the Custom Instructor role in Demo Course?',
      );

      await user.click(within(dialog).getByRole('button', { name: 'Revoke access' }));

      expect(mockRevokeUserRoles).toHaveBeenCalledWith({
        data: { users: 'instructor1', role: 'custom-role-123', scope: 'course-v1:OpenedX+DemoX+Demo' },
      });
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
      expect(screen.getByText('Role revoked successfully.')).toBeInTheDocument();
    });

    it('closes the modal on Cancel without revoking', async () => {
      const user = userEvent.setup();
      renderRoleDetail();

      await user.click(screen.getByRole('button', { name: revokeAltName }));
      await user.click(screen.getByRole('button', { name: 'Cancel' }));

      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
      expect(mockRevokeUserRoles).not.toHaveBeenCalled();
    });

    /** Opens the revoke modal for the only member, whose assignment is overridden by `overrides`. */
    const openRevokeModal = async (overrides = {}) => {
      const user = userEvent.setup();
      const [member] = mockAssignments.data.results;
      mockUseRoleAssignments.mockReturnValue({
        ...mockAssignments,
        data: { ...mockAssignments.data, results: [{ ...member, ...overrides }] },
      });
      renderRoleDetail();
      await user.click(screen.getByRole('button', { name: revokeAltName }));
      return { user, dialog: screen.getByRole('dialog') };
    };

    it('shows the member, role and scope in bold, and what the member loses', async () => {
      const { dialog } = await openRevokeModal();
      ['instructor1', 'Custom Instructor', 'Demo Course'].forEach((text) => {
        expect(within(dialog).getByText(text).tagName).toBe('B');
      });
      expect(dialog).toHaveTextContent(
        'This user will immediately lose all permissions associated with this role for this resource.',
      );
    });

    it('names the scope by its key when it has no display name', async () => {
      const { dialog } = await openRevokeModal({ scopeDisplayName: '' });
      expect(dialog).toHaveTextContent('role in course-v1:OpenedX+DemoX+Demo?');
    });

    it.each([
      ['course-v1:OpenedX+*', 'for all courses in the organization OpenedX University?'],
      ['lib:OpenedX:*', 'for all libraries in the organization OpenedX University?'],
      ['course-v1:*', 'for all courses on the platform?'],
      ['lib:*', 'for all libraries on the platform?'],
    ])('says what the wildcard scope %s reaches', async (scope, text) => {
      const { dialog } = await openRevokeModal({ scope, scopeDisplayName: '', orgDisplayName: 'OpenedX University' });
      expect(dialog).toHaveTextContent(`remove instructor1 from the Custom Instructor role ${text}`);
      expect(dialog).toHaveTextContent('associated with this role for these resources.');
    });

    it('keeps the modal open with the error inside it when the server lists a failure in `errors`', async () => {
      mockRevokeUserRoles.mockResolvedValue({
        completed: [], errors: [{ user_identifiers: 'instructor1', error: 'role_not_found' }],
      });
      const { user, dialog } = await openRevokeModal();
      await user.click(within(dialog).getByRole('button', { name: 'Revoke access' }));

      expect(await within(dialog).findByRole('alert')).toHaveTextContent(/Something went wrong on our end/);
      expect(screen.getByRole('dialog')).toBeInTheDocument();
      expect(screen.queryByText('Role revoked successfully.')).not.toBeInTheDocument();
    });

    it('keeps the modal open with the error inside it when the request fails', async () => {
      mockRevokeUserRoles.mockRejectedValue({ customAttributes: { httpErrorStatus: 503 } });
      const { user, dialog } = await openRevokeModal();
      await user.click(within(dialog).getByRole('button', { name: 'Revoke access' }));

      expect(await within(dialog).findByRole('alert')).toHaveTextContent(/The service is temporarily unavailable/);
      expect(screen.getByRole('dialog')).toBeInTheDocument();
    });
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
