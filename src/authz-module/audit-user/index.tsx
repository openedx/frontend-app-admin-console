import {
  useCallback,
  useContext, useEffect, useMemo, useState,
} from 'react';
import { SiteContext, useIntl, usePermissions } from '@openedx/frontend-base';
import { DataTable } from '@openedx/paragon';
import TableFooter from '@src/authz-module/components/TableFooter/TableFooter';
import {
  AUTHZ_HOME_PATH, SCOPE_TYPES, TABLE_DEFAULT_PAGE_SIZE,
} from '@src/authz-module/constants';
import AuthZLayout from '@src/authz-module/components/AuthZLayout';
import { useNavigate, useParams } from 'react-router-dom';
import { useUserAccount } from '@src/data/hooks';
import { useAuthzCatalog } from '@src/authz-module/catalog';
import { useViewTeamPermissions } from '@src/authz-module/hooks/useViewTeamPermissions';
import { getHttpErrorStatus } from '@src/data/utils';
import baseMessages from '@src/authz-module/messages';
import AddRoleButton from '@src/authz-module/components/AddRoleButton';
import {
  OrgIconCell, ScopeNameCell, PermissionsCell, RoleCell,
  createActionsCell,
} from '@src/authz-module/components/TableCells';
import { useQuerySettings } from '@src/authz-module/hooks/useQuerySettings';
import { useRevokeUserRoles, useUserAssignedRoles } from '@src/authz-module/data/hooks';
import { RoleToDelete } from '@src/types';
import { useToastManager } from '@src/components/ToastManager/ToastManagerContext';
import UserPermissions from '@src/authz-module/components/UserPermissions';
import OrgFilter from '@src/authz-module/components/TableControlBar/OrgFilter';
import RolesFilter from '@src/authz-module/components/TableControlBar/RolesFilter';
import TableControlBar from '@src/authz-module/components/TableControlBar/TableControlBar';
import messages from './messages';
import ConfirmDeletionModal from '@src/authz-module/components/ConfirmDeletionModal';
import componentMessages from '@src/authz-module/components/messages';
import {
  formatAssignmentScopeMessage, getCellHeader, getScopeManageActionPermission,
} from '@src/authz-module/utils';

const REMOVE_QUESTION_MESSAGES = {
  single: componentMessages['authz.team.remove.user.modal.body.1'],
  org: componentMessages['authz.team.remove.user.modal.body.1.org'],
  platform: componentMessages['authz.team.remove.user.modal.body.1.platform'],
};

