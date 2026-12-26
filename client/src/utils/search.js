/**
 * search.js - 2.2 zone search by name (pure functions, no React).
 *
 * The search ignores upper/lower case and Bosnian diacritics, so "cengic"
 * finds "Čengić Vila" and "dzamija" finds "Džamija". Every word typed must
 * appear somewhere in the name, in any order.
 *
 * Uses: no other file of the project
 * Used by: client/src/pages/MapPage.jsx, tests/unit/client-utils.test.js
 */

/**
 * Simplify text for comparison: lower case, without accents.
 * @param {string} text any text
 * @returns {string} e.g. "Čengić Vila" -> "cengic vila"
 * Used by: tests/unit/client-utils.test.js
 */
export function normalizeText(text) { // "Čengić" and "cengic" become the same text. export = other files may import it
  return String(text ?? '') // String() makes text of anything; ?? '' because null would become the word "null". return = the result of the function
    .toLowerCase() // capital letters to small ones. .toLowerCase() makes small letters
    .normalize('NFD') // NFD writes č as two signs: c and the little hook
    .replace(/\p{M}/gu, '') // \p{M} = all such marks; g = everywhere in the text, u = needed for \p. .replace() puts something else in the place of a text. /.../ = a pattern that a text can be compared with
    .replace(/đ/g, 'd') // đ is a letter of its own without a separate mark, so it has to be changed by hand
    .replace(/\s+/g, ' ') // \s+ = one or more spaces of any kind
    .trim(); // cuts the spaces at the beginning and at the end. .trim() cuts off spaces at both ends
} // end of normalizeText: } ends the function normalizeText

/**
 * Does a name match the search text?
 * @param {string} name e.g. a zone name
 * @param {string} search what the user typed
 * @returns {boolean} true when every typed word is in the name (empty search = true)
 * Used by: client/src/pages/MapPage.jsx, tests/unit/client-utils.test.js
 */
export function matchesSearch(name, search) { // used by MapPage.jsx while you type; no request to the server is needed
  const words = normalizeText(search).split(' ').filter(Boolean); // split makes a list of the words; filter(Boolean) throws away empty pieces. const = a name whose value is set once
  if (words.length === 0) return true; // an empty search shows everything. === = is exactly the same. if (condition) = do it only when the condition is true
  const target = normalizeText(name); // the name of the zone, simplified in the same way
  return words.every((word) => target.includes(word)); // every() = true only if the test is true for all words, in any order. .includes() = is it in there?. (x) => y = a short function: it gets x and gives back y
} // end of matchesSearch: } ends the function matchesSearch
