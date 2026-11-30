import { ReactNode } from 'react';
import { renderHook } from '@testing-library/react';
import { SiteContext } from '@openedx/frontend-base';
import { authenticatedUser, mockAppContext } from '@src/testUtils';
import { useCanManageRoles } from './useCanManageRoles';

const renderWithUser = (user: typeof authenticatedUser | null) => renderHook(() => useCanManageRoles(), {
  wrapper: ({ children }: { children: ReactNode }) => (
    <SiteContext.Provider value={{ ...mockAppContext, authenticatedUser: user }}>{children}</SiteContext.Provider>
  ),
});

describe('useCanManageRoles', () => {
  it('allows staff users', () => {
    expect(renderWithUser({ ...authenticatedUser, administrator: true }).result.current).toBe(true);
  });

  it('rejects users who are not staff', () => {
    expect(renderWithUser({ ...authenticatedUser, administrator: false }).result.current).toBe(false);
  });

  it('rejects when there is no authenticated user', () => {
    expect(renderWithUser(null).result.current).toBe(false);
  });
});
