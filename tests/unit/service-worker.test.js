/**
 * service-worker.test.js - 2.4 unit tests of client/src/sw/sw.js. The file is
 * run in a small sandbox with a fake cache and a fake network, so the rules
 * "never save the API or map tiles" and "the newest page first" are checked
 * without a browser.
 *
 * Uses: no other file of the project as an import (client/src/sw/sw.js is read as text)
 * Used by: the command "npm test"
 */
import { test } from 'node:test'; // one test case; belongs to Node, no extra package is needed. import { a } from file = take the part with the name a out of that file
import assert from 'node:assert/strict'; // stops a test with an error if something is not as expected. without { } = the main thing ("export default") of that file
import { readFileSync } from 'node:fs'; // reads a file and waits for it (Sync)
import vm from 'node:vm'; // vm = "virtual machine": runs code in a closed box in which only the things exist that we put there

const SOURCE = readFileSync(new URL('../../client/src/sw/sw.js', import.meta.url), 'utf8') // the text of the real file, not a copy ... new = make a new object of this kind. const = a name whose value is set once
  .replace('__APP_VERSION__', 'v2') // ... vite.config.js puts the version here during the build; the test does the same. .replace() puts something else in the place of a text
  .replace("'__APP_FILES__'", "'/', '/assets/app.js'"); // ... and here the list of files; two are enough for the tests
const ORIGIN = 'https://imalmjesta.test'; // .test is reserved for tests, so this address can never exist

/**
 * Start the service worker in a sandbox.
 * @param {(url: string) => Promise<string>} network the fake network
 * @returns {{fire: Function, stores: Map, ask: Function}} helpers for the tests
 */
function start(network) { // "network" is a function that plays the server
  const handlers = {}; // the service worker registers its functions here
  const stores = new Map([['imalmjesta-app-v1', new Map([['/', 'old page']])], ['other-app', new Map()]]); // a Map with two stores: an old one of ours, and one that belongs to something else. new Map() = a list of pairs: key and value
  const pathOf = (r) => { const url = typeof r === 'string' ? r : r.url; return url.startsWith(ORIGIN) ? url.slice(ORIGIN.length) : url; }; // cuts our address off the front, so "https://imalmjesta.test/x" becomes "/x". a ? b : c = if a is true take b, otherwise c. typeof = which kind of value is it?
  const open = async (name) => { // plays caches.open() of the browser. (x) => y = a short function: it gets x and gives back y
    if (!stores.has(name)) stores.set(name, new Map()); // the browser also makes a new store if there is none with this name. .has() = is it in the Set or Map?. ! = not
    const store = stores.get(name); // the files in this store
    return { // only the two functions that sw.js uses. return = the result of the function
      addAll: async (requests) => { for (const r of requests) store.set(pathOf(r), await network(pathOf(r))); }, // loads every file from the fake network and keeps it. for (... of list) = do this once for every element. await = wait for the answer before going on
      match: async (r) => store.get(pathOf(r)), // undefined if the file is not there
    }; // end of the cache: } ends the object, the semicolon ends the command
  }; // end of open: } ends the function, the semicolon ends the command
  const self = { // "self" is what the service worker calls itself
    location: { origin: ORIGIN }, // its own address
    clients: { claim: async () => {} }, // claim() has nothing to do here
    addEventListener: (type, handler) => { handlers[type] = handler; }, // instead of waiting for real events we remember the functions under their names
  }; // end of self: } ends the object, the semicolon ends the command
  class Request { constructor(url) { this.url = ORIGIN + url; } } // the browser's Request in its shortest form
  const caches = { open, keys: async () => [...stores.keys()], delete: async (n) => stores.delete(n) }; // the three functions of the browser's cache store that sw.js uses. ... = copy all parts into here
  vm.runInNewContext(SOURCE, { self, caches, Request, URL, Promise, fetch: (r) => network(pathOf(r)) }); // runs the text of sw.js; it only sees the objects that stand in the { }
  const fire = async (type) => { let work; handlers[type]({ waitUntil: (p) => { work = p; } }); await work; }; // calls the function for "install" or "activate" and waits for the promise that it gives to waitUntil. let = a name whose value may change later
  const ask = (url, { method = 'GET', mode = 'cors' } = {}) => { // plays a request of the page; without other wishes a normal GET
    let answer = null; // it stays null if the service worker does not want to answer
    handlers.fetch({ request: { url, method, mode }, respondWith: (p) => { answer = p; } }); // calls the function for "fetch"; respondWith remembers the answer
    return answer; // so a test can check "it did not interfere" with null
  }; // end of ask: } ends the function, the semicolon ends the command
  return { fire, stores, ask }; // the three helpers for the tests
} // end of start: } ends the function start

