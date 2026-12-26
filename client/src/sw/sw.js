/**
 * sw.js - 2.4 service worker: a small program that the browser keeps beside
 * the app. It makes ImalMjesta installable and lets it open quickly, also
 * without a connection.
 *
 * It stores ONLY the app's own files (page, scripts, styles, icons). It
 * never touches:
 *   - /api/...            statuses must always be fresh (also /api/live)
 *   - other websites      e.g. OpenStreetMap tiles, whose rules forbid it
 *
 * How a new build reaches the user:
 *   - The page itself is always asked from the server first. The saved copy
 *     is only used when the server cannot be reached. A new page names the
 *     new scripts, so the new version starts the next time the app opens.
 *   - "npm run build" writes a new version number and file list into this
 *     file (see vite.config.js). The browser notices the change, saves the
 *     new files in a new cache, and deletes the old cache once no window
 *     uses the old version any more.
 */
const VERSION = '__APP_VERSION__'; // filled in by the build: changes whenever a file changes
const FILES = ['__APP_FILES__']; // filled in by the build: every file of the app
const PREFIX = 'imalmjesta-app-'; // our caches start with this
const CACHE = `${PREFIX}${VERSION}`; // the cache of this version
const PAGE = '/'; // the single HTML page of the app

self.addEventListener('install', (event) => { // a new version of this file was found
  event.waitUntil( // not installed until everything is saved
    caches.open(CACHE).then((cache) => // open this version's cache
      cache.addAll(FILES.map((file) => new Request(file, { cache: 'reload' }))), // save every file, directly from the server
    ), // end of then
  ); // end of waitUntil
}); // end of install

self.addEventListener('activate', (event) => { // no window uses the old version any more
  event.waitUntil( // finish the clean-up first
    caches // all caches of this site
      .keys() // their names
      .then((names) => Promise.all(names.filter((n) => n.startsWith(PREFIX) && n !== CACHE).map((n) => caches.delete(n)))) // delete our old ones
      .then(() => self.clients.claim()), // also look after the windows that are already open
  ); // end of waitUntil
}); // end of activate

/**
 * Load the page: from the server, or the saved copy without a connection.
 * @param {Request} request the page request
 * @returns {Promise<Response>} the page
 */
async function loadPage(request) { // used for every page load
  try { // the server may be unreachable
    return await fetch(request); // always the newest page
  } catch (error) { // no connection
    const saved = await (await caches.open(CACHE)).match(PAGE); // the saved page
    if (saved) return saved; // show it
    throw error; // nothing saved: the browser shows its own error
  } // end of try/catch
} // end of loadPage

/**
 * Load one of the app's files: the saved copy, or the server.
 * @param {Request} request the file request
 * @returns {Promise<Response>} the file
 */
async function loadFile(request) { // used for scripts, styles and icons
  const saved = await (await caches.open(CACHE)).match(request); // the saved copy
  return saved ?? fetch(request); // or the server
} // end of loadFile

self.addEventListener('fetch', (event) => { // the app asks for something
  const { request } = event; // what it asks for
  const url = new URL(request.url); // its address
  if (request.method !== 'GET') return; // sending data: not our business
  if (url.origin !== self.location.origin) return; // another website (map tiles): not our business
  if (url.pathname === '/api' || url.pathname.startsWith('/api/')) return; // the API: always fresh, never saved
  if (request.mode === 'navigate') event.respondWith(loadPage(request)); // a page
  else if (FILES.includes(url.pathname)) event.respondWith(loadFile(request)); // one of the app's own files
}); // end of fetch (anything else goes to the server as usual)
