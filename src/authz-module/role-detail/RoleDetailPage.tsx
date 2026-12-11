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
import ConfirmDeletionModal from '@src/authz-module/components/ConfirmDeletionModal';
import {
  AUTHZ_HOME_PATH, AUTHZ_ROLES_PERMISSIONS_PATH, buildRoleDetailPath, getAggregateScopeType,
} from '@src/authz-module/constants';
import { useRevokeUserRoles } from '@src/authz-module/data/hooks';
import { formatAssignmentScopeMessage } from '@src/authz-module/utils';
import { useToastManager } from '@src/components/ToastManager/ToastManagerContext';
import baseMessages from '@src/authz-module/messages';
import homeMessages from '@src/authz-module/authz-home/messages';
import { isCustomRole, useAuthzCatalog } from '@src/authz-module/catalog';
import type { Role } from '@src/authz-module/catalog';
import { CreateCustomRoleWizard } from '@src/authz-module/roles-permissions/components/CreateCustomRole';
import { CustomErrors } from '@src/constants';
import messages from './messages';
import AddRoleButton from '../components/AddRoleButton';
import DeleteRoleModal from '../components/DeleteRoleModal';
import DuplicateRoleButton from '../components/DuplicateRoleButton';
import { UnsavedChangesGuard, useLeaveWithoutAsking } from '../components/UnsavedChangesGuard';
import { useCanManageRoles } from '../hooks/useCanManageRoles';
import RoleDescription from './RoleDescription';
import RoleMembersTable from './members/RoleMembersTable';
import RoleComparison from './permissions/RoleComparison';
import EditRolePermissions from './permissions/EditRolePermissions';

// Tab keys, also used as the URL hash that opens each tab (e.g. `#comparison`).
const ROLE_DETAIL_TABS = {
  MEMBERS: 'members',
  PERMISSIONS: 'permissions',
  COMPARISON: 'comparison',
} as const;

const REVOKE_QUESTION_MESSAGES = {
  single: messages['authz.role.members.revoke.modal.body.question'],
  org: messages['authz.role.members.revoke.modal.body.question.org'],
  platform: messages['authz.role.members.revoke.modal.body.question.platform'],
};

/** The tab the URL hash asks for; any other hash, or none, opens Members. */
const getTabFromHash = (hash: string) => {
  const tab = hash.replace('#', '');
  if (tab === ROLE_DETAIL_TABS.PERMISSIONS) return ROLE_DETAIL_TABS.PERMISSIONS;
  if (tab === ROLE_DETAIL_TABS.COMPARISON) return ROLE_DETAIL_TABS.COMPARISON;
  return ROLE_DETAIL_TABS.MEMBERS;
};

