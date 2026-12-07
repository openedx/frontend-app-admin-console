import { screen, waitFor, within } from '@testing-library/react';
import userEvent, { PointerEventsCheckLevel } from '@testing-library/user-event';
import { ToastManagerProvider } from '@src/components/ToastManager/ToastManagerContext';
import { mockHttpClient, renderWithAllProviders } from '@src/testUtils';
import type { RoleAssignment } from '@src/types';
import messages from '../messages';
import RevokeAssignmentModal from './RevokeAssignmentModal';

jest.mock('@openedx/frontend-base', () => ({
  ...jest.requireActual('@openedx/frontend-base'),
  getAuthenticatedHttpClient: jest.fn(),
}));

const assignment: RoleAssignment = {
  username: 'DwightSchrute',
  fullName: 'Dwight Schrute',
  email: 'dwight@example.com',
  role: 'technique_auditor',
  org: 'Crestline',
  orgDisplayName: 'Crestline University',
  scope: 'course-v1:Crestline+PD101+2026',
  scopeDisplayName: 'Crestline Professional Development',
  permissionCount: 4,
};

const revokedResponse = { data: { completed: [{ user_identifiers: 'DwightSchrute', status: 'role_removed' }], errors: [] } };

let mockDelete: jest.Mock;

const renderModal = (props: Partial<RoleAssignment> | null = {}) => {
  const close = jest.fn();
  renderWithAllProviders(
    <ToastManagerProvider>
      <RevokeAssignmentModal
        assignment={props === null ? null : { ...assignment, ...props }}
        roleName="Technique auditor"
        close={close}
      />
    </ToastManagerProvider>,
  );
  return { close };
};

/** The query string of the single DELETE request sent. */
const sentParams = () => {
  expect(mockDelete).toHaveBeenCalledTimes(1);
  return Object.fromEntries(new URL(mockDelete.mock.calls[0][0]).searchParams);
};

const revokeButton = () => screen.getByRole('button', {
  name: messages['authz.role.members.revoke.modal.button.revoke'].defaultMessage,
});

describe('RevokeAssignmentModal', () => {
  beforeEach(() => {
    mockDelete = jest.fn().mockResolvedValue(revokedResponse);
    mockHttpClient().mockReturnValue({ delete: mockDelete });
  });

  it('asks about the member, role and scope of the assignment', () => {
    renderModal();
    const dialog = screen.getByRole('dialog', { name: 'Revoke role assignment?' });
    expect(dialog).toHaveTextContent(
      'Are you sure you want to remove DwightSchrute from the Technique auditor role in Crestline Professional Development?',
    );
    expect(dialog).toHaveTextContent(
      'This user will immediately lose all permissions associated with this role for this resource.',
    );
  });

  it('shows the member, role and scope in bold', () => {
    renderModal();
    const dialog = screen.getByRole('dialog');
    ['DwightSchrute', 'Technique auditor', 'Crestline Professional Development'].forEach((text) => {
      expect(within(dialog).getByText(text).tagName).toBe('B');
    });
  });

  it('shows the scope key when the scope has no display name', () => {
    renderModal({ scopeDisplayName: '' });
    expect(screen.getByRole('dialog')).toHaveTextContent('role in course-v1:Crestline+PD101+2026?');
  });

  it.each([
    ['course-v1:Crestline+*', 'for all courses in the organization Crestline University?'],
    ['lib:Crestline:*', 'for all libraries in the organization Crestline University?'],
    ['course-v1:*', 'for all courses on the platform?'],
    ['lib:*', 'for all libraries on the platform?'],
  ])('says what the wildcard scope %s reaches', (scope, text) => {
    renderModal({ scope, scopeDisplayName: '' });
    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveTextContent(`remove DwightSchrute from the Technique auditor role ${text}`);
    expect(dialog).toHaveTextContent('associated with this role for these resources.');
  });

  it('is closed without an assignment', () => {
    renderModal(null);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('closes on Cancel without revoking', async () => {
    const user = userEvent.setup();
    const { close } = renderModal();
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(close).toHaveBeenCalled();
    expect(mockDelete).not.toHaveBeenCalled();
  });

  it('revokes only the assignment shown, then closes and confirms it', async () => {
    const user = userEvent.setup();
    const { close } = renderModal();
    await user.click(revokeButton());

    await waitFor(() => expect(close).toHaveBeenCalled());
    expect(sentParams()).toEqual({
      users: 'DwightSchrute',
      role: 'technique_auditor',
      scope: 'course-v1:Crestline+PD101+2026',
    });
    expect(await screen.findByText('Role revoked successfully.')).toBeInTheDocument();
  });

  it('disables the revoke button while the request runs', async () => {
    const user = userEvent.setup();
    mockDelete.mockReturnValue(new Promise(() => {}));
    renderModal();
    await user.click(revokeButton());
    expect(await screen.findByRole('button', { name: /Revoking/ })).toHaveAttribute('aria-disabled', 'true');
  });

  describe('while the revoke request runs', () => {
    let resolveDelete: (value: typeof revokedResponse) => void;

    beforeEach(() => {
      mockDelete.mockReturnValue(new Promise((resolve) => {
        resolveDelete = resolve;
      }));
    });

    it('cannot be closed with Cancel, the close button or Escape', async () => {
      const user = userEvent.setup();
      const { close } = renderModal();
      await user.click(revokeButton());
      await screen.findByRole('button', { name: /Revoking/ });

      const cancel = screen.getByRole('button', { name: 'Cancel' });
      expect(cancel).toBeDisabled();
      await user.click(cancel);
      await user.click(screen.getByRole('button', { name: 'Close' }));
      await user.keyboard('{Escape}');

      expect(close).not.toHaveBeenCalled();
      expect(screen.getByRole('dialog')).toBeInTheDocument();
    });

    it('closes once the request succeeds', async () => {
      const user = userEvent.setup();
      const { close } = renderModal();
      await user.click(revokeButton());
      await screen.findByRole('button', { name: /Revoking/ });

      resolveDelete(revokedResponse);

      await waitFor(() => expect(close).toHaveBeenCalledTimes(1));
      expect(screen.getByRole('button', { name: 'Cancel' })).toBeEnabled();
    });
  });

  it('stays open and shows an error when the server reports the revoke failed', async () => {
    const user = userEvent.setup();
    mockDelete.mockResolvedValue({
      data: { completed: [], errors: [{ user_identifiers: 'DwightSchrute', error: 'role_not_found' }] },
    });
    const { close } = renderModal();
    await user.click(revokeButton());

    expect(await screen.findByText(/Something went wrong on our end/)).toBeInTheDocument();
    expect(close).not.toHaveBeenCalled();
    expect(screen.queryByText('Role revoked successfully.')).not.toBeInTheDocument();
  });

  it('stays open and offers a retry that sends the same revoke again', async () => {
    // The toast root sets pointer-events: none and Paragon's CSS, absent in jsdom, turns them
    // back on for each toast.
    const user = userEvent.setup({ pointerEventsCheck: PointerEventsCheckLevel.Never });
    mockDelete.mockRejectedValueOnce({ customAttributes: { httpErrorStatus: 500 } });
    const { close } = renderModal();
    await user.click(revokeButton());
    expect(close).not.toHaveBeenCalled();

    // The open modal hides the rest of the page from the accessibility tree, toasts included.
    await user.click(await screen.findByText('Retry'));

    await waitFor(() => expect(close).toHaveBeenCalled());
    expect(mockDelete).toHaveBeenCalledTimes(2);
    expect(mockDelete.mock.calls[1][0]).toBe(mockDelete.mock.calls[0][0]);
  });
});
