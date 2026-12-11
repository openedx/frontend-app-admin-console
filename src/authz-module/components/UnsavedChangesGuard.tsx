import {
  createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState, type ReactNode,
} from 'react';
import { useBlocker } from 'react-router-dom';
import { useIntl } from '@openedx/frontend-base';
import { ActionRow, Button, ModalDialog } from '@openedx/paragon';
import messages from './messages';

interface UnsavedChangesContextValue {
  setHasChanges: (id: string, hasChanges: boolean) => void;
  leaveWithoutAsking: () => void;
}

const UnsavedChangesContext = createContext<UnsavedChangesContextValue | null>(null);

/**
 * Asks before leaving the page while any editor inside it has unsaved changes. Editors report
 * their changes with `useUnsavedChanges`, so a page with several of them asks once.
 *
 * Navigation within the site opens a modal to leave, dropping the changes, or cancel and stay to
 * save them. Reloading, closing the tab or going to another site get the browser's own prompt.
 *
 * It needs a data router, as the site's shell provides, for `useBlocker`.
 */
export const UnsavedChangesGuard = ({ children }: { children: ReactNode }) => {
  const intl = useIntl();
  // The editors that have unsaved changes.
  const [changedIds, setChangedIds] = useState<ReadonlySet<string>>(new Set());
  // Set right before a navigation that must not ask, e.g. away from a role just deleted.
  const isBypassed = useRef(false);
  const hasChanges = changedIds.size > 0;

  const setHasChanges = useCallback((id: string, editorHasChanges: boolean) => setChangedIds((previous) => {
    if (previous.has(id) === editorHasChanges) return previous;
    const next = new Set(previous);
    if (editorHasChanges) {
      next.add(id);
    } else {
      next.delete(id);
    }
    return next;
  }), []);

  const leaveWithoutAsking = useCallback(() => {
    isBypassed.current = true;
  }, []);

  // Only leaving the page asks: the tabs change the hash, and the search the query.
  const blocker = useBlocker(({ currentLocation, nextLocation }) => (
    hasChanges && !isBypassed.current && currentLocation.pathname !== nextLocation.pathname
  ));

  useEffect(() => {
    if (!hasChanges) return undefined;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      // Older browsers only prompt when `returnValue` is set.
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasChanges]);

  const value = useMemo(() => ({ setHasChanges, leaveWithoutAsking }), [setHasChanges, leaveWithoutAsking]);
  const title = intl.formatMessage(messages['authz.unsaved.changes.modal.title']);

  return (
    <UnsavedChangesContext.Provider value={value}>
      {children}
      <ModalDialog
        title={title}
        isOpen={blocker.state === 'blocked'}
        onClose={() => blocker.reset?.()}
        hasCloseButton={false}
        isOverflowVisible={false}
      >
        <ModalDialog.Header>
          <ModalDialog.Title>{title}</ModalDialog.Title>
        </ModalDialog.Header>
        <ModalDialog.Body>
          <p className="mb-0">{intl.formatMessage(messages['authz.unsaved.changes.modal.body'])}</p>
        </ModalDialog.Body>
        <ModalDialog.Footer>
          <ActionRow>
            <ModalDialog.CloseButton variant="tertiary">
              {intl.formatMessage(messages['authz.unsaved.changes.modal.cancel'])}
            </ModalDialog.CloseButton>
            <Button variant="primary" onClick={() => blocker.proceed?.()}>
              {intl.formatMessage(messages['authz.unsaved.changes.modal.leave'])}
            </Button>
          </ActionRow>
        </ModalDialog.Footer>
      </ModalDialog>
    </UnsavedChangesContext.Provider>
  );
};

/**
 * Tells the `UnsavedChangesGuard` around the editor whether it has unsaved changes. Without a
 * guard around it, it does nothing.
 */
export const useUnsavedChanges = (hasChanges: boolean) => {
  const setHasChanges = useContext(UnsavedChangesContext)?.setHasChanges;
  const id = useId();

  useEffect(() => {
    if (!setHasChanges) return undefined;
    setHasChanges(id, hasChanges);
    return () => setHasChanges(id, false);
  }, [setHasChanges, id, hasChanges]);
};

const noop = () => {};

/** Lets the next navigation leave without asking, e.g. away from a role that was just deleted. */
export const useLeaveWithoutAsking = () => useContext(UnsavedChangesContext)?.leaveWithoutAsking ?? noop;
