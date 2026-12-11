import type { ComponentProps, ComponentType } from 'react';
import { useIntl } from '@openedx/frontend-base';
import { Button } from '@openedx/paragon';
import { Add } from '@openedx/paragon/icons';

import baseMessages from '@src/authz-module/messages';
import type { Role } from '@src/authz-module/catalog';
import { useAssignableRoleGroups, useAssignRoleWizard } from '@src/authz-module/role-assignation-wizard';

interface AddRoleButtonProps {
  presetUsername?: string;
  /** Role the wizard opens with, locked so it can't change. The button hides if the user can't assign it. */
  presetRole?: Role;
  iconBefore?: ComponentType;
  variant?: ComponentProps<typeof Button>['variant'];
}

/**
 * Opens the role assignation wizard hosted by the page's `AssignRoleWizardProvider`, so the
 * admin stays on the current page. `useAssignableRoleGroups` answers whether this button shows.
 */
const AddRoleButton = ({
  presetUsername, presetRole, iconBefore = Add, variant = 'primary',
}: AddRoleButtonProps) => {
  const intl = useIntl();
  const { openAssignRoleWizard } = useAssignRoleWizard();

  const { canAssignRole, getAssignableScopeType } = useAssignableRoleGroups();

  const presetScopeType = presetRole && getAssignableScopeType(presetRole);

  if (!canAssignRole || (presetRole && !presetScopeType)) {
    return null;
  }

  return (
    <Button
      size="sm"
      iconBefore={iconBefore}
      onClick={() => openAssignRoleWizard({ initialUsers: presetUsername, presetRole })}
      variant={variant}
    >
      {intl.formatMessage(baseMessages['authz.management.assign.role.title'])}
    </Button>
  );
};

export default AddRoleButton;
