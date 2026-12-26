/**
 * FavoritesContext.jsx - 2.1 favourite zones, without an account.
 * The ids are saved in this browser only (localStorage "imalmjesta.favorites").
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'; // React building blocks
import { readJson, writeJson } from '../utils/storage.js'; // safe localStorage access

const STORAGE_KEY = 'imalmjesta.favorites'; // where the ids are saved
const MAX_FAVORITES = 100; // more than enough; protects storage from damaged data

/**
 * Read the saved ids and keep only valid ones.
 * @returns {number[]} zone ids
 */
function loadFavorites() { // runs at start-up
  const saved = readJson(STORAGE_KEY, []); // the saved array, or empty
  if (!Array.isArray(saved)) return []; // damaged data: start fresh
  return [...new Set(saved.filter((id) => Number.isInteger(id) && id > 0))].slice(0, MAX_FAVORITES); // positive whole numbers, no duplicates
} // end of loadFavorites

const FavoritesContext = createContext(null); // the context object

/**
 * Provides the favourites to every component inside it.
 * @param {{children: React.ReactNode}} props the app
 */
export function FavoritesProvider({ children }) { // wraps the whole app (see main.jsx)
  const [ids, setIds] = useState(loadFavorites); // the favourite zone ids

  useEffect(() => { // save whenever the list changes
    writeJson(STORAGE_KEY, ids); // store the array
  }, [ids]); // runs after every change

  useEffect(() => { // keep several open tabs in sync
    const onStorage = (event) => { // another tab changed localStorage
      if (event.key === STORAGE_KEY) setIds(loadFavorites()); // reload our list
    }; // end of onStorage
    window.addEventListener('storage', onStorage); // listen
    return () => window.removeEventListener('storage', onStorage); // stop listening on unmount
  }, []); // set up once

  const isFavorite = useCallback((zoneId) => ids.includes(zoneId), [ids]); // is this zone a favourite?
  const toggleFavorite = useCallback((zoneId) => { // add or remove a zone
    setIds((list) => (list.includes(zoneId) ? list.filter((id) => id !== zoneId) : [...list, zoneId].slice(0, MAX_FAVORITES))); // remove if present, else add
  }, []); // never changes

  const value = useMemo(() => ({ ids, isFavorite, toggleFavorite }), [ids, isFavorite, toggleFavorite]); // the object components receive
  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>; // make it available
} // end of FavoritesProvider

/**
 * Hook: const { ids, isFavorite, toggleFavorite } = useFavorites();
 * @returns {object} the context value
 */
export function useFavorites() { // used by the map, lists and the star button
  const context = useContext(FavoritesContext); // read the context
  if (!context) throw new Error('useFavorites must be used inside <FavoritesProvider>'); // programming mistake
  return context; // the value
} // end of useFavorites
