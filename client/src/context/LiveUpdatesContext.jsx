/**
 * LiveUpdatesContext.jsx - 2.1 instant updates in the browser.
 *
 * Opens ONE connection per tab to GET /api/live (Server-Sent Events) with
 * the browser's built-in EventSource. When the server announces "zones" or
 * "alerts", every component that subscribed with useLiveEvent() reloads its
 * data at once. If the connection is down, the pages still refresh every 30
 * seconds, so nothing breaks; EventSource reconnects by itself.
 *
 * Uses: no other file of the project
 * Used by: client/src/components/AlertBanner.jsx, client/src/components/admin/AdminDashboard.jsx,
 *    client/src/context/WatchContext.jsx, client/src/main.jsx, client/src/pages/MapPage.jsx,
 *    client/src/pages/ZonePage.jsx
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'; // React building blocks. import { a } from file = take the part with the name a out of that file

const LIVE_URL = '/api/live'; // the address of server/routes/live.js. const = a name whose value is set once
const EVENT_TYPES = ['zones', 'alerts']; // the same two names as in the broadcast() calls of the server

const LiveUpdatesContext = createContext(null); // the channel for the live connection

/**
 * Provides the live connection to every component inside it.
 * @param {{children: React.ReactNode}} props the app
 * Used by: client/src/main.jsx
 */
export function LiveUpdatesProvider({ children }) { // one connection for the whole app, no matter how many components listen. export = other files may import it. ({ a, b }) = the function gets one object and takes these parts out of it
  const [connected, setConnected] = useState(false); // only for the small text "Live updates on". useState keeps a value between two drawings: [the value, the function that changes it]; changing it draws the component again. [a, b] = takes the first and the second element out of a list
  const listeners = useRef(new Map()); // a Map: under 'zones' lies a Set of functions, under 'alerts' another one. useRef = a box whose content (.current) stays the same between two drawings. new Map() = a list of pairs: key and value

  useEffect(() => { // opened after the first drawing. useEffect runs this function after drawing; the list at its end says when to run it again. (x) => y = a short function: it gets x and gives back y
    if (typeof EventSource === 'undefined') return undefined; // typeof ... === 'undefined' = this browser does not know it; the pages load every 30 seconds anyway. return = the result of the function. if (condition) = do it only when the condition is true
    const source = new EventSource(LIVE_URL); // opens a GET request that is never finished; the server writes new messages into it
    source.addEventListener('hello', () => setConnected(true)); // 'hello' is the first message (server/utils/liveEvents.js). addEventListener = call this function whenever the event happens
    source.onerror = () => setConnected(false); // the browser tries again by itself
    for (const type of EVENT_TYPES) { // once for 'zones' and once for 'alerts'. for (... of list) = do this once for every element
      source.addEventListener(type, (event) => { // event contains the message
        let data = {}; // an empty object, if nothing usable arrives. let = a name whose value may change later
        try { // JSON.parse throws an error for text that is not JSON. try = if something goes wrong in here, catch takes over
          data = JSON.parse(event.data); // text becomes an object. JSON.parse makes an object out of text
        } catch { // not important: the message itself already says "load again"
          /* so the empty object from above is used */
        } // end of try/catch: } ends the "catch" part
        listeners.current.get(type)?.forEach((callback) => callback(data)); // everybody who has subscribed is called now. ?. = stop without an error if the part before it is missing. .forEach() does something with every element
      }); // end of addEventListener: } ends the function, ) ends source.addEventListener(, the semicolon ends the command
    } // end of the loop: } ends the loop
    return () => source.close(); // ends the connection if the app goes away
  }, []); // [] = only once

  /**
   * Register a callback for one event type.
   * @param {string} type 'zones' or 'alerts'
   * @param {Function} callback called with the event data
   * @returns {Function} call it to unsubscribe
   */
  const subscribe = useCallback((type, callback) => { // useLiveEvent() below uses it. useCallback keeps the same function until something in the list at its end changes
    if (!listeners.current.has(type)) listeners.current.set(type, new Set()); // the first subscriber makes the Set for this type. .has() = is it in the Set or Map?. new Set() = a list in which every value exists only once
    listeners.current.get(type).add(callback); // from now on this function is called for every message
    return () => listeners.current.get(type)?.delete(callback); // a function that takes it out again
  }, []); // [] = always the same function

  const value = useMemo(() => ({ connected, subscribe }), [connected, subscribe]); // one object for everybody. useMemo calculates again only when something in the list at its end changes
  return <LiveUpdatesContext.Provider value={value}>{children}</LiveUpdatesContext.Provider>; // everything inside can read it. value = what every component inside can read with useContext. { } inside the tags = here JavaScript begins, and its result is shown
} // end of LiveUpdatesProvider: } ends the function LiveUpdatesProvider

/**
 * Hook: is the live connection open?
 * @returns {boolean} true when connected
 * Used by: client/src/pages/MapPage.jsx
 */
export function useLiveConnected() { // used by MapPage.jsx
  const context = useContext(LiveUpdatesContext); // reads the value of the provider in main.jsx
  if (!context) throw new Error('useLiveConnected must be used inside <LiveUpdatesProvider>'); // only possible if the provider is missing: a mistake of the programmer. throw = stop here and report an error. new = make a new object of this kind
  return context.connected; // true or false
} // end of useLiveConnected: } ends the function useLiveConnected

/**
 * Hook: call `handler` whenever the server announces `type`. The latest
 * handler is always used, so it may change on every render.
 * @param {'zones'|'alerts'} type event type
 * @param {Function} handler what to do
 * Used by: client/src/components/AlertBanner.jsx, client/src/components/admin/AdminDashboard.jsx,
 *    client/src/context/WatchContext.jsx, client/src/pages/MapPage.jsx,
 *    client/src/pages/ZonePage.jsx
 */
export function useLiveEvent(type, handler) { // used by MapPage, ZonePage, AlertBanner, AdminDashboard and WatchContext
  const context = useContext(LiveUpdatesContext); // reads the value of the provider in main.jsx
  if (!context) throw new Error('useLiveEvent must be used inside <LiveUpdatesProvider>'); // only possible if the provider is missing: a mistake of the programmer. ! = not
  const saved = useRef(handler); // a box for the newest function
  useEffect(() => { // no list behind this effect, so it runs after every drawing
    saved.current = handler; // so an old function with old values is never called
  }); // no dependency list: runs after every render: } ends the function, ) ends useEffect(, the semicolon ends the command
  const { subscribe } = context; // only this one function is needed here. const { a, b } = x takes the parts a and b out of the object x
  useEffect(() => subscribe(type, (data) => saved.current(data)), [subscribe, type]); // subscribe gives back the function that ends it, and React calls that one when the component disappears
} // end of useLiveEvent: } ends the function useLiveEvent
