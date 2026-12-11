import { defineMessages } from '@openedx/frontend-base';

const messages = defineMessages({
  'authz.category.permissions.info.label': {
    id: 'authz.category.permissions.info.label',
    defaultMessage: 'About {categoryName} permissions',
    description: 'Accessible label for the button showing a permission category and its permission descriptions',
  },
  'authz.role.card.permission.for.role.status.granted': {
    id: 'authz.role.card.permission.for.role.status.granted',
    defaultMessage: 'Permission granted in {roleName} role',
    description: 'Label for granted status of a permission in the permissions table',
  },
  'authz.role.card.permission.for.role.status.not.granted': {
    id: 'authz.role.card.permission.for.role.status.not.granted',
    defaultMessage: 'Permission not granted in {roleName} role',
    description: 'Label for not granted status of a permission in the permissions table',
  },
  'authz.tabs.permissionsRoles.category.other': {
    id: 'authz.tabs.permissionsRoles.category.other',
    defaultMessage: 'Other',
    description: 'AuthZ name of the category that groups the permissions without a category',
  },
  'authz.anchor.button.alt': {
    id: 'authz.anchor.button.alt',
    defaultMessage: 'Scroll to top',
    description: 'Alt text for the scroll to top anchor button',
  },
  'authz.table.controlbar.clearFilters': {
    id: 'authz.table.controlbar.clearFilters',
    defaultMessage: 'Clear filters',
    description: 'Button to clear all active filters in the table',
  },
  'authz.table.controlbar.search': {
    id: 'authz.table.controlbar.search',
    defaultMessage: 'Search',
    description: 'Search placeholder for two specific fields',
  },
  'authz.table.controlbar.roles.error': {
    id: 'authz.table.controlbar.roles.error',
    defaultMessage: 'Roles could not be loaded. Please try again later.',
    description: 'Error displayed in the roles filter when the authorization catalog cannot be loaded',
  },
  'authz.table.controlbar.search.by.fields': {
    id: 'authz.table.controlbar.search.by.fields',
    defaultMessage: 'Search by {firstField} or {secondField}',
    description: 'Search placeholder for two specific fields',
  },
  'authz.table.controlbar.filterby.label': {
    id: 'authz.table.controlbar.filterby.label',
    defaultMessage: 'Filtered by: ',
    description: 'Label for active filters in the table',
  },
  'authz.table.controlbar.filters.limit.reached': {
    id: 'authz.table.controlbar.filters.limit.reached',
    defaultMessage: '10 filter limit reached. Remove one of the applied filters so you can select another one.',
    description: 'Message displayed when the user reaches the applied filters limit',
  },
  'authz.table.controlbar.filters.items.showing': {
    id: 'authz.table.controlbar.filters.limit.reached',
    defaultMessage: 'Showing {current} of {total}.',
    description: 'Message displayed when the user reaches the applied filters limit',
  },
  'authz.table.footer.items.showing.text': {
    id: 'authz.table.footer.items.showing.text',
    defaultMessage: 'Showing {pageSize} of {itemCount}.',
    description: 'Text in the table footer indicating how many items are being shown out of the total count.',
  },
  'authz.user.table.org.all.organizations.label': {
    id: 'authz.user.table.org.all.organizations.label',
    defaultMessage: 'All platform',
    description: 'Shown in place of an organization for a role that is not limited to one organization: a wildcard org, or a Django-managed role.',
  },
  'authz.scope.summary.label.specific': {
    id: 'authz.scope.summary.label.specific',
    defaultMessage: '{scopeType, select, lib {Library} other {Course}} {scopeName} in the organization {organization}',
    description: 'Accessible name of a single course or library scope, e.g. "Course Science Fundamentals in the organization Demo". {scopeType} is lib for a library and anything else for a course.',
  },
  'authz.scope.summary.label.org': {
    id: 'authz.scope.summary.label.org',
    defaultMessage: '{scopeLabel} in the organization {organization}',
    description: 'Accessible name of a scope covering every course or library of one organization, e.g. "All courses in the organization Demo". {scopeLabel} is "All courses" or "All libraries".',
  },
  'authz.scope.summary.label.platform': {
    id: 'authz.scope.summary.label.platform',
    defaultMessage: '{scopeLabel} on the platform',
    description: 'Accessible name of a scope covering every course or library on the platform, e.g. "All courses on the platform". {scopeLabel} is "All courses" or "All libraries".',
  },
  'authz.user.table.permissions.access.label': {
    id: 'authz.user.table.permissions.access.label',
    defaultMessage: '{accessType, select, total {Total Access} partial {Partial Access} other {No Access}}',
    description: 'Label for the permissions access level in the user assignments table, can be Total or Partial.',
  },
  'authz.user.table.permissions.available.count': {
    id: 'authz.user.table.permissions.available.count',
    defaultMessage: '{count, number} granted',
    description: 'Text showing the number of permissions the role grants, e.g. "33 granted"',
  },
  'authz.user.table.delete.action.alt': {
    id: 'authz.user.table.delete.action.alt',
    defaultMessage: 'Delete role action',
    description: 'Alt description for delete button',
  },

  'authz.table.column.actions.view.title': {
    id: 'authz.table.column.actions.view.title',
    defaultMessage: 'View',
    description: 'Team members table view action text',
  },
  'authz.team.members.table.group.courses': {
    id: 'authz.team.members.table.group.courses',
    defaultMessage: 'Courses',
    description: 'Label for the "Courses" group in the team members table filters',
  },
  'authz.team.members.table.group.libraries': {
    id: 'authz.team.members.table.group.libraries',
    defaultMessage: 'Libraries',
    description: 'Label for the "Libraries" group in the team members table filters',
  },
  'authz.table.controlbar.filters.more.results': {
    id: 'authz.table.controlbar.filters.more.results',
    defaultMessage: 'Search to show more',
    description: 'Message displayed when there are more results available than currently shown',
  },
  'authz.team.remove.user.modal.title': {
    id: 'authz.team.remove.user.modal.title',
    defaultMessage: 'Remove role?',
    description: 'AuthZ team management remove user modal title',
  },
  'authz.manage.cancel.button': {
    id: 'authz.manage.cancel.button',
    defaultMessage: 'Cancel',
    description: 'AuthZ cancel button title',
  },
  'authz.manage.remove.button': {
    id: 'authz.manage.remove.button',
    defaultMessage: 'Remove',
    description: 'AuthZ remove button title',
  },
  'authz.manage.removing.button': {
    id: 'authz.manage.removing.button',
    defaultMessage: 'Removing',
    description: 'AuthZ removing button title',
  },
  'authz.team.remove.user.modal.body.1': {
    id: 'authz.team.remove.user.modal.body.1',
    defaultMessage: 'Are you sure you want to remove the {role} role from the user “{userName}” in the scope {scope}?',
    description: 'AuthZ team management remove user modal body, for a role in a single course or library',
  },
  'authz.team.remove.user.modal.body.1.org': {
    id: 'authz.team.remove.user.modal.body.1.org',
    defaultMessage: 'Are you sure you want to remove the {role} role from the user “{userName}” for all {scopeType, select, lib {libraries} other {courses}} in the organization {org}?',
    description: 'AuthZ team management remove user modal body, for a role in every course or library of an organization',
  },
  'authz.team.remove.user.modal.body.1.platform': {
    id: 'authz.team.remove.user.modal.body.1.platform',
    defaultMessage: 'Are you sure you want to remove the {role} role from the user “{userName}” for all {scopeType, select, lib {libraries} other {courses}} on the platform?',
    description: 'AuthZ team management remove user modal body, for a role in every course or library of the platform',
  },
  'authz.team.remove.user.modal.body.2': {
    id: 'authz.team.remove.user.modal.body.2',
    defaultMessage: "This is the user's only role. Removing it will revoke all their access, and they will no longer appear in the team members list.",
    description: 'AuthZ team management remove user modal body',
  },
  'authz.team.remove.user.modal.body.3': {
    id: 'authz.team.remove.user.modal.body.3',
    defaultMessage: 'Are you sure you want to proceed?',
    description: 'AuthZ team management remove user modal body',
  },
  'authz.user.table.delete.action.djangorole.tooltip': {
    id: 'authz.user.table.delete.action.djangorole.tooltip',
    defaultMessage: 'You can’t remove this role here. Please go to Django Admin to manage it.',
    description: 'Tooltip for delete button when hovering over Django roles',
  },
  'authz.user.table.delete.action.adminrole.tooltip': {
    id: 'authz.user.table.delete.action.adminrole.tooltip',
    defaultMessage: 'You can’t remove your own admin role. This prevents a resource from being left without an admin. Another user with the required permissions can revoke it.',
    description: 'Tooltip for delete button when hovering over Admin roles',
  },
  'authz.table.actions.course.disabled.tooltip': {
    id: 'authz.table.actions.course.disabled.tooltip',
    defaultMessage: 'This course hasn’t moved to the new roles experience yet. Manage its team in Studio instead.',
    description: 'Tooltip for disabled action buttons on rows of courses where the course authoring flag is off, pointing users to Studio to manage the course team',
  },
  'authz.table.footer.pagination.label': {
    id: 'authz.table.footer.pagination.label',
    defaultMessage: 'Table pagination',
    description: 'Label for the table pagination controls',
  },
  'authz.action.duplicate.role': {
    id: 'authz.action.duplicate.role',
    defaultMessage: 'Duplicate Role',
    description: 'Label for the action to duplicate a role.',
  },
  'authz.delete.role.modal.title': {
    id: 'authz.delete.role.modal.title',
    defaultMessage: 'Delete "{role}"?',
    description: 'Title of the modal that confirms deleting a custom role',
  },
  'authz.delete.role.modal.body.empty': {
    id: 'authz.delete.role.modal.body.empty',
    defaultMessage: 'This role is not assigned to anyone. Deleting it cannot be undone.',
    description: 'Body of the delete role modal when no team member holds the role',
  },
  'authz.delete.role.modal.body.members': {
    id: 'authz.delete.role.modal.body.members',
    defaultMessage: 'The "{role}" role is currently assigned to {count, plural, one {{formattedCount} team member} other {{formattedCount} team members}}. Deleting it will permanently revoke their role assignment.',
    description: 'Body of the delete role modal when team members hold the role. formattedCount is count padded to two digits, e.g. 05.',
  },
  'authz.delete.role.modal.confirm.checkbox': {
    id: 'authz.delete.role.modal.confirm.checkbox',
    defaultMessage: 'I understand this will revoke role assignments for {count, plural, one {{formattedCount} member} other {{formattedCount} members}} immediately.',
    description: 'Checkbox that must be checked before deleting a custom role that has members. formattedCount is count padded to two digits, e.g. 05.',
  },
  'authz.delete.role.modal.conflict': {
    id: 'authz.delete.role.modal.conflict',
    defaultMessage: 'The members of this role changed while this window was open. Review the count and confirm again.',
    description: 'Alert in the delete role modal when the server refuses because members were assigned since the page loaded',
  },
  'authz.delete.role.modal.loading': {
    id: 'authz.delete.role.modal.loading',
    defaultMessage: 'Checking who holds this role...',
    description: 'Shown in the delete role modal while the current member count of the role loads',
  },
  'authz.delete.role.modal.button.delete': {
    id: 'authz.delete.role.modal.button.delete',
    defaultMessage: 'Delete',
    description: 'Button that deletes a custom role nobody holds',
  },
  'authz.delete.role.modal.button.delete.anyway': {
    id: 'authz.delete.role.modal.button.delete.anyway',
    defaultMessage: 'Delete anyway',
    description: 'Button that deletes a custom role and revokes the access of its members',
  },
  'authz.delete.role.modal.button.deleting': {
    id: 'authz.delete.role.modal.button.deleting',
    defaultMessage: 'Deleting...',
    description: 'Label of the delete role button while the request runs',
  },
  'authz.delete.role.success': {
    id: 'authz.delete.role.success',
    defaultMessage: 'The role "{role}" was deleted.',
    description: 'Toast shown after a custom role is deleted',
  },
  'authz.unsaved.changes.modal.title': {
    id: 'authz.unsaved.changes.modal.title',
    defaultMessage: 'Unsaved changes',
    description: 'Title of the modal shown when leaving a page with unsaved changes',
  },
  'authz.unsaved.changes.modal.body': {
    id: 'authz.unsaved.changes.modal.body',
    defaultMessage: 'You have changes that have not been saved. If you leave, they will be lost.',
    description: 'Body of the modal shown when leaving a page with unsaved changes',
  },
  'authz.unsaved.changes.modal.cancel': {
    id: 'authz.unsaved.changes.modal.cancel',
    defaultMessage: 'Cancel',
    description: 'Button of the unsaved changes modal that stays on the page, so the changes can be saved',
  },
  'authz.unsaved.changes.modal.leave': {
    id: 'authz.unsaved.changes.modal.leave',
    defaultMessage: 'Leave',
    description: 'Button of the unsaved changes modal that drops the changes and leaves the page',
  },
});

export default messages;
