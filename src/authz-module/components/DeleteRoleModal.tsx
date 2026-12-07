import { useEffect, useRef, useState } from 'react';
import {
  ActionRow, Alert, AlertModal, Button, Form, Icon, ModalDialog, Spinner, Stack, StatefulButton,
} from '@openedx/paragon';
import { logError, useIntl } from '@openedx/frontend-base';
import { SpinnerSimple } from '@openedx/paragon/icons';
import type { Role } from '@src/authz-module/catalog';
import { useDeleteRole, useRole } from '@src/authz-module/data/hooks';
import baseMessages from '@src/authz-module/messages';
import { ERROR_TOAST_MAP, useToastManager } from '@src/components/ToastManager/ToastManagerContext';
import { getHttpErrorStatus } from '@src/data/utils';
import messages from './messages';

interface DeleteRoleModalProps {
  isOpen: boolean;
  role: Role;
  close: () => void;
  onDeleted?: () => void;
}

/**
 * Confirms deleting a custom role. Members are never revoked silently: a role with members is
 * only deleted with an explicit "Delete anyway", which sends `assignments=revoke`.
 */
const DeleteRoleModal = ({
  isOpen, role, close, onDeleted,
}: DeleteRoleModalProps) => {
  const intl = useIntl();
  const { showToast, Bold, Br } = useToastManager();
  const {
    mutateAsync: removeRole, isPending, error, reset,
  } = useDeleteRole();
  const liveRoleQuery = useRole(role.role, isOpen);
  const { data: liveRole, isFetching: isCountLoading, refetch: refetchLiveRole } = liveRoleQuery;
  const [isConfirmed, setIsConfirmed] = useState(false);
  // Kept while a refetch runs, so the checkbox only clears when the number actually changes.
  const userCount = liveRole?.userCount;
  const hasMembers = (userCount ?? 0) > 0;
  const isCountReady = liveRole !== undefined && !isCountLoading && !liveRoleQuery.isError;
  const canDelete = isCountReady && !isPending && (!hasMembers || isConfirmed);
  const isConflict = getHttpErrorStatus(error) === 409;
  const requestErrorRef = useRef<HTMLDivElement>(null);

  useEffect(() => setIsConfirmed(false), [userCount]);

  const handleClose = () => {
    setIsConfirmed(false);
    reset();
    close();
  };

  const handleDelete = async () => {
    if (!canDelete) return;
    try {
      await removeRole({ role: role.role, revokeAssignments: hasMembers });
    } catch (e) {
      // A 409 means members were assigned since the count loaded: load it again so the user
      // confirms the new number. Deleting does not refresh this query on its own.
      if (getHttpErrorStatus(e) === 409) {
        refetchLiveRole();
      } else {
        logError(e as Error);
      }
      return;
    }
    showToast({
      message: intl.formatMessage(messages['authz.delete.role.success'], { role: role.displayName }),
      type: 'success',
    });
    setIsConfirmed(false);
    reset();
    close();
    onDeleted?.();
  };

  /** A count that failed to load comes first: nothing can be deleted until it is retried. */
  let failure: { error: unknown; retry: () => void } | null = null;
  if (liveRoleQuery.isError && !isCountLoading) {
    failure = { error: liveRoleQuery.error, retry: () => refetchLiveRole() };
  } else if (error && !isConflict) {
    failure = { error, retry: handleDelete };
  }
  /** Same status-to-copy mapping the toasts use, so the wording stays consistent. */
  const failureStatus = failure ? getHttpErrorStatus(failure.error) : undefined;
  const failureMessageId = failure
    ? ((failureStatus !== undefined && ERROR_TOAST_MAP[failureStatus]) || ERROR_TOAST_MAP.DEFAULT).messageId
    : null;

  /** Put the failure under the keyboard, so Retry is the next thing reached. */
  useEffect(() => {
    if (failureMessageId) {
      requestErrorRef.current?.focus();
    }
  }, [failureMessageId, failure?.error]);

  const formattedCount = intl.formatNumber(userCount ?? 0, { minimumIntegerDigits: 2 });

  return (
    <AlertModal
      title={intl.formatMessage(messages['authz.delete.role.modal.title'], { role: role.displayName })}
      isOpen={isOpen}
      onClose={handleClose}
      size="lg"
      hasCloseButton
      footerNode={(
        <ActionRow className="p-3">
          <ModalDialog.CloseButton variant="tertiary" className="text-gray-700">
            {intl.formatMessage(messages['authz.manage.cancel.button'])}
          </ModalDialog.CloseButton>
          <ActionRow.Spacer />
          <StatefulButton
            className="px-4"
            variant="danger"
            labels={{
              default: intl.formatMessage(
                messages[hasMembers ? 'authz.delete.role.modal.button.delete.anyway' : 'authz.delete.role.modal.button.delete'],
              ),
              pending: intl.formatMessage(messages['authz.delete.role.modal.button.deleting']),
            }}
            icons={{ pending: <Icon src={SpinnerSimple} /> }}
            state={isPending ? 'pending' : (canDelete ? 'default' : 'unconfirmed')}
            onClick={handleDelete}
            disabledStates={['pending', 'unconfirmed']}
            disabled={!canDelete}
          />
        </ActionRow>
      )}
      isOverflowVisible={false}
    >
      <Stack className="mt-2" gap={3}>
        {isConflict && (
          <Alert variant="warning">{intl.formatMessage(messages['authz.delete.role.modal.conflict'])}</Alert>
        )}
        {failure && failureMessageId && (
          <Alert
            variant="danger"
            ref={requestErrorRef}
            tabIndex={-1}
            actions={[
              <Button key="retry" onClick={failure.retry} disabled={isPending || isCountLoading}>
                {intl.formatMessage(baseMessages['authz.team.toast.retry.label'])}
              </Button>,
            ]}
          >
            {intl.formatMessage(baseMessages[failureMessageId], { Bold, Br })}
          </Alert>
        )}
        {isCountLoading && (
          <Stack direction="horizontal" gap={2}>
            <Spinner animation="border" size="sm" />
            <span role="status">{intl.formatMessage(messages['authz.delete.role.modal.loading'])}</span>
          </Stack>
        )}
        {isCountReady && (
          <>
            <p>
              {hasMembers
                ? intl.formatMessage(messages['authz.delete.role.modal.body.members'], {
                    role: role.displayName,
                    count: userCount,
                    formattedCount,
                  })
                : intl.formatMessage(messages['authz.delete.role.modal.body.empty'])}
            </p>
            {hasMembers && (
              <Form.Checkbox
                checked={isConfirmed}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setIsConfirmed(e.target.checked)}
              >
                {intl.formatMessage(messages['authz.delete.role.modal.confirm.checkbox'], {
                  count: userCount,
                  formattedCount,
                })}
              </Form.Checkbox>
            )}
          </>
        )}
      </Stack>
    </AlertModal>
  );
};

export default DeleteRoleModal;