const AuditUserPage = () => {
  const intl = useIntl();
  const { formatMessage } = intl;
  const [columnsWithFiltersApplied, setColumnsWithFiltersApplied] = useState<string[]>([]);
  const { username } = useParams();
  const { authenticatedUser } = useContext(SiteContext);
  const navigate = useNavigate();
  const {
    isLoading: isLoadingUser, data: user, isError: isErrorUser, error: errorUser,
  } = useUserAccount(username);
  const { querySettings, handleTableFetch } = useQuerySettings();

  const { isCourseViewAllowed } = useViewTeamPermissions();
  const { getScopeCatalog, isLoading: isLoadingCatalog } = useAuthzCatalog();
  const libraryRoleIds = getScopeCatalog(SCOPE_TYPES.LIBRARY)?.roles.map(({ role }) => role).join(',') ?? null;

  const effectiveQuerySettings = useMemo(() => {
    if (isCourseViewAllowed || querySettings.roles) return querySettings;
    return { ...querySettings, roles: libraryRoleIds };
  }, [isCourseViewAllowed, libraryRoleIds, querySettings]);
  // Waits for the catalog's library roles, so a user who can't view courses sends one filtered request
  // instead of an unfiltered one followed by the filtered one.
  const isRolesFilterReady = !!effectiveQuerySettings.roles || isCourseViewAllowed;

  const {
    isLoading: isLoadingAssignments, data: { results: userAssignments, count } = { results: [], count: 0 },
  } = useUserAssignedRoles(username, effectiveQuerySettings, isRolesFilterReady);
  const isLoadingUserAssignments = isLoadingAssignments || (!isRolesFilterReady && isLoadingCatalog);
  const [roleToDelete, setRoleToDelete] = useState<RoleToDelete | null>(null);
  const [showConfirmDeletionModal, setShowConfirmDeletionModal] = useState(false);
  const { showToast } = useToastManager();
  const { mutateAsync: revokeUserRoles, isPending: isRevokingUserRolePending } = useRevokeUserRoles();

  // Removing an assignment needs the manage team permission of its scope type, checked per scope.
  // The query is keyed by scope, so each answer is read back under its scope.
  // Until the check answers, delete stays disabled.
  const deletePermissions = useMemo(() => Object.fromEntries(
    [...new Set(userAssignments.map(({ scope }) => scope))]
      .map((scope) => [scope, getScopeManageActionPermission(scope)]),
  ), [userAssignments]);
  // Authz checks are always enabled in the admin console.
  const managePermissions = usePermissions(deletePermissions, true);
  // Joined because `usePermissions` returns a new object on every render, and a string keeps the
  // rows below stable while the answer does not change.
  const manageableScopesKey = Object.keys(deletePermissions)
    .filter((scope) => managePermissions[scope] === true)
    .join('\n');
  const rowsWithPermissions = useMemo(() => {
    const manageableScopes = new Set(manageableScopesKey.split('\n'));
    return userAssignments.map((assignment) => ({
      ...assignment,
      canManageScope: manageableScopes.has(assignment.scope),
    }));
  }, [userAssignments, manageableScopesKey]);

  const fetchData = useMemo(() => handleTableFetch, [handleTableFetch]);

  useEffect(() => {
    if (!user && !isLoadingUser) {
      if (!isErrorUser || getHttpErrorStatus(errorUser) === 404) {
        navigate(AUTHZ_HOME_PATH);
      }
    }
  }, [user, isLoadingUser, navigate, isErrorUser, errorUser]);

  const handleShowConfirmDeletionModal = useCallback((role: RoleToDelete) => {
    if (isRevokingUserRolePending) return;

    setRoleToDelete(role);
    setShowConfirmDeletionModal(true);
  }, [isRevokingUserRolePending]);

  const navLinks = useMemo(() => [
    {
      label: formatMessage(baseMessages['authz.management.home.nav.link']),
      to: AUTHZ_HOME_PATH,
    },
  ], [formatMessage]);

  const additionalColumns = useMemo(() => [
    {
      id: 'action',
      Header: formatMessage(messages['authz.user.table.action.column.header']),
      Cell: createActionsCell({
        onClickDeleteButton: handleShowConfirmDeletionModal,
        isUserAuthenticatedPage: username === authenticatedUser?.username,
      }),
      cellClassName: 'text-center',
      headerClassName: 'authz-col-actions justify-content-center',
    },
  ], [authenticatedUser?.username, formatMessage, handleShowConfirmDeletionModal, username]);

  const columns = useMemo(() => [
    {
      Header: getCellHeader('role', formatMessage(messages['authz.user.table.role.column.header']), columnsWithFiltersApplied),
      accessor: 'role',
      Cell: RoleCell,
      headerClassName: 'authz-col-role',
      filter: 'includesValue',
      Filter: RolesFilter,
      filterButtonText: formatMessage(messages['authz.user.table.role.column.header']),
      filterOrder: 2,
    },
    {
      Header: getCellHeader('scope', formatMessage(messages['authz.user.table.scope.column.header']), columnsWithFiltersApplied),
      accessor: 'scope',
      Cell: ScopeNameCell,
      disableFilters: true,

    },
    {
      Header: getCellHeader('org', formatMessage(messages['authz.user.table.organization.column.header']), columnsWithFiltersApplied),
      accessor: 'org',
      Cell: OrgIconCell,
      headerClassName: 'authz-col-org',
      filter: 'includesValue',
      Filter: OrgFilter,
      filterButtonText: formatMessage(messages['authz.user.table.organization.column.header']),
      filterOrder: 1,
    },
    {
      Header: formatMessage(messages['authz.user.table.permissions.column.header']),
      Cell: PermissionsCell,
      cellClassName: 'text-nowrap',
      headerClassName: 'authz-col-permissions',
      disableFilters: true,
      disableSortBy: true,
    },
  ], [formatMessage, columnsWithFiltersApplied]);

  const pageCount = Math.ceil(count / TABLE_DEFAULT_PAGE_SIZE);

  const handleCloseConfirmDeletionModal = () => {
    setRoleToDelete(null);
    setShowConfirmDeletionModal(false);
  };

  const handleRevokeUserRole = async () => {
    if (!user || !roleToDelete) return;

    const response = await revokeUserRoles({
      data: {
        users: user.username,
        role: roleToDelete.role,
        scope: roleToDelete.scope,
        querySettings,
      },
    });
    // The endpoint answers 200 and lists per-user failures in `errors`.
    if (response.errors.length) {
      throw new Error(`Could not revoke ${roleToDelete.role} in ${roleToDelete.scope} from ${user.username}`);
    }

    const remainingRolesCount = count ? count - 1 : 0;
    showToast({
      message: formatMessage(
        baseMessages['authz.team.remove.user.toast.success.description'],
        {
          role: roleToDelete.name ?? roleToDelete.role,
          rolesCount: remainingRolesCount,
        },
      ),
      type: 'success',
    });
    handleCloseConfirmDeletionModal();
    if (remainingRolesCount === 0) {
      navigate(AUTHZ_HOME_PATH);
    }
  };

  const removeQuestion = roleToDelete && formatAssignmentScopeMessage(
    intl,
    REMOVE_QUESTION_MESSAGES,
    roleToDelete,
    {
      userName: user?.username || '',
      role: roleToDelete.name || roleToDelete.role,
      org: roleToDelete.org,
    },
  );

  return (
    <>
      <ConfirmDeletionModal
        isOpen={showConfirmDeletionModal}
        close={handleCloseConfirmDeletionModal}
        onSave={handleRevokeUserRole}
        isDeleting={isRevokingUserRolePending}
        title={formatMessage(componentMessages['authz.team.remove.user.modal.title'])}
        labels={{
          default: formatMessage(componentMessages['authz.manage.remove.button']),
          pending: formatMessage(componentMessages['authz.manage.removing.button']),
        }}
        body={(
          <>
            <p>{removeQuestion}</p>
            {count === 1 && (
              <p>{formatMessage(componentMessages['authz.team.remove.user.modal.body.2'])}</p>
            )}
            <p>{formatMessage(componentMessages['authz.team.remove.user.modal.body.3'])}</p>
          </>
        )}
      />
      <AuthZLayout
        navLinks={navLinks}
        activeLabel={user?.username || ''}
        pageTitle={user?.username || ''}
        pageSubtitle={user?.email || ''}
        actions={
          [
            <AddRoleButton presetUsername={user?.username} key="add-role-button" />,
          ]
        }
        showDivider
      >
        <div className="page-band py-3">
          <DataTable
            className="user-assignments-table"
            isPaginated
            isFilterable
            isSortable
            manualPagination
            data={rowsWithPermissions}
            manualFilters
            manualSortBy
            fetchData={fetchData}
            itemCount={count}
            pageCount={pageCount}
            initialState={{ pageSize: TABLE_DEFAULT_PAGE_SIZE }}
            additionalColumns={additionalColumns}
            columns={columns}
            isLoading={isLoadingUserAssignments}
            isExpandable
            renderRowSubComponent={({ row }) => (
              <UserPermissions row={row} />
            )}
          >
            <TableControlBar onFilterChange={setColumnsWithFiltersApplied} />
            <DataTable.Table />
            <TableFooter showingMessage={messages['authz.user.table.showing.roles.text']} />
          </DataTable>
        </div>
      </AuthZLayout>
    </>
  );
};

export default AuditUserPage;
