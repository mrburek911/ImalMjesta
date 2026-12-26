/**
 * service-worker.test.js - 2.4 unit tests of client/src/sw/sw.js. The file is
 * run in a small sandbox with a fake cache and a fake network, so the rules
 * "never save the API or map tiles" and "the newest page first" are checked
 * without a browser.
 */
import { test } from 'node:test'; // Node's built-in test runner
import assert from 'node:assert/strict'; // strict comparison helpers
import { readFileSync } from 'node:fs'; // reads the service worker file
import vm from 'node:vm'; // runs code in a sandbox

const SOURCE = readFileSync(new URL('../../client/src/sw/sw.js', import.meta.url), 'utf8') // our file ...
  .replace('__APP_VERSION__', 'v2') // ... filled in the way the build does it
  .replace("'__APP_FILES__'", "'/', '/assets/app.js'"); // two files are enough for the tests
const ORIGIN = 'https://imalmjesta.test'; // a made-up address

/**
 * Start the service worker in a sandbox.
 * @param {(url: string) => Promise<string>} network the fake network
 * @returns {{fire: Function, stores: Map, ask: Function}} helpers for the tests
 */
function start(network) { // used by every test
  const handlers = {}; // event name -> function
  const stores = new Map([['imalmjesta-app-v1', new Map([['/', 'old page']])], ['other-app', new Map()]]); // an old cache of ours, and one that is not ours
  const pathOf = (r) => { const url = typeof r === 'string' ? r : r.url; return url.startsWith(ORIGIN) ? url.slice(ORIGIN.length) : url; }; // the key in the fake cache
  const open = async (name) => { // like caches.open()
    if (!stores.has(name)) stores.set(name, new Map()); // a new cache
    const store = stores.get(name); // its content
    return { // the methods our file uses
      addAll: async (requests) => { for (const r of requests) store.set(pathOf(r), await network(pathOf(r))); }, // save files
      match: async (r) => store.get(pathOf(r)), // read a file
    }; // end of the cache
  }; // end of open
  const self = { // the service worker's global object
    location: { origin: ORIGIN }, // its address
    clients: { claim: async () => {} }, // nothing to do in the test
    addEventListener: (type, handler) => { handlers[type] = handler; }, // remember the handlers
  }; // end of self
  class Request { constructor(url) { this.url = ORIGIN + url; } } // only the address matters here
  const caches = { open, keys: async () => [...stores.keys()], delete: async (n) => stores.delete(n) }; // like the browser's caches
  vm.runInNewContext(SOURCE, { self, caches, Request, URL, Promise, fetch: (r) => network(pathOf(r)) }); // run our file
  const fire = async (type) => { let work; handlers[type]({ waitUntil: (p) => { work = p; } }); await work; }; // run "install" or "activate" to the end
  const ask = (url, { method = 'GET', mode = 'cors' } = {}) => { // send one request
    let answer = null; // null = the service worker does not touch it
    handlers.fetch({ request: { url, method, mode }, respondWith: (p) => { answer = p; } }); // like the browser does
    return answer; // a promise, or null
  }; // end of ask
  return { fire, stores, ask }; // the helpers
} // end of start

test('2.4 service worker: never touches the API, live updates or map tiles', () => { // one test case
  const { ask } = start(async (url) => `network ${url}`); // a working network
  assert.equal(ask(`${ORIGIN}/api/zones`), null); // statuses
  assert.equal(ask(`${ORIGIN}/api/live`), null); // the live stream
  assert.equal(ask(`${ORIGIN}/api/admin/export?type=zones`, { mode: 'navigate' }), null); // the API, opened like a page
  assert.equal(ask('https://tile.openstreetmap.org/13/1/1.png'), null); // map tiles
  assert.equal(ask(`${ORIGIN}/`, { method: 'POST' }), null); // sending data
  assert.equal(ask(`${ORIGIN}/unknown.txt`), null); // a file that is not part of the app
}); // end of test

test('2.4 service worker: newest page first, saved page only without a connection', async () => { // one test case
  let connected = true; // is the fake network on?
  const { fire, ask } = start(async (url) => { if (!connected) throw new Error('offline'); return `network ${url}`; }); // a network we can switch off
  await fire('install'); // save the files
  assert.equal(await ask(`${ORIGIN}/zones/3`, { mode: 'navigate' }), 'network /zones/3'); // online: from the server
  assert.equal(await ask(`${ORIGIN}/assets/app.js`), 'network /assets/app.js'); // the saved script
  connected = false; // switch the network off
  assert.equal(await ask(`${ORIGIN}/zones/3`, { mode: 'navigate' }), 'network /'); // offline: the saved page, for every address
  assert.equal(await ask(`${ORIGIN}/assets/app.js`), 'network /assets/app.js'); // the script still works
}); // end of test

test('2.4 service worker: a new version deletes only our old cache', async () => { // one test case
  const { fire, stores } = start(async (url) => `network ${url}`); // a working network
  await fire('install'); // the new version is saved ...
  assert.ok(stores.has('imalmjesta-app-v1')); // ... while the old one is still in use
  await fire('activate'); // no window uses the old version any more
  assert.deepEqual([...stores.keys()].sort(), ['imalmjesta-app-v2', 'other-app']); // old one gone, others untouched
  assert.deepEqual([...stores.get('imalmjesta-app-v2').keys()], ['/', '/assets/app.js']); // only the app's own files
}); // end of test
