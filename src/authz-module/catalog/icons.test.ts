import { SCOPE_TYPES } from '@src/authz-module/constants';
import { RESOURCE_ICONS } from '@src/authz-module/components/constants';
import { SCOPE_TYPE_DISPLAY } from './icons';

describe('SCOPE_TYPE_DISPLAY', () => {
  it.each([
    { scopeType: SCOPE_TYPES.COURSE, icon: RESOURCE_ICONS.COURSE, label: 'Courses' },
    { scopeType: SCOPE_TYPES.LIBRARY, icon: RESOURCE_ICONS.LIBRARY, label: 'Libraries' },
  ])('gives $scopeType its icon and label', ({ scopeType, icon, label }) => {
    expect(SCOPE_TYPE_DISPLAY[scopeType]?.icon).toBe(icon);
    expect(SCOPE_TYPE_DISPLAY[scopeType]?.label.defaultMessage).toBe(label);
  });

  it('has no entry for an unknown scope type', () => {
    expect(SCOPE_TYPE_DISPLAY.unknown).toBeUndefined();
  });
});
