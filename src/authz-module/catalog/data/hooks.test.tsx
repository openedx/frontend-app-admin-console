import { act, renderHook, waitFor } from '@testing-library/react';
import { QueryClient } from '@tanstack/react-query';
import { usePermissions } from '@openedx/frontend-base';
import { createQueryClientWrapper, mockHttpClient } from '@src/testUtils';
import { SCOPE_TYPES, VIEW_TEAM_ACTIONS } from '@src/authz-module/constants';
import { CATALOG_PAGE_SIZE } from '../constants';
import {
  invalidateAuthzCatalog, useAuthzCatalog, useCatalogRoles, useCreateCustomRole, useUpdateCustomRole,
} from './hooks';
import type { RolesQueryParams } from './api';

jest.mock('@openedx/frontend-base', () => ({
  ...jest.requireActual('@openedx/frontend-base'),
  getAuthenticatedHttpClient: jest.fn(),
  usePermissions: jest.fn(),
}));

interface MockPermissionsOptions {
  course?: boolean;
  library?: boolean;
  isPermissionsPending?: boolean;
  isPermissionsError?: boolean;
}

const buildPermission = (id: string, scopeType: string, fields: Record<string, unknown> = {}) => ({
  id, display_name: id, description: '', icon: null, category_id: null, scope_types: [scopeType], ...fields,
});

const buildRole = (role: string, permissions: string[], scopeType: string) => ({
  role, display_name: role, description: '', icon: null, definition_kind: 'static', permissions, scope_types: [scopeType],
});

const mockPermissions = ({
  course = false, library = false, isPermissionsPending = false, isPermissionsError = false,
}: MockPermissionsOptions = {}) => {
  jest.mocked(usePermissions<Record<'course-v1' | 'lib', { action: string }>>).mockReturnValue({
    [SCOPE_TYPES.COURSE]: course,
    [SCOPE_TYPES.LIBRARY]: library,
    isLoading: isPermissionsPending,
    isError: isPermissionsError,
    isPaused: false,
    error: isPermissionsError ? new Error('Permission validation failed') : null,
    isAuthzEnabled: true,
  });
};

const defaultPermissions = [
  buildPermission('courses.view_course', SCOPE_TYPES.COURSE),
  buildPermission('content_libraries.view_library', SCOPE_TYPES.LIBRARY),
];

const mockCatalogApi = (permissions = defaultPermissions) => {
  const get = jest.fn((url: URL) => Promise.resolve({
    data: {
      count: 0,
      next: null,
      previous: null,
      scope_types: url.searchParams.get('scope_types')?.split(','),
      categories: [],
      permissions,
      results: [
        buildRole('course_admin', ['courses.view_course'], SCOPE_TYPES.COURSE),
        buildRole('library_admin', ['content_libraries.view_library'], SCOPE_TYPES.LIBRARY),
      ],
    },
  }));
  mockHttpClient().mockReturnValue({ get });
  return { get };
};

const renderUseAuthzCatalog = () => renderHook(() => useAuthzCatalog(), { wrapper: createQueryClientWrapper() });

