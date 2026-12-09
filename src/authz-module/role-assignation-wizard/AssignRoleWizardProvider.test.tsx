import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { usePermissions } from '@openedx/frontend-base';
import { initializeMocks, renderWithAllProviders } from '@src/testUtils';
import { authzCatalog, mockAuthzCatalog } from '@src/authz-module/catalog/testUtils';
import { SCOPE_TYPES } from '@src/authz-module/constants';
import { ToastManagerProvider } from '@src/components/ToastManager/ToastManagerContext';
import { useCourseAuthoringFlag } from '@src/authz-module/hooks/useCourseAuthoringFlag';
import { AssignRoleWizardProvider, useAssignRoleWizard } from './AssignRoleWizardProvider';

jest.mock('@src/authz-module/catalog/data/hooks', () => ({
  useAuthzCatalog: jest.fn(),
}));
jest.mock('@openedx/frontend-base', () => ({
  ...jest.requireActual('@openedx/frontend-base'),
  usePermissions: jest.fn(),
}));
jest.mock('@src/authz-module/data/hooks', () => ({
  useValidateUsers: jest.fn(() => ({ mutateAsync: jest.fn(), isPending: false })),
  useAssignTeamMembersRole: jest.fn(() => ({ mutateAsync: jest.fn(), isPending: false })),
}));
jest.mock('@src/authz-module/hooks/useCourseAuthoringFlag', () => ({
  useCourseAuthoringFlag: jest.fn(),
}));

const allow = (...scopeTypes: string[]) => ({
  [SCOPE_TYPES.COURSE]: scopeTypes.includes(SCOPE_TYPES.COURSE),
  [SCOPE_TYPES.LIBRARY]: scopeTypes.includes(SCOPE_TYPES.LIBRARY),
  isLoading: false,
});

const libraryAdmin = authzCatalog.roles.find(({ role }) => role === 'library_admin')!;

const Openers = () => {
  const { openAssignRoleWizard } = useAssignRoleWizard();
  return (
    <>
      <button type="button" onClick={() => openAssignRoleWizard()}>open any</button>
      <button type="button" onClick={() => openAssignRoleWizard({ presetRole: libraryAdmin })}>open preset</button>
    </>
  );
};

const renderProvider = () => renderWithAllProviders(
  <ToastManagerProvider>
    <AssignRoleWizardProvider>
      <Openers />
    </AssignRoleWizardProvider>
  </ToastManagerProvider>,
);

const getWizard = () => screen.queryByRole('dialog', { name: 'Assign Role' });

describe('AssignRoleWizardProvider', () => {
  beforeAll(() => {
    initializeMocks();
  });

  beforeEach(() => {
    mockAuthzCatalog();
    (usePermissions as jest.Mock).mockReturnValue(allow(SCOPE_TYPES.COURSE, SCOPE_TYPES.LIBRARY));
    (useCourseAuthoringFlag as jest.Mock).mockReturnValue({
      isCourseAuthoringEnabled: true,
      isCourseEnabled: () => true,
      isOrgAuthoringEnabled: () => true,
      isLoading: false,
    });
  });

  it('mounts no wizard until one is requested', () => {
    renderProvider();

    expect(getWizard()).not.toBeInTheDocument();
  });

  it('opens the wizard with every role offered when no role is preset', async () => {
    const user = userEvent.setup();
    renderProvider();

    await user.click(screen.getByRole('button', { name: 'open any' }));

    expect(getWizard()).toBeInTheDocument();
    expect(screen.getAllByRole('radio').length).toBeGreaterThan(1);
  });

  it('opens the wizard with the preset role selected and locked', async () => {
    const user = userEvent.setup();
    renderProvider();

    await user.click(screen.getByRole('button', { name: 'open preset' }));

    const select = screen.getByRole('combobox', { name: 'Roles' });
    expect(select).toBeDisabled();
    expect(select).toHaveDisplayValue(libraryAdmin.displayName);
    expect(screen.queryByRole('radio')).not.toBeInTheDocument();
  });

  it('opens nothing when the user cannot assign the preset role', async () => {
    const user = userEvent.setup();
    (usePermissions as jest.Mock).mockReturnValue(allow(SCOPE_TYPES.COURSE));
    renderProvider();

    await user.click(screen.getByRole('button', { name: 'open preset' }));

    expect(getWizard()).not.toBeInTheDocument();
  });

  it('throws when used outside the provider', () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});

    expect(() => render(<Openers />)).toThrow('useAssignRoleWizard must be used within');
  });
});
