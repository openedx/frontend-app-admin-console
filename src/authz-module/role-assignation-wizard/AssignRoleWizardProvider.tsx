import {
  createContext, useCallback, useContext, useMemo, useState, type ReactNode,
} from 'react';
import type { Role } from '@src/authz-module/catalog';
import AssignRoleWizard from './AssignRoleWizard';
import useAssignableRoleGroups from './hooks/useAssignableRoleGroups';

interface OpenAssignRoleWizardOptions {
  initialUsers?: string;
  /** Role the wizard opens with, locked so it can't change. */
  presetRole?: Role;
}

interface AssignRoleWizardContextValue {
  openAssignRoleWizard: (options?: OpenAssignRoleWizardOptions) => void;
}

const AssignRoleWizardContext = createContext<AssignRoleWizardContextValue | null>(null);

/**
 * Owns the one assign role wizard of a page, so the header button, a table row and any
 * other entry point open the same instance and share one way of presetting a role.
 * It is also the only place that turns a role into the wizard's selected, locked role.
 *
 * The wizard is mounted only while open, so each opening gets its own state and its own
 * request state.
 */
export const AssignRoleWizardProvider = ({ children }: { children: ReactNode }) => {
  const [request, setRequest] = useState<OpenAssignRoleWizardOptions | null>(null);
  const {
    roleGroups, getAssignableScopeType, isLoading: isLoadingRoles, isError: isRolesError,
  } = useAssignableRoleGroups();

  const openAssignRoleWizard = useCallback(
    (options: OpenAssignRoleWizardOptions = {}) => setRequest(options),
    [],
  );
  const value = useMemo(() => ({ openAssignRoleWizard }), [openAssignRoleWizard]);

  const presetRole = request?.presetRole;
  const presetScopeType = presetRole && getAssignableScopeType(presetRole);
  // A role the user can't assign is never offered, so there is nothing to open.
  const canOpen = request && !(presetRole && !presetScopeType);

  return (
    <AssignRoleWizardContext.Provider value={value}>
      {children}
      {canOpen && (
        <AssignRoleWizard
          isOpen
          onClose={() => setRequest(null)}
          initialUsers={request.initialUsers}
          initialRole={presetRole && presetScopeType ? { scopeType: presetScopeType, role: presetRole.role } : undefined}
          isRoleLocked={!!presetRole}
          roleGroups={roleGroups}
          isLoadingRoles={isLoadingRoles}
          isRolesError={isRolesError}
        />
      )}
    </AssignRoleWizardContext.Provider>
  );
};

/**
 * Lets any component under `AssignRoleWizardProvider` open the page's wizard, so entry
 * points don't each mount their own. Throws outside the provider, since a silent no-op
 * would leave a button that does nothing.
 */
export const useAssignRoleWizard = () => {
  const context = useContext(AssignRoleWizardContext);
  if (!context) {
    throw new Error('useAssignRoleWizard must be used within an AssignRoleWizardProvider');
  }
  return context;
};
