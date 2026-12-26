/**
 * usePolling.js - call `callback` every `intervalMs` while the tab is
 * visible, and once right away when the tab becomes visible again (no
 * polling in background tabs). The latest callback is always used, so it may
 * change every render. In 2.1 this is the fallback for live updates.
 *
 * Uses: no other file of the project
 * Used by: client/src/components/AlertBanner.jsx, client/src/components/admin/AdminDashboard.jsx,
 *    client/src/pages/MapPage.jsx, client/src/pages/ZonePage.jsx
 */
import { useEffect, useRef } from 'react'; // React hooks. useEffect = does something after drawing, useRef = a box that keeps its content. import { a } from file = take the part with the name a out of that file

/**
 * @param {Function} callback what to run
 * @param {number} intervalMs how often, in milliseconds
 */
export default function usePolling(callback, intervalMs) { // callback = the function that loads data, intervalMs = the pause between two calls. export default = the main thing of this file; it is imported without { }
  const saved = useRef(callback); // useRef = a box whose content (.current) can change without drawing the component again. const = a name whose value is set once

  useEffect(() => { // every time the page has a newer version of its function ... useEffect runs this function after drawing; the list at its end says when to run it again. (x) => y = a short function: it gets x and gives back y
    saved.current = callback; // ... the box gets the newest one, so the timer never works with old filters
  }, [callback]); // only if the function really is another one

  useEffect(() => { // the timer itself is started only once
    const tick = () => { // a small function that the timer calls
      if (!document.hidden) saved.current(); // document.hidden = the tab is in the background; then nobody looks, and we save data and battery. ! = not. if (condition) = do it only when the condition is true
    }; // end of tick: } ends the function, the semicolon ends the command
    const id = setInterval(tick, intervalMs); // setInterval calls tick again and again; id is needed to stop it
    const onVisible = () => { // runs when the user switches tabs
      if (!document.hidden) saved.current(); // the data may be old after a long time in the background, so load at once
    }; // end of onVisible: } ends the function, the semicolon ends the command
    document.addEventListener('visibilitychange', onVisible); // listen for tab switches. addEventListener = call this function whenever the event happens
    return () => { // React calls this function when the page is left. return = the result of the function
      clearInterval(id); // stop the timer. clearInterval stops the repeating
      document.removeEventListener('visibilitychange', onVisible); // stop listening. removeEventListener = stop calling the function
    }; // end of cleanup: } ends the function, the semicolon ends the command
  }, [intervalMs]); // a new timer only if the pause changes
} // end of usePolling: } ends the function usePolling
