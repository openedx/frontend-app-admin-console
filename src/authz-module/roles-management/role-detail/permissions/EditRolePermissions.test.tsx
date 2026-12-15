import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { mockHttpClient, renderWithAllProviders } from '@src/testUtils';
import { ToastManagerProvider } from '@src/components/ToastManager/ToastManagerContext';
import { SCOPE_TYPES } from '@src/authz-module/constants';
import {
  authzCatalog, buildCatalogRole, mockAuthzCatalog,
} from '@src/authz-module/catalog/testUtils';
import messages from '@src/authz-module/roles-management/role-detail/messages';
import { useCanManageRoles } from '@src/authz-module/hooks/useCanManageRoles';
import EditRolePermissions from './EditRolePermissions';

jest.mock('@src/authz-module/hooks/useCanManageRoles', () => ({
  useCanManageRoles: jest.fn(),
}));
const mockUseCanManageRoles = useCanManageRoles as jest.Mock;

jest.mock('@openedx/frontend-base', () => ({
  ...jest.requireActual('@openedx/frontend-base'),
  getAuthenticatedHttpClient: jest.fn(),
  logError: jest.fn(),
}));

// The real save hook, so the request it sends is checked; only the catalog read is mocked.
jest.mock('@src/authz-module/catalog/data/hooks', () => ({
  ...jest.requireActual('@src/authz-module/catalog/data/hooks'),
  useAuthzCatalog: jest.fn(),
}));

// How the platform HTTP client rejects: the status sits in `customAttributes`.
const buildHttpError = (status: number) => Object.assign(new Error(`Request failed with status ${status}`), {
  customAttributes: { httpErrorStatus: status },
});
const mockPatch = (patch: jest.Mock) => mockHttpClient().mockReturnValue({ patch });

// Grants one of the library permissions of the test catalog.
const role = buildCatalogRole('custom_library_role', {
  definitionKind: 'user_defined',
  scopeTypes: [SCOPE_TYPES.LIBRARY],
  permissions: ['content_libraries.view_library'],
});

const changesTitle = messages['authz.custom.role.changes.title'].defaultMessage;
const cancelButton = () => screen.getByRole('button', { name: messages['authz.custom.role.changes.cancel'].defaultMessage });
const permissionSwitch = (name: string) => screen.getByRole('switch', { name: new RegExp(name, 'i') });

const saveButton = () => screen.getByRole('button', { name: messages['authz.custom.role.changes.save'].defaultMessage });

const renderEditor = () => renderWithAllProviders(
  <ToastManagerProvider><EditRolePermissions role={role} /></ToastManagerProvider>,
);

const renderContent = () => {
  const user = userEvent.setup();
  renderEditor();
  return user;
};

/** Opens every category and turns on a permission the role doesn't grant. */
const makeChange = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(screen.getByRole('button', { name: /expand all/i }));
  await user.click(permissionSwitch('content_libraries.manage_library_team'));
};

