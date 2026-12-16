import { useMemo } from 'react';
import { useIntl } from '@openedx/frontend-base';
import { Scope } from '@src/types';
import { useOrgs, useScopes } from '@src/authz-module/data/hooks';
import { useCourseAuthoringFlag } from '@src/authz-module/hooks/useCourseAuthoringFlag';
import {
  getOrgAggregateScopeKey, getPlatformAggregateScopeKey, SCOPE_TYPES,
} from '@src/authz-module/constants';
import messages from '../messages';
import useScopePermissions from './useScopePermissions';

interface UseScopeListDataParams {
  scopeType: string | undefined;
  search: string;
  orgs: string[];
}

const useScopeListData = ({ scopeType, search, orgs }: UseScopeListDataParams) => {
  const intl = useIntl();
  const {
    data: scopesData,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
    isError,
    isFetchNextPageError,
    error,
    refetch,
  } = useScopes({
    scopeType,
    search: search || undefined,
    orgs: orgs.length ? orgs : undefined,
    managementPermissionOnly: true,
  });

  const { data: orgsData } = useOrgs();
  const organizations = orgsData?.results;

  const { isCourseEnabled, isOrgAuthoringEnabled, isLoading: isLoadingFlags } = useCourseAuthoringFlag();

  const { allScopes, totalCount } = useMemo(
    () => {
      const scopes = scopesData?.pages.flatMap((page) => page.results) ?? [];
      const serverCount = scopesData?.pages[0]?.count ?? 0;
      // Course scopes are gated by the course-authoring flag; libraries always pass.
      if (scopeType !== SCOPE_TYPES.COURSE) return { allScopes: scopes, totalCount: serverCount };
      const enabledScopes = scopes.filter((scope) => isCourseEnabled(scope.externalKey));
      // The server count includes authoring-disabled courses this filter hides; subtract
      // the ones already loaded so the reported total converges as pages arrive.
      return {
        allScopes: enabledScopes,
        totalCount: serverCount - (scopes.length - enabledScopes.length),
      };
    },
    [scopesData, scopeType, isCourseEnabled],
  );

  const scopesByOrg = useMemo(
    () => Object.groupBy(allScopes.filter((scope) => !!scope.org), (scope) => scope.org!.shortName),
    [allScopes],
  );

  const orderedOrgs = useMemo(() => {
    const orgSlugs = new Set(Object.keys(scopesByOrg));
    // Add orgs from the organizations list (respecting the active org filter)
    organizations?.forEach((org) => {
      if (!orgs.length || orgs.includes(org.shortName)) {
        orgSlugs.add(org.shortName);
      }
    });
    return [...orgSlugs].sort();
  }, [scopesByOrg, organizations, orgs]);

  const {
    hasPlatformPermission,
    orgHasPermission,
    isLoading: isLoadingPermissions,
    isError: isPermissionsError,
    error: permissionsError,
    retry: retryPermissions,
  } = useScopePermissions({ scopeType, orderedOrgs });

  const aggregateDescription = scopeType === SCOPE_TYPES.COURSE
    ? intl.formatMessage(messages['wizard.step2.scope.aggregate.description.course'])
    : intl.formatMessage(messages['wizard.step2.scope.aggregate.description.library']);

  const platformAggregateLabel = scopeType === SCOPE_TYPES.COURSE
    ? intl.formatMessage(messages['wizard.step2.scope.aggregate.platform.label.course'])
    : intl.formatMessage(messages['wizard.step2.scope.aggregate.platform.label.library']);

  const orgAggregateLabel = scopeType === SCOPE_TYPES.COURSE
    ? intl.formatMessage(messages['wizard.step2.scopeList.aggregate.label.course'])
    : intl.formatMessage(messages['wizard.step2.scopeList.aggregate.label.library']);

  const platformAggregateScopeItem: Scope | null = (scopeType && hasPlatformPermission)
    ? {
        externalKey: getPlatformAggregateScopeKey(scopeType),
        displayName: platformAggregateLabel,
        description: aggregateDescription,
        org: null,
      }
    : null;

  /**
   * Builds a map of org-level aggregate scopes keyed by org slug.
   *
   * Each entry represents a wildcard scope that grants access to all courses or
   * libraries within an org (e.g. `course-v1:OrgSlug+*` or `lib:OrgSlug:*`).
   * Only orgs where the current user already holds permission are included.
   *
   * Returns an empty object when `scopeType` is not yet defined.
   */
  const orgAggregateScopeItems = useMemo<Record<string, Scope>>(() => {
    if (!scopeType) return {};
    return Object.fromEntries(
      orderedOrgs
        .filter((orgSlug) => orgHasPermission[orgSlug])
        // The org-wide aggregate is only offered when authoring is enabled for that org.
        .filter((orgSlug) => scopeType !== SCOPE_TYPES.COURSE || isOrgAuthoringEnabled(orgSlug))
        .map((orgSlug) => [
          orgSlug,
          {
            externalKey: getOrgAggregateScopeKey(scopeType, orgSlug),
            displayName: orgAggregateLabel,
            description: aggregateDescription,
            org: { id: '0', name: orgSlug, shortName: orgSlug },
          } satisfies Scope,
        ]),
    );
  }, [orderedOrgs, scopeType, orgHasPermission, orgAggregateLabel, aggregateDescription, isOrgAuthoringEnabled]);

  return {
    organizations,
    orderedOrgs,
    scopesByOrg,
    allScopes,
    totalCount,
    queryState: {
      // The platform and org aggregates wait on the permission check, so the list does too.
      // Course scopes wait on the authoring flags too: until they load every course is hidden.
      isLoading: isLoading || isLoadingPermissions || (scopeType === SCOPE_TYPES.COURSE && isLoadingFlags),
      isFetchingNextPage,
      hasNextPage,
      isError,
      isFetchNextPageError,
      error,
      fetchNextPage,
      refetch,
    },
    platformAggregateScopeItem,
    orgAggregateScopeItems,
    // Kept apart from `queryState`: a failed check hides only the aggregates, not the list.
    permissionCheck: {
      isError: isPermissionsError,
      error: permissionsError,
      retry: retryPermissions,
    },
  };
};

export default useScopeListData;
