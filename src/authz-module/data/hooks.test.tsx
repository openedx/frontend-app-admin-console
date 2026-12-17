import { act, renderHook, waitFor } from '@testing-library/react';
import { QueryClient } from '@tanstack/react-query';
import { getAuthenticatedHttpClient } from '@openedx/frontend-base';
import { createQueryClientWrapper, mockHttpClient } from '@src/testUtils';
import type { QuerySettings } from './api';
import {
  useAssignTeamMembersRole,
  useRevokeUserRoles,
  useDeleteRole,
  useRole,
  useTeamMembersAssignments,
  useRoleAssignments,
  useOrgs,
  useScopes,
  useRoleOptions,
  useUserAssignedRoles,
  useValidateUsers,
  useValidateRoleName,
  useCourseAuthoringFlagStates,
} from './hooks';

jest.mock('@openedx/frontend-base', () => ({
  ...jest.requireActual('@openedx/frontend-base'),
  getAuthenticatedHttpClient: jest.fn(),
  camelCaseObject: (obj: unknown) => obj,
}));

jest.mock('@src/data/utils', () => ({
  getApiUrl: (path: string) => `http://localhost:8000${path}`,
}));

jest.mock('@src/constants', () => ({
  appId: 'test-app',
}));

const mockAssignments = {
  results: [
    {
      username: 'johndoe',
      fullName: 'John Doe',
      email: 'johndoe@example.com',
      assignmentCount: 5,
      assignments: [
        {
          role: 'course_staff',
          org: 'OpenedX',
          scope: 'course-v1:OpenedX+DemoX+DemoCourse',
          permissionCount: 27,
        },
      ],
    },
  ],
  count: 1,
  next: null,
  previous: null,
};

const mockOrgs = {
  count: 2,
  next: null,
  previous: null,
  results: [
    { id: 'org1', name: 'Organization 1' },
    { id: 'org2', name: 'Organization 2' },
  ],
};

const mockQuerySettings: QuerySettings = {
  roles: null,
  scopes: null,
  organizations: null,
  search: null,
  order: null,
  sortBy: null,
  pageSize: 10,
  pageIndex: 0,
};

const mockUserAssignments = {
  count: 3,
  results: [
    {
      id: '1',
      role: 'library_admin',
      scope: 'lib:test-library-1',
      permissionCount: 15,
    },
    {
      id: '2',
      role: 'course_staff',
      scope: 'course:test-course-1',
      permissionCount: 8,
    },
    {
      id: '3',
      role: 'django.superuser',
      scope: 'global',
      permissionCount: 50,
    },
  ],
  next: 'http://api.example.com/userAssignments?page=2',
  previous: null,
};

const mockEmptyUserAssignments = {
  count: 0,
  results: [],
  next: null,
  previous: null,
};

const mockFilteredUserAssignments = {
  count: 1,
  results: [
    {
      id: '1',
      role: 'library_admin',
      scope: 'lib:test-library-1',
      permissionCount: 15,
    },
  ],
  next: null,
  previous: null,
};

const createWrapper = createQueryClientWrapper;

// Keys of the catalog queries, under the `appId` mocked above: a roles table page and the full catalog.
const catalogRolesPageKey = ['test-app', 'authz', 'catalog', 'roles', { pageIndex: 0 }];
const fullCatalogKey = ['test-app', 'authz', 'catalog', ['lib']];

