import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithAllProviders } from '@src/testUtils';
import { SCOPE_TYPES } from '@src/authz-module/constants';
import { useCourseAuthoringFlag } from '@src/authz-module/hooks/useCourseAuthoringFlag';
import { useViewTeamPermissions } from '@src/authz-module/hooks/useViewTeamPermissions';
import { useRoleOptions } from '@src/authz-module/data/hooks';
import RolesFilter from './RolesFilter';

jest.mock('@src/authz-module/data/hooks', () => ({
  useRoleOptions: jest.fn(),
}));

jest.mock('@src/authz-module/hooks/useCourseAuthoringFlag', () => ({
  useCourseAuthoringFlag: jest.fn(),
}));

jest.mock('@src/authz-module/hooks/useViewTeamPermissions', () => ({
  useViewTeamPermissions: jest.fn(),
}));

const mockUseRoleOptions = useRoleOptions as jest.Mock;
const mockUseCourseAuthoringFlag = useCourseAuthoringFlag as jest.Mock;
const mockUseViewTeamPermissions = useViewTeamPermissions as jest.Mock;

const roleOption = (role: string, displayName: string, scopeType: string) => ({
  role, displayName, definitionKind: 'static', scopeTypes: [scopeType],
});

const ROLE_OPTIONS = [
  roleOption('course_admin', 'Course Admin', SCOPE_TYPES.COURSE),
  roleOption('library_admin', 'Library Admin', SCOPE_TYPES.LIBRARY),
  roleOption('library_user', 'Library User', SCOPE_TYPES.LIBRARY),
];