test('2.4 service worker: never touches the API, live updates or map tiles', () => { // a stored parking status would be a lie, and the map pictures may not be stored
  const { ask } = start(async (url) => `network ${url}`); // a network that always works. const { a, b } = x takes the parts a and b out of the object x. `text ${value}` = a text with values put into it
  assert.equal(ask(`${ORIGIN}/api/zones`), null); // null = the browser asks the server itself. assert.equal(a, b) = the test fails if a and b are not the same
  assert.equal(ask(`${ORIGIN}/api/live`), null); // the open live connection
  assert.equal(ask(`${ORIGIN}/api/admin/export?type=zones`, { mode: 'navigate' }), null); // 'navigate' = opened like a page; it still belongs to the API
  assert.equal(ask('https://tile.openstreetmap.org/13/1/1.png'), null); // a picture of the map from OpenStreetMap
  assert.equal(ask(`${ORIGIN}/`, { method: 'POST' }), null); // only GET may ever be answered from the store
  assert.equal(ask(`${ORIGIN}/unknown.txt`), null); // not in the list of files, so none of its business
}); // end of test: } ends the function, ) ends test(, the semicolon ends the command

test('2.4 service worker: newest page first, saved page only without a connection', async () => { // nobody may be stuck on an old version while there is a connection
  let connected = true; // a switch for the fake network
  const { fire, ask } = start(async (url) => { if (!connected) throw new Error('offline'); return `network ${url}`; }); // throw plays "no connection", exactly like fetch does. new = make a new object of this kind. if (condition) = do it only when the condition is true
  await fire('install'); // the browser would do this at the first visit
  assert.equal(await ask(`${ORIGIN}/zones/3`, { mode: 'navigate' }), 'network /zones/3'); // with a connection the page always comes from the server
  assert.equal(await ask(`${ORIGIN}/assets/app.js`), 'network /assets/app.js'); // the script has a unique name, so the stored copy is right
  connected = false; // from now on every request fails
  assert.equal(await ask(`${ORIGIN}/zones/3`, { mode: 'navigate' }), 'network /'); // the stored page "/" is given back for every address; React then shows the right part
  assert.equal(await ask(`${ORIGIN}/assets/app.js`), 'network /assets/app.js'); // the script comes from the store as before
}); // end of test: } ends the function, ) ends test(, the semicolon ends the command

test('2.4 service worker: a new version deletes only our old cache', async () => { // old stores must not fill up the phone, but we may only delete our own
  const { fire, stores } = start(async (url) => `network ${url}`); // a network that always works
  await fire('install'); // the new store is filled ...
  assert.ok(stores.has('imalmjesta-app-v1')); // ... while an open window may still need the old one. assert.ok(x) = the test fails if x is not true
  await fire('activate'); // now nobody needs it any more
  assert.deepEqual([...stores.keys()].sort(), ['imalmjesta-app-v2', 'other-app']); // the old one of ours is gone, "other-app" is still there. assert.deepEqual compares lists and objects by their content. .sort() puts a list in order
  assert.deepEqual([...stores.get('imalmjesta-app-v2').keys()], ['/', '/assets/app.js']); // exactly the two files, nothing else was stored
}); // end of test: } ends the function, ) ends test(, the semicolon ends the command
