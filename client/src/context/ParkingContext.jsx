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
 *
 * Uses: client/src/context/ToastContext.jsx, client/src/i18n/I18nContext.jsx,
 *    client/src/utils/storage.js, client/src/utils/timerMath.js
 * Used by: client/src/components/ParkButton.jsx, client/src/components/ParkingBanner.jsx,
 *    client/src/components/ParkingDialog.jsx, client/src/components/TimerControls.jsx,
 *    client/src/components/ZoneDetails.jsx, client/src/hooks/useZoneActions.js, client/src/main.jsx
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'; // React building blocks. import { a } from file = take the part with the name a out of that file
import { useI18n } from '../i18n/I18nContext.jsx'; // translations
import { useToast } from './ToastContext.jsx'; // on-page messages
import { readJson, writeJson } from '../utils/storage.js'; // safe localStorage access
import { createParking, isForgotten, isValidParking, remainingMs, timerPhase, withTimer } from '../utils/timerMath.js'; // timer maths

const STORAGE_KEY = 'imalmjesta.timer'; // the name in the browser's storage (still the 2.1 name, so a running timer survives the update). const = a name whose value is set once
const CHECK_EVERY_MS = 1000; // 1000 milliseconds = one second

/**
 * Read the saved parking spot (or null).
 * @returns {object|null} a valid parking spot or null
 */
function loadParking() { // a normal function, used at the start and when another tab changes something
  const saved = readJson(STORAGE_KEY, null); // null = nothing was saved
  return isValidParking(saved) && !isForgotten(saved) ? saved : null; // two checks from utils/timerMath.js; if one fails, we act as if nothing had been saved. a ? b : c = if a is true take b, otherwise c. && = and
} // end of loadParking: } ends the function loadParking

const ParkingContext = createContext(null); // the channel for the parking spot

/**
 * Provides the parking spot and its actions to every component inside it.
 * Must be inside I18nProvider and ToastProvider (it shows messages).
 * @param {{children: React.ReactNode}} props the app
 * Used by: client/src/main.jsx
 */
