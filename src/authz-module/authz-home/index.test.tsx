import { screen, within } from '@testing-library/react';
import { useTeamMembersAssignments, useOrgs, useScopes } from '@src/authz-module/data/hooks';
import { renderWithAllProviders } from '@src/testUtils';
import { authzCatalog, mockAuthzCatalog } from '@src/authz-module/catalog/testUtils';
import { useCatalogRoles } from '@src/authz-module/catalog/data/hooks';
import userEvent from '@testing-library/user-event';
import { ToastManagerProvider } from '@src/components/ToastManager/ToastManagerContext';
import { useViewTeamPermissions } from '@src/authz-module/hooks/useViewTeamPermissions';
import { CustomErrors } from '@src/constants';
import { getAuthenticatedUser, usePermissions } from '@openedx/frontend-base';
import { SCOPE_TYPES } from '@src/authz-module/constants';
import baseMessages from '@src/authz-module/messages';
import { useCanManageRoles } from '@src/authz-module/hooks/useCanManageRoles';
import AuthzHome from './index';
import messages from './messages';

jest.mock('@src/authz-module/hooks/useCanManageRoles', () => ({
  useCanManageRoles: jest.fn(),
}));

const mockUseCanManageRoles = useCanManageRoles as jest.Mock;

jest.mock('@src/authz-module/catalog/data/hooks', () => ({
  useAuthzCatalog: jest.fn(),
  useCatalogRoles: jest.fn(),
}));

jest.mock('@src/authz-module/hooks/useCourseAuthoringFlag', () => ({
  useCourseAuthoringFlag: () => ({
    isCourseAuthoringEnabled: true,
    isCourseEnabled: () => true,
    isLoading: false,
  }),
}));

jest.mock('@src/authz-module/hooks/useViewTeamPermissions', () => ({
  useViewTeamPermissions: jest.fn(),
}));

jest.mock('@openedx/frontend-base', () => ({
  ...jest.requireActual('@openedx/frontend-base'),
  // The manage-team answer: by default the user can manage no team.
  getAuthenticatedUser: jest.fn(() => ({ administrator: true })),
  usePermissions: jest.fn(() => ({ 'course-v1': false, lib: false, isLoading: false })),
}));

jest.mock('@src/authz-module/data/hooks', () => ({
  useTeamMembersAssignments: jest.fn(),
  useOrgs: jest.fn(),
  useScopes: jest.fn(),
  useRoleOptions: jest.fn(() => ({ data: { pages: [] }, isError: false })),
}));

const emptyResponse = {
  data: {
    results: [], count: 0, next: null, previous: null,
  },
  error: null,
  isLoading: false,
  refetch: jest.fn(),
};

const emptyScopesResponse = {
  data: { pages: [] },
  error: null,
  isLoading: false,
  hasNextPage: false,
  fetchNextPage: jest.fn(),
  isFetchingNextPage: false,
};

// Nothing is allowed while the check is in flight; cases override only what they are about.
const permissionsInFlight = {
  isCourseViewAllowed: false,
  isLibraryViewAllowed: false,
  isLoading: true,
};

const mockViewTeamPermissions = (overrides: Partial<typeof permissionsInFlight> = {}) => {
  (useViewTeamPermissions as jest.Mock).mockReturnValue({ ...permissionsInFlight, ...overrides });
};

const renderAuthzHome = () => renderWithAllProviders(
  <ToastManagerProvider>
    <AuthzHome />
  </ToastManagerProvider>,
);

