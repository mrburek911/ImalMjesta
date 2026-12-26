/**
 * api.test.js - automated tests of the real API against a real database.
 *
 * SAFETY: these tests DELETE and recreate all data, so they only ever use a
 * database whose name ends with "_test" (default: imalmjesta_21_test).
 * Create it once:  sudo -u postgres psql -c "CREATE DATABASE imalmjesta_21_test OWNER imalmjesta;"
 * Run with:        npm test
 */
import { test, before, after } from 'node:test'; // Node's built-in test runner
import assert from 'node:assert/strict'; // strict comparison helpers
import { execFileSync } from 'node:child_process'; // runs the db-reset script as a separate program
import { once } from 'node:events'; // waits for one event (e.g. "listening")
import { fileURLToPath } from 'node:url'; // file URL -> path

const TEST_DB = process.env.PGDATABASE_TEST || 'imalmjesta_21_test'; // the test database name
if (!TEST_DB.endsWith('_test')) throw new Error(`Refusing to run: "${TEST_DB}" does not end with "_test".`); // never touch real data
process.env.PGDATABASE = TEST_DB; // set BEFORE the server code is loaded, so dotenv does not override it
const ROOT = fileURLToPath(new URL('../../', import.meta.url)); // the project folder

let server; // the HTTP server started for the tests
let base; // e.g. "http://127.0.0.1:41234/api"
let pool; // the database pool (closed at the end)
let closeAllLiveClients; // closes open live-update connections at the end

before(async () => { // runs once before all tests
  execFileSync(process.execPath, ['scripts/db-reset.js'], { cwd: ROOT, env: process.env, stdio: 'pipe' }); // fresh schema + demo data in the TEST database
  const { default: app } = await import('../../server/app.js'); // load the app only now (after PGDATABASE is set)
  ({ pool } = await import('../../server/db.js')); // the same pool the app uses
  ({ closeAllLiveClients } = await import('../../server/utils/liveEvents.js')); // live connection helper
  server = app.listen(0, '127.0.0.1'); // port 0 = any free port
  await once(server, 'listening'); // wait until it is ready
  base = `http://127.0.0.1:${server.address().port}/api`; // the API address
}); // end of before

after(async () => { // runs once after all tests
  closeAllLiveClients?.(); // end the live streams
  server?.closeAllConnections(); // end idle keep-alive connections
  await new Promise((resolve) => server?.close(resolve) ?? resolve()); // stop the server
  await pool?.end(); // close the database connections
}); // end of after

/**
 * Call the API.
 * @param {string} method HTTP method
 * @param {string} path e.g. "/zones"
 * @param {{body?: object, cookie?: string}} [options] JSON body and login cookie
 * @returns {Promise<{status: number, body: any, headers: Headers}>} the response
 */
