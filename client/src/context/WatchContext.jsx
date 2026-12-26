/**
 * WatchContext.jsx - 2.2 "Notify me when free".
 *
 * The user can watch up to 10 zones. While ImalMjesta is open in a tab, the
 * app checks the watched zones whenever the server announces a change (live
 * updates) and every 30 seconds. As soon as a watched zone is reported free:
 *   - a toast appears on the page, and
 *   - if the tab is in the background and the user allowed it, the browser
 *     shows a system notification.
 * Each watch fires once and is then removed. There is no push server, so
 * nothing happens while no ImalMjesta tab is open. The watched zone ids are
 * saved in this browser only (localStorage "imalmjesta.watches").
 *
 * Uses: client/src/context/LiveUpdatesContext.jsx, client/src/context/ToastContext.jsx,
 *    client/src/i18n/I18nContext.jsx, client/src/services/api.js, client/src/utils/storage.js
 * Used by: client/src/components/WatchButton.jsx, client/src/main.jsx
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'; // React building blocks. import { a } from file = take the part with the name a out of that file
import { zones as zonesApi } from '../services/api.js'; // the zones API. "a as b" = use it here under the name b
import { readJson, writeJson } from '../utils/storage.js'; // safe localStorage access
import { useI18n } from '../i18n/I18nContext.jsx'; // translations
import { useToast } from './ToastContext.jsx'; // on-page messages
import { useLiveEvent } from './LiveUpdatesContext.jsx'; // live updates

const STORAGE_KEY = 'imalmjesta.watches'; // the name in the browser's storage. const = a name whose value is set once
export const MAX_WATCHES = 10; // WatchButton.jsx shows this number when the limit is reached. export = other files may import it. Used by WatchButton.jsx
const CHECK_INTERVAL_MS = 30_000; // 30_000 milliseconds; needed if the live connection is down
const LIVE_DEBOUNCE_MS = 400; // a "debounce": wait a short moment, so ten quick messages lead to one request and not ten

/**
 * Read the saved ids and keep only valid ones.
 * @returns {number[]} zone ids
 */
function loadWatches() { // a normal function
  const saved = readJson(STORAGE_KEY, []); // [] = an empty list if nothing was saved
  if (!Array.isArray(saved)) return []; // nonsense in the storage: begin with an empty list. Array.isArray = is it a list?. ! = not
  return [...new Set(saved.filter((id) => Number.isInteger(id) && id > 0))].slice(0, MAX_WATCHES); // filter keeps whole numbers above 0, Set removes doubles, slice cuts after 10. Number.isInteger = is it a whole number?. ... = copy all parts into here
} // end of loadWatches: } ends the function loadWatches

/**
 * Can this browser show system notifications at all?
 * @returns {boolean} true when the Notification API exists
 * Used by: client/src/components/WatchButton.jsx
 */
export function notificationsSupported() { // "export", because WatchButton.jsx asks too
  return typeof window !== 'undefined' && 'Notification' in window; // 'x' in window = does the browser have this part? iPhones only have it in installed apps. && = and. typeof = which kind of value is it?
} // end of notificationsSupported: } ends the function notificationsSupported

const WatchContext = createContext(null); // the channel for the watched zones

/**
 * Provides the watches to every component inside it.
 * @param {{children: React.ReactNode}} props the app
 * Used by: client/src/main.jsx
 */