export function ParkingProvider({ children }) { // nothing of this is sent to the server: where somebody parks is private. export = other files may import it. ({ a, b }) = the function gets one object and takes these parts out of it
  const { t } = useI18n(); // for the texts of the reminders. const { a, b } = x takes the parts a and b out of the object x
  const showToast = useToast(); // shows a small message at the bottom
  const [parking, setParking] = useState(loadParking); // { zoneId, zoneName, startedAt, endsAt, ... } or null. useState keeps a value between two drawings: [the value, the function that changes it]; changing it draws the component again. [a, b] = takes the first and the second element out of a list
  const [question, setQuestion] = useState(null); // 2.7: null = no question; 'parked' = after parking, 'leaving' = after leaving
  const parkingRef = useRef(parking); // the timer below would otherwise always see the object from the moment it was started. useRef = a box whose content (.current) stays the same between two drawings

  useEffect(() => { // an effect that keeps two copies up to date. useEffect runs this function after drawing; the list at its end says when to run it again. (x) => y = a short function: it gets x and gives back y
    parkingRef.current = parking; // the box contains the newest parking spot
    writeJson(STORAGE_KEY, parking); // the browser remembers it, even after closing the tab
  }, [parking]); // after every change

  useEffect(() => { // useful if the app is open in two tabs
    const onStorage = (event) => { // the browser sends this event only to the OTHER tabs
      if (event.key === STORAGE_KEY) setParking(loadParking()); // only if it is about our name. === = is exactly the same. if (condition) = do it only when the condition is true
    }; // end of onStorage: } ends the function, the semicolon ends the command
    window.addEventListener('storage', onStorage); // start listening. addEventListener = call this function whenever the event happens
    return () => window.removeEventListener('storage', onStorage); // stop listening when the provider disappears. removeEventListener = stop calling the function. return = the result of the function
  }, []); // [] = only once

  /**
   * Tell the user something: an on-page message, plus a browser
   * notification when the tab is in the background and notifications are allowed.
   * @param {string} message the text
   */
  const notify = useCallback( // one function for both kinds of messages. useCallback keeps the same function until something in the list at its end changes
    (message) => { // message = the finished sentence
      showToast(message, 'info'); // this one always works
      if (!document.hidden || typeof Notification === 'undefined' || Notification.permission !== 'granted') return; // "return" leaves the function: the tab is visible, or the browser cannot do it, or the user did not allow it. || = or. typeof = which kind of value is it?
      try { // it can still fail. try = if something goes wrong in here, catch takes over
        new Notification(t('timer.notificationTitle'), { body: message, tag: 'imalmjesta-timer' }); // "new Notification" shows a message of the operating system; body = the text, tag = messages with the same name replace each other. t('name') takes the text from en.js or bs.js
      } catch { // no problem: the message on the page was already shown
        /* an empty block would look like a mistake, so this sentence stands here */
      } // end of try/catch: } ends the "catch" part
    }, // end of the function: } ends the function, the comma says that something follows
    [showToast, t], // built again only when the language changes
  ); // end of useCallback: ) ends useCallback(, the semicolon ends the command

  useEffect(() => { // a timer that looks once a second
    if (!parking) return undefined; // not parked: no timer, nothing to clean up. ! = not
    const id = setInterval(() => { // setInterval calls the function again and again
      const current = parkingRef.current; // always the newest one, thanks to the box
      if (!current) return; // the driver has just left
      if (isForgotten(current)) { // 2.7: more than a day ago
        setParking(null); // removed without a message: it would only be annoying
        return; // nothing more to do this second
      } // end of the forgotten case: } ends the "if" part
      const phase = timerPhase(current); // one of four words from utils/timerMath.js
      if (phase === 'warning' && !current.warned) { // ! = not yet reminded
        notify(t('timer.warning', { n: Math.ceil(remainingMs(current) / 60_000), zone: current.zoneName })); // 60_000 milliseconds are one minute; ceil rounds up. Math.ceil rounds up
        setParking({ ...current, warned: true }); // "..." copies everything, then "warned" is set to true, so the message comes only once. ... = copy all parts into here
      } else if (phase === 'ended' && !current.endedNotified) { // the other case: the time is over
        notify(t('timer.ended', { zone: current.zoneName })); // "Time is up at ...!"
        setParking({ ...current, warned: true, endedNotified: true }); // both marks, so nothing more is shown
      } // end of the phase checks: } ends the "if" part
    }, CHECK_EVERY_MS); // the second value of setInterval: the pause
    return () => clearInterval(id); // a new timer starts after every change, so the old one must stop. clearInterval stops the repeating
  }, [parking, notify, t]); // runs again when one of these changes

  /**
   * 2.7: "I parked here": save the spot (replaces an earlier one) and ask how full it is.
   * @param {{id: number, name: string}} zone where the car is parked
   */
  const park = useCallback((zone) => { // ParkButton.jsx calls it
    setParking(createParking(zone)); // without a timer at first; an earlier spot is simply replaced
    setQuestion({ kind: 'parked', zone }); // a small object { kind, zone }; ParkingDialog.jsx watches this value and opens when it is not null
  }, []); // [] = always the same function

  /**
   * 2.7: the driver leaves this zone: remove the parking spot and its timer.
   * @param {number} zoneId the zone that was left (a spot in another zone stays)
   */
  const endParking = useCallback((zoneId) => { // useZoneActions.js calls it when "I'm leaving now" is pressed
    setParking((current) => (current?.zoneId === zoneId ? null : current)); // current?.zoneId works even if current is null; only a spot in exactly this zone is removed. a ? b : c = if a is true take b, otherwise c. ?. = stop without an error if the part before it is missing
  }, []); // [] = always the same function

  const askAfterLeaving = useCallback((zone) => setQuestion({ kind: 'leaving', zone }), []); // 2.7: the same dialog with another question
  const closeQuestion = useCallback(() => setQuestion(null), []); // 2.7: ParkingDialog.jsx calls it when it is closed. (x) => y = a short function: it gets x and gives back y

  /**
   * Start a timer for the current parking spot.
   * @param {number} minutes how long
   */
  const startTimer = useCallback( // TimerControls.jsx calls it
    (minutes) => { // minutes = the choice in the select
      if (typeof Notification !== 'undefined' && Notification.permission === 'default') { // 'default' = the user has neither allowed nor forbidden it. && = and. !== = is not the same
        Notification.requestPermission().catch(() => {}); // the browser shows its own question; catch(() => {}) = a "no" is fine too
      } // end of the permission request: } ends the "if" part
      setParking((current) => current && withTimer(current, minutes)); // current && ... = only if parked; withTimer adds the end time
      showToast(t('timer.started'), 'success'); // the green message
    }, // end of the function: } ends the function, the comma says that something follows
    [showToast, t], // built again only when the language changes
  ); // end of useCallback: ) ends useCallback(, the semicolon ends the command

  const stopTimer = useCallback(() => { // TimerControls.jsx calls it
    setParking((current) => current && { ...current, endsAt: null }); // endsAt: null = no timer; the parking spot itself stays
    showToast(t('timer.stopped'), 'info'); // the neutral message
  }, [showToast, t]); // built again only when the language changes

  const value = useMemo( // useMemo keeps the same object as long as nothing has changed
    () => ({ parking, question, park, endParking, askAfterLeaving, closeQuestion, startTimer, stopTimer }), // two values and six functions
    [parking, question, park, endParking, askAfterLeaving, closeQuestion, startTimer, stopTimer], // the list of values that lead to a new object
  ); // end of useMemo: ) ends useMemo(, the semicolon ends the command
  return <ParkingContext.Provider value={value}>{children}</ParkingContext.Provider>; // everything inside can read it. value = what every component inside can read with useContext. { } inside the tags = here JavaScript begins, and its result is shown
} // end of ParkingProvider: } ends the function ParkingProvider

