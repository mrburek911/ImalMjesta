/**
 * ToastContext.jsx - short messages at the bottom of the screen ("toasts"),
 * announced to screen readers through an aria-live region.
 * Usage: const showToast = useToast(); showToast(t('panel.reportSent'), 'success');
 *
 * Uses: no other file of the project
 * Used by: client/src/components/AccountSettings.jsx, client/src/components/FavoriteButton.jsx,
 *    client/src/components/Layout.jsx, client/src/components/ParkingDialog.jsx,
 *    client/src/components/WatchButton.jsx, client/src/components/admin/AlertsAdmin.jsx,
 *    client/src/components/admin/PayPointsAdmin.jsx,
 *    client/src/components/admin/RampScheduleAdmin.jsx,
 *    client/src/context/ParkingContext.jsx, client/src/context/WatchContext.jsx,
 *    client/src/hooks/useZoneActions.js, client/src/main.jsx,
 *    client/src/pages/AdminPage.jsx, client/src/pages/MapPage.jsx,
 *    client/src/pages/ProfilePage.jsx, client/src/pages/ReportPage.jsx,
 *    client/src/pages/StatsPage.jsx
 */
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'; // React building blocks. import { a } from file = take the part with the name a out of that file

const DISPLAY_MS = 5000; // 5000 milliseconds = 5 seconds. const = a name whose value is set once
const ToastContext = createContext(null); // the channel for the function showToast

/**
 * Shows the messages and provides showToast() to every component inside it.
 * @param {{children: React.ReactNode}} props the app
 * Used by: client/src/main.jsx
 */
export function ToastProvider({ children }) { // it gives a function to everybody AND draws the messages itself. export = other files may import it. ({ a, b }) = the function gets one object and takes these parts out of it
  const [toasts, setToasts] = useState([]); // a list, because several messages can be visible at the same time. useState keeps a value between two drawings: [the value, the function that changes it]; changing it draws the component again
  const nextId = useRef(1); // every message needs its own number, so the right one is removed. useRef = a box whose content (.current) stays the same between two drawings
  const timers = useRef(new Set()); // a Set with the running timers. new Set() = a list in which every value exists only once

  /**
   * Show a message.
   * @param {string} message the text
   * @param {'info'|'success'|'error'} [type] the style
   */
  const showToast = useCallback((message, type = 'info') => { // type = 'info' if nothing else is said. useCallback keeps the same function until something in the list at its end changes. (x) => y = a short function: it gets x and gives back y
    const id = nextId.current++; // ++ behind the name: take the number first, then make it one bigger
    setToasts((list) => [...list, { id, message, type }]); // [...list, new] = a new list with one more element at the end. ... = copy all parts into here
    const timer = setTimeout(() => { // setTimeout calls the function once, later
      setToasts((list) => list.filter((toast) => toast.id !== id)); // filter keeps everything except this one. !== = is not the same
      timers.current.delete(timer); // this timer is done
    }, DISPLAY_MS); // the second value of setTimeout: the waiting time
    timers.current.add(timer); // so it can be stopped if the app goes away
  }, []); // [] = always the same function

  useEffect(() => { // an effect that only cleans up. useEffect runs this function after drawing; the list at its end says when to run it again
    const pending = timers.current; // the same Set, under a short name
    return () => pending.forEach(clearTimeout); // clearTimeout stops one timer; forEach does it for all. return = the result of the function
  }, []); // [] = only once

  return ( // what appears on the page
    <ToastContext.Provider value={showToast}>{/* the value is the function itself, not an object. { } inside the tags = here JavaScript begins, and its result is shown */}
      {children}{/* the whole app is drawn here */}
      <div className="toast-region" role="status" aria-live="polite">{/* aria-live="polite" = a screen reader reads new messages when it has finished its sentence. <div> = a plain box that groups other elements. className = the name(s) under which the CSS files describe the look: .toast-region is in components.css */}
        {toasts.map((toast) => ( // map() draws the part below once for every message. .map() makes a new list by doing something with every element
          <div key={toast.id} className={`toast toast--${toast.type}`}>{/* key helps React to tell the messages apart; the type becomes the class toast--success etc. (components.css). `text ${value}` = a text with values put into it */}
            {toast.message}{/* the sentence */}
          </div> // end of one message: </...> closes the tag with the same name
        ))}{/* end of the list: ) ends the result of the short function, ) ends toasts.map(, } ends the JavaScript part */}
      </div>{/* end of the region */}
    </ToastContext.Provider> // end of the provider
  ); // end of return: ) ends what return gives back, the semicolon ends the command
} // end of ToastProvider: } ends the function ToastProvider

/**
 * Hook: const showToast = useToast();
 * @returns {Function} showToast(message, type)
 * Used by: client/src/components/AccountSettings.jsx, client/src/components/FavoriteButton.jsx,
 *    client/src/components/Layout.jsx, client/src/components/ParkingDialog.jsx,
 *    client/src/components/WatchButton.jsx, client/src/components/admin/AlertsAdmin.jsx,
 *    client/src/components/admin/PayPointsAdmin.jsx,
 *    client/src/components/admin/RampScheduleAdmin.jsx,
 *    client/src/context/ParkingContext.jsx, client/src/context/WatchContext.jsx,
 *    client/src/hooks/useZoneActions.js, client/src/pages/AdminPage.jsx,
 *    client/src/pages/MapPage.jsx, client/src/pages/ProfilePage.jsx,
 *    client/src/pages/ReportPage.jsx, client/src/pages/StatsPage.jsx
 */
export function useToast() { // components write: const showToast = useToast();
  const context = useContext(ToastContext); // reads the value of the provider in main.jsx
  if (!context) throw new Error('useToast must be used inside <ToastProvider>'); // only possible if the provider is missing: a mistake of the programmer. throw = stop here and report an error. new = make a new object of this kind
  return context; // showToast(message, type)
} // end of useToast: } ends the function useToast
