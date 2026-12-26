/**
 * ToastContext.jsx - short messages at the bottom of the screen ("toasts"),
 * announced to screen readers through an aria-live region.
 * Usage: const showToast = useToast(); showToast(t('panel.reportSent'), 'success');
 */
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'; // React building blocks

const DISPLAY_MS = 5000; // each message stays 5 seconds
const ToastContext = createContext(null); // the context object

/**
 * Shows the messages and provides showToast() to every component inside it.
 * @param {{children: React.ReactNode}} props the app
 */
export function ToastProvider({ children }) { // wraps the app (see main.jsx)
  const [toasts, setToasts] = useState([]); // the messages currently shown
  const nextId = useRef(1); // a counter for unique ids
  const timers = useRef(new Set()); // pending "remove" timers

  /**
   * Show a message.
   * @param {string} message the text
   * @param {'info'|'success'|'error'} [type] the style
   */
  const showToast = useCallback((message, type = 'info') => { // stable function
    const id = nextId.current++; // a new unique id
    setToasts((list) => [...list, { id, message, type }]); // add the message
    const timer = setTimeout(() => { // remove it later
      setToasts((list) => list.filter((toast) => toast.id !== id)); // take this message out
      timers.current.delete(timer); // forget the timer
    }, DISPLAY_MS); // after 5 seconds
    timers.current.add(timer); // remember the timer
  }, []); // never changes

  useEffect(() => { // clean up when the provider is removed
    const pending = timers.current; // the timers at this moment
    return () => pending.forEach(clearTimeout); // cancel them all
  }, []); // only once

  return ( // what this component draws
    <ToastContext.Provider value={showToast}>{/* give showToast to every child */}
      {children}{/* the app */}
      <div className="toast-region" role="status" aria-live="polite">{/* screen readers read new messages politely */}
        {toasts.map((toast) => ( // one box per message
          <div key={toast.id} className={`toast toast--${toast.type}`}>{/* styled by type */}
            {toast.message}{/* the text */}
          </div> // end of one message
        ))}{/* end of the list */}
      </div>{/* end of the region */}
    </ToastContext.Provider> // end of the provider
  ); // end of return
} // end of ToastProvider

/**
 * Hook: const showToast = useToast();
 * @returns {Function} showToast(message, type)
 */
export function useToast() { // used by many components
  const context = useContext(ToastContext); // read the context
  if (!context) throw new Error('useToast must be used inside <ToastProvider>'); // programming mistake
  return context; // the function
} // end of useToast
