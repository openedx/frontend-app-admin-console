import {
  render, screen, waitFor, act, within,
} from '@testing-library/react';
import { IntlProvider, SiteContext, usePermissions } from '@openedx/frontend-base';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { mockHttpClient, mockAppContext } from '@src/testUtils';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ToastManagerProvider } from '@src/components/ToastManager/ToastManagerContext';
import { useUserAccount } from '@src/data/hooks';
import { useUserAssignedRoles } from '@src/authz-module/data/hooks';
import { mockAuthzCatalog } from '@src/authz-module/catalog/testUtils';
import { MANAGE_TEAM_ACTIONS, SCOPE_TYPES } from '@src/authz-module/constants';
import AuditUserPage from './index';

jest.mock('@openedx/frontend-base', () => ({
  ...jest.requireActual('@openedx/frontend-base'),
  getAuthenticatedHttpClient: jest.fn(),
  configure: jest.fn(),
  usePermissions: jest.fn(),
}));

// The user holds every permission asked for: the "Assign role" button shows and every
// assignment can be deleted.
const allowEverything = (query: Record<string, unknown>) => ({
  isLoading: false,
  ...Object.fromEntries(Object.keys(query).map((key) => [key, true])),
});

// Mock data hooks
jest.mock('@src/data/hooks', () => ({
  ...jest.requireActual('@src/data/hooks'),
  useUserAccount: jest.fn(),
}));

// Mock the useRevokeUserRoles hook
const mockRevokeUserRoles = jest.fn();
const mockIsCourseViewAllowed = jest.fn(() => true);
jest.mock('@src/authz-module/hooks/useViewTeamPermissions', () => ({
  useViewTeamPermissions: () => ({
    isCourseViewAllowed: mockIsCourseViewAllowed(),
    isLibraryViewAllowed: true,
    isLoading: false,
  }),
}));

jest.mock('@src/authz-module/catalog/data/hooks', () => ({
  useAuthzCatalog: jest.fn(),
}));

const mockIsCourseEnabled = jest.fn(() => true);
const mockUseCourseAuthoringFlag = jest.fn();
jest.mock('@src/authz-module/hooks/useCourseAuthoringFlag', () => ({
  useCourseAuthoringFlag: () => mockUseCourseAuthoringFlag(),
}));
const loadedCourseAuthoringFlag = (isCourseEnabled: (scope: string) => boolean) => ({
  isCourseAuthoringEnabled: true,
  isCourseEnabled,
  isOrgAuthoringEnabled: () => true,
  isLoading: false,
});

jest.mock('@src/authz-module/data/hooks', () => ({
  ...jest.requireActual('@src/authz-module/data/hooks'),
  useRevokeUserRoles: () => ({
    mutateAsync: mockRevokeUserRoles,
    isPending: false,
  }),
  useUserAssignedRoles: jest.fn(),
}));

const mockUser = {
  username: 'johndoe',
  email: 'john@example.com',
  profile_image: { has_image: false },
};
const mockAssignments = {
  count: 1,
  results: [
    {
      id: '1',
      role: 'library_admin',
      org: 'Test Org',
      scope: 'lib:test',
      scopeDisplayName: 'Test Library',
      permissionCount: 5,
    },
  ],
  next: null,
  previous: null,
};

const renderWithRouter = (route = '/audit/johndoe') => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });

  // Builds a fresh element tree on each call so `rerender` actually re-renders the page.
  const buildPage = () => (
    <SiteContext.Provider value={mockAppContext}>
      <QueryClientProvider client={queryClient}>
        <IntlProvider locale="en">
          <ToastManagerProvider>
            <MemoryRouter initialEntries={[route]}>
              <Routes>
                <Route path="/audit/:username" element={<AuditUserPage />} />
                <Route path="/admin-console/authz" element={<div>Home Page</div>} />
              </Routes>
            </MemoryRouter>
          </ToastManagerProvider>
        </IntlProvider>
      </QueryClientProvider>
    </SiteContext.Provider>
  );

  const result = render(buildPage());
  return { ...result, rerender: () => result.rerender(buildPage()) };
};

