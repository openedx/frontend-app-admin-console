import { defineMessages } from '@openedx/frontend-base';

const messages = defineMessages({
  'authz.custom.role.load.error': {
    id: 'authz.custom.role.load.error',
    defaultMessage: 'The role could not be loaded. Please try again later.',
    description: 'Message shown on the role detail page when the roles catalog fails to load',
  },
  'authz.custom.role.more.name.alt': {
    id: 'authz.custom.role.more.name.alt',
    defaultMessage: 'More actions',
    description: 'Accessible label for the more button that opens a menu with more actions for the custom role',
  },
  'authz.custom.role.tabs.members': {
    id: 'authz.custom.role.tabs.members',
    defaultMessage: 'Members',
    description: 'Label for the "Members" tab on the role detail page',
  },
  'authz.custom.role.tabs.permissions': {
    id: 'authz.custom.role.tabs.permissions',
    defaultMessage: 'Permissions',
    description: 'Label for the "Permissions" tab on the role detail page',
  },
  'authz.custom.role.tabs.comparison': {
    id: 'authz.custom.role.tabs.comparison',
    defaultMessage: 'Role comparison',
    description: 'Label for the "Role comparison" tab on the role detail page',
  },
  'authz.custom.role.members.table.column.header.username': {
    id: 'authz.custom.role.members.table.column.header.username',
    defaultMessage: 'Username',
    description: 'Header for the "Username" column in the members table',
  },
  'authz.custom.role.members.table.column.header.email': {
    id: 'authz.custom.role.members.table.column.header.email',
    defaultMessage: 'Email',
    description: 'Header for the "Email" column in the members table',
  },
  'authz.custom.role.members.table.column.header.scope': {
    id: 'authz.custom.role.members.table.column.header.scope',
    defaultMessage: 'Scope',
    description: 'Header for the "Scope" column in the members table',
  },
  'authz.custom.role.members.table.column.header.actions': {
    id: 'authz.custom.role.members.table.column.header.actions',
    defaultMessage: 'Actions',
    description: 'Header for the "Actions" column in the members table',
  },
  'authz.custom.role.members.table.showing.message': {
    id: 'authz.custom.role.members.table.showing.message',
    defaultMessage: 'Showing {pageSize} assignments of {itemCount}',
    description: 'Message displayed in the footer and in the control bar of the role members table. Each row is one assignment of the role (a user in one scope), so it counts assignments, not users.',
  },
  'authz.role.members.table.action.view.alt': {
    id: 'authz.role.members.table.action.view.alt',
    defaultMessage: 'View member details for {username}',
    description: 'Accessible label for the view button in the members table',
  },
  'authz.role.members.table.action.delete.alt': {
    id: 'authz.role.members.table.action.delete.alt',
    defaultMessage: 'Remove {username} from role',
    description: 'Accessible label for the delete button in the members table',
  },
  'authz.custom.role.action.duplicate': {
    id: 'authz.custom.role.action.duplicate',
    defaultMessage: 'Duplicate',
    description: 'Menu item to duplicate a custom role',
  },
  'authz.custom.role.action.delete': {
    id: 'authz.custom.role.action.delete',
    defaultMessage: 'Delete',
    description: 'Menu item to delete a custom role',
  },
  'authz.custom.role.description.edit.alt': {
    id: 'authz.custom.role.description.edit.alt',
    defaultMessage: 'Edit description',
    description: 'Accessible label for the pencil button that edits the description of a custom role',
  },
  'authz.custom.role.description.input.label': {
    id: 'authz.custom.role.description.input.label',
    defaultMessage: 'Role description',
    description: 'Accessible label for the input that edits the description of a custom role',
  },
  'authz.custom.role.description.empty': {
    id: 'authz.custom.role.description.empty',
    defaultMessage: 'No description',
    description: 'Placeholder shown, to users who can edit it, when a custom role has no description',
  },
  'authz.custom.role.description.save': {
    id: 'authz.custom.role.description.save',
    defaultMessage: 'Save',
    description: 'Button that saves the edited description of a custom role',
  },
  'authz.custom.role.description.saving': {
    id: 'authz.custom.role.description.saving',
    defaultMessage: 'Saving',
    description: 'Label of the save button while the description of a custom role is being saved',
  },
  'authz.custom.role.description.cancel': {
    id: 'authz.custom.role.description.cancel',
    defaultMessage: 'Cancel',
    description: 'Button that discards the edited description of a custom role',
  },
  'authz.custom.role.last.updated': {
    id: 'authz.custom.role.last.updated',
    defaultMessage: 'Last updated: {date}',
    description: 'Date and time a custom role was last updated, shown next to its resource type',
  },
  'authz.custom.role.members.changes.warning': {
    id: 'authz.custom.role.members.changes.warning',
    defaultMessage: 'This role is assigned to {count, plural, one {{formattedCount} team member} other {{formattedCount} team members}}. Any permission changes will apply to them immediately.',
    description: 'Warning on a custom role that permission changes reach its members right away. formattedCount is count padded to two digits, e.g. 05.',
  },
  'authz.custom.role.permissions.readOnly.standard.duplicate': {
    id: 'authz.custom.role.permissions.readOnly.standard.duplicate',
    defaultMessage: "This is a default role, so its permissions can't be edited. Duplicate it to customize them.",
    description: 'Note above the read-only permissions of a default role, for a user who can duplicate it',
  },
  'authz.custom.role.permissions.readOnly.standard': {
    id: 'authz.custom.role.permissions.readOnly.standard',
    defaultMessage: "This is a default role, so its permissions can't be edited.",
    description: 'Note above the read-only permissions of a default role, for a user who cannot manage roles',
  },
  'authz.custom.role.permissions.readOnly.noAccess': {
    id: 'authz.custom.role.permissions.readOnly.noAccess',
    defaultMessage: "You don't have permission to edit this role's permissions.",
    description: 'Note above the read-only permissions of a custom role, for a user who cannot manage roles',
  },
  'authz.custom.role.changes.title': {
    id: 'authz.custom.role.changes.title',
    defaultMessage: "You've made some changes",
    description: 'Title of the warning shown once the scopes of a role are changed and not saved yet',
  },
  'authz.custom.role.changes.description': {
    id: 'authz.custom.role.changes.description',
    defaultMessage: 'Your changes will not take effect until you save your progress.',
    description: 'Body of the warning shown once the scopes of a role are changed and not saved yet',
  },
  'authz.custom.role.changes.save': {
    id: 'authz.custom.role.changes.save',
    defaultMessage: 'Save changes',
    description: 'Button that saves the changes made to the scopes of a role',
  },
  'authz.custom.role.changes.saved': {
    id: 'authz.custom.role.changes.saved',
    defaultMessage: 'The permissions of {name} were updated.',
    description: 'Toast shown once the new permissions of a custom role are saved',
  },
  'authz.custom.role.changes.error.invalid': {
    id: 'authz.custom.role.changes.error.invalid',
    defaultMessage: 'These permissions cannot be saved as they are. Check them, then try again.',
    description: 'Shown when the server rejects the new permissions of a custom role as invalid',
  },
  'authz.custom.role.changes.error.forbidden': {
    id: 'authz.custom.role.changes.error.forbidden',
    defaultMessage: 'You do not have permission to edit roles.',
    description: 'Shown when the user is not allowed to change the permissions of a custom role',
  },
  'authz.custom.role.changes.error.notFound': {
    id: 'authz.custom.role.changes.error.notFound',
    defaultMessage: 'The role "{name}" no longer exists.',
    description: 'Shown when the custom role being edited was removed before its permissions were saved',
  },
  'authz.custom.role.changes.cancel': {
    id: 'authz.custom.role.changes.cancel',
    defaultMessage: 'Cancel',
    description: 'Button that discards the changes made to the scopes of a role',
  },
  'authz.custom.role.members.table.empty': {
    id: 'authz.custom.role.members.table.empty',
    defaultMessage: 'No users assigned to this role',
    description: 'Message displayed when the members table is empty',
  },
  'authz.tabs.permissionsRoles.courses.alert.title': {
    id: 'authz.tabs.permissionsRoles.courses.alert.title',
    defaultMessage: 'Course Roles',
    description: 'Libraries AuthZ title for the course roles alert',
  },
  'authz.tabs.permissionsRoles.courses.tab': {
    id: 'authz.tabs.permissionsRoles.courses.tab',
    defaultMessage: 'Courses',
    description: 'Libraries AuthZ title for the course roles tab',
  },
  'authz.tabs.permissionsRoles.libraries.tab': {
    id: 'authz.tabs.permissionsRoles.libraries.tab',
    defaultMessage: 'Libraries',
    description: 'Libraries AuthZ title for the libraries roles tab',
  },
  'authz.tabs.permissionsRoles.libraries.tab.title': {
    id: 'authz.tabs.permissionsRoles.libraries.tab.title',
    defaultMessage: 'Library Roles',
    description: 'Libraries AuthZ title for the library roles table',
  },
  'authz.tabs.permissionsRoles.courses.tab.title': {
    id: 'authz.tabs.permissionsRoles.courses.tab.title',
    defaultMessage: 'Course Roles',
    description: 'Libraries AuthZ title for the course roles table',
  },
  'authz.tabs.permissionsRoles.courses.alert.note': {
    id: 'authz.tabs.permissionsRoles.courses.alert.note',
    defaultMessage: 'Note:',
    description: 'Libraries AuthZ note for the course roles alert',
  },
  'authz.tabs.permissionsRoles.courses.alert.description': {
    id: 'authz.tabs.permissionsRoles.courses.alert.description',
    defaultMessage: 'This list shows the permissions currently available in Authoring Studio. Some roles may grant additional permissions managed outside this interface.',
    description: 'Libraries AuthZ description for the course roles alert',
  },
  'authz.tabs.permissionsRoles.courses.alert.link': {
    id: 'authz.tabs.permissionsRoles.courses.alert.link',
    defaultMessage: 'See full documentation',
    description: 'Libraries AuthZ link for the course roles alert',
  },
  'authz.tabs.permissionsRoles.loading': {
    id: 'authz.tabs.permissionsRoles.loading',
    defaultMessage: 'Loading roles and permissions',
    description: 'Libraries AuthZ screen reader text while the roles and permissions are loading',
  },
  'authz.tabs.roleComparison.error': {
    id: 'authz.tabs.roleComparison.error',
    defaultMessage: 'The roles and permissions could not be loaded. Please try again later.',
    description: 'Libraries AuthZ message shown when the roles and permissions fail to load',
  },
  'authz.role.members.revoke.modal.title': {
    id: 'authz.role.members.revoke.modal.title',
    defaultMessage: 'Revoke role assignment?',
    description: 'Title of the modal that confirms revoking one role assignment from the members tab',
  },
  'authz.role.members.revoke.modal.body.question': {
    id: 'authz.role.members.revoke.modal.body.question',
    defaultMessage: 'Are you sure you want to remove <Bold>{username}</Bold> from the <Bold>{role}</Bold> role in <Bold>{scope}</Bold>?',
    description: 'Revoke role assignment modal question, for an assignment in a single course or library',
  },
  'authz.role.members.revoke.modal.body.question.org': {
    id: 'authz.role.members.revoke.modal.body.question.org',
    defaultMessage: 'Are you sure you want to remove <Bold>{username}</Bold> from the <Bold>{role}</Bold> role for all {scopeType, select, lib {libraries} other {courses}} in the organization <Bold>{org}</Bold>?',
    description: 'Revoke role assignment modal question, for an assignment in every course or library of an organization',
  },
  'authz.role.members.revoke.modal.body.question.platform': {
    id: 'authz.role.members.revoke.modal.body.question.platform',
    defaultMessage: 'Are you sure you want to remove <Bold>{username}</Bold> from the <Bold>{role}</Bold> role for all {scopeType, select, lib {libraries} other {courses}} on the platform?',
    description: 'Revoke role assignment modal question, for an assignment in every course or library of the platform',
  },
  'authz.role.members.revoke.modal.body.consequence': {
    id: 'authz.role.members.revoke.modal.body.consequence',
    defaultMessage: 'This user will immediately lose all permissions associated with this role for {isAggregate, select, true {these resources} other {this resource}}.',
    description: 'Revoke role assignment modal text explaining what revoking does',
  },
  'authz.role.members.revoke.modal.button.revoke': {
    id: 'authz.role.members.revoke.modal.button.revoke',
    defaultMessage: 'Revoke access',
    description: 'Button that confirms revoking a role assignment',
  },
  'authz.role.members.revoke.modal.button.revoking': {
    id: 'authz.role.members.revoke.modal.button.revoking',
    defaultMessage: 'Revoking',
    description: 'Label of the revoke button while the request runs',
  },
  'authz.role.members.revoke.toast.success': {
    id: 'authz.role.members.revoke.toast.success',
    defaultMessage: 'Role revoked successfully.',
    description: 'Toast shown after a role assignment is revoked from the members tab',
  },
});

export default messages;
