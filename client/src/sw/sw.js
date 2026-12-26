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
 *
 * Uses: no other file of the project
 * Started by: vite.config.js copies it into client/dist, main.jsx registers it in the browser
 */
const VERSION = '__APP_VERSION__'; // vite.config.js replaces this word during the build with a short fingerprint; if a file changes, the fingerprint changes. const = a name whose value is set once
const FILES = ['__APP_FILES__']; // vite.config.js replaces this word with the list of all files, e.g. '/', '/assets/index-abc.js'
const PREFIX = 'imalmjesta-app-'; // so we never delete a store that belongs to something else
const CACHE = `${PREFIX}${VERSION}`; // for example "imalmjesta-app-3f9a0c51d2e7". `text ${value}` = a text with values put into it
const PAGE = '/'; // the app has only one real page; React draws all others

self.addEventListener('install', (event) => { // "self" = this service worker. The browser sends 'install' when it sees a new version of this file. addEventListener = call this function whenever the event happens. (x) => y = a short function: it gets x and gives back y
  event.waitUntil( // waitUntil = "do not go on before this is finished"
    caches.open(CACHE).then((cache) => // caches = a store for files inside the browser; open() makes it if it does not exist. .then() runs when the answer is there
      cache.addAll(FILES.map((file) => new Request(file, { cache: 'reload' }))), // addAll loads all files and stores them; if one fails, nothing is installed. cache: 'reload' = not an old copy from the normal browser cache. .map() makes a new list by doing something with every element. new = make a new object of this kind
    ), // end of then: ) ends then(, the comma says that something follows
  ); // end of waitUntil: ) ends event.waitUntil(, the semicolon ends the command
}); // end of install: } ends the function, ) ends self.addEventListener(, the semicolon ends the command

self.addEventListener('activate', (event) => { // 'activate' comes when the old version is no longer used by any window
  event.waitUntil( // again: wait until it is finished
    caches // all stores of this website
      .keys() // their names, as a list
      .then((names) => Promise.all(names.filter((n) => n.startsWith(PREFIX) && n !== CACHE).map((n) => caches.delete(n)))) // filter: ours (PREFIX), but not the present one; Promise.all waits until all are deleted. && = and. .startsWith() = does the text begin with it?
      .then(() => self.clients.claim()), // claim() = also take care of windows that were opened before
  ); // end of waitUntil: ) ends event.waitUntil(, the semicolon ends the command
}); // end of activate: } ends the function, ) ends self.addEventListener(, the semicolon ends the command

/**
 * Load the page: from the server, or the saved copy without a connection.
 * @param {Request} request the page request
 * @returns {Promise<Response>} the page
 */
async function loadPage(request) { // request = what the browser wants to load. async = a function that may wait with await; it gives back a promise
  try { // fetch throws an error without a connection. try = if something goes wrong in here, catch takes over
    return await fetch(request); // so nobody is ever stuck on an old version while there is a connection. await = wait for the answer before going on. return = the result of the function
  } catch (error) { // no answer from the server
    const saved = await (await caches.open(CACHE)).match(PAGE); // the page that was stored during 'install'. Here .match() looks in the cache for a stored answer to this address
    if (saved) return saved; // the app opens and shows "You are offline". if (condition) = do it only when the condition is true
    throw error; // throw it again: then the browser shows its normal error page
  } // end of try/catch: } ends the "catch" part
} // end of loadPage: } ends the function loadPage

/**
 * Load one of the app's files: the saved copy, or the server.
 * @param {Request} request the file request
 * @returns {Promise<Response>} the file
 */
async function loadFile(request) { // files such as index-abc.js never change their content under the same name, so the stored copy is always right
  const saved = await (await caches.open(CACHE)).match(request); // cache .match() looks for a stored copy of this file; undefined if it is not stored
  return saved ?? fetch(request); // ?? = if there is no copy, ask the server
} // end of loadFile: } ends the function loadFile

self.addEventListener('fetch', (event) => { // every request of the app passes here first
  const { request } = event; // takes "request" out of the event. const { a, b } = x takes the parts a and b out of the object x
  const url = new URL(request.url); // URL cuts an address into its parts. new = make a new object of this kind
  if (request.method !== 'GET') return; // POST, PUT ... change something on the server and must never be answered from a store; "return" = the browser does it in the normal way. !== = is not the same
  if (url.origin !== self.location.origin) return; // the map pictures of OpenStreetMap; their rules do not allow storing them
  if (url.pathname === '/api' || url.pathname.startsWith('/api/')) return; // a stored parking status would be a lie, so all /api addresses go directly to the server. || = or. === = is exactly the same
  if (request.mode === 'navigate') event.respondWith(loadPage(request)); // 'navigate' = a whole page is opened; respondWith = we give the answer
  else if (FILES.includes(url.pathname)) event.respondWith(loadFile(request)); // all other addresses go their normal way. .includes() = is it in there?
}); // end of fetch (anything else goes to the server as usual): } ends the function, ) ends self.addEventListener(, the semicolon ends the command
