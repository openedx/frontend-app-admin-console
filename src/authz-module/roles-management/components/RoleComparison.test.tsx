import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithAllProviders } from '@src/testUtils';
import { SCOPE_TYPES } from '@src/authz-module/constants';
import { mockAuthzCatalog } from '@src/authz-module/catalog/testUtils';
import RoleComparison from './RoleComparison';

jest.mock('@src/authz-module/catalog/data/hooks', () => ({
  useAuthzCatalog: jest.fn(),
}));

jest.mock('@src/authz-module/components/AnchorButton', () => function MockAnchorButton() {
  return <div data-testid="anchor-button" />;
});

const roleColumns = () => screen.getAllByRole('columnheader').slice(1).map(({ textContent }) => textContent);

describe('RoleComparison', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockAuthzCatalog();
  });

  it('shows a button per scope type the user can view, with courses active by default', async () => {
    renderWithAllProviders(<RoleComparison />);

    const coursesButton = await screen.findByRole('button', { name: 'Courses' });
    expect(coursesButton).toHaveClass('btn-primary');
    expect(screen.getByRole('button', { name: 'Libraries' })).toHaveClass('btn-outline-primary');
    expect(screen.getByRole('columnheader', { name: 'Course Roles' })).toBeInTheDocument();
    expect(roleColumns()).toEqual(['Course Admin', 'Course Staff']);
  });

  it('switches to the matrix of the selected scope type', async () => {
    const user = userEvent.setup();
    renderWithAllProviders(<RoleComparison />);

    await user.click(await screen.findByRole('button', { name: 'Libraries' }));

    expect(screen.getByRole('button', { name: 'Libraries' })).toHaveClass('btn-primary');
    expect(screen.getByRole('button', { name: 'Courses' })).toHaveClass('btn-outline-primary');
    expect(screen.getByRole('columnheader', { name: 'Library Roles' })).toBeInTheDocument();
  });

  it('scrolls the new table back to its top left when switching the scope type', async () => {
    const user = userEvent.setup();
    renderWithAllProviders(<RoleComparison />);
    const coursesTable = await screen.findByRole('region', { name: 'Course Roles' });
    coursesTable.scrollLeft = 200;
    coursesTable.scrollTop = 100;

    await user.click(screen.getByRole('button', { name: 'Libraries' }));
    const librariesTable = await screen.findByRole('region', { name: 'Library Roles' });
    expect(librariesTable.scrollLeft).toBe(0);
    expect(librariesTable.scrollTop).toBe(0);
  });

  it('orders the roles from most to fewest permissions', async () => {
    mockAuthzCatalog({ scopeTypes: [SCOPE_TYPES.LIBRARY] });
    renderWithAllProviders(<RoleComparison />);

    await screen.findByRole('columnheader', { name: 'Library Roles' });

    expect(roleColumns()).toEqual(['Library Admin', 'Library Author', 'Library Contributor', 'Library User']);
  });

  it('shows only the scope type the user can view', async () => {
    mockAuthzCatalog({ scopeTypes: [SCOPE_TYPES.LIBRARY] });
    renderWithAllProviders(<RoleComparison />);

    expect(await screen.findByRole('button', { name: 'Libraries' })).toHaveClass('btn-primary');
    expect(screen.queryByRole('button', { name: 'Courses' })).not.toBeInTheDocument();
    expect(screen.queryByText('Course Admin')).not.toBeInTheDocument();
  });

  it('shows the course roles note only for courses', async () => {
    const user = userEvent.setup();
    renderWithAllProviders(<RoleComparison />);

    expect(await screen.findByText('See full documentation')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Libraries' }));

    expect(screen.queryByText('See full documentation')).not.toBeInTheDocument();
  });

  it('shows a loading indicator while the catalog loads', () => {
    mockAuthzCatalog({ isLoading: true });
    renderWithAllProviders(<RoleComparison />);

    expect(screen.getByText('Loading roles and permissions')).toBeInTheDocument();
  });

  it('shows an error when the catalog cannot be loaded', async () => {
    mockAuthzCatalog({ isError: true });
    renderWithAllProviders(<RoleComparison />);

    expect(await screen.findByText('The roles and permissions could not be loaded. Please try again later.')).toBeInTheDocument();
  });
});
