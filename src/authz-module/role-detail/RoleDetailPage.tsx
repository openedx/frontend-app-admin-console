import { useCallback, useMemo, useState } from 'react';
import type { RoleAssignment } from '@src/types';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { useIntl } from '@openedx/frontend-base';
import {
  Alert, Icon, IconButton, Stack, Tab, Tabs, Dropdown,
} from '@openedx/paragon';
import { MoreVert, PersonAdd, Warning } from '@openedx/paragon/icons';
import LoadingPage from '@src/components/LoadingPage';
import AuthZLayout from '@src/authz-module/components/AuthZLayout';
import ResourceTypeTags from '@src/authz-module/components/ResourceTypeTags';
import LastUpdatedTime from '@src/authz-module/components/LastUpdatedTime';
import { AUTHZ_HOME_PATH, AUTHZ_ROLES_PERMISSIONS_PATH } from '@src/authz-module/constants';
import baseMessages from '@src/authz-module/messages';
import homeMessages from '@src/authz-module/authz-home/messages';
import { isCustomRole, useAuthzCatalog } from '@src/authz-module/catalog';
import { CustomErrors } from '@src/constants';
import messages from './messages';
import AddRoleButton from '../components/AddRoleButton';
import DeleteRoleModal from '../components/DeleteRoleModal';
import DuplicateRoleButton from '../components/DuplicateRoleButton';
import { useCanManageRoles } from '../hooks/useCanManageRoles';
import RoleMembersTable from './members/RoleMembersTable';
import RevokeAssignmentModal from './members/RevokeAssignmentModal';
import RolesPermissions from './permissions/RolesPermissions';
import RolePermissionEditor from './permissions/RolePermissionEditor';

// Tab keys, also used as the URL hash that opens each tab (e.g. `#comparison`).
const ROLE_DETAIL_TABS = {
  MEMBERS: 'members',
  PERMISSIONS: 'permissions',
  COMPARISON: 'comparison',
} as const;

/** The tab the URL hash asks for; any other hash, or none, opens Members. */
const getTabFromHash = (hash: string) => {
  const tab = hash.replace('#', '');
  if (tab === ROLE_DETAIL_TABS.PERMISSIONS) return ROLE_DETAIL_TABS.PERMISSIONS;
  if (tab === ROLE_DETAIL_TABS.COMPARISON) return ROLE_DETAIL_TABS.COMPARISON;
  return ROLE_DETAIL_TABS.MEMBERS;
};

