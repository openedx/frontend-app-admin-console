import {
  createContext, useContext, useState, useMemo, useCallback, useEffect, useRef,
} from 'react';
import { logError, useIntl, type IntlShape } from '@openedx/frontend-base';
import { Toast } from '@openedx/paragon';
import messages from '@src/authz-module/messages';
import { DEFAULT_TOAST_DELAY, RETRY_TOAST_DELAY } from '@src/authz-module/constants';
import { getHttpErrorStatus } from '@src/data/utils';

type ToastType = 'success' | 'error' | 'error-retry';

export const ERROR_TOAST_MAP: Record<number | string, { type: ToastType; messageId: string }> = {
  // Transient (retryable) server errors
  500: { type: 'error-retry', messageId: 'authz.team.toast.500.error.message' },
  502: { type: 'error-retry', messageId: 'authz.team.toast.502.error.message' },
  503: { type: 'error-retry', messageId: 'authz.team.toast.503.error.message' },
  408: { type: 'error-retry', messageId: 'authz.team.toast.408.error.message' },

  // Generic fallback error
  DEFAULT: { type: 'error-retry', messageId: 'authz.team.toast.default.error.message' },
};

export interface AppToast {
  id: string;
  message: string | React.ReactNode;
  type: ToastType;
  onRetry?: () => void;
  delay?: number;
}

const Bold = (chunks: React.ReactNode[]) => <b>{chunks}</b>;
const Br = () => <br />;

const getErrorToastConfig = (error: unknown) => {
  const errorStatus = getHttpErrorStatus(error);
  return (errorStatus !== undefined && ERROR_TOAST_MAP[errorStatus]) || ERROR_TOAST_MAP.DEFAULT;
};

/**
 * Formats the message an error toast shows for a failed request, so an error shown inline
 * (for example inside a modal, whose backdrop would hide a toast) reads the same.
 */
export const formatErrorMessage = (intl: IntlShape, error: unknown) => (
  intl.formatMessage(messages[getErrorToastConfig(error).messageId], { Bold, Br })
);

interface ToastManagerContextType {
  showToast: (toast: Omit<AppToast, 'id'>) => void;
  showErrorToast: (error: unknown, retryFn?: () => void) => void;
  Bold: (chunks: React.ReactNode[]) => JSX.Element;
  Br: () => JSX.Element;
}

const ToastManagerContext = createContext<ToastManagerContextType | undefined>(undefined);

interface ToastManagerProviderProps {
  children: React.ReactNode | React.ReactNode[];
}

export const ToastManagerProvider = ({ children }: ToastManagerProviderProps) => {
  const intl = useIntl();
  const [toasts, setToasts] = useState<(AppToast & { visible: boolean })[]>([]);
  const removalTimers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  const showToast = useCallback((toast: Omit<AppToast, 'id'>) => {
    const id = `toast-notification-${Date.now()}-${Math.floor(Math.random() * 1000000)}`;
    const newToast = { ...toast, id, visible: true };
    setToasts(prev => [...prev, newToast]);
  }, []);

  const discardToast = useCallback((id: string) => {
    setToasts(prev => prev.map(t => (t.id === id ? { ...t, visible: false } : t)));

    // If a removal is already pending for this id, don't stack another.
    if (removalTimers.current.has(id)) {
      return;
    }

    const timer = setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
      removalTimers.current.delete(id);
    }, DEFAULT_TOAST_DELAY);
    removalTimers.current.set(id, timer);
  }, []);

  // Clear any pending removal timers when the provider unmounts.
  useEffect(() => () => {
    removalTimers.current.forEach(clearTimeout);
  }, []);

  const value = useMemo<ToastManagerContextType>(() => {
    const showErrorToast = (error: unknown, retryFn?: () => void) => {
      logError(error as Error);
      const toastConfig = getErrorToastConfig(error);
      const message = formatErrorMessage(intl, error);
      /**
       * For retryable errors, we set a longer delay to give users more time to read the message
       * and decide to retry, while for non-retryable errors we use the default delay.
       * Since current toast implementation does not allow disabling the autohide prop,
       * we use a longer delay for retryable errors to give users more time to read the message.
       */
      const delay = toastConfig.type === 'error-retry' && retryFn ? RETRY_TOAST_DELAY : DEFAULT_TOAST_DELAY;

      showToast({
        message,
        type: toastConfig.type,
        onRetry: toastConfig.type === 'error-retry' && retryFn ? retryFn : undefined,
        delay,
      });
    };

    return ({
      showToast,
      showErrorToast,
      Bold,
      Br,
    });
  }, [intl, showToast]);

  return (
    <ToastManagerContext.Provider value={value}>
      {children}

      <div className="toast-container">
        {toasts.map(toast => (
          <Toast
            key={toast.id}
            show={toast.visible}
            onClose={() => discardToast(toast.id)}
            delay={toast.delay ?? DEFAULT_TOAST_DELAY}
            action={toast.onRetry ? {
              onClick: () => {
                discardToast(toast.id);
                toast.onRetry?.();
              },
              label: intl.formatMessage(messages['authz.team.toast.retry.label']),
            } : undefined}
          >
            {toast.message as string}
          </Toast>
        ))}
      </div>
    </ToastManagerContext.Provider>
  );
};

export const useToastManager = (): ToastManagerContextType => {
  const context = useContext(ToastManagerContext);
  if (!context) {
    throw new Error('useToastManager must be used within a ToastManagerProvider');
  }
  return context;
};