const RoleDetailContent = () => {
  const intl = useIntl();
  const leaveWithoutAsking = useLeaveWithoutAsking();
  const { roleId = '' } = useParams();
  const { hash } = useLocation();
  const navigate = useNavigate();
  const [isDeleteRoleOpen, setIsDeleteRoleOpen] = useState(false);
  const { getRole, isLoading, isError } = useAuthzCatalog();
  const canManageRoles = useCanManageRoles();
  // The create wizard is mounted only while open, so each opening starts from this role.
  const [isDuplicating, setIsDuplicating] = useState(false);

  const { showToast, Bold } = useToastManager();
  const { mutateAsync: revokeUserRoles, isPending: isRevoking } = useRevokeUserRoles();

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

  // Only this assignment is removed; the member keeps the role in other scopes and any other
  // roles. The revoke hook refreshes the members list and the role counts.
  const handleRevokeAssignment = async () => {
    if (!assignmentToRevoke) return;
    const { username, scope } = assignmentToRevoke;
    const response = await revokeUserRoles({ data: { users: username, role: assignmentToRevoke.role, scope } });
    // The endpoint answers 200 and lists per-user failures in `errors`.
    if (response.errors.length) {
      throw new Error(`Could not revoke ${assignmentToRevoke.role} in ${scope} from ${username}`);
    }
    showToast({
      type: 'success',
      message: intl.formatMessage(messages['authz.role.members.revoke.toast.success']),
    });
    handleCloseRevokeModal();
  };

  const handleDeleteRole = () => setIsDeleteRoleOpen(true);

  // Staying on the source role's page would suggest the copy is this role, so the copy is opened.
  // The create resolves once the catalog is refetched, so the new page finds the copy.
  const handleDuplicated = (newRole: Role) => {
    navigate(buildRoleDetailPath(newRole.role));
  };

  if (isLoading) {
    return <LoadingPage />;
  }

  // Checked before the role, so a failed catalog request isn't reported as a missing role.
  // Shown inline, as RoleComparison does for the same catalog.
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
  // Static roles are read-only on the server, and only role managers may edit custom ones.
  const canEditDescription = isCustom && canManageRoles;

  const revokeQuestion = assignmentToRevoke && formatAssignmentScopeMessage(
    intl,
    REVOKE_QUESTION_MESSAGES,
    assignmentToRevoke,
    {
      Bold,
      username: assignmentToRevoke.username,
      role: displayName,
      org: assignmentToRevoke.orgDisplayName || assignmentToRevoke.org,
    },
  );
  const isAggregateRevoke = !!assignmentToRevoke
    && getAggregateScopeType(assignmentToRevoke.scope, assignmentToRevoke.org) !== null;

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
              <Dropdown.Item as="button" onClick={() => setIsDuplicating(true)}>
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
          {canManageRoles && !isCustom && <DuplicateRoleButton onClick={() => setIsDuplicating(true)} />}
          <AddRoleButton key="add-role-button" iconBefore={PersonAdd} presetRole={role} />
        </Stack>
      ]}
    >
      {(role.description || canEditDescription) && (
        <div className="page-band pb-3 bg-light-100">
          <RoleDescription role={role} canEdit={canEditDescription} />
        </div>
      )}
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
          {userCount > 0 && (
            <Alert variant="warning" icon={Warning} className="mt-3 mb-0">
              {intl.formatMessage(messages['authz.custom.role.members.changes.warning'], {
                count: userCount,
                formattedCount: intl.formatNumber(userCount, { minimumIntegerDigits: 2 }),
              })}
            </Alert>
          )}
        </div>
      )}
      <Tabs
        variant="tabs"
        defaultActiveKey={getTabFromHash(hash)}
        className="page-band bg-light-100"
      >
        <Tab eventKey={ROLE_DETAIL_TABS.MEMBERS} title={intl.formatMessage(messages['authz.custom.role.tabs.members'])} className="page-band py-3">
          <RoleMembersTable scopeTypes={scopeTypes} onDelete={handleDeleteMember} />
          <ConfirmDeletionModal
            isOpen={assignmentToRevoke !== null}
            close={handleCloseRevokeModal}
            onSave={handleRevokeAssignment}
            isDeleting={isRevoking}
            title={intl.formatMessage(messages['authz.role.members.revoke.modal.title'])}
            labels={{
              default: intl.formatMessage(messages['authz.role.members.revoke.modal.button.revoke']),
              pending: intl.formatMessage(messages['authz.role.members.revoke.modal.button.revoking']),
            }}
            body={(
              <>
                <p>{revokeQuestion}</p>
                <p>
                  {intl.formatMessage(messages['authz.role.members.revoke.modal.body.consequence'], {
                    isAggregate: String(isAggregateRevoke),
                  })}
                </p>
              </>
            )}
          />
        </Tab>
        <Tab id="role-permissions-tab" eventKey={ROLE_DETAIL_TABS.PERMISSIONS} title={intl.formatMessage(messages['authz.custom.role.tabs.permissions'])} className="page-band py-3">
          <EditRolePermissions role={role} />
        </Tab>
        <Tab id="role-comparison-tab" eventKey={ROLE_DETAIL_TABS.COMPARISON} title={intl.formatMessage(messages['authz.custom.role.tabs.comparison'])} className="page-band py-3">
          <RoleComparison scopeType={scopeTypes[0]} />
        </Tab>
      </Tabs>
      {isCustom && canManageRoles && (
        <DeleteRoleModal
          isOpen={isDeleteRoleOpen}
          role={role}
          close={() => setIsDeleteRoleOpen(false)}
          // The role no longer exists, so its page would only report Not Found, and its unsaved
          // changes have nowhere to go.
          onDeleted={() => {
            leaveWithoutAsking();
            navigate(AUTHZ_ROLES_PERMISSIONS_PATH);
          }}
        />
      )}
      {isDuplicating && (
        <CreateCustomRoleWizard
          initialSourceRole={role.role}
          onClose={() => setIsDuplicating(false)}
          onCreated={handleDuplicated}
        />
      )}
    </AuthZLayout>
  );
};

/** The role's description and permissions are edited in place, so leaving with changes asks first. */
const RoleDetailPage = () => (
  <UnsavedChangesGuard>
    <RoleDetailContent />
  </UnsavedChangesGuard>
);

export default RoleDetailPage;
