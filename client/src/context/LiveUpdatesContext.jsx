/**
 * LiveUpdatesContext.jsx - 2.1 instant updates in the browser.
 *
 * Opens ONE connection per tab to GET /api/live (Server-Sent Events) with
 * the browser's built-in EventSource. When the server announces "zones" or
 * "alerts", every component that subscribed with useLiveEvent() reloads its
 * data at once. If the connection is down, the pages still refresh every 30
 * seconds, so nothing breaks; EventSource reconnects by itself.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'; // React building blocks

const LIVE_URL = '/api/live'; // the server's event stream
const EVENT_TYPES = ['zones', 'alerts']; // the events the server sends

const LiveUpdatesContext = createContext(null); // the context object

/**
 * Provides the live connection to every component inside it.
 * @param {{children: React.ReactNode}} props the app
 */
export function LiveUpdatesProvider({ children }) { // wraps the app (see main.jsx)
  const [connected, setConnected] = useState(false); // is the stream open right now?
  const listeners = useRef(new Map()); // event type -> set of callback functions

  useEffect(() => { // open the connection once
    if (typeof EventSource === 'undefined') return undefined; // very old browsers: rely on the 30-second refresh
    const source = new EventSource(LIVE_URL); // open the stream (cookies are sent automatically on the same origin)
    source.addEventListener('hello', () => setConnected(true)); // the server greeted us: connected
    source.onerror = () => setConnected(false); // connection lost (the browser retries by itself)
    for (const type of EVENT_TYPES) { // listen for each event type
      source.addEventListener(type, (event) => { // an announcement arrived
        let data = {}; // the event's details
        try { // the data should be JSON
          data = JSON.parse(event.data); // e.g. { zoneId: 3 }
        } catch { // not JSON: ignore the details
          /* keep the empty object */
        } // end of try/catch
        listeners.current.get(type)?.forEach((callback) => callback(data)); // call every subscriber of this type
      }); // end of addEventListener
    } // end of the loop
    return () => source.close(); // close the stream when the app is closed
  }, []); // only once

  /**
   * Register a callback for one event type.
   * @param {string} type 'zones' or 'alerts'
   * @param {Function} callback called with the event data
   * @returns {Function} call it to unsubscribe
   */
  const subscribe = useCallback((type, callback) => { // stable function
    if (!listeners.current.has(type)) listeners.current.set(type, new Set()); // first subscriber of this type
    listeners.current.get(type).add(callback); // add the callback
    return () => listeners.current.get(type)?.delete(callback); // the unsubscribe function
  }, []); // never changes

  const value = useMemo(() => ({ connected, subscribe }), [connected, subscribe]); // the object components receive
  return <LiveUpdatesContext.Provider value={value}>{children}</LiveUpdatesContext.Provider>; // make it available
} // end of LiveUpdatesProvider

/**
 * Hook: is the live connection open?
 * @returns {boolean} true when connected
 */
export function useLiveConnected() { // used for the "Live updates on" indicator
  const context = useContext(LiveUpdatesContext); // read the context
  if (!context) throw new Error('useLiveConnected must be used inside <LiveUpdatesProvider>'); // programming mistake
  return context.connected; // true or false
} // end of useLiveConnected

/**
 * Hook: call `handler` whenever the server announces `type`. The latest
 * handler is always used, so it may change on every render.
 * @param {'zones'|'alerts'} type event type
 * @param {Function} handler what to do
 */
export function useLiveEvent(type, handler) { // used by pages that show live data
  const context = useContext(LiveUpdatesContext); // read the context
  if (!context) throw new Error('useLiveEvent must be used inside <LiveUpdatesProvider>'); // programming mistake
  const saved = useRef(handler); // the latest handler
  useEffect(() => { // keep it up to date after every render
    saved.current = handler; // store the newest version
  }); // no dependency list: runs after every render
  const { subscribe } = context; // the subscribe function
  useEffect(() => subscribe(type, (data) => saved.current(data)), [subscribe, type]); // subscribe once; the returned function unsubscribes
} // end of useLiveEvent
