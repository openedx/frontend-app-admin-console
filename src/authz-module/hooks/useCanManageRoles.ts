import { useContext } from 'react';
import { SiteContext } from '@openedx/frontend-base';

/**
 * Whether the user can create, edit, duplicate or remove roles.
 *
 * Only Django staff and superusers can (openedx-authz ADR 0036): there is no permission to check
 * for it. `administrator` is the staff flag of the user's access token.
 */
export const useCanManageRoles = (): boolean => {
  const { authenticatedUser } = useContext(SiteContext);
  return authenticatedUser?.administrator === true || authenticatedUser?.superuser === true;
};
