import { useState } from 'react';
import { fireEvent, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  Link, Route, Routes, useNavigate,
} from 'react-router-dom';
import { renderWithDataRouter } from '@src/testUtils';
import { UnsavedChangesGuard, useLeaveWithoutAsking, useUnsavedChanges } from './UnsavedChangesGuard';
import messages from './messages';

const leaveLabel = messages['authz.unsaved.changes.modal.leave'].defaultMessage;
const cancelLabel = messages['authz.unsaved.changes.modal.cancel'].defaultMessage;
const modalTitle = messages['authz.unsaved.changes.modal.title'].defaultMessage;

/** An editor whose changes are a checkbox. */
const Editor = ({ name }: { name: string }) => {
  const [hasChanges, setHasChanges] = useState(false);
  useUnsavedChanges(hasChanges);
  return (
    <input type="checkbox" aria-label={name} checked={hasChanges} onChange={(e) => setHasChanges(e.target.checked)} />
  );
};

const LeaveWithoutAskingButton = () => {
  const leaveWithoutAsking = useLeaveWithoutAsking();
  const navigate = useNavigate();
  const handleClick = () => {
    leaveWithoutAsking();
    navigate('/other');
  };
  return <button type="button" onClick={handleClick}>Delete and leave</button>;
};

const renderPage = () => {
  window.history.pushState({}, '', '/page');
  const user = userEvent.setup();
  renderWithDataRouter(
    <Routes>
      <Route
        path="/page"
        element={(
          <UnsavedChangesGuard>
            <Editor name="Description" />
            <Editor name="Permissions" />
            <Link to="/other">Other page</Link>
            <Link to="/page#tab">Other tab</Link>
            <LeaveWithoutAskingButton />
          </UnsavedChangesGuard>
        )}
      />
      <Route path="/other" element={<p>Other page content</p>} />
    </Routes>,
  );
  return user;
};

describe('UnsavedChangesGuard', () => {
  it('leaves without asking when nothing changed', async () => {
    const user = renderPage();
    await user.click(screen.getByRole('link', { name: 'Other page' }));
    expect(await screen.findByText('Other page content')).toBeInTheDocument();
    expect(screen.queryByText(modalTitle)).not.toBeInTheDocument();
  });

  it('asks before leaving with changes, and Leave drops them and leaves', async () => {
    const user = renderPage();
    await user.click(screen.getByRole('checkbox', { name: 'Description' }));
    await user.click(screen.getByRole('link', { name: 'Other page' }));
    const dialog = await screen.findByRole('dialog', { name: modalTitle });
    expect(dialog).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: leaveLabel }));
    expect(await screen.findByText('Other page content')).toBeInTheDocument();
    expect(window.location.pathname).toBe('/other');
  });

  it('stays on the page with the changes on Cancel', async () => {
    const user = renderPage();
    await user.click(screen.getByRole('checkbox', { name: 'Description' }));
    await user.click(screen.getByRole('link', { name: 'Other page' }));
    await user.click(await screen.findByRole('button', { name: cancelLabel }));
    expect(screen.queryByRole('dialog', { name: modalTitle })).not.toBeInTheDocument();
    expect(window.location.pathname).toBe('/page');
    expect(screen.getByRole('checkbox', { name: 'Description' })).toBeChecked();
  });

  it('asks once when several editors have changes', async () => {
    const user = renderPage();
    await user.click(screen.getByRole('checkbox', { name: 'Description' }));
    await user.click(screen.getByRole('checkbox', { name: 'Permissions' }));
    await user.click(screen.getByRole('link', { name: 'Other page' }));
    expect(await screen.findAllByRole('dialog', { name: modalTitle })).toHaveLength(1);
  });

  it('stops asking once the changes are undone', async () => {
    const user = renderPage();
    const checkbox = screen.getByRole('checkbox', { name: 'Description' });
    await user.click(checkbox);
    await user.click(checkbox);
    await user.click(screen.getByRole('link', { name: 'Other page' }));
    expect(await screen.findByText('Other page content')).toBeInTheDocument();
  });

  it('does not ask when only the hash changes, as the tabs do', async () => {
    const user = renderPage();
    await user.click(screen.getByRole('checkbox', { name: 'Description' }));
    await user.click(screen.getByRole('link', { name: 'Other tab' }));
    expect(window.location.hash).toBe('#tab');
    expect(screen.queryByRole('dialog', { name: modalTitle })).not.toBeInTheDocument();
  });

  it('leaves without asking when told to', async () => {
    const user = renderPage();
    await user.click(screen.getByRole('checkbox', { name: 'Description' }));
    await user.click(screen.getByRole('button', { name: 'Delete and leave' }));
    expect(await screen.findByText('Other page content')).toBeInTheDocument();
    expect(screen.queryByRole('dialog', { name: modalTitle })).not.toBeInTheDocument();
  });

  it('asks the browser to confirm a reload or closing the tab only while there are changes', async () => {
    const user = renderPage();
    const unload = () => {
      const event = new Event('beforeunload', { cancelable: true });
      fireEvent(window, event);
      return event.defaultPrevented;
    };
    expect(unload()).toBe(false);
    await user.click(screen.getByRole('checkbox', { name: 'Description' }));
    expect(unload()).toBe(true);
    await user.click(screen.getByRole('checkbox', { name: 'Description' }));
    expect(unload()).toBe(false);
  });
});
