import { screen, waitFor, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWrapper } from '@src/testUtils';
import { ToastManagerProvider } from '@src/components/ToastManager/ToastManagerContext';
import { getAuthenticatedUser } from '@openedx/frontend-base';
import { SCOPE_TYPES } from '@src/authz-module/constants';
import DefineApplicationScopeStep from './DefineApplicationScopeStep';
import { useScopes, useOrgs } from '@src/authz-module/data/hooks';
import useScopePermissions from '@src/authz-module/role-assignation-wizard/hooks/useScopePermissions';

jest.mock('@src/authz-module/hooks/useViewTeamPermissions', () => ({
  useViewTeamPermissions: () => ({
    isCourseViewAllowed: true,
    isLibraryViewAllowed: true,
    isLoading: false,
  }),
}));

jest.mock('@src/authz-module/hooks/useCourseAuthoringFlag', () => ({
  useCourseAuthoringFlag: () => ({
    isCourseAuthoringEnabled: true,
    isCourseEnabled: () => true,
    isOrgAuthoringEnabled: () => true,
    isLoading: false,
  }),
}));

jest.mock('../../data/hooks', () => ({
  useScopes: jest.fn(),
  useOrgs: jest.fn(),
}));

jest.mock('../hooks/useScopePermissions');

jest.mock('@openedx/frontend-base', () => ({
  ...jest.requireActual('@openedx/frontend-base'),
  getAuthenticatedUser: jest.fn(),
}));

// IntersectionObserver is used for infinite scroll
const mockObserve = jest.fn();
const mockDisconnect = jest.fn();
beforeAll(() => {
  window.IntersectionObserver = jest.fn().mockImplementation(() => ({
    observe: mockObserve,
    disconnect: mockDisconnect,
    unobserve: jest.fn(),
  }));
});

const makeScopesHook = (overrides = {}) => ({
  data: {
    pages: [{
      results: [], count: 0, next: null, previous: null,
    }],
  },
  fetchNextPage: jest.fn(),
  hasNextPage: false,
  isFetchingNextPage: false,
  isLoading: false,
  isError: false,
  ...overrides,
});

const defaultOrgs = [
  {
    id: 1, name: 'Organization One', shortName: 'org1', description: '', logo: null, active: true,
  },
  {
    id: 2, name: 'Organization Two', shortName: 'org2', description: '', logo: null, active: true,
  },
];

const defaultProps = {
  scopeType: SCOPE_TYPES.LIBRARY,
  selectedScopes: new Set<string>(),
  onScopeToggle: jest.fn(),
};

const renderComponent = (props = {}) => renderWrapper(
  <ToastManagerProvider>
    <DefineApplicationScopeStep {...defaultProps} {...props} />
  </ToastManagerProvider>,
);

