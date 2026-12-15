import { defineMessages } from '@openedx/frontend-base';

const messages = defineMessages({
  'authz.roles.create.button': {
    id: 'authz.roles.create.button',
    defaultMessage: 'Create Custom Role',
    description: 'Header button that opens the create custom role wizard',
  },
  'authz.roles.create.wizard.title': {
    id: 'authz.roles.create.wizard.title',
    defaultMessage: 'Create a new role',
    description: 'Title of the create custom role wizard',
  },
  'authz.roles.create.wizard.step.nameAndResource': {
    id: 'authz.roles.create.wizard.step.nameAndResource',
    defaultMessage: 'Name & Resource',
    description: 'Title of the first step of the create custom role wizard',
  },
  'authz.roles.create.wizard.step.permissions': {
    id: 'authz.roles.create.wizard.step.permissions',
    defaultMessage: 'Permissions',
    description: 'Title of the second step of the create custom role wizard',
  },
  'authz.roles.create.wizard.step.status': {
    id: 'authz.roles.create.wizard.step.status',
    defaultMessage: 'Step {current} of {total}: {title}',
    description: 'Accessible name of the content of the active step of the create custom role wizard, which a screen reader reads when focus moves to the step',
  },
  'authz.roles.create.wizard.button.cancel': {
    id: 'authz.roles.create.wizard.button.cancel',
    defaultMessage: 'Cancel',
    description: 'Button that closes the create custom role wizard',
  },
  'authz.roles.create.wizard.button.next': {
    id: 'authz.roles.create.wizard.button.next',
    defaultMessage: 'Next',
    description: 'Button that moves the create custom role wizard to the permissions step',
  },
  'authz.roles.create.wizard.button.next.pending': {
    id: 'authz.roles.create.wizard.button.next.pending',
    defaultMessage: 'Validating...',
    description: 'Next button label while the create custom role wizard checks the role name',
  },
  'authz.roles.create.wizard.button.submit': {
    id: 'authz.roles.create.wizard.button.submit',
    defaultMessage: 'Create',
    description: 'Button of the permissions step that creates the custom role',
  },
  'authz.roles.create.wizard.button.submit.pending': {
    id: 'authz.roles.create.wizard.button.submit.pending',
    defaultMessage: 'Creating',
    description: 'Label of the create button of the create custom role wizard while the role is being created',
  },
  'authz.roles.create.wizard.success': {
    id: 'authz.roles.create.wizard.success',
    defaultMessage: 'The {name} role was created.',
    description: 'Toast shown once the create custom role wizard has created the role',
  },
  'authz.roles.create.wizard.error.nameTaken': {
    id: 'authz.roles.create.wizard.error.nameTaken',
    defaultMessage: 'A role named "{name}" already exists. Please choose a different name.',
    description: 'Alert of the create custom role wizard when another role already uses the name',
  },
  'authz.roles.create.wizard.error.invalid': {
    id: 'authz.roles.create.wizard.error.invalid',
    defaultMessage: 'This role cannot be created as it is. Check its name and permissions, then try again.',
    description: 'Alert of the create custom role wizard when the server rejects the role as invalid',
  },
  'authz.roles.create.wizard.error.forbidden': {
    id: 'authz.roles.create.wizard.error.forbidden',
    defaultMessage: 'You do not have permission to create roles.',
    description: 'Alert of the create custom role wizard when the user is not allowed to create roles',
  },
  'authz.roles.create.wizard.button.back': {
    id: 'authz.roles.create.wizard.button.back',
    defaultMessage: 'Back',
    description: 'Button that moves the create custom role wizard back to the name and resource step',
  },
  'authz.roles.create.wizard.button.next.hint.name': {
    id: 'authz.roles.create.wizard.button.next.hint.name',
    defaultMessage: 'Enter a role name to continue.',
    description: 'Screen reader text that explains why the Next button of the create custom role wizard does nothing: the role name is missing',
  },
  'authz.roles.create.wizard.button.next.hint.nameRejected': {
    id: 'authz.roles.create.wizard.button.next.hint.nameRejected',
    defaultMessage: 'Change the role name to continue.',
    description: 'Screen reader text that explains why the Next button of the create custom role wizard does nothing: the role name was rejected',
  },
  'authz.roles.create.wizard.button.next.hint.nameTaken': {
    id: 'authz.roles.create.wizard.button.next.hint.nameTaken',
    defaultMessage: 'Another role already uses this name. Choose a different name to continue.',
    description: 'Screen reader text that explains why the Next button of the create custom role wizard does nothing: the server rejected the name as taken',
  },
  'authz.roles.create.wizard.button.next.hint.sourceRole': {
    id: 'authz.roles.create.wizard.button.next.hint.sourceRole',
    defaultMessage: 'Select a role to clone to continue.',
    description: 'Screen reader text that explains why the Next button of the create custom role wizard does nothing: no role to clone is selected',
  },
  'authz.roles.create.wizard.button.next.hint.catalogLoading': {
    id: 'authz.roles.create.wizard.button.next.hint.catalogLoading',
    defaultMessage: 'Roles are still loading. Wait to continue.',
    description: 'Screen reader text that explains why the Next button of the create custom role wizard does nothing: the roles are still loading',
  },
  'authz.roles.create.wizard.button.next.hint.catalogError': {
    id: 'authz.roles.create.wizard.button.next.hint.catalogError',
    defaultMessage: 'Roles could not be loaded, so you cannot continue.',
    description: 'Screen reader text that explains why the Next button of the create custom role wizard does nothing: the roles failed to load or none are available',
  },
  'authz.roles.create.wizard.name.error': {
    id: 'authz.roles.create.wizard.name.error',
    defaultMessage: 'Enter a role name.',
    description: 'Error shown under the custom role name field when it is empty',
  },
  'authz.roles.create.wizard.name.alert.taken': {
    id: 'authz.roles.create.wizard.name.alert.taken',
    defaultMessage: 'A role with this name already exists. Enter a different role name.',
    description: 'Alert shown on the first step of the create custom role wizard when the role name is already used',
  },
  'authz.roles.create.wizard.name.alert.invalid': {
    id: 'authz.roles.create.wizard.name.alert.invalid',
    defaultMessage: 'This role name is not valid. Enter a different role name.',
    description: 'Alert shown on the first step of the create custom role wizard when the role name breaks the naming rules',
  },
  'authz.roles.create.wizard.name.alert.failed': {
    id: 'authz.roles.create.wizard.name.alert.failed',
    defaultMessage: 'The role name could not be checked. Please try again.',
    description: 'Alert shown on the first step of the create custom role wizard when the role name check request fails',
  },
  'authz.roles.create.wizard.name.error.taken': {
    id: 'authz.roles.create.wizard.name.error.taken',
    defaultMessage: 'A role with this name already exists.',
    description: 'Error shown under the custom role name field when another role already uses the name',
  },
  'authz.roles.create.wizard.sourceRole.error': {
    id: 'authz.roles.create.wizard.sourceRole.error',
    defaultMessage: 'Select a role to clone.',
    description: 'Error shown under the picker of the role a custom role is cloned from when none is selected',
  },
  'authz.roles.create.wizard.name.label': {
    id: 'authz.roles.create.wizard.name.label',
    defaultMessage: 'Role name',
    description: 'Label of the custom role name field',
  },
  'authz.roles.create.wizard.name.placeholder': {
    id: 'authz.roles.create.wizard.name.placeholder',
    defaultMessage: 'e.g. Course designer',
    description: 'Placeholder of the custom role name field',
  },
  'authz.roles.create.wizard.name.helper': {
    id: 'authz.roles.create.wizard.name.helper',
    defaultMessage: 'Shown when administrators assign access.',
    description: 'Helper text of the custom role name field',
  },
  'authz.roles.create.wizard.description.label': {
    id: 'authz.roles.create.wizard.description.label',
    defaultMessage: 'Description (optional)',
    description: 'Label of the custom role description field',
  },
  'authz.roles.create.wizard.description.placeholder': {
    id: 'authz.roles.create.wizard.description.placeholder',
    defaultMessage: 'e.g. Views and edits course content',
    description: 'Placeholder of the custom role description field',
  },
  'authz.roles.create.wizard.description.helper': {
    id: 'authz.roles.create.wizard.description.helper',
    defaultMessage: 'Explains the responsibilities of this role, so administrators know who should be assigned.',
    description: 'Helper text of the custom role description field',
  },
  'authz.roles.create.wizard.startFrom.label': {
    id: 'authz.roles.create.wizard.startFrom.label',
    defaultMessage: 'Start from',
    description: 'Label of the choice between building a custom role from scratch or cloning a role',
  },
  'authz.roles.create.wizard.startFrom.scratch.title': {
    id: 'authz.roles.create.wizard.startFrom.scratch.title',
    defaultMessage: 'Start from scratch',
    description: 'Title of the option that builds the custom role without permissions',
  },
  'authz.roles.create.wizard.startFrom.scratch.description': {
    id: 'authz.roles.create.wizard.startFrom.scratch.description',
    defaultMessage: 'Build the role from zero permissions.',
    description: 'Description of the option that builds the custom role without permissions',
  },
  'authz.roles.create.wizard.startFrom.clone.title': {
    id: 'authz.roles.create.wizard.startFrom.clone.title',
    defaultMessage: 'Clone from role',
    description: 'Title of the option that starts the custom role from an existing role',
  },
  'authz.roles.create.wizard.startFrom.clone.description': {
    id: 'authz.roles.create.wizard.startFrom.clone.description',
    defaultMessage: 'Start with pre-configured permissions from an existing role.',
    description: 'Description of the option that starts the custom role from an existing role',
  },
  'authz.roles.create.wizard.resourceType.label': {
    id: 'authz.roles.create.wizard.resourceType.label',
    defaultMessage: 'Resource type',
    description: 'Label of the custom role resource type field',
  },
  'authz.roles.create.wizard.resourceType.helper': {
    id: 'authz.roles.create.wizard.resourceType.helper',
    defaultMessage: 'Select the target resource. Custom roles currently apply to a single resource type.',
    description: 'Helper text of the custom role resource type field',
  },
  'authz.roles.create.wizard.sourceRole.label': {
    id: 'authz.roles.create.wizard.sourceRole.label',
    defaultMessage: 'Role',
    description: 'Label of the picker of the role a custom role is cloned from',
  },
  'authz.roles.create.wizard.sourceRole.placeholder': {
    id: 'authz.roles.create.wizard.sourceRole.placeholder',
    defaultMessage: 'Select a role',
    description: 'Placeholder of the picker of the role a custom role is cloned from',
  },
  'authz.roles.create.wizard.sourceRole.group.standard': {
    id: 'authz.roles.create.wizard.sourceRole.group.standard',
    defaultMessage: 'Standard Roles',
    description: 'Header of the built-in roles in the clone source role picker',
  },
  'authz.roles.create.wizard.sourceRole.group.custom': {
    id: 'authz.roles.create.wizard.sourceRole.group.custom',
    defaultMessage: 'Custom Roles',
    description: 'Header of the custom roles in the clone source role picker',
  },
  'authz.roles.create.wizard.sourceRole.custom': {
    id: 'authz.roles.create.wizard.sourceRole.custom',
    defaultMessage: '{role} (Custom Role)',
    description: 'A selected custom role in the clone source role picker',
  },
  'authz.roles.create.wizard.loading': {
    id: 'authz.roles.create.wizard.loading',
    defaultMessage: 'Loading roles',
    description: 'Screen reader text while the create custom role wizard loads the roles',
  },
  'authz.roles.create.wizard.error': {
    id: 'authz.roles.create.wizard.error',
    defaultMessage: 'The roles could not be loaded. Please try again later.',
    description: 'Message shown when the create custom role wizard fails to load the roles',
  },
  'authz.roles.create.wizard.permissions.title': {
    id: 'authz.roles.create.wizard.permissions.title',
    defaultMessage: 'Permissions matrix',
    description: 'Heading of the permissions step of the create custom role wizard',
  },
});

export default messages;
