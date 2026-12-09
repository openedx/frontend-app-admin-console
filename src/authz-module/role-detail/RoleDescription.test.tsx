import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Role } from '@src/authz-module/catalog';
import { useUpdateRole } from '@src/authz-module/data/hooks';
import { ToastManagerProvider } from '@src/components/ToastManager/ToastManagerContext';
import { renderWrapper } from '@src/testUtils';
import RoleDescription from './RoleDescription';
import messages from './messages';

jest.mock('@src/authz-module/data/hooks', () => ({
  useUpdateRole: jest.fn(),
}));

const mockUseUpdateRole = useUpdateRole as jest.Mock;
const mockEditRole = jest.fn();

const role: Role = {
  role: 'custom_designer',
  displayName: 'Custom Designer',
  description: 'Designs course content',
  icon: null,
  definitionKind: 'user_defined',
  permissions: [],
  scopeTypes: ['library'],
  userCount: 0,
  updatedAt: null,
};

const editLabel = messages['authz.custom.role.description.edit.alt'].defaultMessage;
const inputLabel = messages['authz.custom.role.description.input.label'].defaultMessage;
const saveLabel = messages['authz.custom.role.description.save'].defaultMessage;
const cancelLabel = messages['authz.custom.role.description.cancel'].defaultMessage;

const renderDescription = (props: Partial<{ role: Role; canEdit: boolean }> = {}) => renderWrapper(
  <ToastManagerProvider>
    <RoleDescription role={role} canEdit {...props} />
  </ToastManagerProvider>,
);

describe('RoleDescription', () => {
  beforeEach(() => {
    mockEditRole.mockReset().mockResolvedValue(role);
    mockUseUpdateRole.mockReturnValue({ mutateAsync: mockEditRole, isPending: false });
  });

  it('shows the description without an edit button when it cannot be edited', () => {
    renderDescription({ canEdit: false });
    expect(screen.getByText('Designs course content')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: editLabel })).not.toBeInTheDocument();
  });

  it('renders nothing for an empty description that cannot be edited', () => {
    renderDescription({ role: { ...role, description: '' }, canEdit: false });
    expect(screen.queryByText(messages['authz.custom.role.description.empty'].defaultMessage)).not.toBeInTheDocument();
  });

  it('shows a placeholder for an empty description that can be edited', () => {
    renderDescription({ role: { ...role, description: '' } });
    expect(screen.getByText(messages['authz.custom.role.description.empty'].defaultMessage)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: editLabel })).toBeInTheDocument();
  });

  it('turns the text into an input with the current description', async () => {
    const user = userEvent.setup();
    renderDescription();
    await user.click(screen.getByRole('button', { name: editLabel }));
    expect(screen.getByRole('textbox', { name: inputLabel })).toHaveValue('Designs course content');
    expect(screen.getByRole('button', { name: saveLabel })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: cancelLabel })).toBeInTheDocument();
  });

  it('saves the edited description and goes back to the text', async () => {
    const user = userEvent.setup();
    renderDescription();
    await user.click(screen.getByRole('button', { name: editLabel }));
    const input = screen.getByRole('textbox', { name: inputLabel });
    await user.clear(input);
    await user.type(input, 'New description');
    await user.click(screen.getByRole('button', { name: saveLabel }));
    expect(mockEditRole).toHaveBeenCalledWith({ role: 'custom_designer', description: 'New description' });
    await waitFor(() => expect(screen.queryByRole('textbox')).not.toBeInTheDocument());
  });

  it('discards the changes on cancel', async () => {
    const user = userEvent.setup();
    renderDescription();
    await user.click(screen.getByRole('button', { name: editLabel }));
    await user.type(screen.getByRole('textbox', { name: inputLabel }), ' changed');
    await user.click(screen.getByRole('button', { name: cancelLabel }));
    expect(mockEditRole).not.toHaveBeenCalled();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(screen.getByText('Designs course content')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: editLabel }));
    expect(screen.getByRole('textbox', { name: inputLabel })).toHaveValue('Designs course content');
  });

  it('stays in edit mode with the draft when saving fails', async () => {
    mockEditRole.mockRejectedValue(new Error('Network error'));
    const user = userEvent.setup();
    renderDescription();
    await user.click(screen.getByRole('button', { name: editLabel }));
    const input = screen.getByRole('textbox', { name: inputLabel });
    await user.type(input, '!');
    await user.click(screen.getByRole('button', { name: saveLabel }));
    await waitFor(() => expect(mockEditRole).toHaveBeenCalled());
    expect(screen.getByRole('textbox', { name: inputLabel })).toHaveValue('Designs course content!');
  });
});
