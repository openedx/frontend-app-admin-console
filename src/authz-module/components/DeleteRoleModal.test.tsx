import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Role } from '@src/authz-module/catalog';
import { useDeleteRole } from '@src/authz-module/data/hooks';
import { ToastManagerProvider } from '@src/components/ToastManager/ToastManagerContext';
import { renderWrapper } from '@src/testUtils';
import DeleteRoleModal from './DeleteRoleModal';
import messages from './messages';

jest.mock('@src/authz-module/data/hooks', () => ({
  useDeleteRole: jest.fn(),
}));

const mockUseDeleteRole = useDeleteRole as jest.Mock;
const mockRemoveRole = jest.fn();
const mockReset = jest.fn();

const role: Role = {
  role: 'custom_designer',
  displayName: 'Custom Designer',
  description: '',
  icon: null,
  definitionKind: 'user_defined',
  permissions: [],
  scopeTypes: ['library'],
  userCount: 0,
  updatedAt: null,
};

const mockMutation = (overrides = {}) => mockUseDeleteRole.mockReturnValue({
  mutateAsync: mockRemoveRole, isPending: false, error: null, reset: mockReset, ...overrides,
});

const renderModal = (props: Partial<Role> = {}, callbacks = {}) => {
  const close = jest.fn();
  const onDeleted = jest.fn();
  renderWrapper(
    <ToastManagerProvider>
      <DeleteRoleModal isOpen role={{ ...role, ...props }} close={close} onDeleted={onDeleted} {...callbacks} />
    </ToastManagerProvider>,
  );
  return { close, onDeleted };
};

