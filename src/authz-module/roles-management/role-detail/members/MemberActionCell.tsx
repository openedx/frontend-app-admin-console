import { useContext } from 'react';
import { SiteContext, useIntl } from '@openedx/frontend-base';
import { useNavigate } from 'react-router-dom';
import { Visibility } from '@openedx/paragon/icons';
import { Icon, IconButton } from '@openedx/paragon';
import type { DataTableCellProps } from '@openedx/paragon';
import { buildAuditUserPath } from '@src/authz-module/constants';
import { ActionsCell } from '@src/authz-module/components/TableCells';
import messages from '@src/authz-module/roles-management/role-detail/messages';
import type { RoleAssignment, RoleAssignmentWithPermissions } from '@src/types';

type MemberActionCellProps = DataTableCellProps<RoleAssignmentWithPermissions> & {
  onClickDeleteButton: (member: RoleAssignment) => void;
};

/**
 * View and revoke actions for one row of the role's members table. Revoke is the audit-user
 * page's ActionsCell, so it follows the same rules: it needs the manage team permission of
 * the row's scope, a user can't revoke their own admin role, and a course still on the
 * legacy roles experience is managed from Studio.
 */
const MemberActionCell = ({
  row, onClickDeleteButton,
}: MemberActionCellProps) => {
  const { formatMessage } = useIntl();
  const navigate = useNavigate();
  const { authenticatedUser } = useContext(SiteContext);
  const member = row.original;

  const handleViewUser = () => {
    navigate(buildAuditUserPath(member.username));
  };

  return (
    <div className="d-flex gap-2 justify-content-center">
      <IconButton
        src={Visibility}
        className="role-detail-action-button"
        iconAs={Icon}
        variant="primary"
        size="sm"
        onClick={handleViewUser}
        alt={formatMessage(messages['authz.role.members.table.action.view.alt'], { username: member.username })}
      />
      <ActionsCell
        row={row}
        onClickDeleteButton={() => onClickDeleteButton(member)}
        isUserAuthenticatedPage={member.username === authenticatedUser?.username}
        deleteAlt={formatMessage(messages['authz.role.members.table.action.delete.alt'], { username: member.username })}
      />
    </div>
  );
};

export default MemberActionCell;
