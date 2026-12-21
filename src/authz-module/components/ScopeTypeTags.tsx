import { useIntl } from '@openedx/frontend-base';
import { Icon, Stack } from '@openedx/paragon';
import { SCOPE_TYPE_DISPLAY } from '@src/authz-module/catalog';

interface ScopeTypeTagsProps {
  scopeTypes: string[];
}

/**
 * One pill per scope type; an unknown scope type shows its raw value without an icon.
 * Roles hold a single scope type today, so this is one pill until multi-type roles exist.
 */
const ScopeTypeTags = ({ scopeTypes }: ScopeTypeTagsProps) => {
  const { formatMessage } = useIntl();

  return (
    <Stack direction="horizontal" gap={1} className="flex-wrap">
      {scopeTypes.map((scopeType) => {
        const display = SCOPE_TYPE_DISPLAY[scopeType];
        return (
          <span
            key={scopeType}
            className="d-inline-flex align-items-center rounded-pill bg-info-100 text-info-500 px-2 py-1"
          >
            {display && <Icon src={display.icon} size="xs" className="mr-2" />}
            {display ? formatMessage(display.label) : scopeType}
          </span>
        );
      })}
    </Stack>
  );
};

export default ScopeTypeTags;
