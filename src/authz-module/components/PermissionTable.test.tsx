import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  buildCatalogCategory, buildCatalogPermission, buildCatalogRole,
} from '@src/authz-module/catalog/testUtils';
import type { MatrixCategory } from '@src/authz-module/roles-permissions';
import { renderWrapper } from '@src/testUtils';
import PermissionTable from './PermissionTable';

const roles = [
  buildCatalogRole('library_admin', { displayName: 'Library Admin' }),
  buildCatalogRole('library_author', { displayName: 'Library Author' }),
  buildCatalogRole('library_user', { displayName: 'Library User' }),
];

const matrix: MatrixCategory[] = [
  {
    category: buildCatalogCategory('library', { displayName: 'Library', description: 'Permissions related to the library.' }),
    permissions: [
      {
        permission: buildCatalogPermission('content_libraries.view_library', { displayName: 'View', description: 'See the library.' }),
        grantedTo: { library_admin: true, library_author: true, library_user: true },
      },
      {
        permission: buildCatalogPermission('content_libraries.delete_library', {
          displayName: 'Delete', description: 'Delete the library.',
        }),
        grantedTo: { library_admin: true, library_author: false, library_user: false },
      },
    ],
  },
  {
    category: buildCatalogCategory('library_team', { displayName: 'Team' }),
    permissions: [
      {
        permission: buildCatalogPermission('content_libraries.manage_library_team', { displayName: 'Manage' }),
        grantedTo: { library_admin: true, library_author: false, library_user: false },
      },
    ],
  },
];

const getPermissionRow = (displayName: string) => screen.getByText(displayName).closest('tr') as HTMLElement;

describe('PermissionTable', () => {
  it('shows the title and a column per role', () => {
    renderWrapper(<PermissionTable roles={roles} matrix={matrix} title="Library Roles" />);

    expect(screen.getByRole('columnheader', { name: 'Library Roles' })).toBeInTheDocument();
    roles.forEach(({ displayName }) => {
      expect(screen.getByRole('columnheader', { name: displayName })).toBeInTheDocument();
    });
  });

  it('shows each category with its permissions', () => {
    renderWrapper(<PermissionTable roles={roles} matrix={matrix} />);

    const libraryCategory = within(screen.getByRole('rowgroup', { name: 'Library' }));
    expect(libraryCategory.getByText('View')).toBeInTheDocument();
    expect(libraryCategory.getByText('Delete')).toBeInTheDocument();
    expect(libraryCategory.queryByText('Manage')).not.toBeInTheDocument();

    const teamCategory = within(screen.getByRole('rowgroup', { name: 'Team' }));
    expect(teamCategory.getByText('Manage')).toBeInTheDocument();
    expect(teamCategory.queryByText('View')).not.toBeInTheDocument();
    expect(teamCategory.queryByText('Delete')).not.toBeInTheDocument();
  });

  it('marks which roles grant each permission', () => {
    renderWrapper(<PermissionTable roles={roles} matrix={matrix} />);

    const deleteRow = within(getPermissionRow('Delete'));
    expect(deleteRow.getByLabelText('Permission granted in Library Admin role')).toBeInTheDocument();
    expect(deleteRow.getByLabelText('Permission not granted in Library Author role')).toBeInTheDocument();
    expect(deleteRow.getByLabelText('Permission not granted in Library User role')).toBeInTheDocument();
  });

  it('describes a category and its permissions on its info icon', async () => {
    const user = userEvent.setup();
    renderWrapper(<PermissionTable roles={roles} matrix={matrix} />);

    const trigger = screen.getByRole('button', { name: 'About Library permissions' });
    await user.hover(trigger);

    const popover = await screen.findByRole('tooltip');
    expect(within(popover).getByText('Permissions related to the library.')).toBeInTheDocument();
    expect(within(popover).getByText('See the library.')).toBeInTheDocument();
    expect(within(popover).getByText('Delete the library.')).toBeInTheDocument();
  });

  it('scrolls in a region named by its title, which keyboard users can focus', () => {
    renderWrapper(<PermissionTable roles={roles} matrix={matrix} title="Library Roles" />);

    const region = screen.getByRole('region', { name: 'Library Roles' });
    expect(region).toHaveClass('permission-table-scroll');
    expect(region).toHaveAttribute('tabindex', '0');
    expect(region).toContainElement(screen.getByRole('table'));
  });

  // The styles show the fade with `.permission-table-scroll[data-more-right] + .permission-table__more-right`.
  it('puts the more-roles fade right after the region, hidden from screen readers', () => {
    renderWrapper(<PermissionTable roles={roles} matrix={matrix} title="Library Roles" />);

    const fade = screen.getByRole('region', { name: 'Library Roles' }).nextElementSibling;
    expect(fade).toHaveClass('permission-table__more-right');
    expect(fade).toHaveAttribute('aria-hidden', 'true');
  });

  it('sizes the columns by the styles, counting the roles for their minimum width', () => {
    const { container } = renderWrapper(<PermissionTable roles={roles} matrix={matrix} />);

    expect(screen.getByRole('table').style.getPropertyValue('--role-count')).toBe(String(roles.length));

    const columns = container.querySelectorAll('colgroup col');
    expect(columns).toHaveLength(roles.length + 1);
    expect(columns[0]).toHaveClass('permission-table__permission-col');
    [...columns].slice(1).forEach((column) => expect(column).toHaveClass('permission-table__role-col'));
  });

  it('pins the permission names and the category labels to the left, the band spanning the roles', () => {
    renderWrapper(<PermissionTable roles={roles} matrix={matrix} title="Library Roles" />);

    expect(screen.getByRole('columnheader', { name: 'Library Roles' })).toHaveClass('permission-table__corner');
    expect(screen.getByRole('rowheader', { name: 'Delete' })).toHaveClass('permission-table__pinned');
    const categoryCells = screen.getByText('Library').closest('tr')!.children;
    expect(categoryCells[0]).toHaveClass('permission-table__pinned');
    expect(categoryCells[1]).toHaveAttribute('colspan', String(roles.length));
  });

  it('heads the columns with the roles, the rows with the permissions and the groups with the categories', () => {
    renderWrapper(<PermissionTable roles={roles} matrix={matrix} title="Library Roles" />);

    expect(screen.getByRole('columnheader', { name: 'Library Roles' })).toHaveAttribute('scope', 'col');
    roles.forEach(({ displayName }) => {
      expect(screen.getByRole('columnheader', { name: displayName })).toHaveAttribute('scope', 'col');
    });
    ['View', 'Delete', 'Manage'].forEach((name) => {
      expect(screen.getByRole('rowheader', { name })).toHaveAttribute('scope', 'row');
    });
    ['Library', 'Team'].forEach((name) => {
      expect(screen.getByText(name).closest('th')).toHaveAttribute('scope', 'rowgroup');
    });
  });

  it('shows the categories without role columns when there are no roles', () => {
    renderWrapper(<PermissionTable roles={[]} matrix={matrix} />);

    expect(screen.getByText('Library')).toBeInTheDocument();
    expect(screen.queryByRole('columnheader', { name: 'Library Admin' })).not.toBeInTheDocument();
  });

  it('shows the role columns when there are no permissions', () => {
    renderWrapper(<PermissionTable roles={roles} matrix={[]} />);

    roles.forEach(({ displayName }) => {
      expect(screen.getByRole('columnheader', { name: displayName })).toBeInTheDocument();
    });
  });
});
