import { useState, type ComponentProps, type ComponentType } from 'react';
import { useIntl } from '@openedx/frontend-base';
import { Button } from '@openedx/paragon';
import { Plus } from '@openedx/paragon/icons';

import baseMessages from '@src/authz-module/messages';
import type { Role } from '@src/authz-module/catalog';
import { AssignRoleWizard, useAssignableRoleGroups } from '@src/authz-module/role-assignation-wizard';

interface AddRoleButtonProps {
  presetUsername?: string;
  /** Role the wizard opens with, locked so it can't change. The button hides if the user can't assign it. */
  presetRole?: Role;
  iconBefore?: ComponentType;
  variant?: ComponentProps<typeof Button>['variant'];
}

/**
 * Opens the role assignation wizard, hosting it so the admin stays on the current page.
 * `useAssignableRoleGroups` answers both whether this button shows and which roles the
 * wizard may offer, which keeps the wizard free of data concerns.
 *
 * The wizard is mounted only while open, never hidden: each opening gets its own state
 * and its own request state
 */
const AddRoleButton = ({
  presetUsername, presetRole, iconBefore = Plus, variant = 'primary',
}: AddRoleButtonProps) => {
  const intl = useIntl();
  const [isWizardOpen, setIsWizardOpen] = useState(false);

  const {
    canAssignRole, roleGroups, isLoading: isLoadingRoles, isError: isRolesError,
  } = useAssignableRoleGroups();

  // The first of the preset role's scope types where the user may assign it, as the roles table does.
  const presetScopeType = presetRole && roleGroups.find(({ scopeType, roles }) => (
    presetRole.scopeTypes.includes(scopeType) && roles.some(({ role }) => role === presetRole.role)
  ))?.scopeType;

  if (!canAssignRole || (presetRole && !presetScopeType)) {
    return null;
  }

  return (
    <>
      <Button
        size="sm"
        iconBefore={iconBefore}
        onClick={() => setIsWizardOpen(true)}
        variant={variant}
      >
        {intl.formatMessage(baseMessages['authz.management.assign.role.title'])}
      </Button>
      {isWizardOpen && (
        <AssignRoleWizard
          isOpen
          onClose={() => setIsWizardOpen(false)}
          initialUsers={presetUsername}
          initialRole={presetRole && presetScopeType ? { scopeType: presetScopeType, role: presetRole.role } : undefined}
          isRoleLocked={!!presetRole}
          roleGroups={roleGroups}
          isLoadingRoles={isLoadingRoles}
          isRolesError={isRolesError}
        />
      )}
    </>
  );
};

export default AddRoleButton;
