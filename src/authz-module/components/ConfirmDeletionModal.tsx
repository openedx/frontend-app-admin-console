import {
  useEffect, useRef, useState, type ReactNode,
} from 'react';
import {
  ActionRow, Alert, AlertModal, Icon, ModalDialog, Stack,
  StatefulButton,
} from '@openedx/paragon';
import { logError, useIntl } from '@openedx/frontend-base';

import { SpinnerSimple } from '@openedx/paragon/icons';
import { formatErrorMessage } from '@src/components/ToastManager/ToastManagerContext';
import messages from './messages';

interface ConfirmDeletionModalProps {
  isOpen: boolean;
  close: () => void;
  /** Runs the deletion. A rejection is shown inside the modal, which stays open. */
  onSave: () => Promise<unknown>;
  isDeleting?: boolean;
  title: string;
  body: ReactNode;
  /** Labels of the confirm button, before and while the deletion runs. */
  labels: { default: string; pending: string };
}

/**
 * Confirms a deletion, then runs it through `onSave`. The caller closes it once the deletion
 * succeeds. It can't be closed while the deletion runs, so the request can't finish under the
 * next item's modal. A failure is shown inside the modal, not as a toast, because the modal
 * blocks the page behind it, a toast's Retry included; the confirm button stays available to
 * try again.
 */
const ConfirmDeletionModal = ({
  isOpen, close, onSave, isDeleting = false, title, body, labels,
}: ConfirmDeletionModalProps) => {
  const intl = useIntl();
  const [error, setError] = useState<ReactNode>(null);
  const errorRef = useRef<HTMLDivElement>(null);

  // Put the alert under the keyboard, so the user hears why nothing was deleted.
  useEffect(() => {
    if (error) {
      errorRef.current?.focus();
    }
  }, [error]);

  const handleSave = async () => {
    setError(null);
    try {
      await onSave();
    } catch (saveError) {
      logError(saveError as Error);
      setError(formatErrorMessage(intl, saveError));
    }
  };

  // The error is cleared so the next item's modal doesn't open with it.
  const handleClose = () => {
    if (isDeleting) return;
    setError(null);
    close();
  };

  return (
    <AlertModal
      title={title}
      isOpen={isOpen}
      onClose={handleClose}
      size="lg"
      hasCloseButton
      footerNode={(
        <ActionRow>
          <ModalDialog.CloseButton variant="tertiary" disabled={isDeleting}>
            {intl.formatMessage(messages['authz.manage.cancel.button'])}
          </ModalDialog.CloseButton>
          <StatefulButton
            className="px-4"
            variant="danger"
            labels={labels}
            icons={{
              pending: <Icon src={SpinnerSimple} />,
            }}
            state={isDeleting ? 'pending' : 'default'}
            onClick={handleSave}
            disabledStates={['pending']}
          />
        </ActionRow>
      )}
      isOverflowVisible={false}
    >
      <Stack gap={3}>
        {body}
        {error && (
          <Alert variant="danger" ref={errorRef} tabIndex={-1} className="mb-0">
            {error}
          </Alert>
        )}
      </Stack>
    </AlertModal>
  );
};

export default ConfirmDeletionModal;
