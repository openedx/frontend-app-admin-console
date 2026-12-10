import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWrapper } from '@src/testUtils';
import { buildCatalogCategory, buildCatalogPermission } from '@src/authz-module/catalog/testUtils';
import { usePermissionSelection } from '../hooks/usePermissionSelection';
import PermissionsEditor from './PermissionsEditor';

const categories = [
  buildCatalogCategory('course', { displayName: 'Course' }),
  buildCatalogCategory('files', { displayName: 'Files' }),
];
const permissions = [
  buildCatalogPermission('view', { displayName: 'View course', description: 'See the course', categoryId: 'course' }),
  buildCatalogPermission('create', { displayName: 'Create course', description: 'Add a course', categoryId: 'course' }),
  buildCatalogPermission('edit', {
    displayName: 'Edit course', description: 'Change the outline', categoryId: 'course', dependsOn: ['view'], allDependsOn: ['view'],
  }),
  buildCatalogPermission('upload', { displayName: 'Upload files', description: 'Add assets', categoryId: 'files' }),
  buildCatalogPermission('uncategorized', { displayName: 'Use the thing', description: 'No category' }),
];

const Host = ({ initial = [], isReadOnly = false }: { initial?: string[]; isReadOnly?: boolean }) => {
  const selection = usePermissionSelection({ scopeType: 'course-v1', permissions: initial }, null, permissions);
  return (
    <PermissionsEditor categories={categories} permissions={permissions} selection={selection} isReadOnly={isReadOnly} />
  );
};

const renderStep = (initial: string[] = [], isReadOnly = false) => {
  const user = userEvent.setup();
  renderWrapper(<Host initial={initial} isReadOnly={isReadOnly} />);
  return user;
};
const getSwitch = (name: string) => screen.getByRole('switch', { name });
const getSummary = () => screen.getByRole('complementary');

