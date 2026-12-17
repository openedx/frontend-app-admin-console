import { getAuthenticatedHttpClient } from '@openedx/frontend-base';
import { mockHttpClient } from '@src/testUtils';
import {
  getUserAssignedRoles,
  assignTeamMembersRole,
  revokeUserRoles,
  getOrgs,
  getScopes,
  getRoleOptions,
  getCourseAuthoringFlagStates,
  getRoleAssignments,
  validateRoleName,
  deleteRole,
  getRole,
} from './api';
import { SCOPE_TYPES } from '../constants';

jest.mock('@openedx/frontend-base', () => ({
  ...jest.requireActual('@openedx/frontend-base'),
  getAuthenticatedHttpClient: jest.fn(),
}));

const mockQuerySettings = {
  roles: null,
  scopes: null,
  organizations: null,
  search: null,
  order: null,
  sortBy: null,
  pageSize: 10,
  pageIndex: 0,
};

describe('API functions', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getUserAssignedRoles', () => {
    it('should fetch user assignments successfully', async () => {
      const mockResponse = {
        data: {
          results: [
            { id: '1', role: 'admin', scope: 'lib:test' },
          ],
          count: 1,
        },
      };

      mockHttpClient().mockReturnValue({
        get: jest.fn().mockResolvedValue(mockResponse),
      });

      const result = await getUserAssignedRoles('testuser', mockQuerySettings);

      expect(result.results).toHaveLength(1);
      expect(result.count).toBe(1);
      expect(getAuthenticatedHttpClient).toHaveBeenCalled();
    });

    it('should handle all query parameters including organizations', async () => {
      const mockResponse = { data: { results: [], count: 0 } };
      const mockGet = jest.fn().mockResolvedValue(mockResponse);
      mockHttpClient().mockReturnValue({
        get: mockGet,
      });

      const queryWithAllParams = {
        roles: 'admin',
        organizations: 'edx,mit',
        search: 'library',
        sortBy: 'role',
        order: 'asc' as const,
        scopes: null,
        pageSize: 15,
        pageIndex: 1,
      };

      await getUserAssignedRoles('testuser', queryWithAllParams);

      expect(mockGet).toHaveBeenCalled();
      const calledUrl = mockGet.mock.calls[0][0];
      expect(calledUrl.toString()).toContain('roles=admin');
      expect(calledUrl.toString()).toContain('orgs=edx%2Cmit');
      expect(calledUrl.toString()).toContain('search=library');
      expect(calledUrl.toString()).toContain('sort_by=role');
      expect(calledUrl.toString()).toContain('order=asc');
    });
  });

  describe('getRoleAssignments', () => {
    const requestedUrl = (mockGet: jest.Mock) => new URL(mockGet.mock.calls[0][0].toString());

    it('lists the assignments of one role from the assignments endpoint', async () => {
      const results = [{
        username: 'jdoe', full_name: 'John Doe', email: 'jdoe@example.com', role: 'course_staff',
        org: 'OpenedX', org_display_name: 'Open edX', scope: 'course-v1:OpenedX+DemoX+Demo', scope_display_name: 'Demo Course', permission_count: 5,
      }];
      const mockGet = jest.fn().mockResolvedValue({ data: { results, count: 1, next: null, previous: null } });
      mockHttpClient().mockReturnValue({ get: mockGet });

      const result = await getRoleAssignments('course_staff', mockQuerySettings);

      const url = requestedUrl(mockGet);
      expect(url.pathname).toBe('/api/authz/v1/assignments/');
      expect(url.searchParams.get('roles')).toBe('course_staff');
      expect(result.count).toBe(1);
      expect(result.results[0]).toMatchObject({
        fullName: 'John Doe', orgDisplayName: 'Open edX', scopeDisplayName: 'Demo Course', permissionCount: 5,
      });
    });

    it('always filters by the given role, even if the settings name other roles', async () => {
      const mockGet = jest.fn().mockResolvedValue({ data: { results: [], count: 0 } });
      mockHttpClient().mockReturnValue({ get: mockGet });

      await getRoleAssignments('course_staff', { ...mockQuerySettings, roles: 'course_admin,library_admin' });

      expect(requestedUrl(mockGet).searchParams.getAll('roles')).toEqual(['course_staff']);
    });

    it('sends the table filters, sorting and pagination', async () => {
      const mockGet = jest.fn().mockResolvedValue({ data: { results: [], count: 0 } });
      mockHttpClient().mockReturnValue({ get: mockGet });

      await getRoleAssignments('course_staff', {
        ...mockQuerySettings,
        scopes: 'lib:OpenedX:CONTENT',
        organizations: 'OpenedX',
        search: 'jdoe',
        sortBy: 'username',
        order: 'desc',
        pageSize: 10,
        pageIndex: 2,
      });

      const params = requestedUrl(mockGet).searchParams;
      expect(Object.fromEntries(params)).toEqual({
        roles: 'course_staff',
        scopes: 'lib:OpenedX:CONTENT',
        orgs: 'OpenedX',
        search: 'jdoe',
        sort_by: 'username',
        order: 'desc',
        page_size: '10',
        page: '3',
      });
    });
  });

  describe('assignTeamMembersRole', () => {
    it('should assign role successfully', async () => {
      const mockResponse = {
        data: {
          completed: [{ userIdentifier: 'user1', status: 'role_added' }],
          errors: [],
        },
      };

      mockHttpClient().mockReturnValue({
        put: jest.fn().mockResolvedValue(mockResponse),
      });

      const requestData = {
        users: ['user1'],
        role: 'admin',
        scopes: ['lib:123'],
      };

      const result = await assignTeamMembersRole(requestData);

      expect(result.completed).toHaveLength(1);
      expect(result.errors).toHaveLength(0);
      expect(getAuthenticatedHttpClient).toHaveBeenCalled();
    });
  });

  describe('revokeUserRoles', () => {
    it('should revoke role successfully', async () => {
      const mockResponse = {
        data: {
          completed: [{ userIdentifiers: 'user1', status: 'role_removed' }],
          errors: [],
        },
      };

      mockHttpClient().mockReturnValue({
        delete: jest.fn().mockResolvedValue(mockResponse),
      });

      const requestData = {
        users: 'user1',
        role: 'admin',
        scope: 'lib:123',
      };

      const result = await revokeUserRoles(requestData);

      expect(result.completed).toHaveLength(1);
      expect(result.errors).toHaveLength(0);
      expect(getAuthenticatedHttpClient).toHaveBeenCalled();
    });
  });

  describe('getRole', () => {
    it('fetches the role and camel-cases it', async () => {
      const get = jest.fn().mockResolvedValue({ data: { role: 'custom_designer', user_count: 5 } });
      mockHttpClient().mockReturnValue({ get });

      const result = await getRole('custom_designer');

      expect(get).toHaveBeenCalledWith('http://localhost:8000/api/authz/v1/roles/custom_designer/');
      expect(result).toEqual({ role: 'custom_designer', userCount: 5 });
    });

    it('encodes the role id', async () => {
      const get = jest.fn().mockResolvedValue({ data: {} });
      mockHttpClient().mockReturnValue({ get });

      await getRole('a/b c');

      expect(get).toHaveBeenCalledWith('http://localhost:8000/api/authz/v1/roles/a%2Fb%20c/');
    });

    it('propagates the server error', async () => {
      const error = { response: { status: 404 } };
      mockHttpClient().mockReturnValue({ get: jest.fn().mockRejectedValue(error) });

      await expect(getRole('missing')).rejects.toBe(error);
    });
  });

  describe('deleteRole', () => {
    it('deletes a role without members with no query params', async () => {
      const mockDelete = jest.fn().mockResolvedValue({ status: 204 });
      mockHttpClient().mockReturnValue({ delete: mockDelete });

      await deleteRole({ role: 'custom_designer' });

      expect(mockDelete).toHaveBeenCalledWith('http://localhost:8000/api/authz/v1/roles/custom_designer/');
    });

    it('sends assignments=revoke when revoking members', async () => {
      const mockDelete = jest.fn().mockResolvedValue({ status: 204 });
      mockHttpClient().mockReturnValue({ delete: mockDelete });

      await deleteRole({ role: 'custom_designer', revokeAssignments: true });

      expect(mockDelete).toHaveBeenCalledWith(
        'http://localhost:8000/api/authz/v1/roles/custom_designer/?assignments=revoke',
      );
    });

    it('encodes the role id and passes the URL as a string', async () => {
      const mockDelete = jest.fn().mockResolvedValue({ status: 204 });
      mockHttpClient().mockReturnValue({ delete: mockDelete });

      await deleteRole({ role: 'a/b c' });

      expect(mockDelete).toHaveBeenCalledWith('http://localhost:8000/api/authz/v1/roles/a%2Fb%20c/');
    });

    it('propagates the server error', async () => {
      const error = { response: { status: 409 } };
      mockHttpClient().mockReturnValue({ delete: jest.fn().mockRejectedValue(error) });

      await expect(deleteRole({ role: 'custom_designer' })).rejects.toBe(error);
    });
  });

  describe('getOrgs', () => {
    it('should fetch organizations successfully', async () => {
      const mockResponse = {
        data: {
          results: [
            { shortName: 'org1', name: 'Organization 1' },
          ],
          count: 1,
        },
      };

      mockHttpClient().mockReturnValue({
        get: jest.fn().mockResolvedValue(mockResponse),
      });

      const result = await getOrgs();

      expect(result.results).toHaveLength(1);
      expect(result.count).toBe(1);
      expect(getAuthenticatedHttpClient).toHaveBeenCalled();
    });

    it('should handle search, page, and pageSize parameters', async () => {
      const mockResponse = { data: { results: [], count: 0 } };
      const mockGet = jest.fn().mockResolvedValue(mockResponse);
      mockHttpClient().mockReturnValue({
        get: mockGet,
      });

      await getOrgs('test org', 2, 25);

      expect(mockGet).toHaveBeenCalled();
      const calledUrl = mockGet.mock.calls[0][0];
      expect(calledUrl.toString()).toContain('search=test+org');
      expect(calledUrl.toString()).toContain('page=2');
      expect(calledUrl.toString()).toContain('page_size=25');
    });
  });

  describe('getScopes', () => {
    it('should fetch scopes successfully', async () => {
      const mockResponse = {
        data: {
          results: [
            { displayName: 'Library 1', scope: 'lib:test1' },
          ],
          count: 1,
          next: null,
          previous: null,
        },
      };

      mockHttpClient().mockReturnValue({
        get: jest.fn().mockResolvedValue(mockResponse),
      });

      const result = await getScopes({});

      expect(result.results).toHaveLength(1);
      expect(getAuthenticatedHttpClient).toHaveBeenCalled();
    });

    it('should handle search, page, and pageSize parameters', async () => {
      const mockResponse = {
        data: {
          results: [], count: 0, next: null, previous: null,
        },
      };
      const mockGet = jest.fn().mockResolvedValue(mockResponse);
      mockHttpClient().mockReturnValue({
        get: mockGet,
      });

      await getScopes({ search: 'library', page: 3, pageSize: 50 });

      expect(mockGet).toHaveBeenCalled();
      const calledUrl = mockGet.mock.calls[0][0];
      expect(calledUrl.toString()).toContain('search=library');
      expect(calledUrl.toString()).toContain('page=3');
      expect(calledUrl.toString()).toContain('page_size=50');
    });

    it('filters the scopes by scope type', async () => {
      const mockGet = jest.fn().mockResolvedValue({
        data: {
          results: [], count: 0, next: null, previous: null,
        },
      });
      mockHttpClient().mockReturnValue({ get: mockGet });

      await getScopes({ scopeType: SCOPE_TYPES.LIBRARY });

      const calledUrl = new URL(mockGet.mock.calls[0][0]);
      expect(calledUrl.searchParams.get('scope_type')).toBe(SCOPE_TYPES.LIBRARY);
    });
  });

  describe('getCourseAuthoringFlagStates', () => {
    it('should fetch the flag states and camel-case the response', async () => {
      const mockResponse = {
        data: {
          global: false,
          org_overrides: { on: ['Demo'], off: [] },
          course_overrides: { on: [], off: ['course-v1:testing+CT01+CT01-2024'] },
        },
      };
      const mockGet = jest.fn().mockResolvedValue(mockResponse);
      mockHttpClient().mockReturnValue({ get: mockGet });

      const result = await getCourseAuthoringFlagStates();

      expect(getAuthenticatedHttpClient).toHaveBeenCalled();
      const calledUrl = mockGet.mock.calls[0][0];
      expect(calledUrl.toString()).toContain('/api/authz/v1/waffle-flag-states/');
      expect(result).toEqual({
        global: false,
        orgOverrides: { on: ['Demo'], off: [] },
        courseOverrides: { on: [], off: ['course-v1:testing+CT01+CT01-2024'] },
      });
    });
  });

  describe('validateRoleName', () => {
    it('posts the name as display_name and returns the result', async () => {
      const post = jest.fn().mockResolvedValue({
        data: {
          displayName: 'Library Designer', available: false, reason: 'taken', message: 'taken',
        },
      });
      mockHttpClient().mockReturnValue({ post });

      const result = await validateRoleName('Library Designer');

      expect(post).toHaveBeenCalledWith(
        expect.stringContaining('/api/authz/v1/roles/validate-name/'),
        { display_name: 'Library Designer' },
      );
      expect(result.available).toBe(false);
      expect(result.reason).toBe('taken');
    });
  });

  describe('getRoleOptions', () => {
    it('sends search, scope types and pagination, and camel-cases the response', async () => {
      const get = jest.fn().mockResolvedValue({
        data: {
          count: 1,
          next: null,
          previous: null,
          results: [{
            role: 'library_admin', display_name: 'Library Admin', definition_kind: 'static', scope_types: ['lib'],
          }],
        },
      });
      mockHttpClient().mockReturnValue({ get });
      const result = await getRoleOptions({
        search: 'admin', scopeTypes: ['course-v1', 'lib'], page: 2, pageSize: 5,
      });
      const calledUrl = get.mock.calls[0][0] as URL;
      expect(calledUrl.pathname).toBe('/api/authz/v1/role-options/');
      expect(calledUrl.searchParams.get('search')).toBe('admin');
      expect(calledUrl.searchParams.get('scope_types')).toBe('course-v1,lib');
      expect(calledUrl.searchParams.get('page')).toBe('2');
      expect(calledUrl.searchParams.get('page_size')).toBe('5');
      expect(result.results[0].displayName).toBe('Library Admin');
      expect(result.results[0].scopeTypes).toEqual(['lib']);
    });

    it('omits search and scope types when not given', async () => {
      const get = jest.fn().mockResolvedValue({ data: { count: 0, next: null, previous: null, results: [] } });
      mockHttpClient().mockReturnValue({ get });
      await getRoleOptions({});
      const calledUrl = get.mock.calls[0][0] as URL;
      expect(calledUrl.searchParams.has('search')).toBe(false);
      expect(calledUrl.searchParams.has('scope_types')).toBe(false);
      expect(calledUrl.searchParams.get('page')).toBe('1');
      expect(calledUrl.searchParams.get('page_size')).toBe('10');
    });
  });
});
