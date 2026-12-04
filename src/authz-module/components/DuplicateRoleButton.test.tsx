import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWrapper } from '@src/testUtils';
import DuplicateRoleButton from './DuplicateRoleButton';
import messages from './messages';

const onClick = jest.fn();

const renderButton = () => renderWrapper(<DuplicateRoleButton onClick={onClick} />);

const getButton = () => screen.getByRole('button', { name: messages['authz.action.duplicate.role'].defaultMessage });

describe('DuplicateRoleButton', () => {
  beforeEach(() => {
    onClick.mockClear();
  });

  it('renders button with correct text', () => {
    renderButton();
    expect(getButton()).toBeInTheDocument();
  });

  it('renders with correct variant', () => {
    renderButton();
    expect(getButton()).toHaveClass('btn-outline-primary');
  });

  it('renders with small size', () => {
    renderButton();
    expect(getButton()).toHaveClass('btn-sm');
  });

  it('calls onClick when clicked', async () => {
    const user = userEvent.setup();
    renderButton();
    await user.click(getButton());
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
