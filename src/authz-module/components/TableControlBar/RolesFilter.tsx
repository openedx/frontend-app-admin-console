import { useMemo } from 'react';
import { useIntl } from '@openedx/frontend-base';
import { Person } from '@openedx/paragon/icons';
import { useCourseAuthoringFlag } from '@src/authz-module/hooks/useCourseAuthoringFlag';
import { SCOPE_TYPES } from '@src/authz-module/constants';
import { SCOPE_TYPE_DISPLAY, useAuthzCatalog } from '@src/authz-module/catalog';
import messages from '@src/authz-module/components/messages';
import MultipleChoiceFilter from './MultipleChoiceFilter';
import { FilterChoice, MultipleChoiceFilterProps } from './types';

type RolesFilterProps = Omit<MultipleChoiceFilterProps, 'filterChoices' | 'isSearchable' | 'onSearchChange' | 'errorMessage'>;

const RolesFilter = ({
  filterButtonText, filterValue, setFilter, disabled,
}: RolesFilterProps) => {
  const intl = useIntl();
  // The catalog only holds the scope types the user can view.
  const {
    scopeTypes, getScopeCatalog, isLoading, isError,
  } = useAuthzCatalog();
  const { isCourseAuthoringEnabled, isLoading: isFlagLoading } = useCourseAuthoringFlag();

  const rolesOptions = useMemo<FilterChoice[]>(() => {
    if (isLoading || isFlagLoading) return [];
    return scopeTypes
      // Authoring (course) roles also require the course-authoring flag.
      .filter((scopeType) => scopeType !== SCOPE_TYPES.COURSE || isCourseAuthoringEnabled)
      .flatMap((scopeType) => {
        const group = SCOPE_TYPE_DISPLAY[scopeType];
        const groupName = group ? intl.formatMessage(group.label) : scopeType;
        return (getScopeCatalog(scopeType)?.roles ?? []).map((role) => ({
          groupName,
          groupIcon: group?.icon,
          displayName: role.displayName,
          value: role.role,
        }));
      });
  }, [intl, scopeTypes, getScopeCatalog, isCourseAuthoringEnabled, isLoading, isFlagLoading]);

  return (
    <MultipleChoiceFilter
      filterButtonText={filterButtonText}
      filterChoices={rolesOptions}
      filterValue={filterValue}
      setFilter={setFilter}
      isGrouped
      iconSrc={Person}
      disabled={disabled}
      errorMessage={isError ? intl.formatMessage(messages['authz.table.controlbar.roles.error']) : undefined}
    />
  );
};

export default RolesFilter;
