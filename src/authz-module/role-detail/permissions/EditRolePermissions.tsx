import {
  useEffect, useMemo, useRef, useState, type ReactNode,
} from 'react';
import { logError, useIntl } from '@openedx/frontend-base';
import { Alert, Button } from '@openedx/paragon';
import { Info, WarningFilled } from '@openedx/paragon/icons';
import { isCustomRole, useAuthzCatalog, useUpdateCustomRole } from '@src/authz-module/catalog';
import type { Permission, Role } from '@src/authz-module/catalog';
import PermissionsEditor from '@src/authz-module/roles-permissions/components/PermissionsEditor';
import { usePermissionSelection } from '@src/authz-module/roles-permissions/hooks/usePermissionSelection';
import { resolveSelection } from '@src/authz-module/roles-permissions/permissionSelection';
import baseMessages from '@src/authz-module/messages';
import { ERROR_TOAST_MAP, useToastManager } from '@src/components/ToastManager/ToastManagerContext';
import { getHttpErrorStatus } from '@src/data/utils';
import { useCanManageRoles } from '@src/authz-module/hooks/useCanManageRoles';
import { useUnsavedChanges } from '@src/authz-module/components/UnsavedChangesGuard';
import messages from '../messages';

/**
 * The rejections the user can act on, shown with our own wording rather than the server's, which
 * isn't translated. Any other failure is shown with the app's usual error message and a Retry.
 */
const SAVE_ERRORS: Record<number, 'invalid' | 'forbidden' | 'notFound'> = {
  400: 'invalid',
  403: 'forbidden',
  404: 'notFound',
};

interface SaveError {
  message: ReactNode;
  // Only failures that may pass on their own offer a retry; resending rejected permissions changes nothing.
  canRetry: boolean;
}

interface EditRolePermissionsProps {
  role: Role;
}

const NO_PERMISSIONS: Permission[] = [];

const hasSamePermissions = (current: Set<string>, initial: Set<string>) => (
  current.size === initial.size && [...initial].every((id) => current.has(id))
);

/**
 * The permissions matrix of the create custom role wizard, starting from the role's permissions.
 * Once they differ from the role's, a warning at the bottom offers to save or cancel.
 */
