/**
 * useMediaQuery.js - 2.4: does a CSS media query match right now?
 * Usage: const isPhone = useMediaQuery(PHONE_QUERY);
 *
 * Uses: no other file of the project
 * Used by: client/src/pages/MapPage.jsx
 */
import { useEffect, useState } from 'react'; // React hooks. useEffect = does something after drawing, useState = keeps a value between two drawings. import { a } from file = take the part with the name a out of that file

export const PHONE_QUERY = '(max-width: 899px)'; // 899 pixels or narrower; base.css and components.css use the same number, so JavaScript and CSS always agree. export = other files may import it. const = a name whose value is set once. Used by MapPage.jsx

/**
 * @param {string} query a media query, e.g. "(max-width: 899px)"
 * @returns {boolean} true while it matches (updates by itself, e.g. after turning the phone)
 * Used by: client/src/pages/MapPage.jsx
 */
export default function useMediaQuery(query) { // used by MapPage.jsx to put the map first on phones. export default = the main thing of this file; it is imported without { }
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches); // the function inside useState runs only once, at the start; matches is true or false. [a, b] = takes the first and the second element out of a list. (x) => y = a short function: it gets x and gives back y
  useEffect(() => { // useEffect runs after the page was drawn; good for everything that listens to the outside
    const list = window.matchMedia(query); // the browser's object that knows the answer and tells us about changes
    const onChange = () => setMatches(list.matches); // storing a new value makes React draw the component again
    onChange(); // ask once more, in case it changed in between
    list.addEventListener('change', onChange); // 'change' comes for example when a phone is turned. addEventListener = call this function whenever the event happens
    return () => list.removeEventListener('change', onChange); // the returned function cleans up when the component disappears; otherwise old listeners would pile up. removeEventListener = stop calling the function. return = the result of the function
  }, [query]); // the list of values that make the effect run again
  return matches; // the component uses it like a normal value
} // end of useMediaQuery: } ends the function useMediaQuery
