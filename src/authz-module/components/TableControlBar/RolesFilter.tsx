import {
  ComponentType, useMemo, useState,
} from 'react';
import { useIntl } from '@openedx/frontend-base';
import type { MessageDescriptor } from '@openedx/frontend-base';
import { Person } from '@openedx/paragon/icons';
import { useCourseAuthoringFlag } from '@src/authz-module/hooks/useCourseAuthoringFlag';
import { useViewTeamPermissions } from '@src/authz-module/hooks/useViewTeamPermissions';
import { useRoleOptions } from '@src/authz-module/data/hooks';
import { DEFAULT_FILTER_PAGE_SIZE, SCOPE_TYPES } from '@src/authz-module/constants';
import { RESOURCE_ICONS } from '@src/authz-module/components/constants';
import messages from '@src/authz-module/components/messages';
import MultipleChoiceFilter from './MultipleChoiceFilter';
import { FilterChoice, MultipleChoiceFilterProps } from './types';

type RolesFilterProps = Omit<MultipleChoiceFilterProps, 'filterChoices' | 'isSearchable' | 'onSearchChange' | 'errorMessage'>;

// Group shown for the roles of each scope type.
const SCOPE_TYPE_GROUPS: Partial<Record<string, { message: MessageDescriptor; icon: ComponentType }>> = {
  [SCOPE_TYPES.COURSE]: { message: messages['authz.team.members.table.group.courses'], icon: RESOURCE_ICONS.COURSE },
  [SCOPE_TYPES.LIBRARY]: { message: messages['authz.team.members.table.group.libraries'], icon: RESOURCE_ICONS.LIBRARY },
};

const RolesFilter = ({
  filterButtonText, filterValue, setFilter, disabled,
}: RolesFilterProps) => {
  const intl = useIntl();
  const [searchValue, setSearchValue] = useState<string | undefined>(undefined);
  const { isCourseViewAllowed, isLibraryViewAllowed, isLoading: isPermissionsLoading } = useViewTeamPermissions();
  const { isCourseAuthoringEnabled, isLoading: isFlagLoading } = useCourseAuthoringFlag();

  // Requested explicitly, so course roles are left out while the course-authoring flag is off
  // and the pages aren't filled with options that would be dropped afterwards.
  const scopeTypes = useMemo(() => [
    ...(isCourseViewAllowed && isCourseAuthoringEnabled ? [SCOPE_TYPES.COURSE] : []),
    ...(isLibraryViewAllowed ? [SCOPE_TYPES.LIBRARY] : []),
  ], [isCourseViewAllowed, isLibraryViewAllowed, isCourseAuthoringEnabled]);

  const { data, isError } = useRoleOptions(
    { search: searchValue, scopeTypes, pageSize: DEFAULT_FILTER_PAGE_SIZE },
    !isPermissionsLoading && !isFlagLoading && scopeTypes.length > 0,
  );

  const rolesOptions = useMemo<FilterChoice[]>(() => (data?.pages ?? [])
    .flatMap((page) => page.results)
    .map((role) => {
      const group = SCOPE_TYPE_GROUPS[role.scopeTypes[0]];
      return {
        groupName: group ? intl.formatMessage(group.message) : role.scopeTypes[0],
        groupIcon: group?.icon,
        displayName: role.displayName,
        value: role.role,
      };
    }), [intl, data]);

  return (
    <MultipleChoiceFilter
      filterButtonText={filterButtonText}
      filterChoices={rolesOptions}
      totalCount={data?.pages?.[0]?.count}
      filterValue={filterValue}
      setFilter={setFilter}
      isSearchable
      onSearchChange={setSearchValue}
      isGrouped
      iconSrc={Person}
      disabled={disabled}
      errorMessage={isError ? intl.formatMessage(messages['authz.table.controlbar.roles.error']) : undefined}
    />
  );
};

export default RolesFilter;