describe('useAuthzCatalog', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('reuses fresh catalog data when another consumer mounts', async () => {
    mockPermissions({ library: true });
    const { get } = mockCatalogApi();
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = createQueryClientWrapper(queryClient);
    const first = renderHook(() => useAuthzCatalog(), { wrapper });
    await waitFor(() => expect(first.result.current.isSuccess).toBe(true));

    jest.spyOn(Date, 'now').mockReturnValue(first.result.current.dataUpdatedAt + 30 * 60 * 1000 - 1);
    const second = renderHook(() => useAuthzCatalog(), { wrapper });

    expect(second.result.current.data).toBe(first.result.current.data);
    expect(second.result.current.isFetching).toBe(false);
    expect(get).toHaveBeenCalledTimes(1);
  });

  it('refreshes the catalog on mount after thirty minutes', async () => {
    mockPermissions({ library: true });
    const { get } = mockCatalogApi();
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = createQueryClientWrapper(queryClient);
    const first = renderHook(() => useAuthzCatalog(), { wrapper });
    await waitFor(() => expect(first.result.current.isSuccess).toBe(true));
    first.unmount();

    jest.spyOn(Date, 'now').mockReturnValue(first.result.current.dataUpdatedAt + 30 * 60 * 1000 + 1);
    const second = renderHook(() => useAuthzCatalog(), { wrapper });

    await waitFor(() => expect(get).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(second.result.current.isFetching).toBe(false));
  });

  it('refreshes an active catalog immediately when explicitly invalidated', async () => {
    mockPermissions({ library: true });
    const { get } = mockCatalogApi();
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const { result } = renderHook(() => useAuthzCatalog(), {
      wrapper: createQueryClientWrapper(queryClient),
    });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    get.mockResolvedValueOnce({
      data: {
        count: 1,
        next: null,
        previous: null,
        scope_types: [SCOPE_TYPES.LIBRARY],
        categories: [],
        permissions: [],
        results: [buildRole('custom_role', [], SCOPE_TYPES.LIBRARY)],
      },
    });

    await act(async () => invalidateAuthzCatalog(queryClient));

    expect(get).toHaveBeenCalledTimes(2);
    await waitFor(() => expect(
      result.current.getScopeCatalog(SCOPE_TYPES.LIBRARY)?.roles.map(({ role }) => role),
    ).toEqual(['custom_role']));
  });

  it('invalidates every cached scope combination without touching unrelated queries', async () => {
    mockCatalogApi();
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = createQueryClientWrapper(queryClient);
    for (const scopes of [{ course: true }, { library: true }, { course: true, library: true }]) {
      mockPermissions(scopes);
      const { result, unmount } = renderHook(() => useAuthzCatalog(), { wrapper });
      await waitFor(() => expect(result.current.isSuccess).toBe(true));
      unmount();
    }
    const catalogQueries = queryClient.getQueryCache().getAll();
    expect(catalogQueries).toHaveLength(3);
    queryClient.setQueryData(['unrelated'], 'cached data');

    await invalidateAuthzCatalog(queryClient);

    expect(catalogQueries.every((query) => query.state.isInvalidated)).toBe(true);
    expect(queryClient.getQueryState(['unrelated'])?.isInvalidated).toBe(false);
  });

  it('fetches the catalog of every scope type the user can view', async () => {
    mockPermissions({ course: true, library: true });
    mockCatalogApi();

    const { result } = renderUseAuthzCatalog();

    await waitFor(() => expect(result.current.scopeTypes).toEqual([SCOPE_TYPES.COURSE, SCOPE_TYPES.LIBRARY]));
    expect(usePermissions).toHaveBeenCalledWith({
      [SCOPE_TYPES.COURSE]: { action: VIEW_TEAM_ACTIONS[SCOPE_TYPES.COURSE] },
      [SCOPE_TYPES.LIBRARY]: { action: VIEW_TEAM_ACTIONS[SCOPE_TYPES.LIBRARY] },
    }, true);
  });

  it('fetches only the library catalog when the user can only view library teams', async () => {
    mockPermissions({ library: true });
    mockCatalogApi();

    const { result } = renderUseAuthzCatalog();

    await waitFor(() => expect(result.current.scopeTypes).toEqual([SCOPE_TYPES.LIBRARY]));
  });

  it('gives the catalog of each scope type the user can view', async () => {
    mockPermissions({ course: true, library: true });
    mockCatalogApi();

    const { result } = renderUseAuthzCatalog();

    await waitFor(() => expect(
      result.current.getScopeCatalog(SCOPE_TYPES.LIBRARY)?.roles.map(({ role }) => role),
    ).toEqual(['library_admin']));
    expect(result.current.getScopeCatalog(SCOPE_TYPES.COURSE)?.roles.map(({ role }) => role)).toEqual(['course_admin']);
  });

  it('gives each permission its direct and indirect dependencies', async () => {
    mockPermissions({ course: true });
    mockCatalogApi([
      buildPermission('courses.view_course', SCOPE_TYPES.COURSE, { depends_on: [], all_depends_on: [] }),
      buildPermission('courses.publish_course', SCOPE_TYPES.COURSE, {
        depends_on: ['courses.edit_course'],
        all_depends_on: ['courses.edit_course', 'courses.view_course'],
      }),
    ]);
    const { result } = renderUseAuthzCatalog();
    await waitFor(() => expect(result.current.getScopeCatalog(SCOPE_TYPES.COURSE)).toBeDefined());
    const publish = result.current.getScopeCatalog(SCOPE_TYPES.COURSE)?.permissions
      .find(({ id }) => id === 'courses.publish_course');
    expect(publish).toMatchObject({
      dependsOn: ['courses.edit_course'],
      allDependsOn: ['courses.edit_course', 'courses.view_course'],
    });
  });

  it('gives a permission no dependencies when the backend does not list them', async () => {
    mockPermissions({ course: true });
    mockCatalogApi([buildPermission('courses.view_course', SCOPE_TYPES.COURSE)]);
    const { result } = renderUseAuthzCatalog();
    await waitFor(() => expect(result.current.getScopeCatalog(SCOPE_TYPES.COURSE)).toBeDefined());
    expect(result.current.getScopeCatalog(SCOPE_TYPES.COURSE)?.permissions[0]).toMatchObject({
      dependsOn: [], allDependsOn: [],
    });
  });

  it('finds a role by its id', async () => {
    mockPermissions({ course: true, library: true });
    mockCatalogApi();

    const { result } = renderUseAuthzCatalog();

    await waitFor(() => expect(result.current.getRole('library_admin')?.permissions).toEqual([
      'content_libraries.view_library',
    ]));
    expect(result.current.getRole('course_admin')?.permissions).toEqual(['courses.view_course']);
  });

  it('finds no role the catalog does not describe', async () => {
    mockPermissions({ library: true });
    mockCatalogApi();

    const { result } = renderUseAuthzCatalog();
    await waitFor(() => expect(result.current.getRole('library_admin')).toBeDefined());

    expect(result.current.getRole('unknown_role')).toBeUndefined();
  });

  it('keeps the same scope type catalog between renders', async () => {
    mockPermissions({ library: true });
    mockCatalogApi();

    const { result, rerender } = renderUseAuthzCatalog();
    await waitFor(() => expect(result.current.getScopeCatalog(SCOPE_TYPES.LIBRARY)).toBeDefined());
    const libraryCatalog = result.current.getScopeCatalog(SCOPE_TYPES.LIBRARY);

    rerender();

    expect(result.current.getScopeCatalog(SCOPE_TYPES.LIBRARY)).toBe(libraryCatalog);
  });

  it('is loading while the view permissions are being resolved', () => {
    mockPermissions({ isPermissionsPending: true });
    const { get } = mockCatalogApi();

    const { result } = renderUseAuthzCatalog();

    expect(result.current.isLoading).toBe(true);
    expect(get).not.toHaveBeenCalled();
  });

  it('does not fetch a catalog when the user cannot view any team', async () => {
    mockPermissions();
    const { get } = mockCatalogApi();

    const { result } = renderUseAuthzCatalog();

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.scopeTypes).toEqual([]);
    expect(result.current.getScopeCatalog(SCOPE_TYPES.LIBRARY)).toBeUndefined();
    expect(get).not.toHaveBeenCalled();
  });

  it('exposes permission validation errors without fetching the catalog', () => {
    mockPermissions({ isPermissionsError: true });
    const { get } = mockCatalogApi();

    const { result } = renderUseAuthzCatalog();

    expect(result.current.isError).toBe(true);
    expect(result.current.error?.message).toBe('Permission validation failed');
    expect(get).not.toHaveBeenCalled();
  });

  it('lists the roles of every page, in order, when they do not fit in one page', async () => {
    mockPermissions({ library: true });
    // Three pages of roles, one role in each.
    const get = jest.fn((url: URL) => {
      const page = Number(url.searchParams.get('page'));
      return Promise.resolve({
        data: {
          count: CATALOG_PAGE_SIZE * 2 + 1,
          next: page < 3 ? 'next-page' : null,
          previous: null,
          scope_types: [SCOPE_TYPES.LIBRARY],
          categories: [],
          permissions: [],
          results: [{
            role: `role_page_${page}`, display_name: '', description: '', icon: null, definition_kind: 'static', permissions: [], scope_types: [SCOPE_TYPES.LIBRARY],
          }],
        },
      });
    });
    mockHttpClient().mockReturnValue({ get });

    const { result } = renderUseAuthzCatalog();

    await waitFor(() => expect(
      result.current.data?.roles.map(({ role }) => role),
    ).toEqual(['role_page_1', 'role_page_2', 'role_page_3']));
  });
});

