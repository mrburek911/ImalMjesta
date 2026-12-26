/**
 * usePolling.js - call `callback` every `intervalMs` while the tab is
 * visible, and once right away when the tab becomes visible again (no
 * polling in background tabs). The latest callback is always used, so it may
 * change every render. In 2.1 this is the fallback for live updates.
 */
import { useEffect, useRef } from 'react'; // React hooks

/**
 * @param {Function} callback what to run
 * @param {number} intervalMs how often, in milliseconds
 */
export default function usePolling(callback, intervalMs) { // used by pages with live data
  const saved = useRef(callback); // the latest callback

  useEffect(() => { // after every change of the callback ...
    saved.current = callback; // ... remember the newest version
  }, [callback]); // when it changes

  useEffect(() => { // start the timer
    const tick = () => { // runs every intervalMs
      if (!document.hidden) saved.current(); // only when the tab is visible
    }; // end of tick
    const id = setInterval(tick, intervalMs); // repeat
    const onVisible = () => { // the user came back to the tab
      if (!document.hidden) saved.current(); // refresh at once
    }; // end of onVisible
    document.addEventListener('visibilitychange', onVisible); // listen for tab switches
    return () => { // clean up on unmount
      clearInterval(id); // stop the timer
      document.removeEventListener('visibilitychange', onVisible); // stop listening
    }; // end of cleanup
  }, [intervalMs]); // restart only if the interval changes
} // end of usePolling
