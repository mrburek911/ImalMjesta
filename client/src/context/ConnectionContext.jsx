/**
 * ConnectionContext.jsx - 2.4: can the app reach the server right now?
 *
 * The browser's own "online" value only says that there is SOME network, so
 * the real answer comes from our requests (services/api.js reports every
 * success and every network failure). While there is no connection, the app
 * tries again every 10 seconds, and at once when the browser says the
 * network is back. Every component can ask with useOnline().
 *
 * Uses: client/src/services/api.js
 * Used by: client/src/components/OfflineBanner.jsx, client/src/components/ParkingDialog.jsx,
 *    client/src/components/QuickReport.jsx, client/src/components/StatusBadge.jsx,
 *    client/src/components/ZoneDetails.jsx, client/src/components/ZoneLayer.jsx,
 *    client/src/context/AuthContext.jsx, client/src/hooks/useZoneActions.js, client/src/main.jsx,
 *    client/src/pages/MapPage.jsx, client/src/pages/ReportPage.jsx, client/src/pages/StatsPage.jsx,
 *    client/src/pages/ZonePage.jsx
 */
import { createContext, useContext, useEffect, useRef, useState } from 'react'; // React building blocks. import { a } from file = take the part with the name a out of that file
import { connection } from '../services/api.js'; // success / failure of our requests

const RETRY_MS = 10_000; // 10_000 milliseconds = 10 seconds; the _ is only for reading. const = a name whose value is set once
const ConnectionContext = createContext(null); // the channel for "is the server reachable?"

/**
 * Provides the connection state to every component inside it.
 * @param {{children: React.ReactNode}} props the app
 * Used by: client/src/main.jsx
 */
export function ConnectionProvider({ children }) { // stands far outside in main.jsx, because many others need it. export = other files may import it. ({ a, b }) = the function gets one object and takes these parts out of it
  const [online, setOnline] = useState(() => navigator.onLine !== false); // navigator.onLine is the browser's guess: false means surely offline, true only "there is some network". useState keeps a value between two drawings: [the value, the function that changes it]; changing it draws the component again

  useEffect(() => connection.subscribe(setOnline), []); // services/api.js calls setOnline(true/false) after every request. useEffect runs this function after drawing; the list at its end says when to run it again. (x) => y = a short function: it gets x and gives back y

  useEffect(() => { // the browser tells us when the network goes or comes
    const onOffline = () => setOnline(false); // no network: we know it at once, without a request
    const onOnline = () => connection.check(); // network is back, but is our server there too? Only a request can tell
    window.addEventListener('offline', onOffline); // listen to "network gone". addEventListener = call this function whenever the event happens
    window.addEventListener('online', onOnline); // listen to "network back"
    return () => { // React calls this function if the provider disappears. return = the result of the function
      window.removeEventListener('offline', onOffline); // stop listening. removeEventListener = stop calling the function
      window.removeEventListener('online', onOnline); // stop listening
    }; // end of cleanup: } ends the function, the semicolon ends the command
  }, []); // [] = only once

  useEffect(() => { // the third way to notice that the connection is back
    if (online) return undefined; // undefined = there is nothing to clean up. if (condition) = do it only when the condition is true
    const timer = setInterval(() => connection.check(), RETRY_MS); // one small request every 10 seconds. setInterval = do it again and again
    return () => clearInterval(timer); // the timer ends as soon as "online" changes. clearInterval stops the repeating
  }, [online]); // runs again whenever online changes

  return <ConnectionContext.Provider value={online}>{children}</ConnectionContext.Provider>; // the value is simply true or false. { } inside the tags = here JavaScript begins, and its result is shown
} // end of ConnectionProvider: } ends the function ConnectionProvider

/**
 * Hook: is the server reachable?
 * @returns {boolean} true when it is
 * Used by: client/src/components/OfflineBanner.jsx, client/src/components/ParkingDialog.jsx,
 *    client/src/components/QuickReport.jsx, client/src/components/StatusBadge.jsx,
 *    client/src/components/ZoneDetails.jsx, client/src/components/ZoneLayer.jsx,
 *    client/src/hooks/useZoneActions.js, client/src/pages/MapPage.jsx,
 *    client/src/pages/ReportPage.jsx, client/src/pages/ZonePage.jsx
 */
export function useOnline() { // used by StatusBadge.jsx, OfflineBanner.jsx, the report buttons and the pages
  const online = useContext(ConnectionContext); // reads the value of the provider in main.jsx
  if (online === null) throw new Error('useOnline must be used inside <ConnectionProvider>'); // null means that the provider is missing: a mistake of the programmer. throw = stop here and report an error. new = make a new object of this kind
  return online; // the component writes: const online = useOnline();
} // end of useOnline: } ends the function useOnline

/**
 * Hook: call `callback` each time the connection comes back.
 * @param {Function} callback what to do, e.g. load the data again
 * Used by: client/src/context/AuthContext.jsx, client/src/pages/MapPage.jsx,
 *    client/src/pages/ReportPage.jsx, client/src/pages/StatsPage.jsx, client/src/pages/ZonePage.jsx
 */
export function useOnReconnect(callback) { // used by MapPage, ZonePage, ReportPage, StatsPage and AuthContext to load fresh data
  const online = useOnline(); // true or false
  const wasOnline = useRef(online); // useRef = a box that remembers something between two drawings without causing a new one
  const saved = useRef(callback); // the newest function always lies in this box
  useEffect(() => { // no list behind this effect, so it runs after every drawing
    saved.current = callback; // the box always contains the function with the newest values
  }); // no dependency list: runs after every render: } ends the function, ) ends useEffect(, the semicolon ends the command
  useEffect(() => { // compares "now" with "before"
    if (online && !wasOnline.current) saved.current(); // only the change from no to yes counts, not the first start. && = and. ! = not
    wasOnline.current = online; // "now" becomes the "before" of the next time
  }, [online]); // runs only when online changes
} // end of useOnReconnect: } ends the function useOnReconnect
