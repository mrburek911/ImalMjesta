/**
 * ParkingContext.jsx - where the driver is parked, without an account.
 * 2.1: the parking timer. 2.7: "I parked here" and "I'm leaving now" (the
 * file was called ParkingTimerContext.jsx before).
 *
 * "I parked here" saves the zone and shows it in the page header. The driver
 * can add a timer: a countdown, a reminder 10 minutes before the end and one
 * when the time is up. Everything is saved in this browser only
 * (localStorage "imalmjesta.timer"), so it survives a page reload. Reminders
 * appear as a message on the page and, if the user allowed it, as a browser
 * notification while the tab is in the background. (Without a server push
 * service, reminders only work while the page is open somewhere in the
 * browser - this is explained to the user.)
 *
 * It also remembers which question ParkingDialog.jsx shows ("How full is it?").
 *
 * The provider does NOT re-render every second; components that show the
 * countdown use the useCountdown() hook below, which has its own clock.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'; // React building blocks
import { useI18n } from '../i18n/I18nContext.jsx'; // translations
import { useToast } from './ToastContext.jsx'; // on-page messages
import { readJson, writeJson } from '../utils/storage.js'; // safe localStorage access
import { createParking, isForgotten, isValidParking, remainingMs, timerPhase, withTimer } from '../utils/timerMath.js'; // timer maths

const STORAGE_KEY = 'imalmjesta.timer'; // where the parking spot is saved (the 2.1 name, so a running timer is kept)
const CHECK_EVERY_MS = 1000; // how often reminders are checked

/**
 * Read the saved parking spot (or null).
 * @returns {object|null} a valid parking spot or null
 */
function loadParking() { // runs at start-up and when another tab changes it
  const saved = readJson(STORAGE_KEY, null); // the saved object, or null
  return isValidParking(saved) && !isForgotten(saved) ? saved : null; // ignore damaged data and forgotten spots
} // end of loadParking

const ParkingContext = createContext(null); // the context object

/**
 * Provides the parking spot and its actions to every component inside it.
 * Must be inside I18nProvider and ToastProvider (it shows messages).
 * @param {{children: React.ReactNode}} props the app
 */