describe('AuditUserPage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockAuthzCatalog();
    (usePermissions as jest.Mock).mockImplementation(allowEverything);
    mockIsCourseViewAllowed.mockReturnValue(true);
    mockIsCourseEnabled.mockReturnValue(true);
    mockUseCourseAuthoringFlag.mockReturnValue(loadedCourseAuthoringFlag(mockIsCourseEnabled));
    // Set up default mock behavior for useRevokeUserRoles
    mockRevokeUserRoles.mockResolvedValue({ errors: [], completed: ['role1'] });
  });

  it('renders user info and table when data is loaded', async () => {
    (useUserAccount as jest.Mock).mockReturnValue({
      data: mockUser,
      isLoading: false,
      isError: false,
      error: null,
    });

    (useUserAssignedRoles as jest.Mock).mockReturnValue({
      data: mockAssignments,
      isLoading: false,
      isError: false,
      error: null,
    });

    renderWithRouter();

    await waitFor(() => {
      expect(screen.getByText('johndoe', { selector: 'li[aria-current="page"]' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /assign role/i })).toBeInTheDocument();
    });

    // Check that the table is rendered (even if empty initially)
    expect(screen.getByRole('table')).toBeInTheDocument();
  });

  it('navigates to home if user is not found', async () => {
    mockHttpClient().mockReturnValue({
      get: jest
        .fn()
        .mockResolvedValueOnce({ data: null })
        .mockResolvedValueOnce({ data: mockAssignments }),
    });

    renderWithRouter();

    await waitFor(() => {
      expect(screen.getByText('Roles and Permissions Management')).toBeInTheDocument();
    });
  });

  it('opens the assign role wizard for the audited user, keeping the page behind it', async () => {
    mockHttpClient().mockReturnValue({
      get: jest
        .fn()
        .mockResolvedValueOnce({ data: mockUser })
        .mockResolvedValueOnce({ data: mockAssignments }),
    });

    renderWithRouter();

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /assign role/i })).toBeInTheDocument();
    });

    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: /assign role/i }));

    expect(await screen.findByRole('dialog', { name: 'Assign Role' })).toBeInTheDocument();
    expect(screen.getByLabelText(/Add users by username or email/i)).toHaveValue('johndoe');
    // The page is still mounted behind the dialog, which is what replaces the old
    // navigate-away-and-come-back round trip. Role queries cannot see it, because the
    // modal correctly hides the rest of the document from assistive technology.
    expect(screen.getByText('john@example.com')).toBeInTheDocument();
  });

  it('renders empty state when user has no assignments', async () => {
    (useUserAccount as jest.Mock).mockReturnValue({
      data: mockUser,
      isLoading: false,
      isError: false,
      error: null,
    });

    (useUserAssignedRoles as jest.Mock).mockReturnValue({
      data: {
        count: 0, results: [], next: null, previous: null,
      },
      isLoading: false,
      isError: false,
      error: null,
    });

    renderWithRouter();

    await waitFor(() => {
      expect(screen.getByText('johndoe', { selector: 'li[aria-current="page"]' })).toBeInTheDocument();
      expect(screen.queryByText('5 granted')).not.toBeInTheDocument();
      expect(screen.getByRole('table')).toBeInTheDocument();
    });
  });

  it('orders the columns like the team members role breakdown', async () => {
    mockHttpClient().mockReturnValue({
      get: jest
        .fn()
        .mockResolvedValueOnce({ data: mockUser })
        .mockResolvedValueOnce({ data: mockAssignments }),
    });

    renderWithRouter();

    await waitFor(() => {
      const headerLabels = screen.getAllByRole('columnheader')
        .map(header => header.textContent?.trim())
        .filter(Boolean);
      expect(headerLabels).toEqual(['Role', 'Scope', 'Organization', 'Permissions', 'Actions']);
    });
  });

  it('names each scope by its display name', async () => {
    (useUserAccount as jest.Mock).mockReturnValue({
      data: mockUser,
      isLoading: false,
      isError: false,
      error: null,
    });
    (useUserAssignedRoles as jest.Mock).mockReturnValue({
      data: mockAssignments,
      isLoading: false,
    });

    renderWithRouter();

    await waitFor(() => {
      expect(screen.getByText('Test Library')).toBeInTheDocument();
    });
    expect(screen.queryByText('lib:test')).not.toBeInTheDocument();
  });

  it('lists only the catalog library roles to a user who can only view library teams', async () => {
    mockIsCourseViewAllowed.mockReturnValue(false);
    (useUserAccount as jest.Mock).mockReturnValue({ data: mockUser, isLoading: false, error: null });
    (useUserAssignedRoles as jest.Mock).mockReturnValue({ data: mockAssignments, isLoading: false, error: null });

    renderWithRouter();

    await waitFor(() => expect(useUserAssignedRoles).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ roles: 'library_admin,library_author,library_contributor,library_user' }),
      true,
    ));
  });

  it('waits for the catalog library roles before listing the roles of a user who can only view library teams', () => {
    mockIsCourseViewAllowed.mockReturnValue(false);
    mockAuthzCatalog({ isLoading: true });
    (useUserAccount as jest.Mock).mockReturnValue({ data: mockUser, isLoading: false, error: null });
    (useUserAssignedRoles as jest.Mock).mockReturnValue({ data: mockAssignments, isLoading: false, error: null });

    renderWithRouter();

    expect(useUserAssignedRoles).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ roles: null }), false);
    expect(useUserAssignedRoles).not.toHaveBeenCalledWith(expect.anything(), expect.anything(), true);
  });

  it('expands row to show UserPermissions component when view all permissions is clicked', async () => {
    (useUserAccount as jest.Mock).mockReturnValue({
      data: mockUser,
      isLoading: false,
      error: null,
    });

    (useUserAssignedRoles as jest.Mock).mockReturnValue({
      data: mockAssignments,
      isLoading: false,
      error: null,
    });

    renderWithRouter();
    const user = userEvent.setup();

    await waitFor(() => {
      expect(screen.getByText('Library Admin')).toBeInTheDocument();
    });
    // Find and click the permissions count, which toggles the breakdown
    const viewAllPermissionsLink = screen.getByRole('button', { name: /5 granted/i });
    expect(viewAllPermissionsLink).toBeInTheDocument();
    await user.click(viewAllPermissionsLink);
    // Verify that the UserPermissions component is rendered (it should show detailed permissions)
    await waitFor(() => {
      // The UserPermissions component should be rendered in the expanded row
      expect(viewAllPermissionsLink).toBeInTheDocument();
    });
  });

  it('renders the pagination controls when assignments are present', async () => {
    (useUserAccount as jest.Mock).mockReturnValue({
      data: mockUser,
      isLoading: false,
      error: null,
    });

    (useUserAssignedRoles as jest.Mock).mockReturnValue({
      data: mockAssignments,
      isLoading: false,
      error: null,
    });

    renderWithRouter();

    // Wait for user data first
    await waitFor(() => {
      expect(screen.getByText('johndoe', { selector: 'li[aria-current="page"]' })).toBeInTheDocument();
    });

    // Then check for assignment data and pagination
    await waitFor(() => {
      // Look for pagination controls
      expect(screen.getByRole('navigation', { name: /table pagination/i })).toBeInTheDocument();
      expect(screen.getByText('Showing 1 role of 1.')).toBeInTheDocument();
    });
  });

  it('renders the breadcrumb navigation with home link', async () => {
    mockHttpClient().mockReturnValue({
      get: jest
        .fn()
        .mockResolvedValueOnce({ data: mockUser })
        .mockResolvedValueOnce({ data: mockAssignments }),
    });

    renderWithRouter();

    await waitFor(() => {
      expect(screen.getByRole('link', { name: /roles and permissions management/i })).toBeInTheDocument();
      expect(screen.getByText(mockUser.username, { selector: 'li[aria-current="page"]' })).toBeInTheDocument();
    });
  });

  it('opens and closes the ConfirmDeletionModal when delete is clicked and cancel is pressed', async () => {
    mockHttpClient().mockReturnValue({
      get: jest
        .fn()
        .mockResolvedValueOnce({ data: mockUser })
        .mockResolvedValueOnce({ data: mockAssignments }),
    });

    renderWithRouter();

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /delete role action/i })).toBeInTheDocument();
    });

    const user = userEvent.setup();
    const deleteButton = screen.getByRole('button', { name: /delete role action/i });
    await user.click(deleteButton);

    await waitFor(() => {
      expect(screen.getByRole('dialog')).toBeInTheDocument();
      expect(screen.getByText(/remove role\?/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /cancel/i })).toBeInTheDocument();
    });

    const cancelButton = screen.getByRole('button', { name: /cancel/i });
    await user.click(cancelButton);

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });

  it('calls onSave when confirming deletion in ConfirmDeletionModal', async () => {
    mockHttpClient().mockReturnValue({
      get: jest
        .fn()
        .mockResolvedValueOnce({ data: mockUser })
        .mockResolvedValueOnce({ data: mockAssignments }),
    });

    renderWithRouter();

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /delete role action/i })).toBeInTheDocument();
    });

    const user = userEvent.setup();
    const deleteButton = screen.getByRole('button', { name: /delete role action/i });
    await user.click(deleteButton);

    await waitFor(() => {
      expect(screen.getByRole('dialog')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /remove/i })).toBeInTheDocument();
    });

    const removeButton = screen.getByRole('button', { name: /remove/i });

    await act(async () => {
      await user.click(removeButton);
    });

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    await waitFor(() => {
      expect(screen.getByText(/role has been successfully removed/i)).toBeInTheDocument();
    });
  });

  it('shows an error inside the modal when role revocation succeeds but returns errors', async () => {
    mockRevokeUserRoles.mockResolvedValue({
      errors: ['Failed to revoke user role'],
      completed: [],
    });

    mockHttpClient().mockReturnValue({
      get: jest
        .fn()
        .mockResolvedValueOnce({ data: mockUser })
        .mockResolvedValueOnce({ data: mockAssignments }),
    });

    renderWithRouter();

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /delete role action/i })).toBeInTheDocument();
    });

    const user = userEvent.setup();
    const deleteButton = screen.getByRole('button', { name: /delete role action/i });
    await user.click(deleteButton);

    await waitFor(() => {
      expect(screen.getByRole('dialog')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /remove/i })).toBeInTheDocument();
    });

    const removeButton = screen.getByRole('button', { name: /remove/i });

    await act(async () => {
      await user.click(removeButton);
    });

    const alert = await within(screen.getByRole('dialog')).findByRole('alert');
    expect(alert).toHaveTextContent(/something went wrong/i);
    expect(screen.queryByText(/role has been successfully removed/i)).not.toBeInTheDocument();
  });

  it('shows an error inside the modal, which stays open, when role revocation fails', async () => {
    mockRevokeUserRoles.mockRejectedValue(new Error('Network error'));

    mockHttpClient().mockReturnValue({
      get: jest
        .fn()
        .mockResolvedValueOnce({ data: mockUser })
        .mockResolvedValueOnce({ data: mockAssignments }),
    });

    renderWithRouter();

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /delete role action/i })).toBeInTheDocument();
    });

    const user = userEvent.setup();
    const deleteButton = screen.getByRole('button', { name: /delete role action/i });
    await user.click(deleteButton);

    await waitFor(() => {
      expect(screen.getByRole('dialog')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /remove/i })).toBeInTheDocument();
    });

    const removeButton = screen.getByRole('button', { name: /remove/i });

    await act(async () => {
      await user.click(removeButton);
    });

    const alert = await within(screen.getByRole('dialog')).findByRole('alert');
    expect(alert).toHaveTextContent(/something went wrong on our end/i);
    expect(alert).toHaveTextContent(/try again later/i);
    expect(screen.queryByRole('button', { name: /retry/i })).not.toBeInTheDocument();
  });

  it('shows the extra warning when rolesCount is 1', async () => {
    mockHttpClient().mockReturnValue({
      get: jest
        .fn()
        .mockResolvedValueOnce({ data: mockUser })
        .mockResolvedValueOnce({
          data: {
            count: 1,
            results: [
              {
                id: '1',
                role: 'library_admin',
                org: 'Test Org',
                scope: 'lib:test',
                scopeDisplayName: 'Test Library',
                permissionCount: 5,
              },
            ],
            next: null,
            previous: null,
          },
        }),
    });

    renderWithRouter();

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /delete role action/i })).toBeInTheDocument();
    });

    const user = userEvent.setup();
    const deleteButton = screen.getByRole('button', { name: /delete role action/i });
    await user.click(deleteButton);

    await waitFor(() => {
      expect(screen.getByText(/this is the user's only role/i)).toBeInTheDocument();
    });
  });

  it.each([
    ['lib:test', 'Test Library', /from the user “johndoe” in the scope Test Library\?/],
    ['lib:test', '', /from the user “johndoe” in the scope lib:test\?/],
    ['lib:TestOrg:*', '', /from the user “johndoe” for all libraries in the organization TestOrg\?/],
    ['course-v1:*', '', /from the user “johndoe” for all courses on the platform\?/],
  ])('asks about removing the role in %s (display name "%s")', async (scope, scopeDisplayName, question) => {
    (useUserAccount as jest.Mock).mockReturnValue({
      data: mockUser, isLoading: false, isError: false, error: null,
    });
    (useUserAssignedRoles as jest.Mock).mockReturnValue({
      data: {
        ...mockAssignments,
        count: 2,
        results: [{
          ...mockAssignments.results[0], scope, scopeDisplayName, org: scope === 'course-v1:*' ? '*' : 'TestOrg',
        }],
      },
      isLoading: false,
      isError: false,
      error: null,
    });

    renderWithRouter();
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: /delete role action/i }));

    const dialog = screen.getByRole('dialog', { name: 'Remove role?' });
    expect(dialog).toHaveTextContent(question);
    expect(dialog).not.toHaveTextContent(/this is the user's only role/i);
  });

  it('handles undefined data from useUserAssignedRoles with default destructuring', async () => {
    (useUserAccount as jest.Mock).mockReturnValue({
      data: mockUser,
      isLoading: false,
      isError: false,
      error: null,
    });

    (useUserAssignedRoles as jest.Mock).mockReturnValue({
      data: undefined, // This triggers the default destructuring assignment
      isLoading: false,
      isError: false,
      error: null,
    });

    renderWithRouter();

    await waitFor(() => {
      expect(screen.getByText('johndoe', { selector: 'li[aria-current="page"]' })).toBeInTheDocument();
      expect(screen.getByRole('table')).toBeInTheDocument();
    });
  });

  it('navigates to home when user not found and isErrorUser is false', async () => {
    (useUserAccount as jest.Mock).mockReturnValue({
      data: null,
      isLoading: false,
      isError: false,
      error: null,
    });

    (useUserAssignedRoles as jest.Mock).mockReturnValue({
      data: mockAssignments,
      isLoading: false,
      isError: false,
      error: null,
    });

    renderWithRouter();

    await waitFor(() => {
      expect(screen.getByText('Home Page')).toBeInTheDocument();
    });
  });

  it('navigates to home when user not found and error is 404', async () => {
    (useUserAccount as jest.Mock).mockReturnValue({
      data: null,
      isLoading: false,
      isError: true,
      error: {
        customAttributes: {
          httpErrorStatus: 404,
        },
      },
    });

    (useUserAssignedRoles as jest.Mock).mockReturnValue({
      data: mockAssignments,
      isLoading: false,
      isError: false,
      error: null,
    });

    renderWithRouter();

    await waitFor(() => {
      expect(screen.getByText('Home Page')).toBeInTheDocument();
    });
  });

  describe('course authoring flag', () => {
    const courseScope = 'course-v1:TestOrg+C101+2026';
    const mockCourseAssignments = {
      count: 1,
      results: [
        {
          id: '1',
          role: 'course_staff',
          org: 'Test Org',
          scope: courseScope,
          scopeDisplayName: 'Introduction to Testing',
          permissionCount: 5,
        },
      ],
      next: null,
      previous: null,
    };

    beforeEach(() => {
      (useUserAccount as jest.Mock).mockReturnValue({
        data: mockUser,
        isLoading: false,
        isError: false,
        error: null,
      });
      (useUserAssignedRoles as jest.Mock).mockReturnValue({
        data: mockCourseAssignments,
        isLoading: false,
      });
    });

    it('disables the delete action for a course assignment when authoring is disabled for the course', async () => {
      mockIsCourseEnabled.mockReturnValue(false);

      renderWithRouter();

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /delete role action/i })).toBeDisabled();
      });
      expect(mockIsCourseEnabled).toHaveBeenCalledWith(courseScope);
    });

    it('keeps the delete action enabled for a course assignment when authoring is enabled for the course', async () => {
      renderWithRouter();

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /delete role action/i })).toBeEnabled();
      });
    });

    it('disables the delete action when the user cannot manage the assignment scope', async () => {
      (usePermissions as jest.Mock).mockImplementation((query: Record<string, unknown>) => ({
        ...allowEverything(query),
        [courseScope]: false,
      }));

      renderWithRouter();

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /delete role action/i })).toBeDisabled();
      });
      // The mock ignores the query values, so pin that the course is checked for managing its team.
      expect(usePermissions).toHaveBeenCalledWith(expect.objectContaining({
        [courseScope]: { action: MANAGE_TEAM_ACTIONS[SCOPE_TYPES.COURSE], scope: courseScope },
      }), true);
    });

    it('keeps the delete action disabled while the manage permission is being checked', async () => {
      (usePermissions as jest.Mock).mockImplementation((query: Record<string, unknown>) => (
        courseScope in query ? { isLoading: true } : allowEverything(query)
      ));

      renderWithRouter();

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /delete role action/i })).toBeDisabled();
      });
    });

    it('enables the delete action for a course assignment once the authoring flag finishes loading', async () => {
      mockUseCourseAuthoringFlag.mockReturnValue({
        isCourseAuthoringEnabled: false,
        isCourseEnabled: () => false,
        isOrgAuthoringEnabled: () => false,
        isLoading: true,
      });

      const { rerender } = renderWithRouter();

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /delete role action/i })).toBeDisabled();
      });

      mockUseCourseAuthoringFlag.mockReturnValue(
        loadedCourseAuthoringFlag((scope) => scope === courseScope),
      );
      rerender();

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /delete role action/i })).toBeEnabled();
      });
    });
  });
});
