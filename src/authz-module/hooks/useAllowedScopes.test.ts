import { renderHook } from '@testing-library/react';
import { usePermissions } from '@openedx/frontend-base';
import { useAllowedScopes } from './useAllowedScopes';

jest.mock('@openedx/frontend-base', () => ({
  ...jest.requireActual('@openedx/frontend-base'),
  usePermissions: jest.fn(),
}));

const mockUsePermissions = usePermissions as jest.Mock;

const query = {
  'course-v1:MIT+*': { action: 'courses.manage_course_team', scope: 'course-v1:MIT+*' },
  'course-v1:HarvardX+*': { action: 'courses.manage_course_team', scope: 'course-v1:HarvardX+*' },
};

describe('useAllowedScopes', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('returns only the scopes whose check passed', () => {
    mockUsePermissions.mockReturnValue({ isLoading: false, 'course-v1:MIT+*': true, 'course-v1:HarvardX+*': false });

    const { result } = renderHook(() => useAllowedScopes(query));

    expect([...result.current.allowedScopes]).toEqual(['course-v1:MIT+*']);
    expect(mockUsePermissions).toHaveBeenCalledWith(query, true);
  });

  it('returns no scopes while the check is loading', () => {
    mockUsePermissions.mockReturnValue({ isLoading: true });

    const { result } = renderHook(() => useAllowedScopes(query));

    expect(result.current.isLoading).toBe(true);
    expect(result.current.allowedScopes.size).toBe(0);
  });

  it('keeps the same Set while the answer does not change', () => {
    // `usePermissions` returns a new object on every render.
    mockUsePermissions.mockImplementation(() => ({ isLoading: false, 'course-v1:MIT+*': true }));
    const { result, rerender } = renderHook(() => useAllowedScopes(query));
    const first = result.current.allowedScopes;

    rerender();

    expect(result.current.allowedScopes).toBe(first);
  });

  it('passes the failure through', () => {
    const error = new Error('Network error');
    mockUsePermissions.mockReturnValue({ isLoading: false, isError: true, error });

    const { result } = renderHook(() => useAllowedScopes(query));

    expect(result.current).toMatchObject({ isError: true, error });
    expect(result.current.allowedScopes.size).toBe(0);
  });
});