const EditRolePermissions = ({ role }: EditRolePermissionsProps) => {
  const intl = useIntl();
  const { getScopeCatalog } = useAuthzCatalog();
  // Only custom roles change, and only staff and superusers can change them (openedx-authz
  // ADR 0036), as with Duplicate and Delete on the page; everyone else sees the role read-only.
  const canManageRoles = useCanManageRoles();
  const isCustom = isCustomRole(role);
  const isReadOnly = !isCustom || !canManageRoles;
  // Says why nothing can change; Duplicate is only suggested to those who see it on the page.
  let readOnlyNote: string | null = null;
  if (!isCustom) {
    readOnlyNote = canManageRoles ? 'standard.duplicate' : 'standard';
  } else if (!canManageRoles) {
    readOnlyNote = 'noAccess';
  }
  const { showToast, Bold, Br } = useToastManager();
  const updateRole = useUpdateCustomRole();
  const isSaving = updateRole.isPending;
  const [saveError, setSaveError] = useState<SaveError | null>(null);
  const saveErrorRef = useRef<HTMLDivElement>(null);

  // Put the alert under the keyboard, so the user hears why the changes weren't saved.
  useEffect(() => {
    if (saveError) {
      saveErrorRef.current?.focus();
    }
  }, [saveError]);
  // Bumped by Cancel, so the selection starts again from the role's permissions.
  const [resetCount, setResetCount] = useState(0);

  const scopeType = role.scopeTypes[0];
  const scopeCatalog = scopeType ? getScopeCatalog(scopeType) : undefined;
  const permissions = scopeCatalog?.permissions ?? NO_PERMISSIONS;

  // Only the role's permissions of its scope type.
  const initialPermissions = useMemo(() => {
    const scopePermissionIds = new Set(permissions.map(({ id }) => id));
    return role.permissions.filter((id) => scopePermissionIds.has(id));
  }, [role.permissions, permissions]);
  const seed = useMemo(
    () => (scopeType ? { scopeType, permissions: initialPermissions } : null),
    [scopeType, initialPermissions],
  );
  // The selection restarts from the seed when its key changes, so Cancel bumps the key.
  const seedKey = `${role.role}#${resetCount}`;
  const selection = usePermissionSelection(seed, seedKey, permissions);
  const initialEffective = useMemo(
    () => resolveSelection(initialPermissions, permissions).effective,
    [initialPermissions, permissions],
  );
  const hasChanges = !hasSamePermissions(selection.effective, initialEffective);
  useUnsavedChanges(!isReadOnly && hasChanges);

  const handleCancel = () => {
    setSaveError(null);
    setResetCount((count) => count + 1);
  };

  // Sends every permission now granted, chosen or required, in catalog order. Once saved, the
  // refreshed catalog makes them the role's permissions, so the alert goes away.
  const handleSave = async () => {
    setSaveError(null);
    const request = {
      roleId: role.role,
      permissions: permissions.filter(({ id }) => selection.effective.has(id)).map(({ id }) => id),
    };
    try {
      await updateRole.mutateAsync(request);
      showToast({
        message: intl.formatMessage(messages['authz.custom.role.changes.saved'], { name: role.displayName }),
        type: 'success',
      });
    } catch (error) {
      // The changes stay on screen, so they can be fixed, retried or cancelled.
      const status = getHttpErrorStatus(error);
      const errorKey = status === undefined ? undefined : SAVE_ERRORS[status];
      if (errorKey) {
        setSaveError({
          message: intl.formatMessage(messages[`authz.custom.role.changes.error.${errorKey}`], { name: role.displayName }),
          canRetry: false,
        });
      } else {
        logError(error as Error);
        const { messageId } = (status !== undefined && ERROR_TOAST_MAP[status]) || ERROR_TOAST_MAP.DEFAULT;
        setSaveError({ message: intl.formatMessage(baseMessages[messageId], { Bold, Br }), canRetry: true });
      }
    }
  };

  if (!scopeCatalog) return null;

  return (
    <>
      {readOnlyNote && (
        <Alert variant="info" icon={Info} className="mt-4 mb-0">
          {intl.formatMessage(messages[`authz.custom.role.permissions.readOnly.${readOnlyNote}`])}
        </Alert>
      )}
      {/* Only custom roles can change; a standard role shows the permissions it grants. */}
      <PermissionsEditor
        categories={scopeCatalog.categories}
        permissions={permissions}
        selection={selection}
        isReadOnly={isReadOnly}
      />
      {hasChanges && (
        // Sticks to the bottom of the screen, the save error right above the changes alert.
        <div className="edit-role-permissions__changes-alert">
          {saveError && (
            <Alert
              variant="danger"
              ref={saveErrorRef}
              tabIndex={-1}
              className="mb-2 shadow"
              dismissible
              onClose={() => setSaveError(null)}
              actions={saveError.canRetry ? [
                <Button key="retry" onClick={handleSave} disabled={isSaving}>
                  {intl.formatMessage(baseMessages['authz.team.toast.retry.label'])}
                </Button>,
              ] : undefined}
            >
              {saveError.message}
            </Alert>
          )}
          <Alert
            variant="warning"
            icon={WarningFilled}
            className="mb-0 shadow"
            actions={[
              <Button key="cancel" variant="tertiary" onClick={handleCancel} disabled={isSaving}>
                {intl.formatMessage(messages['authz.custom.role.changes.cancel'])}
              </Button>,
              <Button key="save" variant="primary" onClick={handleSave} disabled={isSaving}>
                {intl.formatMessage(messages['authz.custom.role.changes.save'])}
              </Button>,
            ]}
          >
            <Alert.Heading>{intl.formatMessage(messages['authz.custom.role.changes.title'])}</Alert.Heading>
            <p className="mb-0">{intl.formatMessage(messages['authz.custom.role.changes.description'])}</p>
          </Alert>
        </div>
      )}
    </>
  );
};

export default EditRolePermissions;
