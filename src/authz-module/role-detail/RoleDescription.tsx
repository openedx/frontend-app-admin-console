import { useState } from 'react';
import {
  Button, Form, Icon, IconButton, Stack, StatefulButton,
} from '@openedx/paragon';
import { Edit, SpinnerSimple } from '@openedx/paragon/icons';
import { useIntl } from '@openedx/frontend-base';
import { useUpdateCustomRole } from '@src/authz-module/catalog';
import type { Role } from '@src/authz-module/catalog';
import { useToastManager } from '@src/components/ToastManager/ToastManagerContext';
import { useUnsavedChanges } from '@src/authz-module/components/UnsavedChangesGuard';
import messages from './messages';

interface RoleDescriptionProps {
  role: Role;
  canEdit: boolean;
}

/**
 * The role's description, under its name. When `canEdit` is set, a pencil button turns the text
 * into an input with Save and Cancel; Cancel drops the changes and goes back to the text.
 */
const RoleDescription = ({ role, canEdit }: RoleDescriptionProps) => {
  const intl = useIntl();
  const { showErrorToast } = useToastManager();
  const { mutateAsync: updateRole, isPending } = useUpdateCustomRole();
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(role.description);

  useUnsavedChanges(isEditing && draft.trim() !== role.description);

  const startEditing = () => {
    setDraft(role.description);
    setIsEditing(true);
  };

  const handleSave = async () => {
    try {
      await updateRole({ roleId: role.role, description: draft.trim() });
      setIsEditing(false);
    } catch (error) {
      showErrorToast(error, handleSave);
    }
  };

  if (isEditing) {
    return (
      <Form
        onSubmit={(e: React.FormEvent) => {
          e.preventDefault();
          handleSave();
        }}
      >
        <Stack direction="horizontal" gap={2} className="align-items-start">
          <Form.Group className="flex-grow-1 mb-0">
            <Form.Control
              autoFocus
              value={draft}
              disabled={isPending}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setDraft(e.target.value)}
              aria-label={intl.formatMessage(messages['authz.custom.role.description.input.label'])}
            />
          </Form.Group>
          <Button variant="tertiary" onClick={() => setIsEditing(false)} disabled={isPending}>
            {intl.formatMessage(messages['authz.custom.role.description.cancel'])}
          </Button>
          <StatefulButton
            type="submit"
            state={isPending ? 'pending' : 'default'}
            labels={{
              default: intl.formatMessage(messages['authz.custom.role.description.save']),
              pending: intl.formatMessage(messages['authz.custom.role.description.saving']),
            }}
            icons={{ pending: <Icon src={SpinnerSimple} /> }}
            disabledStates={['pending']}
          />
        </Stack>
      </Form>
    );
  }

  if (!role.description && !canEdit) {
    return null;
  }

  return (
    <Stack direction="horizontal" gap={2} className="align-items-center">
      <p className={`mb-0 text-break${role.description ? ' text-gray-700' : ' text-gray-500 font-italic'}`}>
        {role.description || intl.formatMessage(messages['authz.custom.role.description.empty'])}
      </p>
      {canEdit && (
        <IconButton
          src={Edit}
          iconAs={Icon}
          size="sm"
          onClick={startEditing}
          alt={intl.formatMessage(messages['authz.custom.role.description.edit.alt'])}
        />
      )}
    </Stack>
  );
};

export default RoleDescription;
