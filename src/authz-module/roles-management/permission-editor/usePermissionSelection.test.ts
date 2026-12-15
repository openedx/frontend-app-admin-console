import { act, renderHook } from '@testing-library/react';
import { buildCatalogPermission } from '@src/authz-module/catalog/testUtils';
import { usePermissionSelection } from './usePermissionSelection';

const permissions = [
  buildCatalogPermission('view'),
  buildCatalogPermission('edit', { dependsOn: ['view'], allDependsOn: ['view'] }),
  buildCatalogPermission('manage_team'),
];

const render = (initial: { permissionIds: string[]; resetKey: string }) => renderHook(
  (props: typeof initial) => usePermissionSelection(props.permissionIds, props.resetKey, permissions),
  { initialProps: initial },
);

describe('usePermissionSelection', () => {
  it('starts from the initial permissions', () => {
    const { result } = render({ permissionIds: ['edit'], resetKey: 'course-v1|role_a' });
    expect([...result.current.effective].sort()).toEqual(['edit', 'view']);
    expect(result.current.requiredBy).toEqual({ view: ['edit'] });
    expect(result.current.selectedCount).toBe(2);
  });

  it('tells the chosen permissions apart from the ones only enabled for another', () => {
    const { result } = render({ permissionIds: ['edit'], resetKey: 'course-v1|role_a' });
    expect([...result.current.chosen]).toEqual(['edit']);
    expect(result.current.effective.has('view')).toBe(true);
  });

  it('starts empty without initial permissions', () => {
    const { result } = render({ permissionIds: [], resetKey: '' });
    expect(result.current.selectedCount).toBe(0);
  });

  it('toggles a permission and a whole category', () => {
    const { result } = render({ permissionIds: [], resetKey: 'course-v1|' });
    act(() => result.current.toggle('manage_team'));
    expect(result.current.effective.has('manage_team')).toBe(true);
    act(() => result.current.setCategory(['view', 'edit'], true));
    expect(result.current.selectedCount).toBe(3);
    act(() => result.current.setCategory(['view', 'edit'], false));
    expect(result.current.selectedCount).toBe(1);
  });

  it('keeps the choices when the initial permissions are recomputed under the same reset key', () => {
    const { result, rerender } = render({ permissionIds: ['view'], resetKey: 'course-v1|role_a' });
    act(() => result.current.toggle('manage_team'));
    rerender({ permissionIds: ['view'], resetKey: 'course-v1|role_a' });
    expect(result.current.effective.has('manage_team')).toBe(true);
  });

  it('restarts from the new initial permissions when the reset key changes with the cloned role', () => {
    const { result, rerender } = render({ permissionIds: ['view'], resetKey: 'course-v1|role_a' });
    act(() => result.current.toggle('manage_team'));
    rerender({ permissionIds: ['edit'], resetKey: 'course-v1|role_b' });
    expect(result.current.effective.has('manage_team')).toBe(false);
    expect(result.current.effective.has('edit')).toBe(true);
  });

  it('restarts when the reset key changes with the resource type', () => {
    const { result, rerender } = render({ permissionIds: [], resetKey: 'course-v1|' });
    act(() => result.current.toggle('manage_team'));
    rerender({ permissionIds: [], resetKey: 'lib|' });
    expect(result.current.selectedCount).toBe(0);
  });
});