describe('DefineApplicationScopeStep', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockObserve.mockClear();
    mockDisconnect.mockClear();
    (useScopes as jest.Mock).mockReturnValue(makeScopesHook());
    (useOrgs as jest.Mock).mockReturnValue({ data: { results: defaultOrgs } });
    (getAuthenticatedUser as jest.Mock).mockReturnValue({ administrator: true });
    (useScopePermissions as jest.Mock).mockReturnValue({
      hasPlatformPermission: false,
      orgHasPermission: { org1: true, org2: true },
    });
  });

  describe('Title and layout', () => {
    it('renders the step title "Where It Applies"', () => {
      renderComponent();
      expect(screen.getByRole('heading', { level: 3 })).toHaveTextContent('Where It Applies');
    });

    it('renders the search input', () => {
      renderComponent();
      expect(screen.getByPlaceholderText('Search')).toBeInTheDocument();
    });

    it('renders count display', () => {
      renderComponent();
      expect(screen.getByText(/Showing 0 of 0/)).toBeInTheDocument();
    });
  });

  describe('Context type filter badge', () => {
    it('shows "Libraries" badge for a library role', () => {
      renderComponent({ scopeType: SCOPE_TYPES.LIBRARY });
      expect(screen.getByText('Filter applied:')).toBeInTheDocument();
      expect(screen.getByText('Libraries')).toBeInTheDocument();
    });

    it('shows "Courses" badge for a course role', () => {
      renderComponent({ scopeType: SCOPE_TYPES.COURSE });
      expect(screen.getByText('Courses')).toBeInTheDocument();
    });

    it('does not show filter badge when no role is selected', () => {
      renderComponent({ scopeType: null });
      expect(screen.queryByText('Filter applied:')).not.toBeInTheDocument();
    });
  });

  describe('Loading state', () => {
    it('shows loading spinner when isLoading is true', () => {
      (useScopes as jest.Mock).mockReturnValue(makeScopesHook({ isLoading: true }));
      renderComponent();
      expect(screen.getByText('Loading scopes...')).toBeInTheDocument();
    });

    it('shows loading-more spinner when isFetchingNextPage is true', () => {
      (useScopes as jest.Mock).mockReturnValue(
        makeScopesHook({ isFetchingNextPage: true }),
      );
      renderComponent();
      expect(screen.getByText('Loading more...')).toBeInTheDocument();
    });
  });

  describe('Empty state', () => {
    it('shows "No scopes found.", without an error alert, when there are no results and no organizations', () => {
      (useOrgs as jest.Mock).mockReturnValue({ data: { results: [] } });
      (useScopePermissions as jest.Mock).mockReturnValue({
        hasPlatformPermission: false,
        orgHasPermission: {},
      });
      renderComponent();
      expect(screen.getByText('No scopes found.')).toBeInTheDocument();
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });
  });

  describe('Scope list rendering', () => {
    const makeScope = (externalKey: string, displayName: string, orgSlug: string) => ({
      externalKey,
      displayName,
      org: orgSlug ? { id: 1, name: orgSlug, shortName: orgSlug } : null,
    });

    it('does not render platform aggregate (disabled pending backend support)', () => {
      (useScopes as jest.Mock).mockReturnValue(makeScopesHook());
      renderComponent({ scopeType: SCOPE_TYPES.LIBRARY });
      expect(screen.queryByText('All libraries on the platform')).not.toBeInTheDocument();
    });

    it('renders scopes grouped by org in OrgSection', () => {
      (useScopes as jest.Mock).mockReturnValue(
        makeScopesHook({
          data: {
            pages: [{
              results: [makeScope('lib:org1/lib1', 'Library One', 'org1')],
              count: 1,
              next: null,
              previous: null,
            }],
          },
        }),
      );
      renderComponent();
      expect(screen.getByText('Org: Organization One')).toBeInTheDocument();
      expect(screen.getByLabelText('Library One')).toBeInTheDocument();
    });

    it('checkbox is checked when scope is in selectedScopes', () => {
      (useScopes as jest.Mock).mockReturnValue(
        makeScopesHook({
          data: {
            pages: [{
              results: [makeScope('lib:org1/lib1', 'Library One', 'org1')],
              count: 1,
              next: null,
              previous: null,
            }],
          },
        }),
      );
      renderComponent({ selectedScopes: new Set(['lib:org1/lib1']) });
      expect(screen.getByLabelText('Library One')).toBeChecked();
    });

    it('checkbox is unchecked when scope is not in selectedScopes', () => {
      (useScopes as jest.Mock).mockReturnValue(
        makeScopesHook({
          data: {
            pages: [{
              results: [makeScope('lib:org1/lib1', 'Library One', 'org1')],
              count: 1,
              next: null,
              previous: null,
            }],
          },
        }),
      );
      renderComponent({ selectedScopes: new Set() });
      expect(screen.getByLabelText('Library One')).not.toBeChecked();
    });

    it('calls onScopeToggle with scope id when checkbox is clicked', async () => {
      const onScopeToggle = jest.fn();
      (useScopes as jest.Mock).mockReturnValue(
        makeScopesHook({
          data: {
            pages: [{
              results: [makeScope('lib:org1/lib1', 'Library One', 'org1')],
              count: 1,
              next: null,
              previous: null,
            }],
          },
        }),
      );
      renderComponent({ onScopeToggle });
      const checkbox = screen.getByLabelText('Library One');
      await userEvent.click(checkbox);
      expect(onScopeToggle).toHaveBeenCalledWith('lib:org1/lib1');
    });

    it('shows scope description when present', () => {
      (useScopes as jest.Mock).mockReturnValue(
        makeScopesHook({
          data: {
            pages: [{
              results: [{ ...makeScope('lib:org1/lib1', 'Library One', 'org1'), description: 'A test description' }],
              count: 1,
              next: null,
              previous: null,
            }],
          },
        }),
      );
      renderComponent();
      expect(screen.getByText('A test description')).toBeInTheDocument();
    });

    it('shows correct count "Showing X of Y"', () => {
      (useScopes as jest.Mock).mockReturnValue(
        makeScopesHook({
          data: {
            pages: [{
              results: [makeScope('lib:org1/lib1', 'Library One', 'org1')],
              count: 5,
              next: null,
              previous: null,
            }],
          },
        }),
      );
      renderComponent();
      expect(screen.getByText('Showing 1 of 5.')).toBeInTheDocument();
    });
  });

  describe('Aggregate scope items', () => {
    const makeScope = (externalKey: string, displayName: string, orgSlug: string) => ({
      externalKey, displayName, org: orgSlug ? { id: 1, name: orgSlug, shortName: orgSlug } : null,
    });

    it('shows org aggregate option when org is in managedOrgs and scopeType is set', () => {
      (useScopes as jest.Mock).mockReturnValue(
        makeScopesHook({
          data: {
            pages: [{
              results: [makeScope('lib:org1/lib1', 'Library One', 'org1')],
              count: 1,
              next: null,
              previous: null,
            }],
          },
        }),
      );
      // org1 and org2 are both in managedOrgs — org2 has no scopes but still
      // shows an aggregate option.
      renderComponent({ scopeType: SCOPE_TYPES.LIBRARY });
      expect(screen.getAllByText('All libraries in this organization')).toHaveLength(2);
    });

    it('renders OrgSection with only the aggregate option for an org with zero scopes', () => {
      // API returns no scopes at all — both orgs come purely from useOrgs
      (useScopes as jest.Mock).mockReturnValue(makeScopesHook());
      renderComponent({ scopeType: SCOPE_TYPES.LIBRARY });

      // Both org sections render even though neither has individual scopes
      expect(screen.getByText('Org: Organization One')).toBeInTheDocument();
      expect(screen.getByText('Org: Organization Two')).toBeInTheDocument();

      // Each shows its aggregate checkbox
      expect(screen.getAllByText('All libraries in this organization')).toHaveLength(2);

      // No individual scope checkboxes exist (only the two aggregate ones)
      const checkboxes = screen.getAllByRole('checkbox');
      expect(checkboxes).toHaveLength(2);
    });

    // Org aggregate is always shown when scopeType is set - backend filters orgs by permissions
    it('shows org aggregate even when some orgs are not in managedOrgs', () => {
      (useScopes as jest.Mock).mockReturnValue(
        makeScopesHook({
          data: {
            pages: [{
              results: [makeScope('lib:org3/lib1', 'Library One', 'org3')],
              count: 1,
              next: null,
              previous: null,
            }],
          },
        }),
      );
      (useScopePermissions as jest.Mock).mockReturnValue({
        hasPlatformPermission: false,
        orgHasPermission: { org3: true },
      });
      renderComponent({ scopeType: SCOPE_TYPES.LIBRARY });
      expect(screen.getByText('All libraries in this organization')).toBeInTheDocument();
    });

    it('does not show platform aggregate (disabled pending backend support)', () => {
      (useScopes as jest.Mock).mockReturnValue(makeScopesHook());
      renderComponent({ scopeType: SCOPE_TYPES.LIBRARY });
      expect(screen.queryByText('All libraries on the platform')).not.toBeInTheDocument();
    });

    it('does not show platform aggregate when no role is selected', () => {
      renderComponent({ scopeType: null });
      expect(screen.queryByText('All libraries on the platform')).not.toBeInTheDocument();
    });

    it('does not show "All courses on the platform" (disabled pending backend support)', () => {
      renderComponent({ scopeType: SCOPE_TYPES.COURSE });
      expect(screen.queryByText('All courses on the platform')).not.toBeInTheDocument();
    });
  });

  describe('Organization dropdown', () => {
    it('renders organization dropdown button', () => {
      renderComponent();
      expect(screen.getByText('Organization')).toBeInTheDocument();
    });

    it('shows all organizations in dropdown', async () => {
      renderComponent();
      const toggle = screen.getByText('Organization');
      await userEvent.click(toggle);
      await waitFor(() => {
        expect(screen.getByText('Organization One')).toBeInTheDocument();
        expect(screen.getByText('Organization Two')).toBeInTheDocument();
      });
    });

    it('updates org filter when organization is selected', async () => {
      renderComponent();
      const toggle = screen.getByText('Organization');
      await userEvent.click(toggle);
      await waitFor(() => screen.getByText('Organization One'));
      await userEvent.click(screen.getByText('Organization One'));
      expect(useScopes).toHaveBeenLastCalledWith(expect.objectContaining({ orgs: ['org1'] }));
    });

    it('clears org filter when selected organization is deselected', async () => {
      renderComponent();
      const toggle = screen.getByText('Organization');
      await userEvent.click(toggle);
      await waitFor(() => screen.getByText('Organization One'));
      await userEvent.click(screen.getByText('Organization One'));
      await userEvent.click(screen.getByText('Organization One'));
      expect(useScopes).toHaveBeenLastCalledWith(expect.objectContaining({ orgs: undefined }));
    });
  });

  describe('Search input', () => {
    it('updates search state when typing', () => {
      renderComponent();
      const searchInput = screen.getByPlaceholderText('Search');
      fireEvent.change(searchInput, { target: { value: 'mylib' } });
      expect(searchInput).toHaveValue('mylib');
    });
  });

  describe('OrgSection collapse/expand', () => {
    const makeScope = (externalKey: string, displayName: string, orgSlug: string) => ({
      externalKey, displayName, org: orgSlug ? { id: 1, name: orgSlug, shortName: orgSlug } : null,
    });

    it('starts expanded and collapses when header clicked', async () => {
      (useScopes as jest.Mock).mockReturnValue(
        makeScopesHook({
          data: {
            pages: [{
              results: [makeScope('lib:org1/lib1', 'Library One', 'org1')],
              count: 1,
              next: null,
              previous: null,
            }],
          },
        }),
      );
      renderComponent();

      // Initially visible
      expect(screen.getByLabelText('Library One')).toBeInTheDocument();

      // Click the org header button to collapse
      const orgHeader = screen.getByText('Org: Organization One').closest('button')!;
      await userEvent.click(orgHeader);

      // Now the scope should be hidden
      expect(screen.queryByLabelText('Library One')).not.toBeInTheDocument();
    });

    it('expands again after second click', async () => {
      (useScopes as jest.Mock).mockReturnValue(
        makeScopesHook({
          data: {
            pages: [{
              results: [makeScope('lib:org1/lib1', 'Library One', 'org1')],
              count: 1,
              next: null,
              previous: null,
            }],
          },
        }),
      );
      renderComponent();

      const orgHeader = screen.getByText('Org: Organization One').closest('button')!;
      await userEvent.click(orgHeader);
      await userEvent.click(orgHeader);

      expect(screen.getByLabelText('Library One')).toBeInTheDocument();
    });
  });

  describe('Failed scope list request', () => {
    const serviceUnavailable = { customAttributes: { httpErrorStatus: 503 } };

    it('shows only the server error alert, without the list, and reloads it on retry when the list fails to load', async () => {
      const refetch = jest.fn();
      (useScopes as jest.Mock).mockReturnValue(makeScopesHook({
        data: undefined, isError: true, error: serviceUnavailable, refetch,
      }));
      renderComponent();

      expect(screen.getByRole('alert')).toHaveTextContent('The service is temporarily unavailable.');
      expect(screen.queryByText('Org: Organization One')).not.toBeInTheDocument();
      expect(screen.queryAllByRole('checkbox')).toHaveLength(0);
      expect(screen.queryByText('No scopes found.')).not.toBeInTheDocument();
      await userEvent.setup().click(screen.getByRole('button', { name: 'Retry' }));

      expect(refetch).toHaveBeenCalledTimes(1);
    });

    it('keeps the loaded scopes and retries only the next page when loading more fails', async () => {
      const refetch = jest.fn();
      const fetchNextPage = jest.fn();
      (useScopes as jest.Mock).mockReturnValue(makeScopesHook({
        data: {
          pages: [{
            results: [{ externalKey: 'lib:org1/lib1', displayName: 'Library One', org: { id: 1, name: 'org1', shortName: 'org1' } }],
            count: 2,
            next: 'http://localhost/api/scopes/?page=2',
            previous: null,
          }],
        },
        hasNextPage: true,
        isError: true,
        isFetchNextPageError: true,
        error: serviceUnavailable,
        refetch,
        fetchNextPage,
      }));
      renderComponent();

      expect(screen.getByLabelText('Library One')).toBeInTheDocument();
      expect(screen.getByRole('alert')).toHaveTextContent('The service is temporarily unavailable.');
      await userEvent.setup().click(screen.getByRole('button', { name: 'Retry' }));

      expect(fetchNextPage).toHaveBeenCalledTimes(1);
      expect(refetch).not.toHaveBeenCalled();
    });

    it('hides the alert once a retry loads the list', async () => {
      const refetch = jest.fn(() => {
        (useScopes as jest.Mock).mockReturnValue(makeScopesHook());
      });
      (useScopes as jest.Mock).mockReturnValue(makeScopesHook({
        data: undefined, isError: true, error: serviceUnavailable, refetch,
      }));
      const { rerender } = renderComponent();

      await userEvent.setup().click(screen.getByRole('button', { name: 'Retry' }));
      rerender(
        <ToastManagerProvider>
          <DefineApplicationScopeStep {...defaultProps} />
        </ToastManagerProvider>,
      );

      expect(screen.queryByRole('button', { name: 'Retry' })).not.toBeInTheDocument();
      expect(screen.queryByText('The service is temporarily unavailable.')).not.toBeInTheDocument();
    });

    it('shows the default error message when the failure has no known status', () => {
      (useScopes as jest.Mock).mockReturnValue(makeScopesHook({
        data: undefined, isError: true, error: new Error('Network error'), refetch: jest.fn(),
      }));
      renderComponent();

      expect(screen.getByRole('alert')).toHaveTextContent('Something went wrong on our end.');
    });
  });

  describe('Failed permission check', () => {
    const serverError = { customAttributes: { httpErrorStatus: 500 } };
    const library = { externalKey: 'lib:org1:lib1', displayName: 'Library One', org: { id: 1, name: 'org1', shortName: 'org1' } };

    it('shows the server error alert and keeps the scopes selectable', async () => {
      const retry = jest.fn();
      (useScopes as jest.Mock).mockReturnValue(makeScopesHook({
        data: { pages: [{ results: [library], count: 1, next: null, previous: null }] },
      }));
      (useScopePermissions as jest.Mock).mockReturnValue({
        hasPlatformPermission: false, orgHasPermission: {}, isLoading: false, isError: true, error: serverError, retry,
      });
      renderComponent();

      expect(screen.getByRole('alert')).toHaveTextContent("We're experiencing technical difficulties.");
      expect(screen.getByLabelText('Library One')).toBeInTheDocument();
      expect(screen.queryByText(/All libraries/)).not.toBeInTheDocument();
      await userEvent.setup().click(screen.getByRole('button', { name: 'Retry' }));

      expect(retry).toHaveBeenCalledTimes(1);
    });

    it('shows only the scope list alert when the list failed too', () => {
      (useScopes as jest.Mock).mockReturnValue(makeScopesHook({
        data: undefined, isError: true, error: serverError, refetch: jest.fn(),
      }));
      (useScopePermissions as jest.Mock).mockReturnValue({
        hasPlatformPermission: false, orgHasPermission: {}, isLoading: false, isError: true, error: serverError, retry: jest.fn(),
      });
      renderComponent();

      expect(screen.getAllByRole('alert')).toHaveLength(1);
    });
  });

  describe('Reported assignment failures', () => {
    const errors = ['alice already has this role in lib:org1/lib1'];

    it('renders nothing when the last save reported no failures', () => {
      renderComponent();
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });

    it('tallies what succeeded against what failed when part of the save landed', () => {
      renderComponent({ assignmentFailure: { errors, completedCount: 1 } });
      const alert = screen.getByRole('alert');

      expect(alert).toHaveTextContent('Some assignments could not be completed');
      expect(alert).toHaveTextContent('1 assignment succeeded and 1 failed. See details below:');
      expect(alert).toHaveTextContent(errors[0]);
      // The severity is the only thing separating "partly done" from "nothing done".
      expect(alert).toHaveClass('alert-warning');
    });

    it('pluralizes both sides of the tally', () => {
      renderComponent({
        assignmentFailure: {
          errors: ['alice already has this role in lib:org1/lib1', 'User "ghost" was not found'],
          completedCount: 3,
        },
      });
      expect(screen.getByRole('alert')).toHaveTextContent('3 assignments succeeded and 2 failed.');
    });

    it('says nothing was assigned when the whole save failed', () => {
      renderComponent({ assignmentFailure: { errors, completedCount: 0 } });
      const alert = screen.getByRole('alert');

      expect(alert).toHaveTextContent('The role could not be assigned');
      expect(alert).not.toHaveTextContent('Some assignments could not be completed');
      // No tally: with nothing assigned, the list below is all there is to report.
      expect(alert).toHaveTextContent('See details below:');
      expect(alert).not.toHaveTextContent('succeeded');
      expect(alert).toHaveClass('alert-danger');
    });

    it('lists every reported failure', () => {
      renderComponent({
        assignmentFailure: {
          errors: ['alice already has this role in lib:org1/lib1', 'User "ghost" was not found'],
          completedCount: 1,
        },
      });
      expect(screen.getAllByRole('listitem')).toHaveLength(2);
    });
  });

  describe('IntersectionObserver for infinite scroll', () => {
    it('sets up IntersectionObserver on the load-more div', () => {
      renderComponent();
      expect(window.IntersectionObserver).toHaveBeenCalled();
      expect(mockObserve).toHaveBeenCalled();
    });

    it('calls fetchNextPage when intersection is triggered with hasNextPage=true', () => {
      const fetchNextPage = jest.fn();
      (useScopes as jest.Mock).mockReturnValue(
        makeScopesHook({ hasNextPage: true, fetchNextPage }),
      );

      let intersectionCallback: (entries: IntersectionObserverEntry[]) => void;
      (window.IntersectionObserver as jest.Mock).mockImplementation((cb) => {
        intersectionCallback = cb;
        return { observe: mockObserve, disconnect: mockDisconnect, unobserve: jest.fn() };
      });

      renderComponent();

      // Simulate intersection
      intersectionCallback!([{ isIntersecting: true } as IntersectionObserverEntry]);
      expect(fetchNextPage).toHaveBeenCalled();
    });

    it('loads more scopes once the permission check finishes after the first page', () => {
      const fetchNextPage = jest.fn();
      (useScopes as jest.Mock).mockReturnValue(
        makeScopesHook({ hasNextPage: true, fetchNextPage }),
      );
      (useScopePermissions as jest.Mock).mockReturnValue({
        hasPlatformPermission: false, orgHasPermission: {}, isLoading: true,
      });
      let intersectionCallback: ((entries: IntersectionObserverEntry[]) => void) | undefined;
      (window.IntersectionObserver as jest.Mock).mockImplementation((cb) => {
        intersectionCallback = cb;
        return { observe: mockObserve, disconnect: mockDisconnect, unobserve: jest.fn() };
      });

      const { rerender } = renderComponent();
      (useScopePermissions as jest.Mock).mockReturnValue({
        hasPlatformPermission: false, orgHasPermission: {}, isLoading: false,
      });
      rerender(
        <ToastManagerProvider>
          <DefineApplicationScopeStep {...defaultProps} />
        </ToastManagerProvider>,
      );

      intersectionCallback?.([{ isIntersecting: true } as IntersectionObserverEntry]);
      expect(fetchNextPage).toHaveBeenCalled();
    });

    it('does not call fetchNextPage when hasNextPage is false', () => {
      const fetchNextPage = jest.fn();
      (useScopes as jest.Mock).mockReturnValue(
        makeScopesHook({ hasNextPage: false, fetchNextPage }),
      );

      let intersectionCallback: (entries: IntersectionObserverEntry[]) => void;
      (window.IntersectionObserver as jest.Mock).mockImplementation((cb) => {
        intersectionCallback = cb;
        return { observe: mockObserve, disconnect: mockDisconnect, unobserve: jest.fn() };
      });

      renderComponent();

      intersectionCallback!([{ isIntersecting: true } as IntersectionObserverEntry]);
      expect(fetchNextPage).not.toHaveBeenCalled();
    });
  });
});