const RoleDetailPage = () => {
  const intl = useIntl();
  const { roleId = '' } = useParams();
  const { hash } = useLocation();
  const navigate = useNavigate();
  const [isDeleteRoleOpen, setIsDeleteRoleOpen] = useState(false);
  const { getRole, isLoading, isError } = useAuthzCatalog();
  const canManageRoles = useCanManageRoles();

  const role = getRole(roleId);

  const navLinks = useMemo(() => [
    {
      label: intl.formatMessage(baseMessages['authz.management.home.nav.link']),
      to: AUTHZ_HOME_PATH,
    },
    {
      label: intl.formatMessage(homeMessages['authz.tabs.permissionsRoles']),
      to: AUTHZ_ROLES_PERMISSIONS_PATH,
    },
  ], [intl]);

  const [assignmentToRevoke, setAssignmentToRevoke] = useState<RoleAssignment | null>(null);
  const handleDeleteMember = useCallback((member: RoleAssignment) => setAssignmentToRevoke(member), []);
  const handleCloseRevokeModal = useCallback(() => setAssignmentToRevoke(null), []);

  const handleDeleteRole = () => setIsDeleteRoleOpen(true);

  if (isLoading) {
    return <LoadingPage />;
  }

  // Checked before the role, so a failed catalog request isn't reported as a missing role.
  // Shown inline, as RolesPermissions does for the same catalog.
  if (isError) {
    return (
      <div className="authz-module page-band py-4">
        <Alert variant="danger">
          {intl.formatMessage(messages['authz.custom.role.load.error'])}
        </Alert>
      </div>
    );
  }

  /*
   * The module's ErrorBoundary renders the Not Found page.
   * Not Found covers ids that never existed, deleted custom roles (old bookmarks or shared
   * links), and roles of a scope type the user can't view — the catalog only loads the
   * viewable ones, and Not Found avoids revealing that such a role exists.
   */
  if (!role) {
    throw new Error(CustomErrors.NOT_FOUND);
  }

  const {
    displayName, scopeTypes, updatedAt, userCount,
  } = role;

  const isCustom = isCustomRole(role);

  return (
    <AuthZLayout
      navLinks={navLinks}
      activeLabel={displayName}
      pageTitle={displayName}
      titleAction={isCustom && canManageRoles && (
        <Stack direction="horizontal">
          <Dropdown>
            <Dropdown.Toggle
              id={`role-actions-${roleId}`}
              as={IconButton}
              src={MoreVert}
              iconAs={Icon}
              size="sm"
              alt={intl.formatMessage(messages['authz.custom.role.more.name.alt'])}
            />
            <Dropdown.Menu className="border-0 rounded shadow" popperConfig={{ strategy: 'fixed' }}>
              <Dropdown.Item>
                {intl.formatMessage(messages['authz.custom.role.action.duplicate'])}
              </Dropdown.Item>
              <Dropdown.Item onClick={handleDeleteRole}>
                {intl.formatMessage(messages['authz.custom.role.action.delete'])}
              </Dropdown.Item>
            </Dropdown.Menu>
          </Dropdown>
        </Stack>
      )}
      actions={[
        // Adding 2 actions as a stack since we don't want to have a divider between them
        <Stack direction="horizontal" gap={2} key="role-actions">
          {canManageRoles && !isCustom && <DuplicateRoleButton />}
          <AddRoleButton key="add-role-button" iconBefore={PersonAdd} />
        </Stack>
      ]}
    >
      {isCustom && (
        <div className="page-band pb-3 bg-light-100">
          <Stack direction="horizontal" gap={3} className="flex-wrap">
            <ResourceTypeTags scopeTypes={scopeTypes} />
            <span className="small text-gray-700">
              {intl.formatMessage(messages['authz.custom.role.last.updated'], {
                date: <LastUpdatedTime updatedAt={updatedAt} />,
              })}
            </span>
          </Stack>
          <Alert variant="warning" icon={Warning} className="mt-3 mb-0">
            {intl.formatMessage(messages['authz.custom.role.members.changes.warning'], {
              count: userCount,
              formattedCount: intl.formatNumber(userCount, { minimumIntegerDigits: 2 }),
            })}
          </Alert>
        </div>
      )}
      <Tabs
        variant="tabs"
        defaultActiveKey={getTabFromHash(hash)}
        className="page-band bg-light-100"
      >
        <Tab eventKey={ROLE_DETAIL_TABS.MEMBERS} title={intl.formatMessage(messages['authz.custom.role.tabs.members'])} className="page-band py-3">
          <RoleMembersTable scopeTypes={scopeTypes} onDelete={handleDeleteMember} />
          <RevokeAssignmentModal
            assignment={assignmentToRevoke}
            roleName={displayName}
            close={handleCloseRevokeModal}
          />
        </Tab>
        <Tab id="role-permissions-tab" eventKey={ROLE_DETAIL_TABS.PERMISSIONS} title={intl.formatMessage(messages['authz.custom.role.tabs.permissions'])} className="page-band py-3">
          <RolePermissionEditor />
        </Tab>
        <Tab id="role-comparison-tab" eventKey={ROLE_DETAIL_TABS.COMPARISON} title={intl.formatMessage(messages['authz.custom.role.tabs.comparison'])} className="page-band py-3">
          <RolesPermissions scopeType={scopeTypes[0]} />
        </Tab>
      </Tabs>
      {isCustom && canManageRoles && (
        <DeleteRoleModal
          isOpen={isDeleteRoleOpen}
          role={role}
          close={() => setIsDeleteRoleOpen(false)}
          // The role no longer exists, so its page would only report Not Found.
          onDeleted={() => navigate(AUTHZ_ROLES_PERMISSIONS_PATH)}
        />
      )}
    </AuthZLayout>
  );
};

export default RoleDetailPage;
