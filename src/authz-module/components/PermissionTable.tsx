import { useId, useRef, type CSSProperties } from 'react';
import { useIntl } from '@openedx/frontend-base';
import { Check, Close } from '@openedx/paragon/icons';
import { Card, Icon } from '@openedx/paragon';
import { CatalogIcon } from '@src/authz-module/catalog';
import type { Role } from '@src/authz-module/catalog';
import type { MatrixCategory } from '@src/authz-module/roles-permissions';
import { useScrollEdges } from '@src/authz-module/hooks/useScrollEdges';
import CategoryTooltip from './CategoryTooltip';
import messages from './messages';

interface PermissionTableProps {
  roles: Role[];
  matrix: MatrixCategory[];
  title?: string;
}

const PermissionTable = ({ matrix, roles, title }: PermissionTableProps) => {
  const { formatMessage } = useIntl();
  // Prefixes the category label ids, so they stay unique when several tables share a category.
  const idPrefix = useId();
  const titleId = `${idPrefix}-title`;
  // Shadows the pinned zones once something passes under them, and fades the right edge while
  // more roles are hidden there (see `.permission-table-scroll`).
  const scrollRef = useRef<HTMLDivElement>(null);
  useScrollEdges(scrollRef);
  return (
    // The region scrolls sideways when the roles don't fit, with the permissions column pinned to
    // its left. A scroll container on one axis is one on both, so it also caps its height and
    // scrolls down inside it, which is where the header row sticks (see `.permission-table-scroll`).
    // It is a div inside the card because Card sets its own tabIndex; keyboard users focus it to
    // scroll with the arrow keys.
    <Card className="position-relative">
      <div ref={scrollRef} className="permission-table-scroll" role="region" aria-labelledby={titleId} tabIndex={0}>
        <table className="permission-table" style={{ '--role-count': roles.length } as CSSProperties}>
          {/* Widths set by the styles, so a column never depends on its content. */}
          <colgroup>
            <col className="permission-table__permission-col" />
            {roles.map(role => <col key={role.role} className="permission-table__role-col" />)}
          </colgroup>
          <thead>
            <tr>
              <th id={titleId} scope="col" className="permission-table__corner bg-white px-4 py-3">
                {title}
              </th>
              {roles.map(role => (
                <th key={role.role} scope="col" className="permission-table__role-header text-center py-3 bg-white">
                  {role.displayName}
                </th>
              ))}
            </tr>
          </thead>
          {/*
            Each category is its own row group, named by its label, so its permissions belong to it.
            Its label heads the group and each permission name heads its row, so a screen reader
            announces the role, the permission and the status of a cell.
          */}
          {matrix.map(({ category, permissions }) => (
            <tbody key={category.id} aria-labelledby={`${idPrefix}-${category.id}`}>
              {/* The label sits in the pinned column, so it stays in view; the band spans the rest. */}
              <tr className="bg-info-100 text-primary">
                <th scope="rowgroup" className="permission-table__pinned bg-info-100 text-start font-weight-normal py-3 px-4">
                  <div className="d-flex align-items-center">
                    <CatalogIcon className="d-inline-block mr-2" size="xs" name={category.icon} />
                    <span className="small"> <strong id={`${idPrefix}-${category.id}`}>{category.displayName}</strong></span>
                    <CategoryTooltip category={category} permissions={permissions.map(({ permission }) => permission)} />
                  </div>
                </th>
                {roles.length > 0 && <td colSpan={roles.length} />}
              </tr>
              {permissions.map(({ permission, grantedTo }) => (
                <tr key={permission.id}>
                  <th scope="row" className="permission-table__pinned bg-white text-start font-weight-normal small px-4 py-3">
                    <div className="d-flex align-items-center">
                      <CatalogIcon className="d-inline-block mr-2" size="xs" name={permission.icon} />
                      {permission.displayName}
                    </div>
                  </th>
                  {roles.map(role => (
                    <td key={role.role} className="text-center">
                      {
                        grantedTo[role.role]
                          ? (
                              <Icon
                                className="d-inline-block text-success"
                                src={Check}
                                aria-label={formatMessage(messages['authz.role.card.permission.for.role.status.granted'], {
                                  roleName: role.displayName,
                                })}
                                screenReaderText={formatMessage(messages['authz.role.card.permission.for.role.status.granted'], {
                                  roleName: role.displayName,
                                })}
                              />
                            )
                          : (
                              <Icon
                                className="d-inline-block text-danger"
                                src={Close}
                                aria-label={formatMessage(messages['authz.role.card.permission.for.role.status.not.granted'], {
                                  roleName: role.displayName,
                                })}
                                screenReaderText={formatMessage(messages['authz.role.card.permission.for.role.status.not.granted'], {
                                  roleName: role.displayName,
                                })}
                              />
                            )
                      }
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          ))}
        </table>
      </div>
      {/* Beside the region rather than in it, so it stays on the edge while the table scrolls. */}
      <div className="permission-table__more-right" aria-hidden="true" />
    </Card>
  );
};

export default PermissionTable;
