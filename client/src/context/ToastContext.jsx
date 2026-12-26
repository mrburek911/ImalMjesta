/**
 * Toast messages, announced to screen readers through an aria-live region.
 * Usage: const showToast = useToast(); showToast(t('panel.reportSent'), 'success');
 */
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';

const DISPLAY_MS = 5000;
const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const nextId = useRef(1);
  const timers = useRef(new Set());

  /** type: 'info' | 'success' | 'error' */
  const showToast = useCallback((message, type = 'info') => {
    const id = nextId.current++;
    setToasts((list) => [...list, { id, message, type }]);
    const timer = setTimeout(() => {
      setToasts((list) => list.filter((toast) => toast.id !== id));
      timers.current.delete(timer);
    }, DISPLAY_MS);
    timers.current.add(timer);
  }, []);

  // Clear pending timers if the provider ever unmounts.
  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach(clearTimeout);
  }, []);

  return (
    <ToastContext.Provider value={showToast}>
      {children}
      <div className="toast-region" role="status" aria-live="polite">
        {toasts.map((toast) => (
          <div key={toast.id} className={`toast toast--${toast.type}`}>
            {toast.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast must be used inside <ToastProvider>');
  return context;
}
