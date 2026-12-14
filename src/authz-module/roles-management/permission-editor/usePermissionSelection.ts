import { useMemo, useState } from 'react';
import type { Permission } from '@src/authz-module/catalog';
import { resolveSelection, setCategorySelection, togglePermission } from './permissionSelection';

/**
 * Holds the permissions chosen in a permissions matrix, wherever the matrix is used: the create
 * custom role wizard and the permissions tab of a custom role.
 *
 * The host calls it, not the matrix, so the choices outlive the matrix: the wizard's permissions
 * step unmounts on Back. The choices restart from `initialPermissionIds` when `resetKey` changes,
 * and are kept otherwise, so a Back and Next round trip, or an edit of the name, loses nothing.
 *
 * @param initialPermissionIds - What the choices start from, such as the permissions of a cloned role.
 * @param resetKey - Identifies what the choices belong to, such as the resource type and the cloned
 *   role. A different key discards the choices and starts over from `initialPermissionIds`, since
 *   the old ones may not apply any more. The role detail page changes it to discard edits on Cancel.
 * @param permissions - The permissions the matrix lists, which carry the dependencies.
 */
export const usePermissionSelection = (
  initialPermissionIds: string[],
  resetKey: string,
  permissions: Permission[],
) => {
  const [state, setState] = useState<{ key: string | null; selected: string[] }>({ key: null, selected: [] });
  const selected = useMemo(
    () => (state.key === resetKey ? state.selected : initialPermissionIds),
    [state, resetKey, initialPermissionIds],
  );
  const { effective, requiredBy } = useMemo(
    () => resolveSelection(selected, permissions),
    [selected, permissions],
  );

  const update = (next: string[]) => setState({ key: resetKey, selected: next });

  const chosen = useMemo(() => new Set(selected), [selected]);
  return {
    /**
     * Ids the user turned on, or that came from the cloned role. A locked one among them is not
     * auto-enabled, and stays on once the permission that needs it is turned off.
     */
    chosen,
    /** Ids granted: the chosen ones and what they need. */
    effective,
    /** For each locked permission, the ids of the chosen permissions that need it. */
    requiredBy,
    selectedCount: permissions.filter(({ id }) => effective.has(id)).length,
    toggle: (permissionId: string) => update(togglePermission(selected, permissionId, permissions)),
    setCategory: (categoryPermissionIds: string[], isOn: boolean) => update(
      setCategorySelection(selected, categoryPermissionIds, isOn),
    ),
  };
};

export type PermissionSelection = ReturnType<typeof usePermissionSelection>;