/**
 * Hook: const { parking, park, ... } = useParking();
 * @returns {object} the context value
 * Used by: client/src/components/ParkButton.jsx, client/src/components/ParkingBanner.jsx,
 *    client/src/components/ParkingDialog.jsx, client/src/components/TimerControls.jsx,
 *    client/src/components/ZoneDetails.jsx, client/src/hooks/useZoneActions.js
 */
export function useParking() { // components write: const { parking } = useParking(). export = other files may import it
  const context = useContext(ParkingContext); // reads the value of the provider in main.jsx
  if (!context) throw new Error('useParking must be used inside <ParkingProvider>'); // only possible if the provider is missing: a mistake of the programmer. throw = stop here and report an error. new = make a new object of this kind
  return context; // the object from "const value" above
} // end of useParking: } ends the function useParking

/**
 * Hook: milliseconds left on the timer, updated every second. Only the
 * component that uses it re-renders every second.
 * @param {object|null} parking the parking spot
 * @returns {number|null} milliseconds left (negative after the end), or null without a timer
 * Used by: client/src/components/ParkingBanner.jsx, client/src/components/TimerControls.jsx
 */
export function useCountdown(parking) { // used by ParkingBanner.jsx and TimerControls.jsx
  const endsAt = parking?.endsAt ?? null; // ?. and ?? together: null if there is no parking or no timer
  const [now, setNow] = useState(() => Date.now()); // this component has its own clock. useState keeps a value between two drawings: [the value, the function that changes it]; changing it draws the component again. Date.now() = now, in milliseconds
  useEffect(() => { // the clock runs only while it is needed. useEffect runs this function after drawing; the list at its end says when to run it again
    if (endsAt === null) return undefined; // undefined = nothing to clean up. === = is exactly the same
    setNow(Date.now()); // otherwise the first second would show an old value
    const id = setInterval(() => setNow(Date.now()), 1000); // storing a new time draws the component again: that is the ticking. setInterval = do it again and again
    return () => clearInterval(id); // stops the clock. clearInterval stops the repeating
  }, [endsAt]); // a new timer needs a new clock
  return endsAt === null ? null : endsAt - now; // minus gives the milliseconds that are left; negative after the end
} // end of useCountdown: } ends the function useCountdown