describe('useAssignTeamMembersRole', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('successfully adds team members', async () => {
    const mockResponse = {
      completed: [
        { user: 'jdoe', status: 'role_added' },
        { user: 'alice@example.com', status: 'already_has_role' },
      ],
      errors: [],
    };

    mockHttpClient().mockReturnValue({
      put: jest.fn().mockResolvedValue({ data: mockResponse }),
    });

    const { result } = renderHook(() => useAssignTeamMembersRole(), {
      wrapper: createWrapper(),
    });

    await act(async () => {
      result.current.mutate({ data: { scopes: ['lib:123'], users: ['jdoe'], role: 'author' } });
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(getAuthenticatedHttpClient).toHaveBeenCalled();
    expect(result.current.data).toEqual(mockResponse);
  });

  it('refreshes the roles table and the full catalog member counts after assigning', async () => {
    mockHttpClient().mockReturnValue({
      put: jest.fn().mockResolvedValue({ data: { completed: [], errors: [] } }),
    });
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    queryClient.setQueryData(catalogRolesPageKey, 'roles page');
    queryClient.setQueryData(fullCatalogKey, 'full catalog');
    const { result } = renderHook(() => useAssignTeamMembersRole(), {
      wrapper: createQueryClientWrapper(queryClient),
    });

    await act(async () => {
      result.current.mutate({ data: { scopes: ['lib:123'], users: ['jdoe'], role: 'author' } });
    });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(queryClient.getQueryState(catalogRolesPageKey)?.isInvalidated).toBe(true);
    expect(queryClient.getQueryState(fullCatalogKey)?.isInvalidated).toBe(true);
  });

  it('keeps the roles table member counts when assigning fails', async () => {
    mockHttpClient().mockReturnValue({
      put: jest.fn().mockRejectedValue(new Error('Failed to add members')),
    });
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    queryClient.setQueryData(catalogRolesPageKey, 'roles page');
    const { result } = renderHook(() => useAssignTeamMembersRole(), {
      wrapper: createQueryClientWrapper(queryClient),
    });

    await act(async () => {
      result.current.mutate({ data: { scopes: ['lib:123'], users: ['jdoe'], role: 'author' } });
    });
    await waitFor(() => expect(result.current.isError).toBe(true));

    expect(queryClient.getQueryState(catalogRolesPageKey)?.isInvalidated).toBe(false);
  });

  it('handles error when adding team members fails', async () => {
    mockHttpClient().mockReturnValue({
      put: jest.fn().mockRejectedValue(new Error('Failed to add members')),
    });

    const { result } = renderHook(() => useAssignTeamMembersRole(), {
      wrapper: createWrapper(),
    });

    await act(async () => {
      result.current.mutate({ data: { scopes: ['lib:123'], users: ['jdoe'], role: 'author' } });
    });

    await waitFor(() => expect(result.current.isError).toBe(true));

    expect(getAuthenticatedHttpClient).toHaveBeenCalled();
    expect(result.current.error).toEqual(new Error('Failed to add members'));
  });
});

describe('useValidateUsers', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('successfully validates users', async () => {
    const mockResponse = {
      validUsers: ['jdoe'],
      invalidUsers: ['unknown_user'],
    };

    mockHttpClient().mockReturnValue({
      post: jest.fn().mockResolvedValue({ data: mockResponse }),
    });

    const { result } = renderHook(() => useValidateUsers(), {
      wrapper: createWrapper(),
    });

    await act(async () => {
      result.current.mutate({ data: { users: ['jdoe', 'unknown_user'] } });
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(getAuthenticatedHttpClient).toHaveBeenCalled();
    expect(result.current.data).toEqual(mockResponse);
  });

  it('handles error when validation fails', async () => {
    mockHttpClient().mockReturnValue({
      post: jest.fn().mockRejectedValue(new Error('Validation failed')),
    });

    const { result } = renderHook(() => useValidateUsers(), {
      wrapper: createWrapper(),
    });

    await act(async () => {
      result.current.mutate({ data: { users: ['jdoe'] } });
    });

    await waitFor(() => expect(result.current.isError).toBe(true));

    expect(result.current.error).toEqual(new Error('Validation failed'));
  });
});

describe('useValidateRoleName', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('returns whether the role name is available', async () => {
    const mockResponse = { displayName: 'Designer', available: true, reason: null };
    const post = jest.fn().mockResolvedValue({ data: mockResponse });
    mockHttpClient().mockReturnValue({ post });

    const { result } = renderHook(() => useValidateRoleName(), { wrapper: createWrapper() });
    await act(async () => {
      result.current.mutate('Designer');
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(post).toHaveBeenCalledWith(expect.any(String), { display_name: 'Designer' });
    expect(result.current.data).toEqual(mockResponse);
  });

  it('exposes the error when the request fails', async () => {
    mockHttpClient().mockReturnValue({ post: jest.fn().mockRejectedValue(new Error('boom')) });

    const { result } = renderHook(() => useValidateRoleName(), { wrapper: createWrapper() });
    await act(async () => {
      result.current.mutate('Designer');
    });

    await waitFor(() => expect(result.current.isError).toBe(true));
  });
});

describe('useScopes', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  const makeScopesResponse = (next: string | null = null) => ({
    results: [{
      externalKey: 'lib:testorg:testlib',
      displayName: 'Test Library',
      org: { id: 1, name: 'Test Org', slug: 'testorg' },
    }],
    count: 1,
    next,
    previous: null,
  });

  it('returns pages data on success', async () => {
    mockHttpClient().mockReturnValue({
      get: jest.fn().mockResolvedValue({ data: makeScopesResponse() }),
    });

    const { result } = renderHook(() => useScopes({}), { wrapper: createWrapper() });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.data?.pages).toHaveLength(1);
    expect(result.current.data?.pages[0].results).toHaveLength(1);
  });

  it('hasNextPage is false when next is null', async () => {
    mockHttpClient().mockReturnValue({
      get: jest.fn().mockResolvedValue({ data: makeScopesResponse(null) }),
    });

    const { result } = renderHook(() => useScopes({}), { wrapper: createWrapper() });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.hasNextPage).toBe(false);
  });

  it('hasNextPage is true when next URL has page param', async () => {
    mockHttpClient().mockReturnValue({
      get: jest.fn().mockResolvedValue({
        data: makeScopesResponse('http://localhost:8000/api/authz/v1/scopes/?page=2'),
      }),
    });

    const { result } = renderHook(() => useScopes({}), { wrapper: createWrapper() });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.hasNextPage).toBe(true);
  });

  it('hasNextPage is false when next URL has no page param', async () => {
    mockHttpClient().mockReturnValue({
      get: jest.fn().mockResolvedValue({
        data: makeScopesResponse('http://localhost:8000/api/authz/v1/scopes/'),
      }),
    });

    const { result } = renderHook(() => useScopes({}), { wrapper: createWrapper() });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.hasNextPage).toBe(false);
  });

  it('hasNextPage is false when next is an invalid URL', async () => {
    mockHttpClient().mockReturnValue({
      get: jest.fn().mockResolvedValue({
        data: makeScopesResponse('not-a-valid-url'),
      }),
    });

    const { result } = renderHook(() => useScopes({}), { wrapper: createWrapper() });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.hasNextPage).toBe(false);
  });

  it('handles error when API call fails', async () => {
    mockHttpClient().mockReturnValue({
      get: jest.fn().mockRejectedValue(new Error('Network error')),
    });

    const { result } = renderHook(() => useScopes({}), { wrapper: createWrapper() });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error).toBeDefined();
  });

  it('handles search parameter', async () => {
    mockHttpClient().mockReturnValue({
      get: jest.fn().mockResolvedValue({ data: makeScopesResponse() }),
    });

    const { result } = renderHook(() => useScopes({ search: 'library' }), { wrapper: createWrapper() });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.pages[0].results).toHaveLength(1);
  });
});

