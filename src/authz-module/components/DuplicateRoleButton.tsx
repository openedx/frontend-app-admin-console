import { useIntl } from '@openedx/frontend-base';
import { Button } from '@openedx/paragon';
import { ContentCopy } from '@openedx/paragon/icons';
import messages from './messages';

interface DuplicateRoleButtonProps {
  /** Opens the create custom role wizard in clone mode with the role preselected. */
  onClick: () => void;
}

/**
 * Header button of a built-in role's detail page that duplicates the role. Built-in roles have no
 * overflow menu, so duplicating them gets a button of its own; custom roles duplicate from the menu.
 */
const DuplicateRoleButton = ({ onClick }: DuplicateRoleButtonProps) => {
  const intl = useIntl();
  return (
    <Button
      iconBefore={ContentCopy}
      size="sm"
      variant="outline-primary"
      onClick={onClick}
    >
      {intl.formatMessage(messages['authz.action.duplicate.role'])}
    </Button>
  );
};

export default DuplicateRoleButton;