describe('EditRolePermissions', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseCanManageRoles.mockReturnValue(true);
    mockAuthzCatalog({ catalog: { ...authzCatalog, roles: [...authzCatalog.roles, role] } });
  });

  it('shows the permissions matrix of the role scope type, with the role permissions on', async () => {
    const user = renderContent();
    await user.click(screen.getByRole('button', { name: /expand all/i }));
    expect(permissionSwitch('content_libraries.view_library')).toBeChecked();
    expect(permissionSwitch('content_libraries.manage_library_team')).not.toBeChecked();
    expect(screen.queryByRole('switch', { name: /courses\./i })).not.toBeInTheDocument();
  });

  it('shows no changes warning until a permission changes', () => {
    renderContent();
    expect(screen.queryByText(changesTitle)).not.toBeInTheDocument();
  });

  it('shows the changes warning with Save changes and Cancel after the first change', async () => {
    const user = renderContent();
    await makeChange(user);
    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent(changesTitle);
    expect(alert).toHaveTextContent(messages['authz.custom.role.changes.description'].defaultMessage);
    expect(screen.getByRole('button', { name: messages['authz.custom.role.changes.save'].defaultMessage })).toBeInTheDocument();
    expect(cancelButton()).toBeInTheDocument();
  });

  it('hides the warning when the permissions go back to the role ones', async () => {
    const user = renderContent();
    await makeChange(user);
    await user.click(permissionSwitch('content_libraries.manage_library_team'));
    expect(screen.queryByText(changesTitle)).not.toBeInTheDocument();
  });

  it('restores the role permissions on Cancel, keeping the open categories open', async () => {
    const user = renderContent();
    await makeChange(user);
    await user.click(cancelButton());
    expect(screen.queryByText(changesTitle)).not.toBeInTheDocument();
    // The categories stay open, so the restored permissions show right away.
    expect(permissionSwitch('content_libraries.manage_library_team')).not.toBeChecked();
    expect(permissionSwitch('content_libraries.view_library')).toBeChecked();
  });

  it('renders nothing when the catalog has no part for the role scope type', () => {
    mockAuthzCatalog({ scopeTypes: [SCOPE_TYPES.COURSE] });
    renderEditor();
    expect(screen.queryByRole('switch')).not.toBeInTheDocument();
    expect(screen.queryByText('Permissions matrix')).not.toBeInTheDocument();
  });

  it('shows a standard role permissions without switches or Select all, so they cannot change', async () => {
    const standardRole = { ...role, definitionKind: 'static' as const };
    mockAuthzCatalog({ catalog: { ...authzCatalog, roles: [...authzCatalog.roles, standardRole] } });
    const user = userEvent.setup();
    renderWithAllProviders(<ToastManagerProvider><EditRolePermissions role={standardRole} /></ToastManagerProvider>);
    await user.click(screen.getByRole('button', { name: /expand all/i }));
    expect(screen.getByText('content_libraries.view_library').closest('.permission-row'))
      .not.toHaveClass('permission-row--not-granted');
    expect(screen.getByText('content_libraries.manage_library_team').closest('.permission-row'))
      .toHaveClass('permission-row--not-granted');
    expect(screen.queryByRole('switch')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /select all/i })).not.toBeInTheDocument();
    expect(screen.queryByText(changesTitle)).not.toBeInTheDocument();
  });

  it('shows a custom role read-only to a user who cannot manage roles, so nothing is sent to be rejected', async () => {
    mockUseCanManageRoles.mockReturnValue(false);
    const user = renderContent();
    await user.click(screen.getByRole('button', { name: /expand all/i }));
    expect(screen.queryByRole('switch')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /select all/i })).not.toBeInTheDocument();
    expect(screen.getByText('content_libraries.manage_library_team').closest('.permission-row'))
      .toHaveClass('permission-row--not-granted');
    expect(screen.queryByText(changesTitle)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: messages['authz.custom.role.changes.save'].defaultMessage }))
      .not.toBeInTheDocument();
  });

  describe('read-only note', () => {
    const note = (key: string) => messages[`authz.custom.role.permissions.readOnly.${key}`].defaultMessage;
    const standardRole = { ...role, definitionKind: 'static' as const };
    const renderRole = (shownRole: typeof role) => renderWithAllProviders(
      <ToastManagerProvider><EditRolePermissions role={shownRole} /></ToastManagerProvider>,
    );

    it('suggests duplicating a default role to a user who can manage roles', () => {
      renderRole(standardRole);
      expect(screen.getByRole('alert')).toHaveTextContent(note('standard.duplicate'));
    });
    it('says a default role cannot be edited, without suggesting Duplicate, to a user who cannot manage roles', () => {
      mockUseCanManageRoles.mockReturnValue(false);
      renderRole(standardRole);
      expect(screen.getByRole('alert')).toHaveTextContent(note('standard'));
      expect(screen.queryByText(/Duplicate/)).not.toBeInTheDocument();
    });
    it('says the user cannot edit a custom role when they cannot manage roles', () => {
      mockUseCanManageRoles.mockReturnValue(false);
      renderRole(role);
      expect(screen.getByRole('alert')).toHaveTextContent(note('noAccess'));
    });
    it('shows no note when the role can be edited', () => {
      renderRole(role);
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });
  });

  it('renders nothing for a role without a scope type', () => {
    renderWithAllProviders(
      <ToastManagerProvider><EditRolePermissions role={{ ...role, scopeTypes: [] }} /></ToastManagerProvider>,
    );
    expect(screen.queryByText('Permissions matrix')).not.toBeInTheDocument();
  });

  describe('Save changes', () => {
    it('sends every permission now granted to PATCH /api/authz/v1/roles/<role_id>/', async () => {
      const patch = jest.fn().mockResolvedValue({ data: { role: role.role, display_name: role.displayName } });
      mockPatch(patch);
      const user = renderContent();
      await makeChange(user);
      await user.click(saveButton());
      expect(patch).toHaveBeenCalledWith(
        expect.stringMatching(/\/api\/authz\/v1\/roles\/custom_library_role\/$/),
        { permissions: expect.arrayContaining(['content_libraries.view_library', 'content_libraries.manage_library_team']) },
      );
      expect(patch.mock.calls[0][1].permissions).toHaveLength(2);
    });

    it('confirms the save with a toast', async () => {
      mockPatch(jest.fn().mockResolvedValue({ data: { role: role.role } }));
      const user = renderContent();
      await makeChange(user);
      await user.click(saveButton());
      expect(await screen.findByText(`The permissions of ${role.displayName} were updated.`)).toBeInTheDocument();
    });

    it('disables Save changes and Cancel while saving', async () => {
      mockPatch(jest.fn(() => new Promise(() => {})));
      const user = renderContent();
      await makeChange(user);
      await user.click(saveButton());
      await waitFor(() => expect(saveButton()).toBeDisabled());
      expect(cancelButton()).toBeDisabled();
    });

    it.each([
      [400, 'These permissions cannot be saved as they are. Check them, then try again.'],
      [403, 'You do not have permission to edit roles.'],
      [404, `The role "${role.displayName}" no longer exists.`],
    ])('explains a %i in our own words, without Retry, and keeps the changes', async (status, message) => {
      mockPatch(jest.fn().mockRejectedValue(buildHttpError(status)));
      const user = renderContent();
      await makeChange(user);
      await user.click(saveButton());
      const errorAlert = await screen.findByText(message);
      expect(errorAlert.closest('[role="alert"]')).toHaveFocus();
      expect(screen.queryByRole('button', { name: 'Retry' })).not.toBeInTheDocument();
      expect(screen.getByText(changesTitle)).toBeInTheDocument();
      expect(permissionSwitch('content_libraries.manage_library_team')).toBeChecked();
    });

    it('shows the usual error message with a Retry that sends the changes again for other failures', async () => {
      const patch = jest.fn()
        .mockRejectedValueOnce(buildHttpError(500))
        .mockResolvedValueOnce({ data: { role: role.role } });
      mockPatch(patch);
      const user = renderContent();
      await makeChange(user);
      await user.click(saveButton());
      await user.click(await screen.findByRole('button', { name: 'Retry' }));
      expect(patch).toHaveBeenCalledTimes(2);
      expect(patch.mock.calls[1][1]).toEqual(patch.mock.calls[0][1]);
      expect(await screen.findByText(`The permissions of ${role.displayName} were updated.`)).toBeInTheDocument();
    });

    it('shows the usual error message with Retry when the failure has no status', async () => {
      mockPatch(jest.fn().mockRejectedValue(new Error('Network Error')));
      const user = renderContent();
      await makeChange(user);
      await user.click(saveButton());
      expect(await screen.findByText('Something went wrong on our end.')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument();
    });

    it('closes the error alert, keeping the changes', async () => {
      const message = 'These permissions cannot be saved as they are. Check them, then try again.';
      mockPatch(jest.fn().mockRejectedValue(buildHttpError(400)));
      const user = renderContent();
      await makeChange(user);
      await user.click(saveButton());
      await screen.findByText(message);
      await user.click(screen.getByRole('button', { name: 'Dismiss' }));
      expect(screen.queryByText(message)).not.toBeInTheDocument();
      expect(screen.getByText(changesTitle)).toBeInTheDocument();
    });

    it('clears the error on Cancel', async () => {
      mockPatch(jest.fn().mockRejectedValue(buildHttpError(400)));
      const user = renderContent();
      await makeChange(user);
      await user.click(saveButton());
      await screen.findByText('These permissions cannot be saved as they are. Check them, then try again.');
      await user.click(cancelButton());
      // The categories stay open after Cancel, so the change is made right away.
      await user.click(permissionSwitch('content_libraries.manage_library_team'));
      expect(screen.queryByText('These permissions cannot be saved as they are. Check them, then try again.')).not.toBeInTheDocument();
    });
  });
});
