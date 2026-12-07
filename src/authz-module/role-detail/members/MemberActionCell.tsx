import { useContext } from 'react';
import { SiteContext, useIntl } from '@openedx/frontend-base';
import { useNavigate } from 'react-router-dom';
import {
  Delete, Visibility,
} from '@openedx/paragon/icons';
import { Icon, IconButton } from '@openedx/paragon';
import type { DataTableCellProps } from '@openedx/paragon';
import {
  ADMIN_ROLES, SCOPE_TYPES, buildAuditUserPath, getScopeType,
} from '@src/authz-module/constants';
import { DisabledActionButton } from '@src/authz-module/components/TableCells';
import componentMessages from '@src/authz-module/components/messages';
import { useCourseAuthoringFlag } from '@src/authz-module/hooks/useCourseAuthoringFlag';
import messages from '../messages';
import type { RoleAssignment, RoleAssignmentWithPermissions } from '@src/types';

type MemberActionCellProps = DataTableCellProps<RoleAssignmentWithPermissions> & {
  onClickDeleteButton: (member: RoleAssignment) => void;
};

/**
 * View and revoke actions for one row of the role's members table. Revoke follows the same
 * rules as the audit-user page: it needs the manage team permission of the row's scope, a
 * user can't revoke their own admin role, and a course still on the legacy roles
 * experience is managed from Studio.
 */
const MemberActionCell = ({
  row, onClickDeleteButton,
}: MemberActionCellProps) => {
  const { formatMessage } = useIntl();
  const navigate = useNavigate();
  const { authenticatedUser } = useContext(SiteContext);
  const { isCourseEnabled } = useCourseAuthoringFlag();
  const member = row.original;
  const deleteAlt = formatMessage(messages['authz.role.members.table.action.delete.alt'], { username: member.username });

  const handleDelete = () => onClickDeleteButton(member);

  const handleViewUser = () => {
    navigate(buildAuditUserPath(member.username));
  };

  let disabledDeleteTooltip: string | null = null;
  if (ADMIN_ROLES.includes(member.role) && member.username === authenticatedUser?.username) {
    disabledDeleteTooltip = formatMessage(componentMessages['authz.user.table.delete.action.adminrole.tooltip']);
  } else if (getScopeType(member.scope) === SCOPE_TYPES.COURSE && !isCourseEnabled(member.scope)) {
    disabledDeleteTooltip = formatMessage(componentMessages['authz.table.actions.course.disabled.tooltip']);
  }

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
      {disabledDeleteTooltip ? (
        <DisabledActionButton
          src={Delete}
          variant="danger"
          size="sm"
          alt={deleteAlt}
          tooltip={disabledDeleteTooltip}
        />
      ) : (
        <IconButton
          src={Delete}
          iconAs={Icon}
          variant="danger"
          onClick={handleDelete}
          disabled={!member.canManageScope}
          size="sm"
          alt={deleteAlt}
        />
      )}
    </div>
  );
};

export default MemberActionCell;
