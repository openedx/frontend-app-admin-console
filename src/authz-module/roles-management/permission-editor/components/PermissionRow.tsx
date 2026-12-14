import { useId } from 'react';
import { useIntl } from '@openedx/frontend-base';
import { Form, Icon } from '@openedx/paragon';
import { Check, Close } from '@openedx/paragon/icons';
import type { Permission } from '@src/authz-module/catalog';
import messages from '@src/authz-module/roles-management/permission-editor/messages';

interface PermissionRowProps {
  permission: Permission;
  isOn: boolean;
  isChosen: boolean;
  requiredByNames?: string[];
  onToggle: () => void;
  isReadOnly?: boolean;
}

/**
 * One permission as a labeled switch with its description. A permission another chosen one
 * needs is on and locked, and says which one, so nobody wonders why the switch won't move.
 * It only says "Auto-enabled" when the user did not turn it on themselves, since that one is
 * switched off again with the permission that needs it. Read-only, the switch is replaced by
 * a "Granted" or "Not granted" label with an icon.
 */
const PermissionRow = ({
  permission, isOn, isChosen, requiredByNames, onToggle, isReadOnly = false,
}: PermissionRowProps) => {
  const { formatMessage, formatList } = useIntl();
  const idPrefix = useId();
  const descriptionId = `${idPrefix}-description`;
  const lockId = `${idPrefix}-lock`;
  // Nothing moves in a read-only row, so there is no lock to explain.
  const isLocked = !isReadOnly && !!requiredByNames?.length;
  // Without a switch, each row says in words whether the role grants it.
  const isNotGranted = isReadOnly && !isOn;

  return (
    <div
      className={`permission-row d-flex align-items-center justify-content-between border-top border-light-400 px-3 py-2${
        isNotGranted ? ' permission-row--not-granted' : ''}`}
    >
      <div className="pr-4">
        <div className="d-flex align-items-center flex-wrap">
          {isReadOnly
            ? (
                <span className="small mb-0 d-block">{permission.displayName}</span>
              )
            : <label htmlFor={idPrefix} className="small mb-0 d-block">{permission.displayName}</label>}
          {isLocked && (
            <span id={lockId} className="x-small bg-warning-100 text-gray-700 rounded-sm px-2 ml-2">
              {formatMessage(messages[`authz.roles.create.wizard.permissions.row.${isChosen ? 'requiredBy' : 'autoEnabled'}`], {
                requiredBy: formatList(requiredByNames.map((name) => `"${name}"`), { type: 'conjunction' }),
              })}
            </span>
          )}
        </div>
        {permission.description && (
          <p id={descriptionId} className="x-small mb-0 text-gray-500">
            {permission.description}
          </p>
        )}
      </div>
      {isReadOnly && (
        <span
          className={`permission-row__status x-small text-nowrap d-flex align-items-center ${
            isOn ? 'text-success-700' : 'text-gray-700'}`}
        >
          <Icon src={isOn ? Check : Close} size="xs" className={`mr-1${isOn ? '' : ' text-danger'}`} />
          {formatMessage(messages[`authz.roles.permissions.row.${isOn ? 'granted' : 'notGranted'}`])}
        </span>
      )}
      {!isReadOnly && (
        <Form.Switch
          id={idPrefix}
          checked={isOn}
          disabled={isLocked}
          onChange={onToggle}
          aria-describedby={[permission.description ? descriptionId : null, isLocked ? lockId : null]
            .filter(Boolean).join(' ') || undefined}
        />
      )}
    </div>
  );
};

export default PermissionRow;