async function api(method, path, { body, cookie } = {}) { // small fetch wrapper
  const headers = {}; // request headers
  if (body !== undefined) headers['Content-Type'] = 'application/json'; // we send JSON
  if (cookie) headers.Cookie = cookie; // act as a logged-in user
  const res = await fetch(`${base}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) }); // send it
  const text = await res.text(); // read the answer
  return { status: res.status, body: text ? JSON.parse(text) : null, headers: res.headers }; // parse JSON (empty for 204)
} // end of api

/**
 * Log in and return the cookie to send with later requests.
 * @param {string} email the account
 * @param {string} password its password
 * @returns {Promise<string>} "imalmjesta_token=..."
 */
async function login(email, password) { // used by the tests that need an account
  const res = await fetch(`${base}/auth/login`, { // POST the credentials
    method: 'POST', // login is a POST
    headers: { 'Content-Type': 'application/json' }, // JSON body
    body: JSON.stringify({ email, password }), // the credentials
  }); // end of fetch
  assert.equal(res.status, 200); // login must work
  return res.headers.getSetCookie()[0].split(';')[0]; // keep only "name=value" of the cookie
} // end of login

test('zones list: statuses after seeding and the new 2.1 fields', async () => { // one test case
  const { status, body } = await api('GET', '/zones'); // public list
  assert.equal(status, 200); // OK
  assert.equal(body.zones.length, 6); // the 6 seeded zones
  const byId = Object.fromEntries(body.zones.map((z) => [z.id, z])); // look up by id
  assert.equal(byId[1].status, 'full'); // IUS A
  assert.equal(byId[2].status, 'free'); // IUS B
  assert.equal(byId[3].status, 'crowded'); // Čarli
  assert.equal(byId[4].status, 'closed'); // stadium (report or schedule)
  assert.equal(byId[5].status, 'free'); // Močvara 1
  assert.equal(byId[6].status, 'unknown'); // Močvara 2: only expired reports
  assert.equal(byId[1].accessibleSpots, null); // 2.1 field exists, not filled in yet
  assert.ok('scheduledClosure' in byId[1]); // 2.1 field exists
}); // end of test

test('2.1 fading: a fresh report outweighs an old one from a more trusted user', async () => { // one test case
  await pool.query( // two active reports on zone 6 (which has none)
    `INSERT INTO status_reports (zone_id, user_id, status, created_at, expires_at) VALUES -- direct insert for exact times
       (6, 2, 'full', now() - INTERVAL '28 minutes', now() + INTERVAL '2 minutes'), -- Amra (trust 34, weight 2.7) but 28 min old -> about 1.44
       (6, 3, 'free', now(), now() + INTERVAL '30 minutes')`, // Emir (trust 12, weight 1.6), brand new -> 1.6
  ); // end of query
  const { body } = await api('GET', '/zones/6'); // read zone 6
  assert.equal(body.zone.status, 'free'); // without fading Amra's "full" (2.7) would win
  await pool.query('DELETE FROM status_reports WHERE zone_id = 6 AND expires_at > now()'); // clean up for later tests
}); // end of test

test('2.1 typical occupancy returns 24 hours for a weekday', async () => { // one test case
  const { status, body } = await api('GET', '/zones/1/typical?day=2'); // Tuesday
  assert.equal(status, 200); // OK
  assert.equal(body.day, 2); // the requested day
  assert.equal(body.hours.length, 24); // a full day
  assert.ok(body.hours.some((h) => h.usual !== null)); // the 8 weeks of demo history give at least one result
  assert.ok(body.today >= 1 && body.today <= 7); // today's weekday is included
  const bad = await api('GET', '/zones/1/typical?day=8'); // impossible weekday
  assert.equal(bad.status, 400); // rejected
  const missing = await api('GET', '/zones/999/typical'); // zone that does not exist
  assert.equal(missing.status, 404); // not found
}); // end of test

test('2.1 ramp schedule closes a zone while it applies', async () => { // one test case
  const admin = await login('admin@example.com', 'Admin123!'); // admin session
  const driver = await login('tarik@example.com', 'Demo1234!'); // driver session
  const { body: today } = await api('GET', '/zones/5/typical'); // ask the server for today's weekday (Sarajevo)

  const noRamp = await api('POST', '/zones/5/ramp-schedule', { cookie: admin, body: { weekday: today.today, startsAt: '00:00', endsAt: '24:00' } }); // zone 5 has no ramp yet
  assert.equal(noRamp.status, 400); // rejected ...
  assert.equal(noRamp.body.error.code, 'NO_RAMP'); // ... with its own code

  await pool.query('UPDATE zones SET has_ramp = TRUE WHERE id = 5'); // give zone 5 a ramp for this test
  const forbidden = await api('POST', '/zones/5/ramp-schedule', { cookie: driver, body: { weekday: 1, startsAt: '08:00', endsAt: '09:00' } }); // a driver tries
  assert.equal(forbidden.status, 403); // only admins

  const reversed = await api('POST', '/zones/5/ramp-schedule', { cookie: admin, body: { weekday: 1, startsAt: '10:00', endsAt: '09:00' } }); // end before start
  assert.equal(reversed.body.error.details.endsAt, 'end_before_start'); // clear field reason
  const badTime = await api('POST', '/zones/5/ramp-schedule', { cookie: admin, body: { weekday: 1, startsAt: '25:00', endsAt: '26:00' } }); // impossible times
  assert.equal(badTime.body.error.details.startsAt, 'invalid_time'); // clear field reason

  const created = await api('POST', '/zones/5/ramp-schedule', { cookie: admin, body: { weekday: today.today, startsAt: '00:00', endsAt: '24:00', note: 'Test' } }); // closed all day today
  assert.equal(created.status, 201); // created
  const entryId = created.body.schedule[0].id; // the new entry's id
  const closed = await api('GET', '/zones/5'); // read the zone
  assert.equal(closed.body.zone.status, 'closed'); // closed by the schedule, although reports say "free"
  assert.deepEqual(closed.body.zone.scheduledClosure, { until: '24:00', note: 'Test' }); // details for the panel
  assert.equal(closed.body.zone.rampSchedule.length, 1); // the entry is listed

  const removed = await api('DELETE', `/zones/5/ramp-schedule/${entryId}`, { cookie: admin }); // delete it
  assert.equal(removed.status, 204); // deleted
  const open = await api('GET', '/zones/5'); // read again
  assert.equal(open.body.zone.status, 'free'); // back to what the reports say
  assert.equal(open.body.zone.scheduledClosure, null); // no planned closure now
  await pool.query('UPDATE zones SET has_ramp = FALSE WHERE id = 5'); // undo the test change
}); // end of test

test('2.1 accessible spots are saved only for accessible zones', async () => { // one test case
  const admin = await login('admin@example.com', 'Admin123!'); // admin session
  const { body: z1 } = await api('GET', '/zones/1'); // current data of IUS A
  const base1 = { ...z1.zone }; // copy the fields
  const ok = await api('PUT', '/zones/1', { cookie: admin, body: { ...base1, accessibleSpots: 3 } }); // set 3 spots
  assert.equal(ok.status, 200); // saved
  assert.equal(ok.body.zone.accessibleSpots, 3); // stored
  const zero = await api('PUT', '/zones/1', { cookie: admin, body: { ...base1, accessibleSpots: 0 } }); // 0 is not sensible
  assert.equal(zero.body.error.details.accessibleSpots, 'too_small'); // rejected with a reason
  const { body: z3 } = await api('GET', '/zones/3'); // Čarli (not accessible)
  const ignored = await api('PUT', '/zones/3', { cookie: admin, body: { ...z3.zone, accessibleSpots: 5 } }); // try to set spots anyway
  assert.equal(ignored.body.zone.accessibleSpots, null); // ignored: the zone has no accessible spots
}); // end of test

test('2.1 alerts: public list, admin create/delete, validation', async () => { // one test case
  const admin = await login('admin@example.com', 'Admin123!'); // admin session
  const driver = await login('lejla@example.com', 'Demo1234!'); // driver session
  const pub = await api('GET', '/alerts'); // public list
  assert.equal(pub.status, 200); // OK
  assert.ok(pub.body.alerts.some((a) => a.message.startsWith('Demo'))); // the seeded demo alert is there

  const start = new Date(Date.now() + 60 * 60 * 1000).toISOString(); // in one hour
  const end = new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString(); // in three hours
  const guestAll = await api('GET', '/alerts/all'); // a guest tries the admin list
  assert.equal(guestAll.status, 401); // must log in
  const byDriver = await api('POST', '/alerts', { cookie: driver, body: { message: 'Hi there', startsAt: start, endsAt: end } }); // a driver tries
  assert.equal(byDriver.status, 403); // only admins

  const reversed = await api('POST', '/alerts', { cookie: admin, body: { message: 'Test', startsAt: end, endsAt: start } }); // end before start
  assert.equal(reversed.body.error.details.endsAt, 'end_before_start'); // reason
  const past = await api('POST', '/alerts', { cookie: admin, body: { message: 'Test', startsAt: '2020-01-01T10:00:00Z', endsAt: '2020-01-01T12:00:00Z' } }); // already over
  assert.equal(past.body.error.details.endsAt, 'in_the_past'); // reason
  const badDate = await api('POST', '/alerts', { cookie: admin, body: { message: 'Test', startsAt: 'tomorrow', endsAt: end } }); // not a date
  assert.equal(badDate.body.error.details.startsAt, 'invalid_date'); // reason
  const badZone = await api('POST', '/alerts', { cookie: admin, body: { message: 'Test', zoneId: 999, startsAt: start, endsAt: end } }); // unknown zone
  assert.equal(badZone.body.error.details.zoneId, 'invalid_choice'); // reason

  const created = await api('POST', '/alerts', { cookie: admin, body: { message: 'Match on Saturday', zoneId: 4, startsAt: start, endsAt: end } }); // valid
  assert.equal(created.status, 201); // created
  assert.equal(created.body.alert.zoneName, 'Stadion FK Igman parking'); // zone name joined in
  assert.equal(created.body.alert.isActive, false); // starts in one hour, so not active yet
  const listed = await api('GET', '/alerts'); // public list again
  assert.ok(listed.body.alerts.some((a) => a.id === created.body.alert.id)); // upcoming alerts are shown
  const deleted = await api('DELETE', `/alerts/${created.body.alert.id}`, { cookie: admin }); // delete it
  assert.equal(deleted.status, 204); // deleted
  const again = await api('DELETE', `/alerts/${created.body.alert.id}`, { cookie: admin }); // delete again
  assert.equal(again.status, 404); // already gone
}); // end of test

test('2.1 live updates: a new report is announced at once', async () => { // one test case
  const controller = new AbortController(); // lets us close the stream at the end
  const res = await fetch(`${base}/live`, { signal: controller.signal }); // open the event stream
  assert.equal(res.status, 200); // OK
  assert.match(res.headers.get('content-type'), /text\/event-stream/); // it really is SSE
  const reader = res.body.getReader(); // read the stream piece by piece
  const decoder = new TextDecoder(); // bytes -> text
  let received = ''; // everything received so far

  /** Read until the text contains "needle" (or fail after 5 seconds). */
  async function waitFor(needle) { // helper inside the test
    const deadline = Date.now() + 5000; // give up after 5 seconds
    while (!received.includes(needle)) { // keep reading until found
      if (Date.now() > deadline) throw new Error(`Timed out waiting for ${needle}`); // too slow
      const { value, done } = await reader.read(); // next piece
      if (done) throw new Error('Stream ended'); // the server closed it
      received += decoder.decode(value, { stream: true }); // add it to the text
    } // end of while
  } // end of waitFor

  await waitFor('event: hello'); // the greeting arrives first
  const driver = await login('emir@example.com', 'Demo1234!'); // driver session
  const report = await api('POST', '/status-reports', { cookie: driver, body: { zoneId: 3, status: 'free' } }); // send a report
  assert.equal(report.status, 201); // accepted
  await waitFor('event: zones'); // the stream announced the change
  assert.match(received, /"zoneId":3/); // for the right zone
  controller.abort(); // close the stream
}); // end of test

test('existing rules still hold: cooldown, ramp-only closed, errors', async () => { // one test case
  const driver = await login('tarik@example.com', 'Demo1234!'); // driver session
  const first = await api('POST', '/status-reports', { cookie: driver, body: { zoneId: 2, status: 'free' } }); // first report
  assert.equal(first.status, 201); // accepted
  const second = await api('POST', '/status-reports', { cookie: driver, body: { zoneId: 2, status: 'full' } }); // again at once
  assert.equal(second.status, 429); // cooldown
  const closed = await api('POST', '/status-reports', { cookie: driver, body: { zoneId: 3, status: 'closed' } }); // "closed" on a zone without a ramp
  assert.equal(closed.body.error.details.status, 'closed_not_allowed'); // rejected
  const guest = await api('POST', '/status-reports', { body: { zoneId: 2, status: 'free' } }); // not logged in
  assert.equal(guest.status, 401); // must log in
  const wrong = await api('POST', '/auth/login', { body: { email: 'amra@example.com', password: 'wrong-password' } }); // wrong password
  assert.equal(wrong.body.error.code, 'WRONG_CREDENTIALS'); // clear code
  const unknown = await api('GET', '/does-not-exist'); // unknown API route
  assert.equal(unknown.status, 404); // JSON 404
  assert.equal(unknown.body.error.code, 'NOT_FOUND'); // same error shape
}); // end of test
