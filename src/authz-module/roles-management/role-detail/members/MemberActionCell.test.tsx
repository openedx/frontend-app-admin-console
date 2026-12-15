import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { authenticatedUser, renderWrapper } from '@src/testUtils';
import componentMessages from '@src/authz-module/components/messages';
import { mockAuthzCatalog } from '@src/authz-module/catalog/testUtils';
import messages from '@src/authz-module/roles-management/role-detail/messages';
import MemberActionCell from './MemberActionCell';

jest.mock('@src/authz-module/catalog/data/hooks', () => ({
  useAuthzCatalog: jest.fn(),
}));

const mockNavigate = jest.fn();
jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useNavigate: () => mockNavigate,
}));

const mockIsCourseEnabled = jest.fn(() => true);
jest.mock('@src/authz-module/hooks/useCourseAuthoringFlag', () => ({
  useCourseAuthoringFlag: () => ({ isCourseEnabled: mockIsCourseEnabled }),
}));

const mockMember = {
  username: 'instructor1',
  fullName: 'Instructor One',
  email: 'instructor1@example.com',
  role: 'custom-role-123',
  org: 'OpenedX',
  orgDisplayName: 'OpenedX',
  scope: 'course-v1:OpenedX+DemoX+Demo',
  scopeDisplayName: 'Demo Course',
  permissionCount: 5,
  canManageScope: true,
};

const mockRow = {
  id: '1',
  original: mockMember,
};

const renderActionCell = (props = {}) => renderWrapper(
  <MemberActionCell
    row={mockRow}
    onClickDeleteButton={jest.fn()}
    {...props}
  />,
);

