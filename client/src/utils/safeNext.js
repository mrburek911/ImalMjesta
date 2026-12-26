/**
 * safeNext.js - where to go after logging in. Only paths on this site are
 * allowed (e.g. "/report?zone=2"), never another domain ("//evil.example",
 * "/\evil.example" or "https://..."). This prevents "open redirects".
 */

/**
 * Read ?next=... from a query string and return a safe path.
 * @param {string} search the query string, e.g. "?next=%2Fprofile"
 * @returns {string} a safe path on this site ("/" when unsafe or missing)
 */
export function safeNextPath(search) { // used by the login and register pages
  const next = new URLSearchParams(search).get('next'); // the decoded value, or null
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.includes('\\')) return '/'; // missing or unsafe -> home page
  return next; // a normal path on this site
} // end of safeNextPath
