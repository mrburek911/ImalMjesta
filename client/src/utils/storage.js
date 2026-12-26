/**
 * storage.js - 2.1 safe access to the browser's localStorage.
 *
 * localStorage keeps small pieces of data in THIS browser only (no account
 * needed): the language, favourites, the parking timer, display settings
 * and dismissed alerts. It can be blocked (e.g. some private modes), so
 * every access is wrapped in try/catch and the app keeps working without it.
 *
 * Uses: no other file of the project
 * Used by: client/src/components/AlertBanner.jsx, client/src/context/FavoritesContext.jsx,
 *    client/src/context/GuideContext.jsx, client/src/context/ParkingContext.jsx,
 *    client/src/context/SettingsContext.jsx, client/src/context/WatchContext.jsx,
 *    client/src/i18n/I18nContext.jsx
 */

/**
 * Read a JSON value.
 * @param {string} key storage key, e.g. 'imalmjesta.favorites'
 * @param {*} fallback returned when nothing (valid) is stored
 * @returns {*} the stored value or the fallback
 * Used by: client/src/components/AlertBanner.jsx, client/src/context/FavoritesContext.jsx,
 *    client/src/context/ParkingContext.jsx, client/src/context/SettingsContext.jsx,
 *    client/src/context/WatchContext.jsx
 */
export function readJson(key, fallback) { // used by the contexts for favourites, timer, watched zones and display settings, and by AlertBanner.jsx for closed announcements. export = other files may import it
  try { // reading can fail for two reasons: storage is blocked, or the text is damaged. try = if something goes wrong in here, catch takes over
    const text = localStorage.getItem(key); // localStorage stores only text, under a name ("key"); null if there is nothing. const = a name whose value is set once
    return text === null ? fallback : JSON.parse(text); // JSON.parse turns text back into a list or an object. a ? b : c = if a is true take b, otherwise c. JSON.parse makes an object out of text
  } catch { // "catch" without (err): we do not need to know the reason
    return fallback; // the app goes on as if nothing had ever been saved. return = the result of the function
  } // end of try/catch: } ends the "catch" part
} // end of readJson: } ends the function readJson

/**
 * Save a JSON value (or remove it when the value is null).
 * @param {string} key storage key
 * @param {*} value anything JSON can store, or null to remove
 * Used by: client/src/components/AlertBanner.jsx, client/src/context/FavoritesContext.jsx,
 *    client/src/context/ParkingContext.jsx, client/src/context/SettingsContext.jsx,
 *    client/src/context/WatchContext.jsx
 */
export function writeJson(key, value) { // value can be a list, an object or null
  try { // writing can fail too, for example in private windows
    if (value === null) localStorage.removeItem(key); // null is our sign for "delete it". === = is exactly the same. if (condition) = do it only when the condition is true
    else localStorage.setItem(key, JSON.stringify(value)); // JSON.stringify turns the value into text. JSON.stringify makes text out of an object
  } catch { // the app still works, it only forgets the choice after closing
    /* an empty block would look like a mistake, so this sentence stands here */
  } // end of try/catch: } ends the "catch" part
} // end of writeJson: } ends the function writeJson

/**
 * Read a plain text value.
 * @param {string} key storage key
 * @returns {string|null} the text, or null
 * Used by: client/src/context/GuideContext.jsx, client/src/i18n/I18nContext.jsx
 */
export function readText(key) { // for values that are already text, e.g. the language "bs"
  try { // the storage may be blocked
    return localStorage.getItem(key); // null if nothing was saved
  } catch { // blocked
    return null; // the caller then uses its own default
  } // end of try/catch: } ends the "catch" part
} // end of readText: } ends the function readText

/**
 * Save a plain text value.
 * @param {string} key storage key
 * @param {string} value the text
 * Used by: client/src/context/GuideContext.jsx, client/src/i18n/I18nContext.jsx
 */
export function writeText(key, value) { // the partner of readText
  try { // the storage may be blocked or full
    localStorage.setItem(key, value); // saved until the user clears the browser's data
  } catch { // no message to the user, because it is not important
    /* an empty block would look like a mistake, so this sentence stands here */
  } // end of try/catch: } ends the "catch" part
} // end of writeText: } ends the function writeText
