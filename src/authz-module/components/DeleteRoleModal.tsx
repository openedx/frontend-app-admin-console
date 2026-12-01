import { useEffect, useState } from 'react';
import {
  ActionRow, Alert, AlertModal, Form, Icon, ModalDialog, Stack, StatefulButton,
} from '@openedx/paragon';
import { useIntl } from '@openedx/frontend-base';
import { SpinnerSimple } from '@openedx/paragon/icons';
import type { Role } from '@src/authz-module/catalog';
import { useDeleteRole } from '@src/authz-module/data/hooks';
import { useToastManager } from '@src/components/ToastManager/ToastManagerContext';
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
 * only deleted with an explicit "Delete anyway", which sends `assignments=revoke`. If members
 * were assigned after the page loaded, the server answers 409 and removes nothing; the catalog
 * refetch then updates the count and the modal asks again. Revoking members also needs the
 * checkbox, which clears whenever the count changes so the user confirms the number they see.
 */
const DeleteRoleModal = ({
  isOpen, role, close, onDeleted,
}: DeleteRoleModalProps) => {
  const intl = useIntl();
  const { showToast, showErrorToast } = useToastManager();
  const {
    mutateAsync: removeRole, isPending, error, reset,
  } = useDeleteRole();
  const [isConfirmed, setIsConfirmed] = useState(false);
  const hasMembers = role.userCount > 0;
  const isConflict = getHttpErrorStatus(error) === 409;

  useEffect(() => setIsConfirmed(false), [role.userCount]);

  const handleClose = () => {
    setIsConfirmed(false);
    reset();
    close();
  };

  const handleDelete = async () => {
    try {
      await removeRole({ role: role.role, revokeAssignments: hasMembers });
    } catch (e) {
      if (getHttpErrorStatus(e) !== 409) {
        showErrorToast(e, handleDelete);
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
            state={isPending ? 'pending' : (hasMembers && !isConfirmed ? 'unconfirmed' : 'default')}
            onClick={handleDelete}
            disabledStates={['pending', 'unconfirmed']}
            disabled={hasMembers && !isConfirmed}
          />
        </ActionRow>
      )}
      isOverflowVisible={false}
    >
      <Stack className="mt-2" gap={3}>
        {isConflict && (
          <Alert variant="warning">{intl.formatMessage(messages['authz.delete.role.modal.conflict'])}</Alert>
        )}
        <p>
          {hasMembers
            ? intl.formatMessage(messages['authz.delete.role.modal.body.members'], {
                role: role.displayName,
                count: role.userCount,
                formattedCount: intl.formatNumber(role.userCount, { minimumIntegerDigits: 2 }),
              })
            : intl.formatMessage(messages['authz.delete.role.modal.body.empty'])}
        </p>
        {hasMembers && (
          <Form.Checkbox
            checked={isConfirmed}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setIsConfirmed(e.target.checked)}
          >
            {intl.formatMessage(messages['authz.delete.role.modal.confirm.checkbox'], {
              count: role.userCount,
              formattedCount: intl.formatNumber(role.userCount, { minimumIntegerDigits: 2 }),
            })}
          </Form.Checkbox>
        )}
      </Stack>
    </AlertModal>
  );
};

export default DeleteRoleModal;
