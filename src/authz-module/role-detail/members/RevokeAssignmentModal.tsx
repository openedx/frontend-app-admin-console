import {
  useEffect, useRef, useState, type ReactNode,
} from 'react';
import { logError, useIntl } from '@openedx/frontend-base';
import {
  ActionRow, Alert, AlertModal, Icon, ModalDialog, Stack, StatefulButton,
} from '@openedx/paragon';
import { SpinnerSimple } from '@openedx/paragon/icons';
import { getAggregateScopeType } from '@src/authz-module/constants';
import { useRevokeUserRoles } from '@src/authz-module/data/hooks';
import baseMessages from '@src/authz-module/messages';
import { formatAssignmentScopeMessage } from '@src/authz-module/utils';
import { ERROR_TOAST_MAP, useToastManager } from '@src/components/ToastManager/ToastManagerContext';
import { getHttpErrorStatus } from '@src/data/utils';
import type { RoleAssignment } from '@src/types';
import messages from '../messages';

interface RevokeAssignmentModalProps {
  /** The assignment to revoke; the modal is open while there is one. */
  assignment: RoleAssignment | null;
  /** Display name of the role, shown in place of its id. */
  roleName: string;
  close: () => void;
}

const QUESTION_MESSAGES = {
  single: messages['authz.role.members.revoke.modal.body.question'],
  org: messages['authz.role.members.revoke.modal.body.question.org'],
  platform: messages['authz.role.members.revoke.modal.body.question.platform'],
};

/**
 * Confirms revoking one member's role in one scope, then revokes it. Only that assignment is
 * removed; the member keeps the role in other scopes and any other roles. The revoke hook
 * refreshes the members list and the role counts. It can't be closed while the request runs.
 * A failure is shown inside the modal, not as a toast, because the modal blocks the page behind
 * it, a toast's Retry included; "Revoke access" stays available to try again.
 */
const RevokeAssignmentModal = ({ assignment, roleName, close }: RevokeAssignmentModalProps) => {
  const intl = useIntl();
  const { showToast, Bold, Br } = useToastManager();
  const { mutateAsync: revokeUserRoles, isPending } = useRevokeUserRoles();
  const [revokeError, setRevokeError] = useState<ReactNode>(null);
  const revokeErrorRef = useRef<HTMLDivElement>(null);

  // Put the alert under the keyboard, so the user hears why the role wasn't revoked.
  useEffect(() => {
    if (revokeError) {
      revokeErrorRef.current?.focus();
    }
  }, [revokeError]);

  const handleRevoke = async () => {
    if (!assignment) return;
    setRevokeError(null);
    const { username, scope } = assignment;
    let response;
    try {
      response = await revokeUserRoles({ data: { users: username, role: assignment.role, scope } });
    } catch (error) {
      // Same status-to-copy mapping the toasts use, so the wording stays consistent.
      logError(error as Error);
      const status = getHttpErrorStatus(error);
      const { messageId } = (status !== undefined && ERROR_TOAST_MAP[status]) || ERROR_TOAST_MAP.DEFAULT;
      setRevokeError(intl.formatMessage(baseMessages[messageId], { Bold, Br }));
      return;
    }
    // The endpoint answers 200 and lists per-user failures in `errors`.
    if (response.errors.length) {
      setRevokeError(intl.formatMessage(baseMessages['authz.team.toast.default.error.message'], { Bold, Br }));
      return;
    }
    showToast({
      type: 'success',
      message: intl.formatMessage(messages['authz.role.members.revoke.toast.success']),
    });
    close();
  };

  // The mutation outlives the assignment shown, so closing mid-request would let the next
  // member's modal open as "Revoking" and be closed by this request's success. The error is
  // cleared so the next member's modal doesn't open with it.
  const handleClose = () => {
    if (isPending) return;
    setRevokeError(null);
    close();
  };

  const question = assignment && formatAssignmentScopeMessage(intl, QUESTION_MESSAGES, assignment, {
    Bold,
    username: assignment.username,
    role: roleName,
    org: assignment.orgDisplayName || assignment.org,
  });
  const isAggregate = !!assignment && getAggregateScopeType(assignment.scope, assignment.org) !== null;

  return (
    <AlertModal
      title={intl.formatMessage(messages['authz.role.members.revoke.modal.title'])}
      isOpen={assignment !== null}
      onClose={handleClose}
      size="lg"
      hasCloseButton
      footerNode={(
        <ActionRow>
          <ModalDialog.CloseButton variant="tertiary" disabled={isPending}>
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
        {revokeError && (
          <Alert variant="danger" ref={revokeErrorRef} tabIndex={-1} className="mb-0">
            {revokeError}
          </Alert>
        )}
      </Stack>
    </AlertModal>
  );
};

export default RevokeAssignmentModal;
