import { screen } from '@testing-library/react';
import { renderWrapper } from '@src/testUtils';
import { buildCatalogPermission } from '@src/authz-module/catalog/testUtils';
import PermissionRow from './PermissionRow';

const renderRow = (description: string, requiredByNames?: string[], isChosen = false) => renderWrapper(
  <PermissionRow
    permission={buildCatalogPermission('view', { displayName: 'View course', description, categoryId: 'course' })}
    isOn={false}
    isChosen={isChosen}
    requiredByNames={requiredByNames}
    onToggle={jest.fn()}
  />,
);

describe('PermissionRow', () => {
  it('describes the switch by its description', () => {
    renderRow('See the course');
    expect(screen.getByRole('switch', { name: 'View course' })).toHaveAccessibleDescription('See the course');
  });

  it('has no description to point to when the permission has none', () => {
    renderRow('');
    expect(screen.getByRole('switch', { name: 'View course' })).not.toHaveAttribute('aria-describedby');
  });

  it('locks the switch and names who needs it', () => {
    renderRow('See the course', ['Edit course']);
    const permissionSwitch = screen.getByRole('switch', { name: 'View course' });
    expect(permissionSwitch).toBeDisabled();
    expect(permissionSwitch).toHaveAccessibleDescription(/Auto-enabled · Required by "Edit course"/);
  });

  it('shows the lock label beside the name, before the description', () => {
    renderRow('See the course', ['Edit course', 'Publish course']);
    const label = screen.getByText('Auto-enabled · Required by "Edit course" and "Publish course"');
    const description = screen.getByText('See the course');
    expect(label.parentElement).toContainElement(screen.getByText('View course'));
    expect(label.compareDocumentPosition(description) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('locks a permission the user chose without calling it auto-enabled', () => {
    renderRow('See the course', ['Edit course'], true);
    const permissionSwitch = screen.getByRole('switch', { name: 'View course' });
    expect(permissionSwitch).toBeDisabled();
    expect(permissionSwitch).toHaveAccessibleDescription('See the course Required by "Edit course"');
    expect(screen.queryByText(/Auto-enabled/)).not.toBeInTheDocument();
  });

  it('shows no lock label on a permission nobody needs', () => {
    renderRow('See the course');
    expect(screen.queryByText(/Auto-enabled/)).not.toBeInTheDocument();
  });
});