describe('useCatalogRoles', () => {
  const params: RolesQueryParams = {
    scopeTypes: [SCOPE_TYPES.LIBRARY],
    search: 'admin',
    sortBy: 'display_name',
    order: 'asc',
    pageIndex: 1,
    pageSize: 10,
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('fetches the requested page of roles', async () => {
    const { get } = mockCatalogApi();

    const { result } = renderHook(() => useCatalogRoles(params), { wrapper: createQueryClientWrapper() });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    const url = get.mock.calls[0][0] as URL;
    expect(Object.fromEntries(url.searchParams)).toEqual({
      scope_types: 'lib', search: 'admin', sort_by: 'display_name', order: 'asc', page: '2', page_size: '10',
    });
    expect(result.current.data?.results.map(({ role }) => role)).toEqual(['course_admin', 'library_admin']);
  });

  it('does not fetch while disabled', () => {
    const { get } = mockCatalogApi();

    const { result } = renderHook(() => useCatalogRoles(params, false), { wrapper: createQueryClientWrapper() });

    expect(result.current.fetchStatus).toBe('idle');
    expect(get).not.toHaveBeenCalled();
  });

  it('fetches again when the parameters change', async () => {
    const { get } = mockCatalogApi();
    const { result, rerender } = renderHook((props: RolesQueryParams) => useCatalogRoles(props), {
      wrapper: createQueryClientWrapper(),
      initialProps: params,
    });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    rerender({ ...params, pageIndex: 2 });

    await waitFor(() => expect(get).toHaveBeenCalledTimes(2));
    expect((get.mock.calls[1][0] as URL).searchParams.get('page')).toBe('3');
  });

  it('keeps the previous page while the next one loads', async () => {
    const { get } = mockCatalogApi();
    const { result, rerender } = renderHook((props: RolesQueryParams) => useCatalogRoles(props), {
      wrapper: createQueryClientWrapper(),
      initialProps: params,
    });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    const firstPage = result.current.data;
    let resolveNextPage: (value: unknown) => void = () => {};
    get.mockImplementationOnce(() => new Promise((resolve) => {
      resolveNextPage = resolve;
    }));

    rerender({ ...params, pageIndex: 2 });

    await waitFor(() => expect(get).toHaveBeenCalledTimes(2));
    expect(result.current.data).toBe(firstPage);
    expect(result.current.isPlaceholderData).toBe(true);
    expect(result.current.isLoading).toBe(false);

    await act(async () => resolveNextPage({ data: { ...firstPage, count: 30 } }));

    await waitFor(() => expect(result.current.isPlaceholderData).toBe(false));
    expect(result.current.data?.count).toBe(30);
  });

  it('is refreshed when the catalog is invalidated', async () => {
    const { get } = mockCatalogApi();
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const { result } = renderHook(() => useCatalogRoles(params), {
      wrapper: createQueryClientWrapper(queryClient),
    });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    await act(async () => invalidateAuthzCatalog(queryClient));

    expect(get).toHaveBeenCalledTimes(2);
  });
});

describe('useCreateCustomRole', () => {
  const request = {
    displayName: 'Course designer',
    scopeType: SCOPE_TYPES.COURSE,
    permissions: ['courses.view_course', 'courses.edit_course_content'],
  };
  const createdRole = {
    ...buildRole('custom_course_designer', request.permissions, SCOPE_TYPES.COURSE),
    display_name: 'Course designer',
    definition_kind: 'user_defined',
    user_count: 0,
    updated_at: '2025-01-01T00:00:00Z',
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('posts the role with its resource type as a one-item list, and returns it camel-cased', async () => {
    const post = jest.fn().mockResolvedValue({ data: createdRole });
    mockHttpClient().mockReturnValue({ post });
    const { result } = renderHook(() => useCreateCustomRole(), { wrapper: createQueryClientWrapper() });

    let role;
    await act(async () => {
      role = await result.current.mutateAsync(request);
    });

    expect(post).toHaveBeenCalledWith(expect.stringMatching(/\/api\/authz\/v1\/roles\/$/), {
      display_name: 'Course designer',
      description: '',
      scope_types: [SCOPE_TYPES.COURSE],
      permissions: ['courses.view_course', 'courses.edit_course_content'],
    });
    expect(role).toMatchObject({
      role: 'custom_course_designer', displayName: 'Course designer', definitionKind: 'user_defined', userCount: 0,
    });
  });

  it('sends the description when there is one', async () => {
    const post = jest.fn().mockResolvedValue({ data: createdRole });
    mockHttpClient().mockReturnValue({ post });
    const { result } = renderHook(() => useCreateCustomRole(), { wrapper: createQueryClientWrapper() });
    await act(async () => {
      await result.current.mutateAsync({ ...request, description: 'Designs course content' });
    });
    expect(post.mock.calls[0][1]).toMatchObject({ description: 'Designs course content' });
  });

  it('refreshes the catalog once the role is created', async () => {
    mockHttpClient().mockReturnValue({ post: jest.fn().mockResolvedValue({ data: createdRole }) });
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const invalidate = jest.spyOn(queryClient, 'invalidateQueries');
    const { result } = renderHook(() => useCreateCustomRole(), { wrapper: createQueryClientWrapper(queryClient) });

    await act(async () => {
      await result.current.mutateAsync(request);
    });

    expect(invalidate).toHaveBeenCalledWith({ queryKey: [expect.any(String), 'authz', 'catalog'] });
  });

  it('leaves the catalog alone when the role is rejected', async () => {
    mockHttpClient().mockReturnValue({ post: jest.fn().mockRejectedValue(new Error('Conflict')) });
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const invalidate = jest.spyOn(queryClient, 'invalidateQueries');
    const { result } = renderHook(() => useCreateCustomRole(), { wrapper: createQueryClientWrapper(queryClient) });

    await act(async () => {
      await expect(result.current.mutateAsync(request)).rejects.toThrow('Conflict');
    });

    expect(invalidate).not.toHaveBeenCalled();
  });
});

describe('useUpdateCustomRole', () => {
  const roleId = 'custom course/designer';
  const updatedRole = {
    ...buildRole(roleId, ['courses.view_course'], SCOPE_TYPES.COURSE),
    description: 'Designs course content',
    definition_kind: 'user_defined',
    user_count: 2,
    updated_at: '2025-01-02T00:00:00Z',
  };
  const roleUrl = /\/api\/authz\/v1\/roles\/custom%20course%2Fdesigner\/$/;

  const renderUpdate = (queryClient?: QueryClient) => renderHook(() => useUpdateCustomRole(), {
    wrapper: createQueryClientWrapper(queryClient),
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('patches only the description, with the role id encoded in the URL, and returns the role camel-cased', async () => {
    const patch = jest.fn().mockResolvedValue({ data: updatedRole });
    mockHttpClient().mockReturnValue({ patch });
    const { result } = renderUpdate();
    let role;
    await act(async () => {
      role = await result.current.mutateAsync({ roleId, description: 'Designs course content' });
    });
    expect(patch).toHaveBeenCalledWith(expect.stringMatching(roleUrl), { description: 'Designs course content' });
    expect(role).toMatchObject({ definitionKind: 'user_defined', userCount: 2, updatedAt: '2025-01-02T00:00:00Z' });
  });

  it('sends an empty description, which clears it', async () => {
    const patch = jest.fn().mockResolvedValue({ data: updatedRole });
    mockHttpClient().mockReturnValue({ patch });
    const { result } = renderUpdate();
    await act(async () => {
      await result.current.mutateAsync({ roleId, description: '' });
    });
    expect(patch).toHaveBeenCalledWith(expect.stringMatching(roleUrl), { description: '' });
  });

  it('patches only the permissions', async () => {
    const patch = jest.fn().mockResolvedValue({ data: updatedRole });
    mockHttpClient().mockReturnValue({ patch });
    const { result } = renderUpdate();
    await act(async () => {
      await result.current.mutateAsync({ roleId, permissions: ['courses.view_course'] });
    });
    expect(patch).toHaveBeenCalledWith(expect.stringMatching(roleUrl), { permissions: ['courses.view_course'] });
  });

  it('patches the description and the permissions together', async () => {
    const patch = jest.fn().mockResolvedValue({ data: updatedRole });
    mockHttpClient().mockReturnValue({ patch });
    const { result } = renderUpdate();
    await act(async () => {
      await result.current.mutateAsync({ roleId, description: 'New', permissions: [] });
    });
    expect(patch).toHaveBeenCalledWith(expect.stringMatching(roleUrl), { description: 'New', permissions: [] });
  });

  it('refreshes the catalog once the role is saved', async () => {
    mockHttpClient().mockReturnValue({ patch: jest.fn().mockResolvedValue({ data: updatedRole }) });
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const invalidate = jest.spyOn(queryClient, 'invalidateQueries');
    const { result } = renderUpdate(queryClient);
    await act(async () => {
      await result.current.mutateAsync({ roleId, description: 'New' });
    });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: [expect.any(String), 'authz', 'catalog'] });
  });

  it('leaves the catalog alone when the save is rejected', async () => {
    mockHttpClient().mockReturnValue({ patch: jest.fn().mockRejectedValue(new Error('Bad Request')) });
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const invalidate = jest.spyOn(queryClient, 'invalidateQueries');
    const { result } = renderUpdate(queryClient);
    await act(async () => {
      await expect(result.current.mutateAsync({ roleId, description: 'New' })).rejects.toThrow('Bad Request');
    });
    expect(invalidate).not.toHaveBeenCalled();
  });
});
