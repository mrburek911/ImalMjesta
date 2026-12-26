/**
 * ConnectionContext.jsx - 2.4: can the app reach the server right now?
 *
 * The browser's own "online" value only says that there is SOME network, so
 * the real answer comes from our requests (services/api.js reports every
 * success and every network failure). While there is no connection, the app
 * tries again every 10 seconds, and at once when the browser says the
 * network is back. Every component can ask with useOnline().
 */
import { createContext, useContext, useEffect, useRef, useState } from 'react'; // React building blocks
import { connection } from '../services/api.js'; // success / failure of our requests

const RETRY_MS = 10_000; // while offline: try again every 10 seconds
const ConnectionContext = createContext(null); // the context object

/**
 * Provides the connection state to every component inside it.
 * @param {{children: React.ReactNode}} props the app
 */
export function ConnectionProvider({ children }) { // wraps the app (see main.jsx)
  const [online, setOnline] = useState(() => navigator.onLine !== false); // the browser's opinion is the first guess

  useEffect(() => connection.subscribe(setOnline), []); // every request tells us whether the server answered (the returned function unsubscribes)

  useEffect(() => { // listen to the browser's network events
    const onOffline = () => setOnline(false); // the network was switched off
    const onOnline = () => connection.check(); // the network is back: ask the server (the answer sets the state)
    window.addEventListener('offline', onOffline); // listen
    window.addEventListener('online', onOnline); // listen
    return () => { // clean up on unmount
      window.removeEventListener('offline', onOffline); // stop listening
      window.removeEventListener('online', onOnline); // stop listening
    }; // end of cleanup
  }, []); // set up once

  useEffect(() => { // while there is no connection, keep trying
    if (online) return undefined; // nothing to do
    const timer = setInterval(() => connection.check(), RETRY_MS); // ask the server regularly
    return () => clearInterval(timer); // stop when the connection is back
  }, [online]); // when the state changes

  return <ConnectionContext.Provider value={online}>{children}</ConnectionContext.Provider>; // make it available
} // end of ConnectionProvider

/**
 * Hook: is the server reachable?
 * @returns {boolean} true when it is
 */
export function useOnline() { // used by the banner, badges and report buttons
  const online = useContext(ConnectionContext); // read the context
  if (online === null) throw new Error('useOnline must be used inside <ConnectionProvider>'); // programming mistake
  return online; // true or false
} // end of useOnline

/**
 * Hook: call `callback` each time the connection comes back.
 * @param {Function} callback what to do, e.g. load the data again
 */
export function useOnReconnect(callback) { // used by pages with live data
  const online = useOnline(); // the state now
  const wasOnline = useRef(online); // the state before
  const saved = useRef(callback); // the latest callback
  useEffect(() => { // keep the newest callback
    saved.current = callback; // store it
  }); // no dependency list: runs after every render
  useEffect(() => { // when the state changes
    if (online && !wasOnline.current) saved.current(); // offline -> online: run it
    wasOnline.current = online; // remember for the next change
  }, [online]); // when the state changes
} // end of useOnReconnect
