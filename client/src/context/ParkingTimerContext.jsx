/**
 * ParkingTimerContext.jsx - 2.1 parking timer, without an account.
 *
 * "I parked here for 60 minutes" -> a countdown in the page header and a
 * reminder 10 minutes before the end and when the time is up. The timer is
 * saved in this browser only (localStorage "imalmjesta.timer"), so it
 * survives a page reload. Reminders appear as a message on the page and, if
 * the user allowed it, as a browser notification while the tab is in the
 * background. (Without a server push service, reminders only work while the
 * page is open somewhere in the browser - this is explained to the user.)
 *
 * The provider does NOT re-render every second; components that show the
 * countdown use the useCountdown() hook below, which has its own clock.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'; // React building blocks
import { useI18n } from '../i18n/I18nContext.jsx'; // translations
import { useToast } from './ToastContext.jsx'; // on-page messages
import { readJson, writeJson } from '../utils/storage.js'; // safe localStorage access
import { createTimer, isValidTimer, remainingMs, timerPhase } from '../utils/timerMath.js'; // timer maths

const STORAGE_KEY = 'imalmjesta.timer'; // where the timer is saved
const CHECK_EVERY_MS = 1000; // how often reminders are checked

/**
 * Read the saved timer (or null).
 * @returns {object|null} a valid timer or null
 */
function loadTimer() { // runs at start-up and when another tab changes it
  const saved = readJson(STORAGE_KEY, null); // the saved object, or null
  return isValidTimer(saved) ? saved : null; // ignore damaged data
} // end of loadTimer

const ParkingTimerContext = createContext(null); // the context object

/**
 * Provides the timer and its actions to every component inside it.
 * Must be inside I18nProvider and ToastProvider (it shows messages).
 * @param {{children: React.ReactNode}} props the app
 */
export function ParkingTimerProvider({ children }) { // wraps the app (see main.jsx)
  const { t } = useI18n(); // translate function
  const showToast = useToast(); // show on-page messages
  const [timer, setTimer] = useState(loadTimer); // the current timer, or null
  const timerRef = useRef(timer); // the latest timer, readable inside the interval

  useEffect(() => { // whenever the timer changes ...
    timerRef.current = timer; // ... keep the ref up to date ...
    writeJson(STORAGE_KEY, timer); // ... and save it (null removes it)
  }, [timer]); // runs after every change

  useEffect(() => { // keep several open tabs in sync
    const onStorage = (event) => { // another tab changed localStorage
      if (event.key === STORAGE_KEY) setTimer(loadTimer()); // reload the timer
    }; // end of onStorage
    window.addEventListener('storage', onStorage); // listen
    return () => window.removeEventListener('storage', onStorage); // stop listening on unmount
  }, []); // set up once

  /**
   * Tell the user something: an on-page message, plus a browser
   * notification when the tab is in the background and notifications are allowed.
   * @param {string} message the text
   */
  const notify = useCallback( // stable function
    (message) => { // the actual function
      showToast(message, 'info'); // always on the page (also read out by screen readers)
      if (!document.hidden || typeof Notification === 'undefined' || Notification.permission !== 'granted') return; // only for background tabs with permission
      try { // some browsers (e.g. Android Chrome) do not allow new Notification() here
        new Notification(t('timer.notificationTitle'), { body: message, tag: 'imalmjesta-timer' }); // show it (tag: replaces an older one)
      } catch { // not supported
        /* the on-page message is enough */
      } // end of try/catch
    }, // end of the function
    [showToast, t], // rebuild when these change
  ); // end of useCallback

  useEffect(() => { // check for reminders every second while a timer exists
    if (!timer) return undefined; // nothing to check
    const id = setInterval(() => { // the check
      const current = timerRef.current; // the latest timer
      if (!current) return; // stopped meanwhile
      const phase = timerPhase(current); // running / warning / ended
      if (phase === 'warning' && !current.warned) { // first time below 10 minutes
        notify(t('timer.warning', { n: Math.ceil(remainingMs(current) / 60_000), zone: current.zoneName })); // "Only 10 minutes left"
        setTimer({ ...current, warned: true }); // do not remind again
      } else if (phase === 'ended' && !current.endedNotified) { // first time after the end
        notify(t('timer.ended', { zone: current.zoneName })); // "Time is up"
        setTimer({ ...current, warned: true, endedNotified: true }); // do not remind again
      } // end of the phase checks
    }, CHECK_EVERY_MS); // every second
    return () => clearInterval(id); // stop when the timer changes or the app closes
  }, [timer, notify, t]); // restart the interval when these change

  /**
   * Start a timer (replaces any running one).
   * @param {{id: number, name: string}} zone where the car is parked
   * @param {number} minutes how long
   */
  const start = useCallback( // stable function
    (zone, minutes) => { // the actual function
      if (typeof Notification !== 'undefined' && Notification.permission === 'default') { // the browser has not asked yet
        Notification.requestPermission().catch(() => {}); // ask now (allowed because this runs after a click)
      } // end of the permission request
      setTimer(createTimer(zone, minutes)); // create and store the timer
      showToast(t('timer.started'), 'success'); // confirmation
    }, // end of the function
    [showToast, t], // rebuild when these change
  ); // end of useCallback

  const stop = useCallback(() => { // stop the timer
    setTimer(null); // remove it
    showToast(t('timer.stopped'), 'info'); // confirmation
  }, [showToast, t]); // rebuild when these change

  const value = useMemo(() => ({ timer, start, stop }), [timer, start, stop]); // the object components receive
  return <ParkingTimerContext.Provider value={value}>{children}</ParkingTimerContext.Provider>; // make it available
} // end of ParkingTimerProvider

/**
 * Hook: const { timer, start, stop } = useParkingTimer();
 * @returns {object} the context value
 */
export function useParkingTimer() { // used by the banner and the timer controls
  const context = useContext(ParkingTimerContext); // read the context
  if (!context) throw new Error('useParkingTimer must be used inside <ParkingTimerProvider>'); // programming mistake
  return context; // the value
} // end of useParkingTimer

/**
 * Hook: milliseconds left on a timer, updated every second. Only the
 * component that uses it re-renders every second.
 * @param {object|null} timer the timer
 * @returns {number|null} milliseconds left (negative after the end), or null without a timer
 */
export function useCountdown(timer) { // used where the countdown is shown
  const [now, setNow] = useState(() => Date.now()); // the current time
  useEffect(() => { // tick every second while there is a timer
    if (!timer) return undefined; // no timer, no clock
    setNow(Date.now()); // update at once (e.g. after starting)
    const id = setInterval(() => setNow(Date.now()), 1000); // then every second
    return () => clearInterval(id); // stop on change/unmount
  }, [timer]); // restart for a new timer
  return timer ? timer.endsAt - now : null; // time left, or null
} // end of useCountdown