describe('RolesFilter', () => {
  const defaultProps = {
    filterButtonText: 'Roles',
    filterValue: [],
    setFilter: jest.fn(),
    disabled: false,
  };

  const openDropdown = async (user: ReturnType<typeof userEvent.setup>) => {
    await user.click(screen.getByRole('button', { name: /Roles/i }));
    return within(await screen.findByRole('group', { name: 'Roles' }));
  };

  const lastRoleOptionsCall = () => mockUseRoleOptions.mock.calls[mockUseRoleOptions.mock.calls.length - 1];

  beforeEach(() => {
    jest.clearAllMocks();
    mockUseViewTeamPermissions.mockReturnValue({
      isCourseViewAllowed: true,
      isLibraryViewAllowed: true,
      isLoading: false,
    });
    mockUseCourseAuthoringFlag.mockReturnValue({
      isCourseAuthoringEnabled: true,
      isCourseEnabled: () => true,
      isLoading: false,
    });
    mockUseRoleOptions.mockReturnValue({ data: { pages: [{ results: ROLE_OPTIONS }] }, isError: false });
  });

  it('renders the filter toggle with the given text', () => {
    renderWithAllProviders(<RolesFilter {...defaultProps} filterButtonText="Select Roles" />);
    expect(screen.getByText('Select Roles')).toBeInTheDocument();
  });

  it('lists the fetched roles grouped by scope type', async () => {
    const user = userEvent.setup();
    renderWithAllProviders(<RolesFilter {...defaultProps} />);
    const menu = await openDropdown(user);
    expect(menu.getByText('Courses')).toBeInTheDocument();
    expect(menu.getByText('Libraries')).toBeInTheDocument();
    expect(menu.getAllByRole('checkbox').map((checkbox) => checkbox.getAttribute('aria-label')))
      .toEqual(['Course Admin', 'Library Admin', 'Library User']);
  });

  it('calls setFilter with the selected role when a role is checked', async () => {
    const user = userEvent.setup();
    const setFilter = jest.fn();
    renderWithAllProviders(<RolesFilter {...defaultProps} setFilter={setFilter} />);
    const menu = await openDropdown(user);
    await user.click(menu.getByLabelText('Course Admin'));
    expect(setFilter).toHaveBeenCalledWith(
      ['course_admin'],
      expect.objectContaining({ value: 'course_admin', displayName: 'Course Admin' }),
    );
  });

  it('searches the roles on the server as the user types', async () => {
    const user = userEvent.setup();
    renderWithAllProviders(<RolesFilter {...defaultProps} />);
    await openDropdown(user);
    await user.type(screen.getByPlaceholderText('Search'), 'adm');
    expect(lastRoleOptionsCall()[0]).toEqual(expect.objectContaining({ search: 'adm', pageSize: 5 }));
  });

  it('requests the course and library scope types the user can view', () => {
    renderWithAllProviders(<RolesFilter {...defaultProps} />);
    expect(lastRoleOptionsCall()[0].scopeTypes).toEqual([SCOPE_TYPES.COURSE, SCOPE_TYPES.LIBRARY]);
    expect(lastRoleOptionsCall()[1]).toBe(true);
  });

  it('requests only library roles when the user cannot view courses', () => {
    mockUseViewTeamPermissions.mockReturnValue({
      isCourseViewAllowed: false,
      isLibraryViewAllowed: true,
      isLoading: false,
    });
    renderWithAllProviders(<RolesFilter {...defaultProps} />);
    expect(lastRoleOptionsCall()[0].scopeTypes).toEqual([SCOPE_TYPES.LIBRARY]);
  });

  it('does not request course roles when the course-authoring flag is disabled', () => {
    mockUseCourseAuthoringFlag.mockReturnValue({
      isCourseAuthoringEnabled: false,
      isCourseEnabled: () => false,
      isLoading: false,
    });
    renderWithAllProviders(<RolesFilter {...defaultProps} />);
    expect(lastRoleOptionsCall()[0].scopeTypes).toEqual([SCOPE_TYPES.LIBRARY]);
    expect(lastRoleOptionsCall()[1]).toBe(true);
  });

  it('sends no request when the user cannot view any scope', () => {
    mockUseViewTeamPermissions.mockReturnValue({
      isCourseViewAllowed: false,
      isLibraryViewAllowed: false,
      isLoading: false,
    });
    renderWithAllProviders(<RolesFilter {...defaultProps} />);
    expect(lastRoleOptionsCall()[1]).toBe(false);
  });

  it.each([
    ['permissions', { isCourseViewAllowed: false, isLibraryViewAllowed: false, isLoading: true }, undefined],
    ['the course-authoring flag', undefined, { isCourseAuthoringEnabled: false, isCourseEnabled: () => false, isLoading: true }],
  ])('sends no request while %s are loading', (_name, permissions, flag) => {
    if (permissions) mockUseViewTeamPermissions.mockReturnValue(permissions);
    if (flag) mockUseCourseAuthoringFlag.mockReturnValue(flag);
    renderWithAllProviders(<RolesFilter {...defaultProps} />);
    expect(lastRoleOptionsCall()[1]).toBe(false);
  });

  it('shows no role options before the first page arrives', async () => {
    const user = userEvent.setup();
    mockUseRoleOptions.mockReturnValue({ data: undefined, isError: false });
    renderWithAllProviders(<RolesFilter {...defaultProps} />);
    const menu = await openDropdown(user);
    expect(menu.queryByRole('checkbox')).not.toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('explains a failure instead of showing an empty list', async () => {
    const user = userEvent.setup();
    mockUseRoleOptions.mockReturnValue({ data: undefined, isError: true });
    renderWithAllProviders(<RolesFilter {...defaultProps} />);
    await user.click(screen.getByRole('button', { name: 'Roles' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Roles could not be loaded. Please try again later.');
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
  });

  it('shows how many roles match on the server', async () => {
    const user = userEvent.setup();
    mockUseRoleOptions.mockReturnValue({ data: { pages: [{ count: 42, results: ROLE_OPTIONS }] }, isError: false });
    renderWithAllProviders(<RolesFilter {...defaultProps} />);
    await openDropdown(user);
    expect(screen.getByText('Showing 3 of 42.')).toBeInTheDocument();
  });

  it('keeps the selected roles checked', async () => {
    const user = userEvent.setup();
    renderWithAllProviders(<RolesFilter {...defaultProps} filterValue={['library_admin']} />);
    await user.click(screen.getByRole('button', { name: 'Roles (1)' }));
    expect(screen.getByRole('checkbox', { name: 'Library Admin' })).toBeChecked();
  });
});