describe('PermissionsEditor', () => {
  it('lists the categories collapsed, with the uncategorized permissions under Other', () => {
    renderStep();
    ['Course', 'Files', 'Other'].forEach((name) => {
      expect(screen.getByRole('button', { name })).toHaveAttribute('aria-expanded', 'false');
    });
    expect(screen.queryByRole('switch')).not.toBeInTheDocument();
    expect(screen.getByText('0 of 3 permissions selected')).toBeInTheDocument();
  });

  it('opens a category with Enter and Space, as a button does', async () => {
    const user = renderStep();
    const toggle = screen.getByRole('button', { name: 'Files' });
    toggle.focus();
    await user.keyboard('{Enter}');
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(getSwitch('Upload files')).toBeInTheDocument();
    await user.keyboard(' ');
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
  });

  it('describes each switch by its description', async () => {
    const user = renderStep();
    await user.click(screen.getByRole('button', { name: 'Files' }));
    expect(getSwitch('Upload files')).toHaveAccessibleDescription('Add assets');
  });

  it('turns a permission on and off and keeps the summary in step', async () => {
    const user = renderStep();
    await user.click(screen.getByRole('button', { name: 'Files' }));
    await user.click(getSwitch('Upload files'));
    expect(getSwitch('Upload files')).toBeChecked();
    expect(within(getSummary()).getByText('1')).toBeInTheDocument();
    expect(within(getSummary()).getByText('1/1')).toBeInTheDocument();
    expect(within(getSummary()).getByText('permission selected across 1 area')).toBeInTheDocument();
    await user.click(getSwitch('Upload files'));
    expect(within(getSummary()).getByText('permissions selected across 0 areas')).toBeInTheDocument();
  });

  it('starts from the permissions it is given', () => {
    renderStep(['upload']);
    expect(screen.getByText('1 of 1 permissions selected')).toBeInTheDocument();
    expect(within(getSummary()).getByText('1/1')).toBeInTheDocument();
  });

  it('selects and deselects all the permissions of a category', async () => {
    const user = renderStep();
    await user.click(screen.getByRole('button', { name: 'Select all Course permissions' }));
    expect(screen.getByText('3 of 3 permissions selected')).toBeInTheDocument();
    expect(within(getSummary()).getByText('3/3')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Deselect all Course permissions' }));
    expect(screen.getByText('0 of 3 permissions selected')).toBeInTheDocument();
  });

  it('enables and locks what a chosen permission needs, and names who needs it', async () => {
    const user = renderStep();
    await user.click(screen.getByRole('button', { name: 'Course' }));
    await user.click(getSwitch('Edit course'));
    expect(getSwitch('View course')).toBeChecked();
    expect(getSwitch('View course')).toBeDisabled();
    expect(getSwitch('View course')).toHaveAccessibleDescription(/Auto-enabled · Required by "Edit course"/);
    expect(screen.getByText('2 of 3 permissions selected')).toBeInTheDocument();

    await user.click(getSwitch('Edit course'));
    expect(getSwitch('View course')).not.toBeChecked();
    expect(getSwitch('View course')).toBeEnabled();
  });

  it('locks a permission chosen before another needed it, without calling it auto-enabled, and keeps it on', async () => {
    const user = renderStep();
    await user.click(screen.getByRole('button', { name: 'Course' }));
    await user.click(getSwitch('View course'));
    await user.click(getSwitch('Edit course'));
    expect(getSwitch('View course')).toBeChecked();
    expect(getSwitch('View course')).toBeDisabled();
    expect(getSwitch('View course')).toHaveAccessibleDescription('See the course Required by "Edit course"');
    expect(screen.queryByText(/Auto-enabled/)).not.toBeInTheDocument();
    await user.click(getSwitch('Edit course'));
    expect(getSwitch('View course')).toBeChecked();
    expect(getSwitch('View course')).toBeEnabled();
    expect(screen.queryByText(/Required by/)).not.toBeInTheDocument();
  });

  it('treats the permissions it starts from as chosen', async () => {
    const user = renderStep(['view']);
    await user.click(screen.getByRole('button', { name: 'Course' }));
    await user.click(getSwitch('Edit course'));
    expect(getSwitch('View course')).toHaveAccessibleDescription('See the course Required by "Edit course"');
    await user.click(getSwitch('Edit course'));
    expect(getSwitch('View course')).toBeChecked();
  });

  it('expands and collapses every category at once', async () => {
    const user = renderStep();
    await user.click(screen.getByRole('button', { name: 'Expand all' }));
    expect(screen.getAllByRole('switch')).toHaveLength(5);
    await user.click(screen.getByRole('button', { name: 'Collapse all' }));
    await waitFor(() => expect(screen.queryByRole('switch')).not.toBeInTheDocument());
  });

  describe('read only', () => {
    const getRow = (name: string) => screen.getByText(name).closest<HTMLElement>('.permission-row')!;

    it('lists every permission, without switches or Select all', async () => {
      const user = renderStep(['edit'], true);
      await user.click(screen.getByRole('button', { name: /expand all/i }));
      ['Edit course', 'View course', 'Create course', 'Upload files', 'Use the thing'].forEach((name) => {
        expect(screen.getByText(name)).toBeInTheDocument();
      });
      expect(screen.queryByRole('switch')).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /select all/i })).not.toBeInTheDocument();
    });

    it('labels each permission as granted or not, in visible text', async () => {
      const user = renderStep(['edit'], true);
      await user.click(screen.getByRole('button', { name: /expand all/i }));
      // Edit course is granted, and View course comes with it.
      expect(getRow('Edit course')).not.toHaveClass('permission-row--not-granted');
      expect(getRow('View course')).not.toHaveClass('permission-row--not-granted');
      expect(getRow('Create course')).toHaveClass('permission-row--not-granted');
      expect(within(getRow('Edit course')).getByText('Granted')).toBeVisible();
      expect(within(getRow('View course')).getByText('Granted')).toBeVisible();
      expect(within(getRow('Create course')).getByText('Not granted')).toBeVisible();
      expect(within(getRow('Create course')).queryByText('Granted')).not.toBeInTheDocument();
    });
    it('counts the permissions as granted, not selected', () => {
      renderStep(['edit'], true);
      expect(screen.getByText('2 of 3 permissions granted')).toBeInTheDocument();
      expect(within(getSummary()).getByText('permissions granted across 1 area')).toBeInTheDocument();
      expect(screen.queryByText(/selected/)).not.toBeInTheDocument();
    });
    it('shows no granted labels when the matrix can be edited', async () => {
      const user = renderStep(['edit']);
      await user.click(screen.getByRole('button', { name: /expand all/i }));
      expect(screen.queryByText('Granted')).not.toBeInTheDocument();
      expect(screen.queryByText('Not granted')).not.toBeInTheDocument();
    });

    it('does not shade any permission when the matrix can be edited', async () => {
      const user = renderStep(['edit']);
      await user.click(screen.getByRole('button', { name: /expand all/i }));
      expect(document.querySelector('.permission-row--not-granted')).not.toBeInTheDocument();
    });

    it('does not explain locks, since nothing can be turned off', async () => {
      const user = renderStep(['edit'], true);
      await user.click(screen.getByRole('button', { name: /expand all/i }));
      expect(screen.queryByText(/'Edit course'/)).not.toBeInTheDocument();
    });

    it('keeps the categories with nothing granted', () => {
      renderStep(['edit'], true);
      ['Course', 'Files', 'Other'].forEach((name) => {
        expect(screen.getByRole('button', { name })).toBeInTheDocument();
      });
    });
  });

  describe('search', () => {
    it('searches names and descriptions, opening the categories with a match and hiding the rest', async () => {
      const user = renderStep();
      await user.type(screen.getByPlaceholderText('Search'), 'outline');
      expect(getSwitch('Edit course')).toBeInTheDocument();
      expect(screen.queryByRole('switch', { name: 'View course' })).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Files' })).not.toBeInTheDocument();
      expect(screen.getByRole('status')).toHaveTextContent('1 permission shown');
    });

    it('disables Collapse all and keeps the categories open while searching', async () => {
      const user = renderStep();
      await user.type(screen.getByPlaceholderText('Search'), 'outline');
      expect(screen.getByRole('button', { name: 'Collapse all' })).toBeDisabled();
      const header = screen.getByRole('button', { name: /Course/, expanded: true });
      expect(header).toHaveAttribute('aria-disabled', 'true');
      await user.click(header);
      expect(getSwitch('Edit course')).toBeInTheDocument();
      await user.clear(screen.getByPlaceholderText('Search'));
      expect(screen.getByRole('button', { name: 'Expand all' })).toBeEnabled();
      await waitFor(() => expect(screen.queryByRole('switch')).not.toBeInTheDocument());
    });
    it('selects and deselects only the permissions the search shows', async () => {
      const user = renderStep();
      await user.type(screen.getByPlaceholderText('Search'), 'add a');
      await user.click(screen.getByRole('button', { name: 'Select all Course permissions' }));
      expect(getSwitch('Create course')).toBeChecked();
      expect(screen.getByText('1 of 3 permissions selected')).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: 'Deselect all Course permissions' }));
      expect(getSwitch('Create course')).not.toBeChecked();
      await user.click(screen.getByRole('button', { name: 'Select all Course permissions' }));
      await user.clear(screen.getByPlaceholderText('Search'));
      await user.click(screen.getByRole('button', { name: 'Course' }));
      expect(getSwitch('Create course')).toBeChecked();
      expect(getSwitch('View course')).not.toBeChecked();
      expect(getSwitch('Edit course')).not.toBeChecked();
      expect(screen.getByRole('button', { name: 'Select all Course permissions' })).toBeInTheDocument();
    });
    it('keeps the summary on every category whatever is searched', async () => {
      const user = renderStep();
      await user.type(screen.getByPlaceholderText('Search'), 'outline');
      expect(within(getSummary()).getByText('Files')).toBeInTheDocument();
    });

    it('says when nothing matches', async () => {
      const user = renderStep();
      await user.type(screen.getByPlaceholderText('Search'), 'zzz');
      expect(screen.getByText('No permissions match your search.')).toBeInTheDocument();
    });
  });
});