export function WatchProvider({ children }) { // needs translations, messages and the live connection, so it stands inside those three. ({ a, b }) = the function gets one object and takes these parts out of it
  const { t } = useI18n(); // for the texts. const { a, b } = x takes the parts a and b out of the object x
  const showToast = useToast(); // shows a small message
  const [ids, setIds] = useState(loadWatches); // a list of numbers. useState keeps a value between two drawings: [the value, the function that changes it]; changing it draws the component again. [a, b] = takes the first and the second element out of a list
  const idsRef = useRef(ids); // a box, so that check() always sees the newest list. useRef = a box whose content (.current) stays the same between two drawings
  const checking = useRef(false); // a box with true/false: only one check at a time
  const liveTimer = useRef(null); // a box for the waiting timer

  useEffect(() => { // an effect that keeps two copies up to date. useEffect runs this function after drawing; the list at its end says when to run it again. (x) => y = a short function: it gets x and gives back y
    idsRef.current = ids; // the box contains the newest list
    writeJson(STORAGE_KEY, ids); // the browser remembers it
  }, [ids]); // after every change

  useEffect(() => { // useful if the app is open in two tabs
    const onStorage = (event) => { // the browser sends this event only to the OTHER tabs
      if (event.key === STORAGE_KEY) setIds(loadWatches()); // only if it is about our name. === = is exactly the same. if (condition) = do it only when the condition is true
    }; // end of onStorage: } ends the function, the semicolon ends the command
    window.addEventListener('storage', onStorage); // start listening. addEventListener = call this function whenever the event happens
    return () => window.removeEventListener('storage', onStorage); // stop listening. removeEventListener = stop calling the function. return = the result of the function
  }, []); // [] = only once

  /**
   * Tell the user that a zone is free: a toast, plus a system notification
   * when the tab is in the background.
   * @param {object} zone the zone that became free
   */
  const announce = useCallback((zone) => { // one zone has become free. useCallback keeps the same function until something in the list at its end changes
    const text = t('watch.nowFree', { name: zone.name }); // {name} in the text is replaced by the name of the zone. t('name') takes the text from en.js or bs.js
    showToast(text, 'success'); // the green message
    if (document.hidden && notificationsSupported() && Notification.permission === 'granted') { // three conditions, all must be true: tab not visible, browser can do it, user allowed it
      try { // it can still fail. try = if something goes wrong in here, catch takes over
        new Notification(t('app.name'), { body: text, tag: `imalmjesta-free-${zone.id}` }); // body = the text; the tag contains the id, so each zone has at most one message. new = make a new object of this kind. `text ${value}` = a text with values put into it
      } catch { // the message on the page was already shown
        /* an empty block would look like a mistake, so this sentence stands here */
      } // end of try/catch: } ends the "catch" part
    } // end of the notification check: } ends the "if" part
  }, [t, showToast]); // built again when the language changes

  /** Load the zones and fire the watches whose zone is now free. */
  const check = useCallback(async () => { // loads all zones and compares them with the list
    if (idsRef.current.length === 0 || checking.current) return; // "return" leaves the function. || = or
    checking.current = true; // true = "I am working on it"
    try { // no connection, for example
      const { zones } = await zonesApi.list(); // GET /api/zones. await = wait for the answer before going on
      const watched = idsRef.current; // the list may have changed while we were waiting
      const free = zones.filter((z) => watched.includes(z.id) && z.status === 'free'); // both conditions: watched AND free. .filter() keeps only the elements for which the condition is true. .includes() = is it in there?
      const existing = new Set(zones.map((z) => z.id)); // to notice zones that the admin has deleted. new Set() = a list in which every value exists only once. .map() makes a new list by doing something with every element
      free.forEach(announce); // calls announce once for each zone. .forEach() does something with every element
      const freeIds = new Set(free.map((z) => z.id)); // a Set answers "is it in there?" very fast
      setIds((list) => list.filter((id) => !freeIds.has(id) && existing.has(id))); // the watch has done its job, so it ends; deleted zones go too. .has() = is it in the Set or Map?
    } catch { // no message: the next try comes in 30 seconds
      /* an empty block would look like a mistake, so this sentence stands here */
    } finally { // after success and after an error. finally = runs in both cases
      checking.current = false; // free for the next check
    } // end of try/catch/finally: } ends the "finally" part
  }, [announce]); // built again when announce changes

  useEffect(() => { // a timer that only runs while it is needed
    if (ids.length === 0) return undefined; // nothing watched, nothing to clean up
    const timer = setInterval(check, CHECK_INTERVAL_MS); // the first check comes after 30 seconds, because the page has just loaded the zones. setInterval = do it again and again
    return () => clearInterval(timer); // stop the timer. clearInterval stops the repeating
  }, [ids.length, check]); // runs again when one of these changes

  useLiveEvent('zones', () => { // LiveUpdatesContext.jsx calls this function when a zone has changed
    if (idsRef.current.length === 0) return; // saves an unnecessary request
    clearTimeout(liveTimer.current); // forget the check that was waiting ... clearTimeout = the waiting function does not run any more
    liveTimer.current = setTimeout(check, LIVE_DEBOUNCE_MS); // ... and wait again; only the last message of a burst leads to a check. setTimeout = do it once, later
  }); // end of useLiveEvent: } ends the function, ) ends useLiveEvent(, the semicolon ends the command
  useEffect(() => () => clearTimeout(liveTimer.current), []); // two arrows: the effect does nothing, but gives back a function that cleans up

  /**
   * Start watching a zone. Called from a click, so the browser allows the
   * notification permission prompt.
   * @param {object} zone the zone
   * @returns {'added'|'alreadyFree'|'full'} what happened
   */
  const watch = useCallback((zone) => { // WatchButton.jsx calls it and shows a matching message
    if (zone.status === 'free') return 'alreadyFree'; // the word tells the button which message to show
    if (idsRef.current.length >= MAX_WATCHES) return 'full'; // 10 are watched already. >= = bigger or equal
    setIds((list) => (list.includes(zone.id) ? list : [...list, zone.id])); // if it is already in the list, the same list is returned. a ? b : c = if a is true take b, otherwise c. ... = copy all parts into here
    if (notificationsSupported() && Notification.permission === 'default') { // the browser has not asked the user yet. && = and
      Notification.requestPermission().catch(() => {}); // the browser shows its own question. .catch() runs if something went wrong. (x) => y = a short function: it gets x and gives back y
    } // end of the permission check: } ends the "if" part
    return 'added'; // everything worked
  }, []); // [] = always the same function

  const unwatch = useCallback((zoneId) => { // WatchButton.jsx calls it
    setIds((list) => list.filter((id) => id !== zoneId)); // keeps all ids except this one. !== = is not the same
  }, []); // [] = always the same function

  const isWatching = useCallback((zoneId) => ids.includes(zoneId), [ids]); // answers true or false for one zone

  const value = useMemo( // useMemo keeps the same object as long as nothing has changed
    () => ({ ids, isWatching, watch, unwatch }), // the list and three functions
    [ids, isWatching, watch, unwatch], // the list of values that lead to a new object
  ); // end of useMemo: ) ends useMemo(, the semicolon ends the command
  return <WatchContext.Provider value={value}>{children}</WatchContext.Provider>; // everything inside can read it. value = what every component inside can read with useContext. { } inside the tags = here JavaScript begins, and its result is shown
} // end of WatchProvider: } ends the function WatchProvider

/**
 * Hook: const { ids, isWatching, watch, unwatch } = useWatches();
 * @returns {object} the context value
 * Used by: client/src/components/WatchButton.jsx
 */
export function useWatches() { // WatchButton.jsx writes: const { isWatching, watch, unwatch } = useWatches(). export = other files may import it
  const context = useContext(WatchContext); // reads the value of the provider in main.jsx
  if (!context) throw new Error('useWatches must be used inside <WatchProvider>'); // only possible if the provider is missing: a mistake of the programmer. throw = stop here and report an error. new = make a new object of this kind
  return context; // { ids, isWatching, watch, unwatch }
} // end of useWatches: } ends the function useWatches
