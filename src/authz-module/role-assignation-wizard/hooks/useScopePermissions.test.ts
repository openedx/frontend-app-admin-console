import { renderHook } from '@testing-library/react';
import { usePermissions } from '@openedx/frontend-base';
import { MANAGE_TEAM_ACTIONS, SCOPE_TYPES } from '@src/authz-module/constants';
import useScopePermissions from './useScopePermissions';

jest.mock('@openedx/frontend-base', () => ({
  ...jest.requireActual('@openedx/frontend-base'),
  usePermissions: jest.fn(),
}));

const mockUsePermissions = usePermissions as jest.Mock;

// The answer `usePermissions` gives once loaded: a boolean under each requested scope.
const allowScopes = (answers: Record<string, boolean>) => ({ isLoading: false, ...answers });

describe('useScopePermissions', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUsePermissions.mockReturnValue(allowScopes({}));
  });

  describe('hasPlatformPermission', () => {
    it('is true when the platform-wide scope is allowed', () => {
      mockUsePermissions.mockReturnValue(allowScopes({
        'course-v1:*': true,
        'course-v1:MIT+*': false,
      }));

      const { result } = renderHook(() => useScopePermissions({
        scopeType: SCOPE_TYPES.COURSE,
        orderedOrgs: ['MIT'],
      }));

      expect(result.current.hasPlatformPermission).toBe(true);
    });

    it('is false when the platform-wide scope is not allowed', () => {
      mockUsePermissions.mockReturnValue(allowScopes({
        'course-v1:*': false,
        'course-v1:MIT+*': true,
      }));

      const { result } = renderHook(() => useScopePermissions({
        scopeType: SCOPE_TYPES.COURSE,
        orderedOrgs: ['MIT'],
      }));

      expect(result.current.hasPlatformPermission).toBe(false);
    });

    it('is false when scopeType is undefined', () => {
      const { result } = renderHook(() => useScopePermissions({
        scopeType: undefined,
        orderedOrgs: ['MIT'],
      }));

      expect(result.current.hasPlatformPermission).toBe(false);
    });
  });

  describe('orgHasPermission', () => {
    it('returns empty map when orderedOrgs is empty', () => {
      const { result } = renderHook(() => useScopePermissions({
        scopeType: SCOPE_TYPES.COURSE,
        orderedOrgs: [],
      }));

      expect(result.current.orgHasPermission).toEqual({});
    });

    it('maps allowed responses by org slug for course context', () => {
      mockUsePermissions.mockReturnValue(allowScopes({
        'course-v1:*': false,
        'course-v1:MIT+*': true,
        'course-v1:HarvardX+*': false,
      }));

      const { result } = renderHook(() => useScopePermissions({
        scopeType: SCOPE_TYPES.COURSE,
        orderedOrgs: ['MIT', 'HarvardX'],
      }));

      expect(result.current.orgHasPermission).toEqual({ MIT: true, HarvardX: false });
    });

    it('maps allowed responses by org slug for library context', () => {
      mockUsePermissions.mockReturnValue(allowScopes({
        'lib:*': false,
        'lib:MIT:*': false,
        'lib:HarvardX:*': true,
      }));

      const { result } = renderHook(() => useScopePermissions({
        scopeType: SCOPE_TYPES.LIBRARY,
        orderedOrgs: ['MIT', 'HarvardX'],
      }));

      expect(result.current.orgHasPermission).toEqual({ MIT: false, HarvardX: true });
    });

    it('defaults to false when the response entry is missing', () => {
      mockUsePermissions.mockReturnValue(allowScopes({}));

      const { result } = renderHook(() => useScopePermissions({
        scopeType: SCOPE_TYPES.COURSE,
        orderedOrgs: ['MIT'],
      }));

      expect(result.current.orgHasPermission).toEqual({ MIT: false });
    });

    it('defaults to false while the permissions are loading', () => {
      mockUsePermissions.mockReturnValue({ isLoading: true });

      const { result } = renderHook(() => useScopePermissions({
        scopeType: SCOPE_TYPES.COURSE,
        orderedOrgs: ['MIT', 'HarvardX'],
      }));

      expect(result.current.orgHasPermission).toEqual({ MIT: false, HarvardX: false });
    });
  });

  describe('isLoading', () => {
    it('is true while the permissions are loading', () => {
      mockUsePermissions.mockReturnValue({ isLoading: true });

      const { result } = renderHook(() => useScopePermissions({
        scopeType: SCOPE_TYPES.COURSE,
        orderedOrgs: ['MIT'],
      }));

      expect(result.current.isLoading).toBe(true);
    });

    it('is false once the permissions are loaded', () => {
      const { result } = renderHook(() => useScopePermissions({
        scopeType: SCOPE_TYPES.COURSE,
        orderedOrgs: ['MIT'],
      }));

      expect(result.current.isLoading).toBe(false);
    });
  });

  describe('when the orgs change after an answer', () => {
    it('keeps the last answer while the new orgs are being checked', () => {
      mockUsePermissions.mockReturnValue(allowScopes({ 'course-v1:*': true, 'course-v1:MIT+*': true }));
      const { result, rerender } = renderHook((orderedOrgs: string[]) => useScopePermissions({
        scopeType: SCOPE_TYPES.COURSE,
        orderedOrgs,
      }), { initialProps: ['MIT'] });

      mockUsePermissions.mockReturnValue({ isLoading: true });
      rerender(['HarvardX', 'MIT']);

      expect(result.current.isLoading).toBe(false);
      expect(result.current.hasPlatformPermission).toBe(true);
      expect(result.current.orgHasPermission).toEqual({ HarvardX: false, MIT: true });
    });

    it('uses the new answer once the new orgs are checked', () => {
      mockUsePermissions.mockReturnValue(allowScopes({ 'course-v1:MIT+*': true }));
      const { result, rerender } = renderHook((orderedOrgs: string[]) => useScopePermissions({
        scopeType: SCOPE_TYPES.COURSE,
        orderedOrgs,
      }), { initialProps: ['MIT'] });

      mockUsePermissions.mockReturnValue({ isLoading: true });
      rerender(['HarvardX', 'MIT']);
      mockUsePermissions.mockReturnValue(allowScopes({ 'course-v1:HarvardX+*': true, 'course-v1:MIT+*': true }));
      rerender(['HarvardX', 'MIT']);

      expect(result.current.orgHasPermission).toEqual({ HarvardX: true, MIT: true });
    });

    it('is loading again when the scope type changes', () => {
      mockUsePermissions.mockReturnValue(allowScopes({ 'course-v1:MIT+*': true }));
      const { result, rerender } = renderHook((scopeType: string) => useScopePermissions({
        scopeType,
        orderedOrgs: ['MIT'],
      }), { initialProps: SCOPE_TYPES.COURSE });

      mockUsePermissions.mockReturnValue({ isLoading: true });
      rerender(SCOPE_TYPES.LIBRARY);

      expect(result.current.isLoading).toBe(true);
      expect(result.current.orgHasPermission).toEqual({ MIT: false });
    });
  });

  describe('permission request construction', () => {
    it('uses MANAGE_COURSE_TEAM action with the platform-wide and per-org course scopes', () => {
      renderHook(() => useScopePermissions({
        scopeType: SCOPE_TYPES.COURSE,
        orderedOrgs: ['MIT', 'HarvardX'],
      }));

      expect(mockUsePermissions).toHaveBeenCalledWith({
        'course-v1:*': { action: MANAGE_TEAM_ACTIONS[SCOPE_TYPES.COURSE], scope: 'course-v1:*' },
        'course-v1:MIT+*': { action: MANAGE_TEAM_ACTIONS[SCOPE_TYPES.COURSE], scope: 'course-v1:MIT+*' },
        'course-v1:HarvardX+*': { action: MANAGE_TEAM_ACTIONS[SCOPE_TYPES.COURSE], scope: 'course-v1:HarvardX+*' },
      }, true);
    });

    it('uses MANAGE_LIBRARY_TEAM action with the platform-wide and per-org lib scopes', () => {
      renderHook(() => useScopePermissions({
        scopeType: SCOPE_TYPES.LIBRARY,
        orderedOrgs: ['MIT', 'HarvardX'],
      }));

      expect(mockUsePermissions).toHaveBeenCalledWith({
        'lib:*': { action: MANAGE_TEAM_ACTIONS[SCOPE_TYPES.LIBRARY], scope: 'lib:*' },
        'lib:MIT:*': { action: MANAGE_TEAM_ACTIONS[SCOPE_TYPES.LIBRARY], scope: 'lib:MIT:*' },
        'lib:HarvardX:*': { action: MANAGE_TEAM_ACTIONS[SCOPE_TYPES.LIBRARY], scope: 'lib:HarvardX:*' },
      }, true);
    });

    it('validates only the platform-wide scope when orderedOrgs is empty', () => {
      renderHook(() => useScopePermissions({
        scopeType: SCOPE_TYPES.COURSE,
        orderedOrgs: [],
      }));

      expect(mockUsePermissions).toHaveBeenCalledWith({
        'course-v1:*': { action: MANAGE_TEAM_ACTIONS[SCOPE_TYPES.COURSE], scope: 'course-v1:*' },
      }, true);
    });

    it('requests no scopes when scopeType is undefined', () => {
      renderHook(() => useScopePermissions({
        scopeType: undefined,
        orderedOrgs: ['MIT'],
      }));

      expect(mockUsePermissions).toHaveBeenCalledWith({}, true);
    });
  });
});
