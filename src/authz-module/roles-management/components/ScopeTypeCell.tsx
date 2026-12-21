import ScopeTypeTags from '@src/authz-module/components/ScopeTypeTags';
import type { RoleCellProps } from '@src/authz-module/roles-management/types';

const ScopeTypeCell = ({ row }: RoleCellProps) => (
  <ScopeTypeTags scopeTypes={row.original.scopeTypes} />
);

export default ScopeTypeCell;
