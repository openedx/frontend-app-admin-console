import ResourceTypeTags from '@src/authz-module/components/ResourceTypeTags';
import type { RoleCellProps } from '@src/authz-module/roles-management/types';

const ResourceTypeCell = ({ row }: RoleCellProps) => (
  <ResourceTypeTags scopeTypes={row.original.scopeTypes} />
);

export default ResourceTypeCell;