export function ParkingProvider({ children }) { // wraps the app (see main.jsx)
  const { t } = useI18n(); // translate function
  const showToast = useToast(); // show on-page messages
  const [parking, setParking] = useState(loadParking); // the current parking spot, or null
  const [question, setQuestion] = useState(null); // 2.7: what the dialog asks: { kind: 'parked' | 'leaving', zone }, or null
  const parkingRef = useRef(parking); // the latest parking spot, readable inside the interval

  useEffect(() => { // whenever the parking spot changes ...
    parkingRef.current = parking; // ... keep the ref up to date ...
    writeJson(STORAGE_KEY, parking); // ... and save it (null removes it)
  }, [parking]); // runs after every change

  useEffect(() => { // keep several open tabs in sync
    const onStorage = (event) => { // another tab changed localStorage
      if (event.key === STORAGE_KEY) setParking(loadParking()); // reload it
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

  useEffect(() => { // check for reminders every second while parked
    if (!parking) return undefined; // nothing to check
    const id = setInterval(() => { // the check
      const current = parkingRef.current; // the latest parking spot
      if (!current) return; // left meanwhile
      if (isForgotten(current)) { // 2.7: parked more than a day ago
        setParking(null); // the driver has surely left: remove it, and send nothing
        return; // nothing to remind of
      } // end of the forgotten case
      const phase = timerPhase(current); // none / running / warning / ended
      if (phase === 'warning' && !current.warned) { // first time below 10 minutes
        notify(t('timer.warning', { n: Math.ceil(remainingMs(current) / 60_000), zone: current.zoneName })); // "Only 10 minutes left"
        setParking({ ...current, warned: true }); // do not remind again
      } else if (phase === 'ended' && !current.endedNotified) { // first time after the end
        notify(t('timer.ended', { zone: current.zoneName })); // "Time is up"
        setParking({ ...current, warned: true, endedNotified: true }); // do not remind again
      } // end of the phase checks
    }, CHECK_EVERY_MS); // every second
    return () => clearInterval(id); // stop when it changes or the app closes
  }, [parking, notify, t]); // restart the interval when these change

  /**
   * 2.7: "I parked here": save the spot (replaces an earlier one) and ask how full it is.
   * @param {{id: number, name: string}} zone where the car is parked
   */
  const park = useCallback((zone) => { // stable function
    setParking(createParking(zone)); // save it in this browser
    setQuestion({ kind: 'parked', zone }); // open the dialog
  }, []); // never changes

  /**
   * 2.7: the driver leaves this zone: remove the parking spot and its timer.
   * @param {number} zoneId the zone that was left (a spot in another zone stays)
   */
  const endParking = useCallback((zoneId) => { // stable function
    setParking((current) => (current?.zoneId === zoneId ? null : current)); // only if parked there
  }, []); // never changes

  const askAfterLeaving = useCallback((zone) => setQuestion({ kind: 'leaving', zone }), []); // 2.7: "How full is it now?"
  const closeQuestion = useCallback(() => setQuestion(null), []); // 2.7: the dialog was closed

  /**
   * Start a timer for the current parking spot.
   * @param {number} minutes how long
   */
  const startTimer = useCallback( // stable function
    (minutes) => { // the actual function
      if (typeof Notification !== 'undefined' && Notification.permission === 'default') { // the browser has not asked yet
        Notification.requestPermission().catch(() => {}); // ask now (allowed because this runs after a click)
      } // end of the permission request
      setParking((current) => current && withTimer(current, minutes)); // add the timer
      showToast(t('timer.started'), 'success'); // confirmation
    }, // end of the function
    [showToast, t], // rebuild when these change
  ); // end of useCallback

  const stopTimer = useCallback(() => { // stop the timer (2.7: the driver is still parked)
    setParking((current) => current && { ...current, endsAt: null }); // remove only the timer
    showToast(t('timer.stopped'), 'info'); // confirmation
  }, [showToast, t]); // rebuild when these change

  const value = useMemo( // the object components receive
    () => ({ parking, question, park, endParking, askAfterLeaving, closeQuestion, startTimer, stopTimer }), // state and actions
    [parking, question, park, endParking, askAfterLeaving, closeQuestion, startTimer, stopTimer], // rebuild when one changes
  ); // end of useMemo
  return <ParkingContext.Provider value={value}>{children}</ParkingContext.Provider>; // make it available
} // end of ParkingProvider

/**
 * Hook: const { parking, park, ... } = useParking();
 * @returns {object} the context value
 */
export function useParking() { // used by the park button, the banner, the dialog and the timer controls
  const context = useContext(ParkingContext); // read the context
  if (!context) throw new Error('useParking must be used inside <ParkingProvider>'); // programming mistake
  return context; // the value
} // end of useParking

/**
 * Hook: milliseconds left on the timer, updated every second. Only the
 * component that uses it re-renders every second.
 * @param {object|null} parking the parking spot
 * @returns {number|null} milliseconds left (negative after the end), or null without a timer
 */
export function useCountdown(parking) { // used where the countdown is shown
  const endsAt = parking?.endsAt ?? null; // the end of the timer, or null
  const [now, setNow] = useState(() => Date.now()); // the current time
  useEffect(() => { // tick every second while there is a timer
    if (endsAt === null) return undefined; // no timer, no clock
    setNow(Date.now()); // update at once (e.g. after starting)
    const id = setInterval(() => setNow(Date.now()), 1000); // then every second
    return () => clearInterval(id); // stop on change/unmount
  }, [endsAt]); // restart for a new timer
  return endsAt === null ? null : endsAt - now; // time left, or null
} // end of useCountdown
