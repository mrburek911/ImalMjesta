/**
 * FavoritesContext.jsx - 2.1 favourite zones, without an account.
 * The ids are saved in this browser only (localStorage "imalmjesta.favorites").
 *
 * Uses: client/src/utils/storage.js
 * Used by: client/src/components/FavoriteButton.jsx, client/src/components/ZoneLayer.jsx,
 *    client/src/main.jsx, client/src/pages/MapPage.jsx
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'; // React building blocks. import { a } from file = take the part with the name a out of that file
import { readJson, writeJson } from '../utils/storage.js'; // safe localStorage access

const STORAGE_KEY = 'imalmjesta.favorites'; // the name in the browser's storage. const = a name whose value is set once
const MAX_FAVORITES = 100; // a limit, in case the saved data is damaged

/**
 * Read the saved ids and keep only valid ones.
 * @returns {number[]} zone ids
 */
function loadFavorites() { // a normal function, used at the start and when another tab changes something
  const saved = readJson(STORAGE_KEY, []); // [] = an empty list if nothing was saved
  if (!Array.isArray(saved)) return []; // somebody or something wrote nonsense there: begin with an empty list. Array.isArray = is it a list?. ! = not
  return [...new Set(saved.filter((id) => Number.isInteger(id) && id > 0))].slice(0, MAX_FAVORITES); // filter keeps only whole numbers above 0, Set removes doubles, [...] makes a list again, slice cuts after 100. Number.isInteger = is it a whole number?. ... = copy all parts into here
} // end of loadFavorites: } ends the function loadFavorites

const FavoritesContext = createContext(null); // the channel for the favourites

/**
 * Provides the favourites to every component inside it.
 * @param {{children: React.ReactNode}} props the app
 * Used by: client/src/main.jsx
 */
export function FavoritesProvider({ children }) { // no server and no account: everything stays in this browser. export = other files may import it. ({ a, b }) = the function gets one object and takes these parts out of it
  const [ids, setIds] = useState(loadFavorites); // a list of numbers, for example [3, 12]. useState keeps a value between two drawings: [the value, the function that changes it]; changing it draws the component again. [a, b] = takes the first and the second element out of a list

  useEffect(() => { // an effect that saves. useEffect runs this function after drawing; the list at its end says when to run it again. (x) => y = a short function: it gets x and gives back y
    writeJson(STORAGE_KEY, ids); // the list becomes text and is written into the storage
  }, [ids]); // after every change of the list

  useEffect(() => { // useful if the app is open in two tabs
    const onStorage = (event) => { // the browser sends this event only to the OTHER tabs
      if (event.key === STORAGE_KEY) setIds(loadFavorites()); // only if it is about our name. === = is exactly the same. if (condition) = do it only when the condition is true
    }; // end of onStorage: } ends the function, the semicolon ends the command
    window.addEventListener('storage', onStorage); // start listening. addEventListener = call this function whenever the event happens
    return () => window.removeEventListener('storage', onStorage); // stop listening when the provider disappears. removeEventListener = stop calling the function. return = the result of the function
  }, []); // [] = only once

  const isFavorite = useCallback((zoneId) => ids.includes(zoneId), [ids]); // answers true or false for one zone. useCallback keeps the same function until something in the list at its end changes. .includes() = is it in there?
  const toggleFavorite = useCallback((zoneId) => { // one function for both directions
    setIds((list) => (list.includes(zoneId) ? list.filter((id) => id !== zoneId) : [...list, zoneId].slice(0, MAX_FAVORITES))); // filter makes a list without the zone, [...list, zoneId] one with it at the end; React needs a new list, so we never change the old one. a ? b : c = if a is true take b, otherwise c. !== = is not the same
  }, []); // [] = always the same function

  const value = useMemo(() => ({ ids, isFavorite, toggleFavorite }), [ids, isFavorite, toggleFavorite]); // one object for everybody. useMemo calculates again only when something in the list at its end changes
  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>; // everything inside can read it. value = what every component inside can read with useContext. { } inside the tags = here JavaScript begins, and its result is shown
} // end of FavoritesProvider: } ends the function FavoritesProvider

/**
 * Hook: const { ids, isFavorite, toggleFavorite } = useFavorites();
 * @returns {object} the context value
 * Used by: client/src/components/FavoriteButton.jsx, client/src/components/ZoneLayer.jsx,
 *    client/src/pages/MapPage.jsx
 */
export function useFavorites() { // components write: const { isFavorite } = useFavorites();
  const context = useContext(FavoritesContext); // reads the value of the provider in main.jsx
  if (!context) throw new Error('useFavorites must be used inside <FavoritesProvider>'); // only possible if the provider is missing: a mistake of the programmer. throw = stop here and report an error. new = make a new object of this kind
  return context; // { ids, isFavorite, toggleFavorite }
} // end of useFavorites: } ends the function useFavorites