describe('AuthzHome', () => {
  beforeEach(() => {
    // Call history is asserted on below, so it must not carry over between cases.
    jest.clearAllMocks();
    (getAuthenticatedUser as jest.Mock).mockReturnValue({ administrator: true });
    mockAuthzCatalog();
    mockViewTeamPermissions({ isCourseViewAllowed: true, isLibraryViewAllowed: true, isLoading: false });
    mockUseCanManageRoles.mockReturnValue(true);
    (useTeamMembersAssignments as jest.Mock).mockReturnValue(emptyResponse);
    (useOrgs as jest.Mock).mockReturnValue(emptyResponse);
    (useScopes as jest.Mock).mockReturnValue(emptyScopesResponse);
    (useCatalogRoles as jest.Mock).mockReturnValue({
      data: {
        count: authzCatalog.roles.length,
        next: null,
        previous: null,
        scopeTypes: authzCatalog.scopeTypes,
        categories: authzCatalog.categories,
        permissions: authzCatalog.permissions,
        results: authzCatalog.roles,
      },
      error: null,
      isLoading: false,
      refetch: jest.fn(),
    });
  });

  it('renders without crashing', () => {
    renderAuthzHome();
  });

  it('renders the main layout and tabs', () => {
    renderAuthzHome();
    expect(screen.getByText(messages['authz.manage.page.title'].defaultMessage)).toBeInTheDocument();
    expect(screen.getByText(messages['authz.tabs.permissionsRoles'].defaultMessage)).toBeInTheDocument();
    expect(screen.getByText(messages['authz.tabs.team'].defaultMessage)).toBeInTheDocument();
  });

  it('renders both tab panels', () => {
    renderAuthzHome();
    expect(screen.getByText(messages['authz.tabs.permissionsRoles'].defaultMessage)).toBeInTheDocument();
    expect(screen.getByText(messages['authz.tabs.team'].defaultMessage)).toBeInTheDocument();
    expect(screen.getByText(messages['authz.tabs.roleComparison'].defaultMessage)).toBeInTheDocument();
    expect(screen.getAllByRole('tab')).toHaveLength(4); // 3 + tab invisible for more...
  });

  it('shows the roles and permissions matrix in the role comparison tab, with a button per scope type', async () => {
    const user = userEvent.setup();
    renderAuthzHome();
    await user.click(screen.getByRole('tab', { name: messages['authz.tabs.roleComparison'].defaultMessage }));
    expect(await screen.findByRole('columnheader', { name: 'Course Roles' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Courses' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Libraries' })).toBeInTheDocument();
  });

  it.each([
    ['', 'authz.tabs.team'],
    ['#roles-permissions', 'authz.tabs.permissionsRoles'],
    ['#role-comparison', 'authz.tabs.roleComparison'],
  ])('opens the tab the URL hash "%s" names', (hash, messageKey) => {
    window.history.pushState({}, '', `/${hash}`);
    renderAuthzHome();
    expect(screen.getByRole('tab', { name: messages[messageKey].defaultMessage, selected: true })).toBeInTheDocument();
    window.history.pushState({}, '', '/');
  });

  it('renders the roles table in the permissions tab', async () => {
    const user = userEvent.setup();
    renderAuthzHome();
    await user.click(screen.getByText(messages['authz.tabs.permissionsRoles'].defaultMessage));
    // The role comparison tab, mounted but hidden, also names the roles.
    const panel = screen.getByRole('tabpanel');
    expect(await within(panel).findByText('Course Admin')).toBeInTheDocument();
    expect(within(panel).getByText('Library Admin')).toBeInTheDocument();
  });

  it('denies access to the whole page when the user may view neither courses nor libraries', () => {
    mockViewTeamPermissions({ isLoading: false });

    // Neither tab has anything to show, so the page hands off to the error boundary.
    expect(() => renderAuthzHome()).toThrow(CustomErrors.NO_ACCESS);
  });

  it('shows a loader instead of the page while the permission check is in flight', () => {
    mockViewTeamPermissions();

    renderAuthzHome();

    expect(screen.getByRole('status')).toBeInTheDocument();
    expect(screen.getByText('Loading')).toBeInTheDocument();
    // Nothing behind the gate renders yet, so no listing request is fired for a user
    // who may turn out to be denied.
    expect(screen.queryByText(messages['authz.manage.page.title'].defaultMessage)).not.toBeInTheDocument();
    expect(useTeamMembersAssignments).not.toHaveBeenCalled();
  });

  it('renders the page when only library roles may be viewed', () => {
    mockViewTeamPermissions({ isLibraryViewAllowed: true, isLoading: false });

    renderAuthzHome();

    expect(screen.getByText(messages['authz.manage.page.title'].defaultMessage)).toBeInTheDocument();
  });

  it('renders the TeamMembersTable component in the team members tab', () => {
    renderAuthzHome();
    expect(screen.getByText(messages['authz.manage.page.title'].defaultMessage)).toBeInTheDocument();
    // The roles tab stays mounted with its own Role and Actions headers, so look only in the active tab.
    const teamTab = within(screen.getByRole('tabpanel'));
    expect(teamTab.getByText('Username')).toBeInTheDocument();
    expect(teamTab.getByText('Email')).toBeInTheDocument();
    expect(teamTab.getByText('Assigned roles')).toBeInTheDocument();
    // Org, scope and role are filter controls only — they are no longer column headers.
    expect(teamTab.getAllByText('Organization').length).toBe(1);
    expect(teamTab.getAllByText('Scope').length).toBe(1);
    expect(teamTab.getAllByText('Role').length).toBe(1);
    expect(teamTab.getByText('Actions')).toBeInTheDocument();
  });

  it('shows the assign role button', async () => {
    (usePermissions as jest.Mock).mockReturnValue({
      [SCOPE_TYPES.COURSE]: false, [SCOPE_TYPES.LIBRARY]: true, isLoading: false,
    });
    renderAuthzHome();
    const assignRoleButton = () => screen.getByRole('button', {
      name: baseMessages['authz.management.assign.role.title'].defaultMessage,
    });

    expect(assignRoleButton()).toHaveClass('btn-primary');
  });

  it('shows the create custom role button only to the users allowed', async () => {
    mockUseCanManageRoles.mockReturnValue(true);
    renderAuthzHome();
    const createCustomRoleButton = () => screen.queryByRole('button', { name: 'Create Custom Role' });

    expect(createCustomRoleButton()).toBeInTheDocument();
  });

  it('hides the create custom role button from non-staff users', async () => {
    const user = userEvent.setup();
    mockUseCanManageRoles.mockReturnValue(false);
    renderAuthzHome();
    await user.click(screen.getByRole('tab', { name: messages['authz.tabs.permissionsRoles'].defaultMessage }));
    expect(screen.queryByRole('button', { name: 'Create Custom Role' })).not.toBeInTheDocument();
  });
});