describe('MemberActionCell', () => {
  beforeEach(() => {
    mockNavigate.mockClear();
    mockIsCourseEnabled.mockReturnValue(true);
    mockAuthzCatalog();
  });

  const deleteName = (username = mockMember.username) => messages['authz.role.members.table.action.delete.alt']
    .defaultMessage.replace('{username}', username);

  describe('blocks revoking with a tooltip', () => {
    it.each([
      ['course_admin', 'course-v1:OpenedX+DemoX+Demo'],
      ['library_admin', 'lib:OpenedX:DemoLib'],
    ])('for the viewer\'s own %s role', async (role, scope) => {
      const user = userEvent.setup();
      const mockOnDelete = jest.fn();
      renderActionCell({
        row: { ...mockRow, original: { ...mockMember, username: authenticatedUser.username, role, scope } },
        onClickDeleteButton: mockOnDelete,
      });

      const deleteButton = screen.getByRole('button', { name: deleteName(authenticatedUser.username) });
      expect(deleteButton).toBeDisabled();
      await user.hover(deleteButton);
      expect(screen.getByText(componentMessages['authz.user.table.delete.action.adminrole.tooltip'].defaultMessage))
        .toBeInTheDocument();
      await user.click(deleteButton);
      expect(mockOnDelete).not.toHaveBeenCalled();
    });

    it('for a course still on the legacy roles experience', async () => {
      const user = userEvent.setup();
      mockIsCourseEnabled.mockReturnValue(false);
      renderActionCell();

      const deleteButton = screen.getByRole('button', { name: deleteName() });
      expect(deleteButton).toBeDisabled();
      expect(mockIsCourseEnabled).toHaveBeenCalledWith(mockMember.scope);
      await user.hover(deleteButton);
      expect(screen.getByText(componentMessages['authz.table.actions.course.disabled.tooltip'].defaultMessage))
        .toBeInTheDocument();
    });
  });

  describe('allows revoking', () => {
    it('another user\'s admin role', () => {
      renderActionCell({ row: { ...mockRow, original: { ...mockMember, role: 'course_admin' } } });
      expect(screen.getByRole('button', { name: deleteName() })).toBeEnabled();
    });

    it('the viewer\'s own non-admin role', () => {
      renderActionCell({ row: { ...mockRow, original: { ...mockMember, username: authenticatedUser.username } } });
      expect(screen.getByRole('button', { name: deleteName(authenticatedUser.username) })).toBeEnabled();
    });

    it('a library role when course authoring is off', () => {
      mockIsCourseEnabled.mockReturnValue(false);
      renderActionCell({ row: { ...mockRow, original: { ...mockMember, scope: 'lib:OpenedX:DemoLib' } } });
      expect(screen.getByRole('button', { name: deleteName() })).toBeEnabled();
    });
  });

  it('renders view button', () => {
    renderActionCell();
    const expectedName = messages['authz.role.members.table.action.view.alt'].defaultMessage.replace('{username}', mockMember.username);
    expect(screen.getByRole('button', { name: expectedName })).toBeInTheDocument();
  });

  it('renders delete button', () => {
    renderActionCell();
    const expectedName = messages['authz.role.members.table.action.delete.alt'].defaultMessage.replace('{username}', mockMember.username);
    expect(screen.getByRole('button', { name: expectedName })).toBeInTheDocument();
  });

  it('view button has primary variant', () => {
    renderActionCell();
    const expectedName = messages['authz.role.members.table.action.view.alt'].defaultMessage.replace('{username}', mockMember.username);
    const viewButton = screen.getByRole('button', { name: expectedName });

    // Check that the button has the primary styling applied
    expect(viewButton).toHaveClass('btn-icon-primary');
  });

  it('delete button has danger variant', () => {
    renderActionCell();
    const expectedName = messages['authz.role.members.table.action.delete.alt'].defaultMessage.replace('{username}', mockMember.username);
    const deleteButton = screen.getByRole('button', { name: expectedName });

    // Check that the button has the danger styling applied
    expect(deleteButton).toHaveClass('btn-icon-danger');
  });

  it('calls navigate when view button is clicked', async () => {
    const user = userEvent.setup();
    renderActionCell();

    const expectedName = messages['authz.role.members.table.action.view.alt'].defaultMessage.replace('{username}', mockMember.username);
    const viewButton = screen.getByRole('button', { name: expectedName });
    await user.click(viewButton);

    // Should navigate to audit-user page for the member
    expect(mockNavigate).toHaveBeenCalledWith(
      expect.stringContaining('instructor1'),
    );
  });

  it('calls onClickDeleteButton when delete button is clicked', async () => {
    const user = userEvent.setup();
    const mockOnDelete = jest.fn();

    renderActionCell({ onClickDeleteButton: mockOnDelete });

    const expectedName = messages['authz.role.members.table.action.delete.alt'].defaultMessage.replace('{username}', mockMember.username);
    const deleteButton = screen.getByRole('button', { name: expectedName });
    await user.click(deleteButton);

    expect(mockOnDelete).toHaveBeenCalledWith(mockMember);
  });

  it('disables delete when the user cannot manage the assignment scope', async () => {
    const user = userEvent.setup();
    const mockOnDelete = jest.fn();
    renderActionCell({
      row: { ...mockRow, original: { ...mockMember, canManageScope: false } },
      onClickDeleteButton: mockOnDelete,
    });
    const expectedName = messages['authz.role.members.table.action.delete.alt'].defaultMessage.replace('{username}', mockMember.username);
    const deleteButton = screen.getByRole('button', { name: expectedName });
    expect(deleteButton).toBeDisabled();
    await user.click(deleteButton);
    expect(mockOnDelete).not.toHaveBeenCalled();
  });

  it('keeps the view button enabled when the user cannot manage the assignment scope', () => {
    renderActionCell({ row: { ...mockRow, original: { ...mockMember, canManageScope: false } } });
    const expectedName = messages['authz.role.members.table.action.view.alt'].defaultMessage.replace('{username}', mockMember.username);
    expect(screen.getByRole('button', { name: expectedName })).toBeEnabled();
  });

  it('renders both buttons in a row layout', () => {
    const { container } = renderActionCell();
    const buttonsContainer = container.querySelector('.d-flex.gap-2');

    expect(buttonsContainer).toBeInTheDocument();
    expect(buttonsContainer?.children.length).toBe(2);
  });

  it('buttons are centered horizontally', () => {
    const { container } = renderActionCell();
    const buttonsContainer = container.querySelector('.justify-content-center');

    expect(buttonsContainer).toBeInTheDocument();
  });

  it('renders small-sized buttons', () => {
    renderActionCell();
    const viewExpectedName = messages['authz.role.members.table.action.view.alt'].defaultMessage.replace('{username}', mockMember.username);
    const deleteExpectedName = messages['authz.role.members.table.action.delete.alt'].defaultMessage.replace('{username}', mockMember.username);
    const viewButton = screen.getByRole('button', { name: viewExpectedName });
    const deleteButton = screen.getByRole('button', { name: deleteExpectedName });

    // Both buttons should have size="sm" applied (shows as btn-icon-sm for IconButton)
    expect(viewButton).toHaveClass('btn-icon-sm');
    expect(deleteButton).toHaveClass('btn-icon-sm');
  });

  it('handles multiple rapid delete clicks correctly', async () => {
    const user = userEvent.setup();
    const mockOnDelete = jest.fn();

    renderActionCell({ onClickDeleteButton: mockOnDelete });

    const expectedName = messages['authz.role.members.table.action.delete.alt'].defaultMessage.replace('{username}', mockMember.username);
    const deleteButton = screen.getByRole('button', { name: expectedName });

    await user.click(deleteButton);
    await user.click(deleteButton);

    // Should be called twice
    expect(mockOnDelete).toHaveBeenCalledTimes(2);
  });

  it('renders with different member data', () => {
    const differentMember = {
      username: 'instructor2',
      fullName: 'Instructor Two',
      email: 'instructor2@example.com',
      role: 'custom-role-456',
      org: 'WGU',
      orgDisplayName: 'WGU',
      scope: 'course-v1:WGU+Math+101',
      scopeDisplayName: 'Math 101',
      permissionCount: 3,
    };

    renderWrapper(
      <MemberActionCell
        row={{ id: '2', original: differentMember }}
        onClickDeleteButton={jest.fn()}
      />,
    );

    const viewExpectedName = messages['authz.role.members.table.action.view.alt'].defaultMessage.replace('{username}', differentMember.username);
    const deleteExpectedName = messages['authz.role.members.table.action.delete.alt'].defaultMessage.replace('{username}', differentMember.username);
    expect(screen.getByRole('button', { name: viewExpectedName })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: deleteExpectedName })).toBeInTheDocument();
  });
});
