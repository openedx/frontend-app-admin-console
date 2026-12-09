import { screen } from '@testing-library/react';
import { initializeMocks, renderWrapper } from '@src/testUtils';
import { createIntl, defineMessages } from '@openedx/frontend-base';
import {
  formatAssignmentScopeMessage, getCellHeader, getScopeManageAction, getScopeManageActionPermission,
  getScopeResourceIcon,
} from './utils';
import { RESOURCE_ICONS } from './components/constants';
import { MANAGE_TEAM_ACTIONS, SCOPE_TYPES } from './constants';

const renderCellHeader = (columnId: string, columnTitle: string, filtersApplied: string[]) => {
  const result = getCellHeader(columnId, columnTitle, filtersApplied);
  if (typeof result === 'function') {
    const Component = result;
    return renderWrapper(<Component />);
  }
  return renderWrapper(<div>{result}</div>);
};

describe('utils', () => {
  describe('getCellHeader', () => {
    beforeEach(() => {
      initializeMocks();
    });

    it('displays column title without filter icon when no filters are applied', () => {
      const { container } = renderCellHeader('scope', 'Scope', []);

      expect(screen.getByText('Scope')).toBeInTheDocument();
      expect(container.querySelector('svg')).not.toBeInTheDocument();
    });

    it('displays column title without filter icon when column is not in filters applied', () => {
      const { container } = renderCellHeader('scope', 'Scope', ['role', 'organization']);

      expect(screen.getByText('Scope')).toBeInTheDocument();
      expect(container.querySelector('svg')).not.toBeInTheDocument();
    });

    it('displays column title with filter icon when column has filter applied', () => {
      const { container } = renderCellHeader('scope', 'Scope', ['scope', 'role']);

      expect(screen.getByText('Scope')).toBeInTheDocument();
      expect(container.querySelector('svg')).toBeInTheDocument();
    });

    it('displays filter icon only for matching column when multiple filters applied', () => {
      const { container } = renderCellHeader('organization', 'Organization', ['scope', 'organization', 'role']);

      expect(screen.getByText('Organization')).toBeInTheDocument();
      expect(container.querySelector('svg')).toBeInTheDocument();
    });

    it('handles empty column title', () => {
      const { container } = renderCellHeader('scope', '', ['scope']);

      expect(container.querySelector('svg')).toBeInTheDocument();
    });

    it('handles special characters in column title', () => {
      const { container } = renderCellHeader('scope', 'Scope & Context', ['scope']);

      expect(screen.getByText('Scope & Context')).toBeInTheDocument();
      expect(container.querySelector('svg')).toBeInTheDocument();
    });

    it('is case sensitive when matching column ID', () => {
      const { container } = renderCellHeader('scope', 'Scope', ['SCOPE', 'Role']);

      expect(screen.getByText('Scope')).toBeInTheDocument();
      expect(container.querySelector('svg')).not.toBeInTheDocument();
    });

    it('handles long column titles with filters', () => {
      const { container } = renderCellHeader('organization', 'Very Long Organization Column Title', ['organization']);

      expect(screen.getByText('Very Long Organization Column Title')).toBeInTheDocument();
      expect(container.querySelector('svg')).toBeInTheDocument();
    });

    it('displays correct structure when filter is applied', () => {
      renderCellHeader('role', 'Role', ['role']);

      const container = screen.getByText('Role').closest('span');
      expect(container).toHaveClass('d-flex', 'flex-row', 'align-items-center');
    });
  });

  describe('getScopeResourceIcon', () => {
    it('picks the library icon for a library scope', () => {
      expect(getScopeResourceIcon('lib:MathDept:ALGEBRA')).toBe(RESOURCE_ICONS.LIBRARY);
    });

    it('picks the library icon for an aggregate library scope', () => {
      expect(getScopeResourceIcon('lib:*')).toBe(RESOURCE_ICONS.LIBRARY);
    });

    it('picks the course icon for a course scope', () => {
      expect(getScopeResourceIcon('course-v1:MathDept+ALG101+2026')).toBe(RESOURCE_ICONS.COURSE);
    });

    it('picks the course icon for an aggregate course scope', () => {
      expect(getScopeResourceIcon('course-v1:*')).toBe(RESOURCE_ICONS.COURSE);
    });
  });

  describe('getScopeManageAction', () => {
    it('returns MANAGE_LIBRARY_TEAM for library scopes', () => {
      expect(getScopeManageAction('lib:testorg:library-123')).toBe(
        MANAGE_TEAM_ACTIONS[SCOPE_TYPES.LIBRARY],
      );
    });

    it('returns MANAGE_LIBRARY_TEAM for library scope with different format', () => {
      expect(getScopeManageAction('lib:example:collection-456')).toBe(
        MANAGE_TEAM_ACTIONS[SCOPE_TYPES.LIBRARY],
      );
    });

    it('returns MANAGE_COURSE_TEAM for course scopes', () => {
      expect(getScopeManageAction('course-v1:testorg+course123+2023')).toBe(
        MANAGE_TEAM_ACTIONS[SCOPE_TYPES.COURSE],
      );
    });

    it('returns MANAGE_COURSE_TEAM for course scope with different format', () => {
      expect(getScopeManageAction('course-v1:example+math101+fall2023')).toBe(
        MANAGE_TEAM_ACTIONS[SCOPE_TYPES.COURSE],
      );
    });

    it('returns default MANAGE_COURSE_TEAM for unknown scope types', () => {
      expect(getScopeManageAction('unknown:scope:type')).toBe(
        MANAGE_TEAM_ACTIONS[SCOPE_TYPES.COURSE],
      );
    });

    it('returns default MANAGE_COURSE_TEAM for empty scope', () => {
      expect(getScopeManageAction('')).toBe(
        MANAGE_TEAM_ACTIONS[SCOPE_TYPES.COURSE],
      );
    });

    it('handles scope that starts with "course" but not exactly "course-v1"', () => {
      expect(getScopeManageAction('course:example:test')).toBe(
        MANAGE_TEAM_ACTIONS[SCOPE_TYPES.COURSE],
      );
    });

    it('handles scope that starts with "lib" variations', () => {
      expect(getScopeManageAction('library:test:scope')).toBe(
        MANAGE_TEAM_ACTIONS[SCOPE_TYPES.LIBRARY],
      );
    });
  });

  describe('formatAssignmentScopeMessage', () => {
    const intl = createIntl({ locale: 'en', messages: {} });
    const scopeMessages = defineMessages({
      single: { id: 'test.single', defaultMessage: '{name} in {scope} ({scopeType})', description: 'Single scope' },
      org: { id: 'test.org', defaultMessage: '{name} in all {scopeType} of {org}', description: 'Org-wide scope' },
      platform: { id: 'test.platform', defaultMessage: '{name} in all {scopeType}', description: 'Platform-wide scope' },
    });
    const format = (scope: string, scopeDisplayName = '') => formatAssignmentScopeMessage(
      intl,
      scopeMessages,
      { scope, scopeDisplayName, org: 'OpenedX' },
      { name: 'jdoe', org: 'OpenedX Org' },
    );

    it.each([
      ['a course by its display name', 'course-v1:OpenedX+DemoX+Demo', 'Demo Course', 'jdoe in Demo Course (course-v1)'],
      ['a course by its key when it has no display name', 'course-v1:OpenedX+DemoX+Demo', '', 'jdoe in course-v1:OpenedX+DemoX+Demo (course-v1)'],
      ['a library', 'lib:OpenedX:DemoLib', 'Demo Library', 'jdoe in Demo Library (lib)'],
      ['every course of the organization', 'course-v1:OpenedX+*', '', 'jdoe in all course-v1 of OpenedX Org'],
      ['every library of the organization', 'lib:OpenedX:*', '', 'jdoe in all lib of OpenedX Org'],
      ['every course of the platform', 'course-v1:*', '', 'jdoe in all course-v1'],
      ['every library of the platform', 'lib:*', '', 'jdoe in all lib'],
    ])('words %s', (_case, scope, scopeDisplayName, expected) => {
      expect(format(scope, scopeDisplayName)).toBe(expected);
    });

    it('treats a wildcard of another organization as a single scope', () => {
      expect(format('course-v1:OtherOrg+*')).toBe('jdoe in course-v1:OtherOrg+* (course-v1)');
    });
  });

  describe('getScopeManageActionPermission', () => {
    it('returns correct permission object for library scope', () => {
      const scope = 'lib:testorg:library-123';
      const result = getScopeManageActionPermission(scope);

      expect(result).toEqual({
        action: MANAGE_TEAM_ACTIONS[SCOPE_TYPES.LIBRARY],
        scope,
      });
    });

    it('returns correct permission object for course scope', () => {
      const scope = 'course-v1:testorg+course123+2023';
      const result = getScopeManageActionPermission(scope);

      expect(result).toEqual({
        action: MANAGE_TEAM_ACTIONS[SCOPE_TYPES.COURSE],
        scope,
      });
    });

    it('returns correct permission object for unknown scope type', () => {
      const scope = 'unknown:scope:type';
      const result = getScopeManageActionPermission(scope);

      expect(result).toEqual({
        action: MANAGE_TEAM_ACTIONS[SCOPE_TYPES.COURSE],
        scope,
      });
    });

    it('preserves original scope string in the returned object', () => {
      const scope = 'lib:example:very-long-library-identifier-12345';
      const result = getScopeManageActionPermission(scope);

      expect(result.scope).toBe(scope);
      expect(result.action).toBe(MANAGE_TEAM_ACTIONS[SCOPE_TYPES.LIBRARY]);
    });
  });
});
