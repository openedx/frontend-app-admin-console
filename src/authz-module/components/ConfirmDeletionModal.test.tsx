import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWrapper } from '@src/testUtils';
import ConfirmDeletionModal from './ConfirmDeletionModal';

type Props = Parameters<typeof ConfirmDeletionModal>[0];

const renderModal = (props: Partial<Props> = {}) => {
  const close = jest.fn();
  const onSave = jest.fn().mockResolvedValue(undefined);
  const result = renderWrapper(
    <ConfirmDeletionModal
      isOpen
      close={close}
      onSave={onSave}
      title="Delete thing?"
      body={<p>Are you sure you want to delete the thing?</p>}
      labels={{ default: 'Delete', pending: 'Deleting' }}
      {...props}
    />,
  );
  return { close, onSave, ...result };
};

const confirmButton = () => screen.getByRole('button', { name: 'Delete' });

/** The error alert inside the dialog; toasts would sit outside it, under the backdrop. */
const findDialogAlert = () => within(screen.getByRole('dialog')).findByRole('alert');

describe('ConfirmDeletionModal', () => {
  it('shows the title, body and confirm label it is given', () => {
    renderModal();
    const dialog = screen.getByRole('dialog', { name: 'Delete thing?' });
    expect(dialog).toHaveTextContent('Are you sure you want to delete the thing?');
    expect(within(dialog).getByRole('button', { name: 'Delete' })).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'Cancel' })).toBeInTheDocument();
  });

  it('is not shown while closed', () => {
    renderModal({ isOpen: false });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('runs onSave from the confirm button', async () => {
    const user = userEvent.setup();
    const { onSave } = renderModal();
    await user.click(confirmButton());
    expect(onSave).toHaveBeenCalledTimes(1);
  });

  it('closes on Cancel without running onSave', async () => {
    const user = userEvent.setup();
    const { close, onSave } = renderModal();
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(close).toHaveBeenCalled();
    expect(onSave).not.toHaveBeenCalled();
  });

  describe('while deleting', () => {
    it('shows the pending label, disabled', () => {
      renderModal({ isDeleting: true });
      expect(screen.getByRole('button', { name: /Deleting/ })).toHaveAttribute('aria-disabled', 'true');
    });

    it('cannot be closed with Cancel, the close button or Escape', async () => {
      const user = userEvent.setup();
      const { close } = renderModal({ isDeleting: true });

      const cancel = screen.getByRole('button', { name: 'Cancel' });
      expect(cancel).toBeDisabled();
      await user.click(cancel);
      await user.click(screen.getByRole('button', { name: 'Close' }));
      await user.keyboard('{Escape}');

      expect(close).not.toHaveBeenCalled();
    });
  });

  describe('when onSave fails', () => {
    it.each([
      [500, /We're experiencing technical difficulties/],
      [503, /The service is temporarily unavailable/],
      [undefined, /Something went wrong on our end/],
    ])('explains a %s error inside the modal and focuses it', async (httpErrorStatus, text) => {
      const user = userEvent.setup();
      const { close } = renderModal({
        onSave: jest.fn().mockRejectedValue({ customAttributes: { httpErrorStatus } }),
      });
      await user.click(confirmButton());

      const alert = await findDialogAlert();
      expect(alert).toHaveTextContent(text);
      expect(alert).toHaveFocus();
      expect(close).not.toHaveBeenCalled();
    });

    it('clears the error when the confirm button is clicked again', async () => {
      const user = userEvent.setup();
      const onSave = jest.fn()
        .mockRejectedValueOnce({ customAttributes: { httpErrorStatus: 500 } })
        .mockResolvedValueOnce(undefined);
      renderModal({ onSave });
      await user.click(confirmButton());
      await findDialogAlert();

      await user.click(confirmButton());

      await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument());
      expect(onSave).toHaveBeenCalledTimes(2);
    });

    it('clears the error on Cancel, so the next item does not open with it', async () => {
      const user = userEvent.setup();
      const { close, rerender } = renderModal({
        onSave: jest.fn().mockRejectedValue(new Error('failed')),
      });
      await user.click(confirmButton());
      await findDialogAlert();

      await user.click(screen.getByRole('button', { name: 'Cancel' }));
      expect(close).toHaveBeenCalled();

      rerender(
        <ConfirmDeletionModal
          isOpen
          close={close}
          onSave={jest.fn()}
          title="Delete other thing?"
          body={<p>Other</p>}
          labels={{ default: 'Delete', pending: 'Deleting' }}
        />,
      );
      expect(screen.getByRole('dialog', { name: 'Delete other thing?' })).toBeInTheDocument();
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });
  });
});