describe('DeleteRoleModal', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockRemoveRole.mockResolvedValue(undefined);
    mockMutation();
  });

  it('names the role in the title', () => {
    renderModal();
    expect(screen.getByRole('dialog', { name: 'Delete "Custom Designer"?' })).toBeInTheDocument();
  });

  it('deletes a role without members without revoking anything', async () => {
    const user = userEvent.setup();
    const { close, onDeleted } = renderModal();

    expect(screen.getByText(messages['authz.delete.role.modal.body.empty'].defaultMessage)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Delete' }));

    await waitFor(() => expect(onDeleted).toHaveBeenCalled());
    expect(mockRemoveRole).toHaveBeenCalledWith({ role: 'custom_designer', revokeAssignments: false });
    expect(close).toHaveBeenCalled();
    expect(await screen.findByText('The role "Custom Designer" was deleted.')).toBeInTheDocument();
  });

  it.each([
    [1, /role is currently assigned to 01 team member\./],
    [12, /role is currently assigned to 12 team members\./],
  ])('shows the live count (%i) and revokes the members on "Delete anyway"', async (userCount, text) => {
    const user = userEvent.setup();
    renderModal({ userCount });

    expect(screen.getByText(text)).toBeInTheDocument();
    await user.click(screen.getByRole('checkbox', { name: /I understand this will revoke role assignments/ }));
    await user.click(screen.getByRole('button', { name: 'Delete anyway' }));

    await waitFor(() => expect(mockRemoveRole).toHaveBeenCalledWith({ role: 'custom_designer', revokeAssignments: true }));
  });

  it('keeps "Delete anyway" disabled until the checkbox is checked', async () => {
    const user = userEvent.setup();
    renderModal({ userCount: 5 });

    const button = screen.getByRole('button', { name: 'Delete anyway' });
    expect(button).toBeDisabled();
    await user.click(screen.getByRole('checkbox', {
      name: 'I understand this will revoke role assignments for 05 members immediately.',
    }));
    expect(button).toBeEnabled();
    await user.click(screen.getByRole('checkbox'));
    expect(button).toBeDisabled();
    expect(mockRemoveRole).not.toHaveBeenCalled();
  });

  it('marks "Delete anyway" as unconfirmed until the checkbox is checked', async () => {
    const user = userEvent.setup();
    renderModal({ userCount: 5 });
    const button = screen.getByRole('button', { name: 'Delete anyway' });
    expect(button).toHaveClass('pgn__stateful-btn-state-unconfirmed');
    expect(button).toHaveAttribute('aria-disabled', 'true');
    await user.click(screen.getByRole('checkbox'));
    expect(button).toHaveClass('pgn__stateful-btn-state-default');
    expect(button).not.toHaveClass('pgn__stateful-btn-state-unconfirmed');
    expect(button).toHaveAttribute('aria-disabled', 'false');
    // The unconfirmed state has no label of its own, so it keeps the default one.
    expect(button).toHaveTextContent('Delete anyway');
  });

  it('goes back to unconfirmed when the checkbox is unchecked', async () => {
    const user = userEvent.setup();
    renderModal({ userCount: 5 });
    const checkbox = screen.getByRole('checkbox');
    await user.click(checkbox);
    await user.click(checkbox);
    expect(screen.getByRole('button', { name: 'Delete anyway' })).toHaveClass('pgn__stateful-btn-state-unconfirmed');
  });

  it('never marks the button unconfirmed for a role without members', () => {
    renderModal();
    const button = screen.getByRole('button', { name: 'Delete' });
    expect(button).toHaveClass('pgn__stateful-btn-state-default');
    expect(button).toHaveAttribute('aria-disabled', 'false');
  });

  it('shows the pending state over the unconfirmed one while the request runs', () => {
    mockMutation({ isPending: true });
    renderModal({ userCount: 5 });
    const button = screen.getByRole('button', { name: /Deleting/ });
    expect(button).toHaveClass('pgn__stateful-btn-state-pending');
    expect(button).not.toHaveClass('pgn__stateful-btn-state-unconfirmed');
    expect(button).toHaveAttribute('aria-disabled', 'true');
  });

  it('asks for no checkbox when nobody holds the role', () => {
    renderModal();
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Delete' })).toBeEnabled();
  });

  it('clears the checkbox when the member count changes', async () => {
    const user = userEvent.setup();
    const props = { close: jest.fn(), onDeleted: jest.fn() };
    const ui = (userCount: number) => (
      <ToastManagerProvider>
        <DeleteRoleModal isOpen role={{ ...role, userCount }} {...props} />
      </ToastManagerProvider>
    );
    const { rerender } = renderWrapper(ui(2));

    await user.click(screen.getByRole('checkbox'));
    expect(screen.getByRole('checkbox')).toBeChecked();
    rerender(ui(3));

    await waitFor(() => expect(screen.getByRole('checkbox')).not.toBeChecked());
  });

  it('offers no reassign action', () => {
    renderModal({ userCount: 2 });
    expect(screen.queryByRole('button', { name: /reassign/i })).not.toBeInTheDocument();
  });

  it('closes on cancel without deleting', async () => {
    const user = userEvent.setup();
    const { close } = renderModal({ userCount: 2 });

    await user.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(mockRemoveRole).not.toHaveBeenCalled();
    expect(close).toHaveBeenCalled();
    expect(mockReset).toHaveBeenCalled();
  });

  it('disables the delete button while the request runs', () => {
    mockMutation({ isPending: true });
    renderModal();
    expect(screen.getByRole('button', { name: /Deleting/ })).toHaveAttribute('aria-disabled', 'true');
  });

  it('explains a 409 inline and stays open so the refreshed count can be confirmed', async () => {
    const user = userEvent.setup();
    const conflict = { customAttributes: { httpErrorStatus: 409 } };
    mockRemoveRole.mockRejectedValue(conflict);
    mockMutation({ error: conflict });
    const { close, onDeleted } = renderModal();

    expect(screen.getByText(messages['authz.delete.role.modal.conflict'].defaultMessage)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Delete' }));

    await waitFor(() => expect(mockRemoveRole).toHaveBeenCalled());
    expect(close).not.toHaveBeenCalled();
    expect(onDeleted).not.toHaveBeenCalled();
  });

  it('stays open and offers a retry toast on other errors', async () => {
    const user = userEvent.setup();
    mockRemoveRole.mockRejectedValue({ customAttributes: { httpErrorStatus: 500 } });
    const { close, onDeleted } = renderModal();

    await user.click(screen.getByRole('button', { name: 'Delete' }));

    expect(await screen.findByText('Retry')).toBeInTheDocument();
    expect(close).not.toHaveBeenCalled();
    expect(onDeleted).not.toHaveBeenCalled();
  });
});
