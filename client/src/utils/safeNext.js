/**
 * safeNext.js - where to go after logging in. Only paths on this site are
 * allowed (e.g. "/report?zone=2"), never another domain ("//evil.example",
 * "/\evil.example" or "https://..."). This prevents "open redirects".
 *
 * Uses: no other file of the project
 * Used by: client/src/pages/LoginPage.jsx, client/src/pages/RegisterPage.jsx,
 *    tests/unit/client-utils.test.js
 */

/**
 * Read ?next=... from a query string and return a safe path.
 * @param {string} search the query string, e.g. "?next=%2Fprofile"
 * @returns {string} a safe path on this site ("/" when unsafe or missing)
 * Used by: client/src/pages/LoginPage.jsx, client/src/pages/RegisterPage.jsx,
 *    tests/unit/client-utils.test.js
 */
export function safeNextPath(search) { // search = the part of the address after "?"; without this check a link could send people to a foreign site after logging in. export = other files may import it
  const next = new URLSearchParams(search).get('next'); // get() gives the value behind "next=" with the special signs already changed back. new = make a new object of this kind. const = a name whose value is set once
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.includes('\\')) return '/'; // allowed is only something that starts with ONE "/"; "//evil.example" would be another website. '\\' in the code means one backslash. || = or. .startsWith() = does the text begin with it?
  return next; // for example "/report?zone=2". return = the result of the function
} // end of safeNextPath: } ends the function safeNextPath
