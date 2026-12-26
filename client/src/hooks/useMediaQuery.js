/**
 * useMediaQuery.js - 2.4: does a CSS media query match right now?
 * Usage: const isPhone = useMediaQuery(PHONE_QUERY);
 */
import { useEffect, useState } from 'react'; // React hooks

export const PHONE_QUERY = '(max-width: 899px)'; // phones and small tablets: the same limit as in the CSS files

/**
 * @param {string} query a media query, e.g. "(max-width: 899px)"
 * @returns {boolean} true while it matches (updates by itself, e.g. after turning the phone)
 */
export default function useMediaQuery(query) { // used by the map page and the layout
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches); // the answer at the start
  useEffect(() => { // follow changes
    const list = window.matchMedia(query); // the browser's query object
    const onChange = () => setMatches(list.matches); // store the new answer
    onChange(); // it may have changed since the first render
    list.addEventListener('change', onChange); // listen
    return () => list.removeEventListener('change', onChange); // stop listening on unmount
  }, [query]); // when the query changes (never in practice)
  return matches; // true or false
} // end of useMediaQuery
