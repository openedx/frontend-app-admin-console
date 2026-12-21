import type { ComponentType } from 'react';
import type { MessageDescriptor } from '@openedx/frontend-base';
import { SCOPE_TYPES } from '@src/authz-module/constants';
import { RESOURCE_ICONS } from '@src/authz-module/components/constants';
import messages from './messages';

/**
 * Icon and label of every scope type the console supports, so screens cannot drift apart.
 * Lives in the catalog, not in authz-module/constants.ts, because authz-module/messages.ts
 * imports SCOPE_TYPES from there and the import would be circular. Consumers fall back to the
 * raw scope type, with no icon, for any type missing here.
 */
export const SCOPE_TYPE_DISPLAY: Partial<Record<string, { icon: ComponentType; label: MessageDescriptor }>> = {
  [SCOPE_TYPES.COURSE]: { icon: RESOURCE_ICONS.COURSE, label: messages['authz.scope.type.course'] },
  [SCOPE_TYPES.LIBRARY]: { icon: RESOURCE_ICONS.LIBRARY, label: messages['authz.scope.type.library'] },
};
