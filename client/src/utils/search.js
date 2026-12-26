/**
 * search.js - 2.2 zone search by name (pure functions, no React).
 *
 * The search ignores upper/lower case and Bosnian diacritics, so "cengic"
 * finds "Čengić Vila" and "dzamija" finds "Džamija". Every word typed must
 * appear somewhere in the name, in any order.
 */

/**
 * Simplify text for comparison: lower case, without accents.
 * @param {string} text any text
 * @returns {string} e.g. "Čengić Vila" -> "cengic vila"
 */
export function normalizeText(text) { // used by matchesSearch (and the tests)
  return String(text ?? '') // treat null/undefined as empty text
    .toLowerCase() // "Č" -> "č"
    .normalize('NFD') // split letters and their marks: "č" -> "c" + "ˇ"
    .replace(/\p{M}/gu, '') // remove the marks
    .replace(/đ/g, 'd') // "đ" has no separate mark in Unicode, so replace it directly
    .replace(/\s+/g, ' ') // several spaces count as one
    .trim(); // no spaces at the ends
} // end of normalizeText

/**
 * Does a name match the search text?
 * @param {string} name e.g. a zone name
 * @param {string} search what the user typed
 * @returns {boolean} true when every typed word is in the name (empty search = true)
 */
export function matchesSearch(name, search) { // used by the map page filter
  const words = normalizeText(search).split(' ').filter(Boolean); // the typed words
  if (words.length === 0) return true; // nothing typed: everything matches
  const target = normalizeText(name); // the simplified name
  return words.every((word) => target.includes(word)); // every word must appear
} // end of matchesSearch
