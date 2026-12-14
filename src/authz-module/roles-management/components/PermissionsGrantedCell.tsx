import { useIntl } from '@openedx/frontend-base';

import messages from '@src/authz-module/roles-management/messages';
import type { RoleCellProps } from '@src/authz-module/roles-management/types';

/** Number of permissions the role grants in its resource type, e.g. "14 Granted". */
const PermissionsGrantedCell = ({ row }: RoleCellProps) => {
  const { formatMessage } = useIntl();
  return (
    <span>
      {formatMessage(messages['authz.roles.table.permissions.granted'], { count: row.original.permissions.length })}
    </span>
  );
};

export default PermissionsGrantedCell;
