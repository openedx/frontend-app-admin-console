import { defineMessages } from '@openedx/frontend-base';

const messages = defineMessages({
  'authz.roles.create.wizard.permissions.search.label': {
    id: 'authz.roles.create.wizard.permissions.search.label',
    defaultMessage: 'Search permissions',
    description: 'Accessible label of the search field of the permissions matrix',
  },
  'authz.roles.create.wizard.permissions.search.placeholder': {
    id: 'authz.roles.create.wizard.permissions.search.placeholder',
    defaultMessage: 'Search',
    description: 'Placeholder of the search field of the permissions matrix',
  },
  'authz.roles.create.wizard.permissions.expandAll': {
    id: 'authz.roles.create.wizard.permissions.expandAll',
    defaultMessage: 'Expand all',
    description: 'Button that opens every category of the permissions matrix',
  },
  'authz.roles.create.wizard.permissions.collapseAll': {
    id: 'authz.roles.create.wizard.permissions.collapseAll',
    defaultMessage: 'Collapse all',
    description: 'Button that closes every category of the permissions matrix',
  },
  'authz.roles.create.wizard.permissions.category.other': {
    id: 'authz.roles.create.wizard.permissions.category.other',
    defaultMessage: 'Other',
    description: 'Name of the group of permissions that have no category',
  },
  'authz.roles.create.wizard.permissions.category.count': {
    id: 'authz.roles.create.wizard.permissions.category.count',
    defaultMessage: '{selected} of {total} permissions selected',
    description: 'Count shown in the header of a permissions matrix category',
  },
  'authz.roles.permissions.category.count.granted': {
    id: 'authz.roles.permissions.category.count.granted',
    defaultMessage: '{granted} of {total} permissions granted',
    description: 'Count shown in the header of a category of the read-only permissions matrix of a role',
  },
  'authz.roles.create.wizard.permissions.category.selectAll': {
    id: 'authz.roles.create.wizard.permissions.category.selectAll',
    defaultMessage: 'Select all',
    description: 'Button that turns on every permission of a category',
  },
  'authz.roles.create.wizard.permissions.category.deselectAll': {
    id: 'authz.roles.create.wizard.permissions.category.deselectAll',
    defaultMessage: 'Deselect all',
    description: 'Button that turns off every permission of a category',
  },
  'authz.roles.create.wizard.permissions.category.selectAll.label': {
    id: 'authz.roles.create.wizard.permissions.category.selectAll.label',
    defaultMessage: 'Select all {category} permissions',
    description: 'Accessible name of the select all button of a category',
  },
  'authz.roles.create.wizard.permissions.category.deselectAll.label': {
    id: 'authz.roles.create.wizard.permissions.category.deselectAll.label',
    defaultMessage: 'Deselect all {category} permissions',
    description: 'Accessible name of the deselect all button of a category',
  },
  'authz.roles.create.wizard.permissions.row.autoEnabled': {
    id: 'authz.roles.create.wizard.permissions.row.autoEnabled',
    defaultMessage: 'Auto-enabled · Required by {requiredBy}',
    description: 'Label of a locked permission the user did not turn on, naming the chosen permissions that need it',
  },
  'authz.roles.permissions.row.granted': {
    id: 'authz.roles.permissions.row.granted',
    defaultMessage: 'Granted',
    description: 'Label of a permission the role grants, in the read-only permissions matrix',
  },
  'authz.roles.permissions.row.notGranted': {
    id: 'authz.roles.permissions.row.notGranted',
    defaultMessage: 'Not granted',
    description: 'Label of a permission the role does not grant, in the read-only permissions matrix',
  },
  'authz.roles.create.wizard.permissions.row.requiredBy': {
    id: 'authz.roles.create.wizard.permissions.row.requiredBy',
    defaultMessage: 'Required by {requiredBy}',
    description: 'Label of a locked permission the user turned on, or that came from the cloned role, naming the chosen permissions that need it',
  },
  'authz.roles.create.wizard.permissions.summary.title': {
    id: 'authz.roles.create.wizard.permissions.summary.title',
    defaultMessage: 'Permissions summary',
    description: 'Heading of the side panel that counts the selected permissions',
  },
  'authz.roles.create.wizard.permissions.summary.total': {
    id: 'authz.roles.create.wizard.permissions.summary.total',
    defaultMessage: '{count, plural, one {permission} other {permissions}} selected across {areas, plural, one {# area} other {# areas}}',
    description: 'Caption under the total of selected permissions, with how many categories they come from',
  },
  'authz.roles.permissions.summary.total.granted': {
    id: 'authz.roles.permissions.summary.total.granted',
    defaultMessage: '{count, plural, one {permission} other {permissions}} granted across {areas, plural, one {# area} other {# areas}}',
    description: 'Caption under the total of permissions a role grants, in its read-only permissions matrix, with how many categories they come from',
  },
  'authz.roles.create.wizard.permissions.summary.scope.title': {
    id: 'authz.roles.create.wizard.permissions.summary.scope.title',
    defaultMessage: 'Scope is assigned later',
    description: 'Title of the note of the permissions summary about the role scope',
  },
  'authz.roles.create.wizard.permissions.summary.scope.body': {
    id: 'authz.roles.create.wizard.permissions.summary.scope.body',
    defaultMessage: 'When you assign this role to a user, use the Where It Applies step to choose where the role’s permissions apply. Depending on the role’s resource type and your permissions, you can grant access across the platform, within an organization, or for individual courses or libraries.',
    description: 'Body of the note of the permissions summary about the role scope',
  },
  'authz.roles.create.wizard.permissions.results.status': {
    id: 'authz.roles.create.wizard.permissions.results.status',
    defaultMessage: '{count, plural, one {# permission} other {# permissions}} shown',
    description: 'Screen reader announcement of how many permissions match the search',
  },
  'authz.roles.create.wizard.permissions.empty': {
    id: 'authz.roles.create.wizard.permissions.empty',
    defaultMessage: 'No permissions match your search.',
    description: 'Message of the permissions matrix when nothing matches',
  },
});

export default messages;
