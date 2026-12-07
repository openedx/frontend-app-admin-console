import { useMemo, useState } from 'react';
import type { Permission } from '@src/authz-module/catalog';
import type { CustomRoleSeed } from '../customRoleDraft';
import { resolveSelection, setCategorySelection, togglePermission } from '../permissionSelection';

/**
 * Holds the permissions chosen in a permissions matrix: in the create custom role wizard, and
 * when editing a custom role on its detail page.
 *
 * The host calls it, not the matrix, so the choices outlive the matrix: the wizard's permissions
 * step unmounts on Back. The choices restart from the seed when its resource type or `seedKey`
 * changes, since the old ones may not apply any more, and are kept otherwise, so a Back and Next
 * round trip, or an edit of the name, loses nothing.
 *
 * @param seed - What the choices start from, or `null` while there is nothing to start from yet.
 * @param seedKey - Tells apart seeds of one resource type, so a different one restarts the choices:
 *   the wizard passes the id of the cloned role, and the role detail page a key it changes to
 *   discard the edits on Cancel. `null` when there is nothing to tell apart.
 * @param permissions - The permissions of the seed's resource type, which carry the dependencies.
 */
export const usePermissionSelection = (
  seed: CustomRoleSeed | null,
  seedKey: string | null,
  permissions: Permission[],
) => {
  const selectionKey = seed ? `${seed.scopeType}|${seedKey ?? ''}` : '';
  const [state, setState] = useState<{ key: string; selected: string[] }>({ key: '', selected: [] });
  const selected = useMemo(
    () => (state.key === selectionKey ? state.selected : (seed?.permissions ?? [])),
    [state, selectionKey, seed?.permissions],
  );

  const { effective, requiredBy } = useMemo(
    () => resolveSelection(selected, permissions),
    [selected, permissions],
  );

  const update = (next: string[]) => setState({ key: selectionKey, selected: next });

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
