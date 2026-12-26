/**
 * storage.js - 2.1 safe access to the browser's localStorage.
 *
 * localStorage keeps small pieces of data in THIS browser only (no account
 * needed): the language, favourites, the parking timer, display settings
 * and dismissed alerts. It can be blocked (e.g. some private modes), so
 * every access is wrapped in try/catch and the app keeps working without it.
 */

/**
 * Read a JSON value.
 * @param {string} key storage key, e.g. 'imalmjesta.favorites'
 * @param {*} fallback returned when nothing (valid) is stored
 * @returns {*} the stored value or the fallback
 */
export function readJson(key, fallback) { // used by the contexts
  try { // storage or JSON.parse may fail
    const text = localStorage.getItem(key); // the stored text, or null
    return text === null ? fallback : JSON.parse(text); // nothing stored -> fallback, else parse
  } catch { // blocked storage or damaged text
    return fallback; // behave as if nothing was stored
  } // end of try/catch
} // end of readJson

/**
 * Save a JSON value (or remove it when the value is null).
 * @param {string} key storage key
 * @param {*} value anything JSON can store, or null to remove
 */
export function writeJson(key, value) { // used by the contexts
  try { // storage may be blocked or full
    if (value === null) localStorage.removeItem(key); // null means "forget it"
    else localStorage.setItem(key, JSON.stringify(value)); // store as text
  } catch { // ignore: the choice just will not be remembered
    /* nothing else to do */
  } // end of try/catch
} // end of writeJson

/**
 * Read a plain text value.
 * @param {string} key storage key
 * @returns {string|null} the text, or null
 */
export function readText(key) { // used for simple settings such as the language
  try { // storage may be blocked
    return localStorage.getItem(key); // the text or null
  } catch { // blocked
    return null; // behave as if nothing was stored
  } // end of try/catch
} // end of readText

/**
 * Save a plain text value.
 * @param {string} key storage key
 * @param {string} value the text
 */
export function writeText(key, value) { // used for simple settings
  try { // storage may be blocked
    localStorage.setItem(key, value); // store it
  } catch { // ignore
    /* nothing else to do */
  } // end of try/catch
} // end of writeText
