import type { ReactNode } from 'react';
import { useIntl } from '@openedx/frontend-base';
import {
  ActionRow, AlertModal, Icon, ModalDialog, Stack, StatefulButton,
} from '@openedx/paragon';
import { SpinnerSimple } from '@openedx/paragon/icons';
import { getAggregateScopeType, getScopeType } from '@src/authz-module/constants';
import { useRevokeUserRoles } from '@src/authz-module/data/hooks';
import baseMessages from '@src/authz-module/messages';
import { useToastManager } from '@src/components/ToastManager/ToastManagerContext';
import type { RoleAssignment } from '@src/types';
import messages from '../messages';

interface RevokeAssignmentModalProps {
  /** The assignment to revoke; the modal is open while there is one. */
  assignment: RoleAssignment | null;
  /** Display name of the role, shown in place of its id. */
  roleName: string;
  close: () => void;
}

/**
 * Confirms revoking one member's role in one scope, then revokes it. Only that assignment is
 * removed; the member keeps the role in other scopes and any other roles. The revoke hook
 * refreshes the members list and the role counts. The modal stays open on failure so the
 * user can retry from the toast or cancel.
 */
const RevokeAssignmentModal = ({ assignment, roleName, close }: RevokeAssignmentModalProps) => {
  const intl = useIntl();
  const { showToast, showErrorToast, Bold, Br } = useToastManager();
  const { mutateAsync: revokeUserRoles, isPending } = useRevokeUserRoles();

  const handleRevoke = async () => {
    if (!assignment) return;
    const { username, scope } = assignment;
    let response;
    try {
      response = await revokeUserRoles({ data: { users: username, role: assignment.role, scope } });
    } catch (error) {
      showErrorToast(error, handleRevoke);
      return;
    }
    // The endpoint answers 200 and lists per-user failures in `errors`.
    if (response.errors.length) {
      showToast({
        type: 'error',
        message: intl.formatMessage(baseMessages['authz.team.toast.default.error.message'], { Bold, Br }),
      });
      return;
    }
    showToast({
      type: 'success',
      message: intl.formatMessage(messages['authz.role.members.revoke.toast.success']),
    });
    close();
  };

  let question: ReactNode = null;
  let isAggregate = false;
  if (assignment) {
    const values = {
      Bold,
      username: assignment.username,
      role: roleName,
      scopeType: getScopeType(assignment.scope),
      org: assignment.orgDisplayName || assignment.org,
    };
    // A wildcard scope names no single resource, so the question says what it reaches instead.
    const aggregateType = getAggregateScopeType(assignment.scope, assignment.org);
    isAggregate = aggregateType !== null;
    if (aggregateType === 'org') {
      question = intl.formatMessage(messages['authz.role.members.revoke.modal.body.question.org'], values);
    } else if (aggregateType === 'platform') {
      question = intl.formatMessage(messages['authz.role.members.revoke.modal.body.question.platform'], values);
    } else {
      question = intl.formatMessage(messages['authz.role.members.revoke.modal.body.question'], {
        ...values, scope: assignment.scopeDisplayName || assignment.scope,
      });
    }
  }

  return (
    <AlertModal
      title={intl.formatMessage(messages['authz.role.members.revoke.modal.title'])}
      isOpen={assignment !== null}
      onClose={close}
      size="lg"
      hasCloseButton
      footerNode={(
        <ActionRow>
          <ModalDialog.CloseButton variant="tertiary">
            {intl.formatMessage(messages['authz.role.members.revoke.modal.button.cancel'])}
          </ModalDialog.CloseButton>
          <StatefulButton
            className="px-4"
            variant="danger"
            labels={{
              default: intl.formatMessage(messages['authz.role.members.revoke.modal.button.revoke']),
              pending: intl.formatMessage(messages['authz.role.members.revoke.modal.button.revoking']),
            }}
            icons={{ pending: <Icon src={SpinnerSimple} /> }}
            state={isPending ? 'pending' : 'default'}
            onClick={handleRevoke}
            disabledStates={['pending']}
          />
        </ActionRow>
      )}
      isOverflowVisible={false}
    >
      <Stack gap={3}>
        <p>{question}</p>
        <p>
          {intl.formatMessage(messages['authz.role.members.revoke.modal.body.consequence'], {
            isAggregate: String(isAggregate),
          })}
        </p>
      </Stack>
    </AlertModal>
  );
};

export default RevokeAssignmentModal;
