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
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'; // React building blocks
import { zones as zonesApi } from '../services/api.js'; // the zones API
import { readJson, writeJson } from '../utils/storage.js'; // safe localStorage access
import { useI18n } from '../i18n/I18nContext.jsx'; // translations
import { useToast } from './ToastContext.jsx'; // on-page messages
import { useLiveEvent } from './LiveUpdatesContext.jsx'; // live updates

const STORAGE_KEY = 'imalmjesta.watches'; // where the watched zone ids are saved
export const MAX_WATCHES = 10; // more would only make noise
const CHECK_INTERVAL_MS = 30_000; // fallback check every 30 seconds
const LIVE_DEBOUNCE_MS = 400; // several live events in a row cause only one check

/**
 * Read the saved ids and keep only valid ones.
 * @returns {number[]} zone ids
 */
function loadWatches() { // runs at start-up and when another tab changes the list
  const saved = readJson(STORAGE_KEY, []); // the saved array, or empty
  if (!Array.isArray(saved)) return []; // damaged data: start fresh
  return [...new Set(saved.filter((id) => Number.isInteger(id) && id > 0))].slice(0, MAX_WATCHES); // positive whole numbers, no duplicates
} // end of loadWatches

/**
 * Can this browser show system notifications at all?
 * @returns {boolean} true when the Notification API exists
 */
export function notificationsSupported() { // also used by the watch button
  return typeof window !== 'undefined' && 'Notification' in window; // old browsers and some phones do not have it
} // end of notificationsSupported

const WatchContext = createContext(null); // the context object

/**
 * Provides the watches to every component inside it.
 * @param {{children: React.ReactNode}} props the app
 */
export function WatchProvider({ children }) { // wraps the app (see main.jsx)
  const { t } = useI18n(); // translate function
  const showToast = useToast(); // show messages
  const [ids, setIds] = useState(loadWatches); // the watched zone ids
  const idsRef = useRef(ids); // the latest ids, for the asynchronous check
  const checking = useRef(false); // a check is running (no overlapping requests)
  const liveTimer = useRef(null); // debounce timer for live events

  useEffect(() => { // whenever the list changes ...
    idsRef.current = ids; // ... remember it for the check ...
    writeJson(STORAGE_KEY, ids); // ... and save it
  }, [ids]); // runs after every change

  useEffect(() => { // keep several open tabs in sync
    const onStorage = (event) => { // another tab changed localStorage
      if (event.key === STORAGE_KEY) setIds(loadWatches()); // reload our list
    }; // end of onStorage
    window.addEventListener('storage', onStorage); // listen
    return () => window.removeEventListener('storage', onStorage); // stop listening on unmount
  }, []); // set up once

  /**
   * Tell the user that a zone is free: a toast, plus a system notification
   * when the tab is in the background.
   * @param {object} zone the zone that became free
   */
  const announce = useCallback((zone) => { // used by check()
    const text = t('watch.nowFree', { name: zone.name }); // "IUS Parking A is now reported free."
    showToast(text, 'success'); // on the page (also read by screen readers)
    if (document.hidden && notificationsSupported() && Notification.permission === 'granted') { // background tab + allowed
      try { // some browsers only allow notifications from a service worker
        new Notification(t('app.name'), { body: text, tag: `imalmjesta-free-${zone.id}` }); // the system notification (tag: no duplicates)
      } catch { // not allowed here: the toast is enough
        /* nothing else to do */
      } // end of try/catch
    } // end of the notification check
  }, [t, showToast]); // rebuilt when the language changes

  /** Load the zones and fire the watches whose zone is now free. */
  const check = useCallback(async () => { // used by the timer and live events
    if (idsRef.current.length === 0 || checking.current) return; // nothing to watch, or already checking
    checking.current = true; // block overlapping checks
    try { // the request may fail
      const { zones } = await zonesApi.list(); // every zone with its status now
      const watched = idsRef.current; // the list at this moment
      const free = zones.filter((z) => watched.includes(z.id) && z.status === 'free'); // watched zones that are free
      const existing = new Set(zones.map((z) => z.id)); // ids that still exist
      free.forEach(announce); // tell the user about each one
      const freeIds = new Set(free.map((z) => z.id)); // their ids
      setIds((list) => list.filter((id) => !freeIds.has(id) && existing.has(id))); // one-shot: remove fired watches (and deleted zones)
    } catch { // offline etc.: try again at the next check
      /* nothing else to do */
    } finally { // in both cases
      checking.current = false; // allow the next check
    } // end of try/catch/finally
  }, [announce]); // rebuilt when announce changes

  useEffect(() => { // check regularly, but only while something is watched
    if (ids.length === 0) return undefined; // nothing to do
    const timer = setInterval(check, CHECK_INTERVAL_MS); // every 30 seconds (also in background tabs: that is the point)
    return () => clearInterval(timer); // stop when the list becomes empty or on unmount
  }, [ids.length, check]); // restart when these change

  useLiveEvent('zones', () => { // the server says zones changed
    if (idsRef.current.length === 0) return; // nothing watched: ignore
    clearTimeout(liveTimer.current); // cancel a pending check
    liveTimer.current = setTimeout(check, LIVE_DEBOUNCE_MS); // check a moment later (once for a burst)
  }); // end of useLiveEvent
  useEffect(() => () => clearTimeout(liveTimer.current), []); // cancel a pending check on unmount

  /**
   * Start watching a zone. Called from a click, so the browser allows the
   * notification permission prompt.
   * @param {object} zone the zone
   * @returns {'added'|'alreadyFree'|'full'} what happened
   */
  const watch = useCallback((zone) => { // used by WatchButton
    if (zone.status === 'free') return 'alreadyFree'; // nothing to wait for
    if (idsRef.current.length >= MAX_WATCHES) return 'full'; // the limit is reached
    setIds((list) => (list.includes(zone.id) ? list : [...list, zone.id])); // add it (once)
    if (notificationsSupported() && Notification.permission === 'default') { // not asked yet
      Notification.requestPermission().catch(() => {}); // ask (a refusal is fine: the toast still works)
    } // end of the permission check
    return 'added'; // done
  }, []); // never changes

  const unwatch = useCallback((zoneId) => { // stop watching a zone
    setIds((list) => list.filter((id) => id !== zoneId)); // remove it
  }, []); // never changes

  const isWatching = useCallback((zoneId) => ids.includes(zoneId), [ids]); // is this zone watched?

  const value = useMemo( // the object components receive
    () => ({ ids, isWatching, watch, unwatch }), // the list and the actions
    [ids, isWatching, watch, unwatch], // rebuild only when something changed
  ); // end of useMemo
  return <WatchContext.Provider value={value}>{children}</WatchContext.Provider>; // make it available
} // end of WatchProvider

/**
 * Hook: const { ids, isWatching, watch, unwatch } = useWatches();
 * @returns {object} the context value
 */
export function useWatches() { // used by the watch button
  const context = useContext(WatchContext); // read the context
  if (!context) throw new Error('useWatches must be used inside <WatchProvider>'); // programming mistake
  return context; // the value
} // end of useWatches
