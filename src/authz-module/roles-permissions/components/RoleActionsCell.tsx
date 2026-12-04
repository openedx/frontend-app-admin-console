import { useIntl } from '@openedx/frontend-base';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Dropdown, Icon, IconButton, Stack,
} from '@openedx/paragon';
import { Edit, MoreVert, Visibility } from '@openedx/paragon/icons';

import { isCustomRole } from '@src/authz-module/catalog';
import messages from '@src/authz-module/roles-permissions/messages';
import { useRoleAssignment } from '@src/authz-module/roles-permissions/RoleAssignmentContext';
import type { RoleCellProps } from '@src/authz-module/roles-permissions/types';
import { buildRoleDetailPath } from '@src/authz-module/constants';
import DeleteRoleModal from '@src/authz-module/components/DeleteRoleModal';
import { useCanManageRoles } from '@src/authz-module/hooks/useCanManageRoles';

/**
 * Built-in roles can only be viewed; custom roles can be edited by users who can manage roles,
 * and are only viewed by the rest. Every role has the overflow menu.
 * "Duplicate" opens the create custom role wizard in clone mode with the row's role preselected,
 * and is disabled for users who cannot manage roles.
 * "Assign role" opens the wizard with the row's role preselected, and is hidden when the user
 * cannot assign that role.
 * Each label names the role, since react-bootstrap names the menu after its toggle and a screen
 * reader user moving through the table must tell the rows apart.
 *
 * "Delete" is for custom roles and users who can manage roles; it opens a confirmation modal.
 */
const RoleActionsCell = ({ row }: RoleCellProps) => {
  const { formatMessage } = useIntl();
  const navigate = useNavigate();
  const { canAssignRole, assignRole, duplicateRole } = useRoleAssignment();
  const canManageRoles = useCanManageRoles();
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  // Only custom roles are changeable, and only by users who manage roles. Everyone else gets the
  // view action, which still opens the role, and no delete action.
  const canManageRole = isCustomRole(row.original) && canManageRoles;
  const labelValues = { role: row.original.displayName };

  const handleViewEditRole = () => {
    navigate(buildRoleDetailPath(row.original.role));
  };

  return (
    <Stack direction="horizontal" gap={2} className="justify-content-center">
      <IconButton
        onClick={handleViewEditRole}
        src={canManageRole ? Edit : Visibility}
        iconAs={Icon}
        variant="primary"
        className="roles-table-action-button"
        size="sm"
        alt={formatMessage(messages[canManageRole ? 'authz.roles.table.action.edit.alt' : 'authz.roles.table.action.view.alt'], labelValues)}
      />
      <Dropdown drop="right">
        <Dropdown.Toggle
          id={`role-actions-${row.original.role}`}
          as={IconButton}
          src={MoreVert}
          iconAs={Icon}
          variant="dark"
          size="sm"
          alt={formatMessage(messages['authz.roles.table.action.more.alt'], labelValues)}
        />
        {/* Fixed positioning lets the menu escape the table container's overflow clipping. */}
        <Dropdown.Menu className="border-0 rounded shadow py-3" popperConfig={{ strategy: 'fixed' }}>
          <Dropdown.Item
            as="button"
            className="px-4 py-2"
            disabled={!canManageRoles}
            onClick={() => duplicateRole(row.original)}
          >
            {formatMessage(messages['authz.roles.table.action.duplicate'])}
          </Dropdown.Item>
          {canAssignRole(row.original) && (
            <Dropdown.Item as="button" className="px-4 py-2" onClick={() => assignRole(row.original)}>
              {formatMessage(messages['authz.roles.table.action.assign'])}
            </Dropdown.Item>
          )}
          {canManageRole && (
            <Dropdown.Item as="button" className="px-4 py-2" onClick={() => setIsDeleteOpen(true)}>
              {formatMessage(messages['authz.roles.table.action.delete'])}
            </Dropdown.Item>
          )}
        </Dropdown.Menu>
      </Dropdown>
      {canManageRole && (
        <DeleteRoleModal
          isOpen={isDeleteOpen}
          role={row.original}
          close={() => setIsDeleteOpen(false)}
        />
      )}
    </Stack>
  );
};

export default RoleActionsCell;