describe('useOrgs', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('returns organizations on success', async () => {
    mockHttpClient().mockReturnValue({
      get: jest.fn().mockResolvedValue({ data: mockOrgs }),
    });

    const { result } = renderHook(() => useOrgs(), { wrapper: createWrapper() });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.results).toEqual(mockOrgs.results);
  });

  it('handles error when API fails', async () => {
    mockHttpClient().mockReturnValue({
      get: jest.fn().mockRejectedValue(new Error('Failed')),
    });

    const { result } = renderHook(() => useOrgs(), { wrapper: createWrapper() });

    await waitFor(() => expect(result.current.isError).toBe(true));
  });
});

describe('useRevokeUserRoles', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('successfully revokes user roles', async () => {
    const mockResponse = {
      completed: [
        {
          userIdentifiers: 'jdoe',
          status: 'role_removed',
        },
      ],
      errors: [],
    };

    mockHttpClient().mockReturnValue({
      delete: jest.fn().mockResolvedValue({ data: mockResponse }),
    });

    const { result } = renderHook(() => useRevokeUserRoles(), {
      wrapper: createWrapper(),
    });

    const revokeRoleData = {
      scope: 'lib:123',
      users: 'jdoe',
      role: 'author',
    };

    await act(async () => {
      result.current.mutate({ data: revokeRoleData });
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(getAuthenticatedHttpClient).toHaveBeenCalled();
    expect(result.current.data).toEqual(mockResponse);
  });

  it('handles error when revoking roles fails', async () => {
    mockHttpClient().mockReturnValue({
      delete: jest.fn().mockRejectedValue(new Error('Failed to revoke roles')),
    });

    const { result } = renderHook(() => useRevokeUserRoles(), {
      wrapper: createWrapper(),
    });

    const revokeRoleData = {
      scope: 'lib:123',
      users: 'jdoe',
      role: 'author',
    };

    await act(async () => {
      result.current.mutate({ data: revokeRoleData });
    });

    await waitFor(() => expect(result.current.isError).toBe(true));

    expect(getAuthenticatedHttpClient).toHaveBeenCalled();
    expect(result.current.error).toEqual(new Error('Failed to revoke roles'));
  });

  it('constructs URL with correct query parameters', async () => {
    const mockDelete = jest.fn().mockResolvedValue({
      data: { completed: [], errors: [] },
    });

    mockHttpClient().mockReturnValue({
      delete: mockDelete,
    });

    const { result } = renderHook(() => useRevokeUserRoles(), {
      wrapper: createWrapper(),
    });

    const revokeRoleData = {
      scope: 'lib:org/test-lib',
      users: 'user1@example.com',
      role: 'instructor',
    };

    await act(async () => {
      result.current.mutate({ data: revokeRoleData });
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(mockDelete).toHaveBeenCalled();
    const calledUrl = new URL(mockDelete.mock.calls[0][0]);

    // Verify the URL contains the correct query parameters
    expect(calledUrl.searchParams.get('users')).toBe(revokeRoleData.users);
    expect(calledUrl.searchParams.get('role')).toBe(revokeRoleData.role);
    expect(calledUrl.searchParams.get('scope')).toBe(revokeRoleData.scope);
  });

  it('invalidates userRoles queries on mutation completion', async () => {
    const mockResponse = {
      completed: [
        {
          userIdentifiers: 'jdoe',
          status: 'role_removed',
        },
      ],
      errors: [],
    };

    mockHttpClient().mockReturnValue({
      delete: jest.fn().mockResolvedValue({ data: mockResponse }),
    });

    const queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    });

    const invalidateQueriesSpy = jest.spyOn(queryClient, 'invalidateQueries');

    const wrapper = createQueryClientWrapper(queryClient);

    const { result } = renderHook(() => useRevokeUserRoles(), {
      wrapper,
    });

    const revokeRoleData = {
      scope: 'lib:123',
      users: 'jdoe',
      role: 'author',
    };

    await act(async () => {
      result.current.mutate({ data: revokeRoleData });
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(invalidateQueriesSpy).toHaveBeenCalledWith({
      predicate: expect.any(Function),
    });

  // Type workaround for SpyInstance type not matching function signature
  type MockCall = Parameters<any>[0];
  type PredicateCall = MockCall & { predicate: (query: { queryKey: readonly unknown[] }) => boolean };

  const predicateCalls = invalidateQueriesSpy.mock.calls
    .map(call => call[0])
    .filter((call): call is PredicateCall => call !== undefined
      && 'predicate' in call
      && typeof call.predicate === 'function');

  const userRolesCall = predicateCalls.find(call => {
    const { predicate } = call;
    return predicate({ queryKey: ['test-app', 'authz', 'userRoles', 'testuser'] });
  });

  expect(userRolesCall).toBeDefined();

  if (userRolesCall) {
    const { predicate } = userRolesCall;
    expect(predicate({ queryKey: ['test-app', 'authz', 'userRoles'] })).toBe(true);
    expect(predicate({ queryKey: ['test-app', 'authz', 'teamMembersAssignments'] })).toBe(false);
  }

  const teamMembersAssignmentsCall = predicateCalls.find(call => {
    const { predicate } = call;
    return predicate({ queryKey: ['test-app', 'authz', 'teamMembersAssignments', {}] });
  });

  expect(teamMembersAssignmentsCall).toBeDefined();

  if (teamMembersAssignmentsCall) {
    const { predicate } = teamMembersAssignmentsCall;
    expect(predicate({ queryKey: ['test-app', 'authz', 'teamMembersAssignments'] })).toBe(true);
    expect(predicate({ queryKey: ['test-app', 'authz', 'userRoles'] })).toBe(false);
  }

  invalidateQueriesSpy.mockRestore();
  });

  it('refreshes the roles table and the full catalog member counts after revoking', async () => {
    mockHttpClient().mockReturnValue({
      delete: jest.fn().mockResolvedValue({ data: { completed: [], errors: [] } }),
    });
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    queryClient.setQueryData(catalogRolesPageKey, 'roles page');
    queryClient.setQueryData(fullCatalogKey, 'full catalog');
    const { result } = renderHook(() => useRevokeUserRoles(), {
      wrapper: createQueryClientWrapper(queryClient),
    });

    await act(async () => {
      result.current.mutate({ data: { scope: 'lib:123', users: 'jdoe', role: 'author' } });
    });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(queryClient.getQueryState(catalogRolesPageKey)?.isInvalidated).toBe(true);
    expect(queryClient.getQueryState(fullCatalogKey)?.isInvalidated).toBe(true);
  });
});

describe('useTeamMembersAssignments', () => {
  beforeEach(() => {
    mockHttpClient().mockReturnValue({
      get: jest.fn(() => Promise.resolve({ data: mockAssignments })),
    });
  });

  it('fetches and returns team members with their nested assignments', async () => {
    const { result } = renderHook(
      () => useTeamMembersAssignments(mockQuerySettings),
      { wrapper: createWrapper() },
    );
    await waitFor(() => {
      expect(result.current.data?.results).toHaveLength(1);
      expect(result.current.data?.results[0].username).toBe('johndoe');
      expect(result.current.data?.results[0].assignmentCount).toBe(5);
      expect(result.current.data?.results[0].assignments).toHaveLength(1);
      expect(result.current.data?.count).toBe(1);
    });
  });

  it('handles empty results', async () => {
    mockHttpClient().mockReturnValueOnce({
      get: jest.fn(() => Promise.resolve({
        data: {
          results: [], count: 0, next: null, previous: null,
        },
      })),
    });
    const { result } = renderHook(
      () => useTeamMembersAssignments(mockQuerySettings),
      { wrapper: createWrapper() },
    );
    await waitFor(() => {
      expect(result.current.data?.results).toEqual([]);
      expect(result.current.data?.count).toBe(0);
    });
  });

  it('does not fetch while disabled', () => {
    const get = jest.fn();
    mockHttpClient().mockReturnValue({ get });
    const { result } = renderHook(
      () => useTeamMembersAssignments(mockQuerySettings, false),
      { wrapper: createWrapper() },
    );
    expect(result.current.fetchStatus).toBe('idle');
    expect(get).not.toHaveBeenCalled();
  });
});

describe('useRoleAssignments', () => {
  const roleAssignments = {
    results: [{
      username: 'johndoe',
      fullName: 'John Doe',
      email: 'johndoe@example.com',
      role: 'course_staff',
      org: 'OpenedX',
      orgDisplayName: 'Open edX',
      scope: 'course-v1:OpenedX+DemoX+DemoCourse',
      scopeDisplayName: 'Open edX Demo Course',
      permissionCount: 27,
    }],
    count: 1,
    next: null,
    previous: null,
  };

  it('fetches the assignments of the given role', async () => {
    const get = jest.fn(() => Promise.resolve({ data: roleAssignments }));
    mockHttpClient().mockReturnValue({ get });
    const { result } = renderHook(
      () => useRoleAssignments('course_staff', mockQuerySettings),
      { wrapper: createWrapper() },
    );

    await waitFor(() => expect(result.current.data).toEqual(roleAssignments));
    const url = new URL((get.mock.calls[0] as unknown[])[0] as string);
    expect(url.pathname).toBe('/api/authz/v1/assignments/');
    expect(url.searchParams.get('roles')).toBe('course_staff');
  });

  it('does not fetch without a role, which would list the assignments of every role', () => {
    const get = jest.fn();
    mockHttpClient().mockReturnValue({ get });
    const { result } = renderHook(
      () => useRoleAssignments('', mockQuerySettings),
      { wrapper: createWrapper() },
    );

    expect(result.current.fetchStatus).toBe('idle');
    expect(get).not.toHaveBeenCalled();
  });

  describe('after a role change', () => {
    const roleAssignmentsKey = ['test-app', 'authz', 'roleAssignments', 'course_staff', mockQuerySettings];
    const createClientWithRoleAssignments = () => {
      const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
      queryClient.setQueryData(roleAssignmentsKey, roleAssignments);
      return queryClient;
    };

    it('refreshes the role members after assigning', async () => {
      mockHttpClient().mockReturnValue({
        put: jest.fn().mockResolvedValue({ data: { completed: [], errors: [] } }),
      });
      const queryClient = createClientWithRoleAssignments();
      const { result } = renderHook(() => useAssignTeamMembersRole(), {
        wrapper: createQueryClientWrapper(queryClient),
      });

      await act(async () => {
        result.current.mutate({ data: { scopes: ['lib:123'], users: ['jdoe'], role: 'course_staff' } });
      });
      await waitFor(() => expect(result.current.isSuccess).toBe(true));

      expect(queryClient.getQueryState(roleAssignmentsKey)?.isInvalidated).toBe(true);
    });

    it('refreshes the role members after revoking', async () => {
      mockHttpClient().mockReturnValue({
        delete: jest.fn().mockResolvedValue({ data: { completed: [], errors: [] } }),
      });
      const queryClient = createClientWithRoleAssignments();
      const { result } = renderHook(() => useRevokeUserRoles(), {
        wrapper: createQueryClientWrapper(queryClient),
      });

      await act(async () => {
        result.current.mutate({ data: { scope: 'lib:123', users: 'jdoe', role: 'course_staff' } });
      });
      await waitFor(() => expect(result.current.isSuccess).toBe(true));

      expect(queryClient.getQueryState(roleAssignmentsKey)?.isInvalidated).toBe(true);
    });
  });
});

describe('useUserAssignedRoles', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('returns user role assignments when API call succeeds', async () => {
    mockHttpClient().mockReturnValue({
      get: jest.fn().mockResolvedValue({ data: mockUserAssignments }),
    });

    const { result } = renderHook(() => useUserAssignedRoles('john.doe', mockQuerySettings), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(getAuthenticatedHttpClient).toHaveBeenCalled();
    expect(result.current.data).toEqual(mockUserAssignments);
    expect(result.current.data?.results).toHaveLength(3);
    expect(result.current.data?.count).toBe(3);
  });

  it('returns empty results when user has no role assignments', async () => {
    mockHttpClient().mockReturnValue({
      get: jest.fn().mockResolvedValue({ data: mockEmptyUserAssignments }),
    });

    const { result } = renderHook(() => useUserAssignedRoles('newuser', mockQuerySettings), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.data?.results).toHaveLength(0);
    expect(result.current.data?.count).toBe(0);
  });

  it('applies query settings for filtering and pagination', async () => {
    const filteredQuerySettings = {
      ...mockQuerySettings,
      roles: 'library_admin',
      search: 'library',
      pageSize: 5,
      pageIndex: 1,
    };

    mockHttpClient().mockReturnValue({
      get: jest.fn().mockResolvedValue({ data: mockFilteredUserAssignments }),
    });

    const { result } = renderHook(() => useUserAssignedRoles('john.doe', filteredQuerySettings), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.data?.results).toHaveLength(1);
    expect(result.current.data?.results[0].role).toBe('library_admin');
  });

  it('handles API error when fetching user assignments fails', async () => {
    mockHttpClient().mockReturnValue({
      get: jest.fn().mockRejectedValue(new Error('User not found')),
    });

    const { result } = renderHook(() => useUserAssignedRoles('nonexistent.user', mockQuerySettings), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isError).toBe(true));

    expect(result.current.error?.message).toBe('User not found');
    expect(result.current.data).toBeUndefined();
  });

  it('does not refetch on window focus', async () => {
    const mockGet = jest.fn().mockResolvedValue({ data: mockUserAssignments });
    mockHttpClient().mockReturnValue({
      get: mockGet,
    });

    const { result } = renderHook(() => useUserAssignedRoles('john.doe', mockQuerySettings), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    act(() => {
      window.dispatchEvent(new Event('focus'));
    });

    expect(mockGet).toHaveBeenCalledTimes(1);
  });

  it('does not fetch while disabled', () => {
    const get = jest.fn();
    mockHttpClient().mockReturnValue({ get });
    const { result } = renderHook(() => useUserAssignedRoles('john.doe', mockQuerySettings, false), {
      wrapper: createWrapper(),
    });
    expect(result.current.fetchStatus).toBe('idle');
    expect(get).not.toHaveBeenCalled();
  });

  it('updates when query settings change', async () => {
    const mockGet = jest.fn()
      .mockResolvedValueOnce({ data: mockUserAssignments })
      .mockResolvedValueOnce({ data: mockFilteredUserAssignments });

    mockHttpClient().mockReturnValue({
      get: mockGet,
    });

    const { result, rerender } = renderHook(
      ({ querySettings }) => useUserAssignedRoles('john.doe', querySettings),
      {
        wrapper: createWrapper(),
        initialProps: { querySettings: mockQuerySettings },
      },
    );

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.count).toBe(3);

    rerender({
      querySettings: {
        ...mockQuerySettings,
        roles: 'library_admin',
        pageSize: 1,
      },
    });

    await waitFor(() => expect(result.current.data?.count).toBe(1));
    expect(mockGet).toHaveBeenCalledTimes(2);
  });
});

describe('useCourseAuthoringFlagStates', () => {
  const mockFlagStates = {
    global: true,
    org_overrides: { on: ['OrgA'], off: [] },
    course_overrides: { on: [], off: ['course-v1:OrgA+COURSE1+2024'] },
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('returns flag states when API call succeeds', async () => {
    mockHttpClient().mockReturnValue({
      get: jest.fn().mockResolvedValue({ data: mockFlagStates }),
    });

    const { result } = renderHook(() => useCourseAuthoringFlagStates(), { wrapper: createWrapper() });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.data).toEqual(mockFlagStates);
    const mockGetFn = getAuthenticatedHttpClient().get as jest.Mock;
    expect(mockGetFn.mock.calls[0][0]).toContain('/api/authz/v1/waffle-flag-states/');
  });

  it('returns error state when API call fails', async () => {
    mockHttpClient().mockReturnValue({
      get: jest.fn().mockRejectedValue(new Error('Server error')),
    });

    const { result } = renderHook(() => useCourseAuthoringFlagStates(), { wrapper: createWrapper() });

    await waitFor(() => expect(result.current.isError).toBe(true));

    expect(result.current.data).toBeUndefined();
  });
});

describe('useRole', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('fetches the role', async () => {
    const get = jest.fn().mockResolvedValue({ data: { role: 'custom_designer', userCount: 5 } });
    mockHttpClient().mockReturnValue({ get });

    const { result } = renderHook(() => useRole('custom_designer'), { wrapper: createWrapper() });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(get).toHaveBeenCalledWith('http://localhost:8000/api/authz/v1/roles/custom_designer/');
    expect(result.current.data).toEqual({ role: 'custom_designer', userCount: 5 });
  });

  it('does not fetch while disabled or without a role', () => {
    const get = jest.fn();
    mockHttpClient().mockReturnValue({ get });

    renderHook(() => useRole('custom_designer', false), { wrapper: createWrapper() });
    renderHook(() => useRole(''), { wrapper: createWrapper() });

    expect(get).not.toHaveBeenCalled();
  });

  it('asks the server again each time it is enabled instead of reusing the cached count', async () => {
    const get = jest.fn()
      .mockResolvedValueOnce({ data: { role: 'custom_designer', userCount: 2 } })
      .mockResolvedValueOnce({ data: { role: 'custom_designer', userCount: 5 } });
    mockHttpClient().mockReturnValue({ get });
    const wrapper = createWrapper();

    const first = renderHook(() => useRole('custom_designer'), { wrapper });
    await waitFor(() => expect(first.result.current.data?.userCount).toBe(2));
    first.unmount();
    const second = renderHook(() => useRole('custom_designer'), { wrapper });

    await waitFor(() => expect(second.result.current.data?.userCount).toBe(5));
    expect(get).toHaveBeenCalledTimes(2);
  });

  it('exposes the error when the request fails', async () => {
    mockHttpClient().mockReturnValue({ get: jest.fn().mockRejectedValue(new Error('boom')) });

    const { result } = renderHook(() => useRole('custom_designer'), { wrapper: createWrapper() });

    await waitFor(() => expect(result.current.isError).toBe(true));
  });
});

describe('useDeleteRole', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('deletes the role and invalidates the role queries', async () => {
    const mockDelete = jest.fn().mockResolvedValue({ status: 204 });
    mockHttpClient().mockReturnValue({ delete: mockDelete });
    const queryClient = new QueryClient();
    const invalidate = jest.spyOn(queryClient, 'invalidateQueries');

    const { result } = renderHook(() => useDeleteRole(), {
      wrapper: createQueryClientWrapper(queryClient),
    });

    await act(async () => {
      result.current.mutate({ role: 'custom_designer', revokeAssignments: true });
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(mockDelete).toHaveBeenCalledWith(
      'http://localhost:8000/api/authz/v1/roles/custom_designer/?assignments=revoke',
    );
    expect(invalidate).toHaveBeenCalled();
  });

  it('marks the queries a deleted role changes as stale, and leaves the rest alone', async () => {
    mockHttpClient().mockReturnValue({ delete: jest.fn().mockResolvedValue({ status: 204 }) });
    const queryClient = new QueryClient();
    const keys = {
      userRoles: ['test-app', 'authz', 'userRoles', 'jdoe'],
      teamMembers: ['test-app', 'authz', 'teamMembersAssignments', {}],
      roleAssignments: ['test-app', 'authz', 'roleAssignments', 'custom_designer'],
      catalog: ['test-app', 'authz', 'catalog', ['course']],
      catalogRoles: ['test-app', 'authz', 'catalog', 'roles', {}],
      orgs: ['test-app', 'authz', 'organizations'],
    };
    Object.values(keys).forEach((key) => queryClient.setQueryData(key, 'cached'));
    const isStale = (key: readonly unknown[]) => queryClient.getQueryState(key)?.isInvalidated;

    const { result } = renderHook(() => useDeleteRole(), {
      wrapper: createQueryClientWrapper(queryClient),
    });

    await act(async () => {
      result.current.mutate({ role: 'custom_designer' });
    });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(isStale(keys.userRoles)).toBe(true);
    expect(isStale(keys.teamMembers)).toBe(true);
    expect(isStale(keys.roleAssignments)).toBe(true);
    expect(isStale(keys.catalog)).toBe(true);
    expect(isStale(keys.catalogRoles)).toBe(true);
    expect(isStale(keys.orgs)).toBe(false);
  });

  it('exposes the error and still invalidates, since a 409 means a stale member count', async () => {
    const error = new Error('Conflict');
    mockHttpClient().mockReturnValue({ delete: jest.fn().mockRejectedValue(error) });
    const queryClient = new QueryClient();
    const invalidate = jest.spyOn(queryClient, 'invalidateQueries');

    const { result } = renderHook(() => useDeleteRole(), {
      wrapper: createQueryClientWrapper(queryClient),
    });

    await act(async () => {
      result.current.mutate({ role: 'custom_designer' });
    });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error).toBe(error);
    expect(invalidate).toHaveBeenCalled();
  });
});

describe('useRoleOptions', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  const makeResponse = (next: string | null = null) => ({
    results: [{
      role: 'library_admin', displayName: 'Library Admin', definitionKind: 'static', scopeTypes: ['lib'],
    }],
    count: 1,
    next,
    previous: null,
  });

  it('returns pages data and passes the params to the request', async () => {
    const get = jest.fn().mockResolvedValue({ data: makeResponse() });
    mockHttpClient().mockReturnValue({ get });
    const { result } = renderHook(
      () => useRoleOptions({ search: 'admin', scopeTypes: ['lib'], pageSize: 5 }),
      { wrapper: createWrapper() },
    );
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.pages[0].results[0].displayName).toBe('Library Admin');
    const calledUrl = get.mock.calls[0][0] as URL;
    expect(calledUrl.searchParams.get('search')).toBe('admin');
    expect(calledUrl.searchParams.get('scope_types')).toBe('lib');
    expect(calledUrl.searchParams.get('page_size')).toBe('5');
  });

  it('requests the default scope types when called without params', async () => {
    const get = jest.fn().mockResolvedValue({ data: makeResponse() });
    mockHttpClient().mockReturnValue({ get });
    const { result } = renderHook(() => useRoleOptions(), { wrapper: createWrapper() });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect((get.mock.calls[0][0] as URL).searchParams.has('scope_types')).toBe(false);
  });

  it('sends no request when disabled', () => {
    const get = jest.fn();
    mockHttpClient().mockReturnValue({ get });
    renderHook(() => useRoleOptions({}, false), { wrapper: createWrapper() });
    expect(get).not.toHaveBeenCalled();
  });

  it('has a next page when next has a page param', async () => {
    mockHttpClient().mockReturnValue({
      get: jest.fn().mockResolvedValue({ data: makeResponse('http://localhost:8000/api/authz/v1/role-options/?page=2') }),
    });
    const { result } = renderHook(() => useRoleOptions({}), { wrapper: createWrapper() });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.hasNextPage).toBe(true);
  });

  it.each([null, 'not-a-valid-url', 'http://localhost:8000/api/authz/v1/role-options/'])(
    'has no next page when next is %s',
    async (next) => {
      mockHttpClient().mockReturnValue({ get: jest.fn().mockResolvedValue({ data: makeResponse(next) }) });
      const { result } = renderHook(() => useRoleOptions({}), { wrapper: createWrapper() });
      await waitFor(() => expect(result.current.isSuccess).toBe(true));
      expect(result.current.hasNextPage).toBe(false);
    },
  );
});
