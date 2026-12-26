/**
 * api.test.js - automated tests of the real API against a real database.
 *
 * SAFETY: these tests DELETE and recreate all data, so they only ever use a
 * database whose name ends with "_test" (default: imalmjesta_26_test).
 * Create it once:  sudo -u postgres psql -c "CREATE DATABASE imalmjesta_26_test OWNER imalmjesta;"
 * Run with:        npm test
 */
import { test, before, after } from 'node:test'; // Node's built-in test runner
import assert from 'node:assert/strict'; // strict comparison helpers
import { execFileSync } from 'node:child_process'; // runs the db-reset script as a separate program
import { once } from 'node:events'; // waits for one event (e.g. "listening")
import { fileURLToPath } from 'node:url'; // file URL -> path

const TEST_DB = process.env.PGDATABASE_TEST || 'imalmjesta_26_test'; // the test database name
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
  assert.equal(body.zones.length, 39); // 6 zones around IUS + 13 (2.4) + 20 (2.5) car parks in the rest of Ilidža
  const byId = Object.fromEntries(body.zones.map((z) => [z.id, z])); // look up by id
  assert.equal(byId[1].status, 'full'); // IUS A
  assert.equal(byId[2].status, 'free'); // IUS B
  assert.equal(byId[3].status, 'crowded'); // Čarli
  assert.equal(byId[4].status, 'closed'); // stadium (report or schedule)
  assert.equal(byId[5].status, 'free'); // Močvara 1
  assert.equal(byId[6].status, 'unknown'); // Močvara 2: only expired reports
  for (let id = 7; id <= 39; id += 1) assert.equal(byId[id].status, 'unknown'); // 2.4: the real zones have no invented reports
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

test('2.2 arrival forecast: rules, validation and 404', async () => { // one test case
  const near = await api('GET', '/zones/2/forecast?minutes=10'); // IUS B is reported free
  assert.equal(near.status, 200); // OK
  assert.equal(near.body.status, 'free'); // 10 minutes ahead: the current status
  assert.equal(near.body.basis, 'current'); // and why
  assert.ok(near.body.arrivalDay >= 1 && near.body.arrivalDay <= 7); // weekday of the arrival
  assert.ok(near.body.arrivalHour >= 0 && near.body.arrivalHour <= 23); // hour of the arrival
  const later = await api('GET', '/zones/2/forecast'); // default: 20 minutes
  assert.equal(later.body.minutes, 20); // the default was used
  assert.ok(['typical', 'current', 'none'].includes(later.body.basis)); // depends on the demo history for this hour
  const tooFar = await api('GET', '/zones/2/forecast?minutes=500'); // more than 2 hours ahead
  assert.equal(tooFar.body.error.details.minutes, 'too_large'); // rejected with a reason
  const missing = await api('GET', '/zones/999/forecast'); // unknown zone
  assert.equal(missing.status, 404); // not found
}); // end of test

test('2.2 forecast: a planned closure at the arrival time wins', async () => { // one test case
  await pool.query('UPDATE zones SET has_ramp = TRUE WHERE id = 5'); // zone 5 gets a ramp for this test
  const { rows } = await pool.query( // the weekday in Sarajevo 30 minutes from now
    `SELECT EXTRACT(ISODOW FROM (now() + INTERVAL '30 minutes') AT TIME ZONE 'Europe/Sarajevo')::INT AS day`, // 1 ... 7
  ); // end of query
  await pool.query( // closed all day on that weekday
    `INSERT INTO ramp_schedules (zone_id, weekday, starts_at, ends_at) VALUES (5, $1, '00:00', '24:00')`, // the entry
    [rows[0].day], // $1
  ); // end of query
  const res = await api('GET', '/zones/5/forecast?minutes=30'); // ask for 30 minutes ahead
  assert.equal(res.body.status, 'closed'); // closed by the schedule
  assert.equal(res.body.basis, 'schedule'); // and why
  assert.equal(res.body.scheduledUntil, '24:00'); // until when
  await pool.query('DELETE FROM ramp_schedules WHERE zone_id = 5'); // undo
  await pool.query('UPDATE zones SET has_ramp = FALSE WHERE id = 5'); // undo
}); // end of test

test('2.2 payment note and places to pay', async () => { // one test case
  const admin = await login('admin@example.com', 'Admin123!'); // admin session
  const driver = await login('lejla@example.com', 'Demo1234!'); // driver session
  const { body: z1 } = await api('GET', '/zones/1'); // IUS A
  assert.match(z1.zone.paymentNote, /KM/); // the seeded payment note
  assert.deepEqual(z1.zone.payPoints, []); // no places to pay by default (the admin enters them)

  const longNote = await api('PUT', '/zones/1', { cookie: admin, body: { ...z1.zone, paymentNote: 'x'.repeat(301) } }); // too long
  assert.equal(longNote.body.error.details.paymentNote, 'too_long'); // rejected with a reason
  const changed = await api('PUT', '/zones/1', { cookie: admin, body: { ...z1.zone, paymentNote: 'Cash only' } }); // a new note
  assert.equal(changed.body.zone.paymentNote, 'Cash only'); // saved

  const point = { lat: z1.zone.lat + 0.0002, lng: z1.zone.lng }; // about 22 m north of the zone
  const byDriver = await api('POST', '/zones/1/pay-points', { cookie: driver, body: point }); // a driver tries
  assert.equal(byDriver.status, 403); // only admins
  const far = await api('POST', '/zones/1/pay-points', { cookie: admin, body: { lat: z1.zone.lat + 0.05, lng: z1.zone.lng } }); // about 5.5 km away
  assert.equal(far.body.error.details.lat, 'too_far'); // rejected with a reason
  const created = await api('POST', '/zones/1/pay-points', { cookie: admin, body: { ...point, note: 'By the entrance' } }); // valid
  assert.equal(created.status, 201); // created
  assert.equal(created.body.payPoints.length, 1); // the zone's list
  const pointId = created.body.payPoints[0].id; // its id

  const all = await api('GET', '/pay-points'); // public list for the map
  assert.equal(all.status, 200); // OK without login
  assert.deepEqual(all.body.payPoints.map((p) => [p.zoneName, p.note]), [['IUS Parking A', 'By the entrance']]); // with the zone name
  const zone = await api('GET', '/zones/1'); // zone details
  assert.equal(zone.body.zone.payPoints[0].lat, point.lat); // a number, same position

  const wrongZone = await api('DELETE', `/zones/2/pay-points/${pointId}`, { cookie: admin }); // the point belongs to zone 1
  assert.equal(wrongZone.status, 404); // not found in zone 2
  const removed = await api('DELETE', `/zones/1/pay-points/${pointId}`, { cookie: admin }); // delete it
  assert.equal(removed.status, 204); // deleted
  await api('PUT', '/zones/1', { cookie: admin, body: { ...z1.zone } }); // restore the original note
}); // end of test

test('2.3 no photos and no reports about other people', async () => { // one test case
  const admin = await login('admin@example.com', 'Admin123!'); // admin session
  const driver = await login('amra@example.com', 'Demo1234!'); // driver session
  const report = (category) => api('POST', '/problem-reports', { cookie: driver, body: { zoneId: 3, category, description: 'Test description' } }); // send one report

  for (const removed of ['accessible_misuse', 'overcharging']) { // the two removed categories
    const res = await report(removed); // try to send it
    assert.equal(res.status, 400); // rejected
    assert.equal(res.body.error.details.category, 'invalid_choice'); // with a reason
  } // end of the loop
  await assert.rejects( // the database rule rejects them too
    pool.query("INSERT INTO problem_reports (zone_id, user_id, category, description) VALUES (3, 1, 'accessible_misuse', 'Direct insert')"), // bypass the API
    { code: '23514' }, // CHECK rule broken
  ); // end of rejects

  const ok = await report('accessible_blocked'); // a report about the place
  await pool.query('DELETE FROM problem_reports WHERE id = $1', [ok.body.report?.id ?? 0]); // undo first (the next test counts problems)
  assert.equal(ok.status, 201); // saved
  assert.deepEqual(Object.keys(ok.body.report).sort(), ['category', 'createdAt', 'description', 'id', 'status', 'zoneId']); // no photo fields

  const form = new FormData(); // an old-style multipart request with a photo
  form.append('zoneId', '3'); // which zone
  form.append('category', 'broken_meter'); // which problem
  form.append('description', 'Machine is broken'); // the text
  form.append('photo', new Blob([Buffer.from([0x89, 0x50, 0x4e, 0x47])], { type: 'image/png' }), 'x.png'); // a photo
  const multipart = await fetch(`${base}/problem-reports`, { method: 'POST', headers: { Cookie: driver }, body: form }); // send it
  assert.equal(multipart.status, 400); // not read at all: only JSON is accepted
  assert.equal((await api('POST', '/problem-reports/4/after-photo', { cookie: admin })).status, 404); // the "after photo" route is gone
  const uploads = await fetch(`${base.replace(/\/api$/, '')}/uploads/test.png`, { headers: { Cookie: admin } }); // the old photo address
  assert.ok(!uploads.headers.get('content-type')?.startsWith('image/')); // no image is ever served there (only the React page or its "not built" note)
  await uploads.arrayBuffer(); // read the body so the connection is freed

  const columns = await pool.query("SELECT column_name FROM information_schema.columns WHERE table_name = 'problem_reports' AND column_name LIKE '%photo%'"); // photo columns
  assert.equal(columns.rowCount, 0); // none left in the database
  const list = await api('GET', '/problem-reports', { cookie: admin }); // the admin list
  assert.ok(list.body.reports.every((r) => !('photoUrl' in r) && !('afterPhotoUrl' in r))); // no photo fields
  const profile = await api('GET', '/users/me/profile', { cookie: await login('tarik@example.com', 'Demo1234!') }); // a profile with problem reports
  assert.ok(profile.body.problemReports.length > 0); // the list is not empty
  assert.ok(profile.body.problemReports.every((r) => !('afterPhotoUrl' in r))); // no photo link
  const csv = await fetch(`${base}/admin/export?type=problems`, { headers: { Cookie: admin } }); // the monthly problems CSV
  const csvText = await csv.text(); // the file
  assert.ok(csvText.includes('reporter_id') && !csvText.includes('has_photo')); // no photo column
}); // end of test

test('2.2 admin dashboard and problem map', async () => { // one test case
  const admin = await login('admin@example.com', 'Admin123!'); // admin session
  const driver = await login('emir@example.com', 'Demo1234!'); // driver session
  assert.equal((await api('GET', '/admin/dashboard', { cookie: driver })).status, 403); // only admins
  const dash = await api('GET', '/admin/dashboard', { cookie: admin }); // the dashboard
  assert.equal(dash.status, 200); // OK
  assert.equal(dash.body.openProblems, 5); // 5 open demo problems
  assert.equal(dash.body.inProgressProblems, 2); // 2 in progress
  assert.ok(dash.body.reportsToday >= 1); // earlier tests reported today
  assert.ok(dash.body.busiestZone && dash.body.busiestZone.reports >= 1); // a busiest zone exists
  assert.equal(Object.values(dash.body.zonesByStatus).reduce((a, b) => a + b, 0), 39); // every zone counted once (2.5: 6 + 13 + 20)
  assert.ok(dash.body.fullOrClosed.every((z) => ['full', 'closed'].includes(z.status))); // only full / closed zones

  const acc = await api('GET', '/admin/problem-map?group=accessible&days=30', { cookie: admin }); // accessible problems, 30 days
  assert.deepEqual(acc.body.zones.map((z) => [z.zoneId, z.total, z.unresolved]), [[1, 1, 1], [2, 1, 1]]); // IUS A (blocked, open) and IUS B (blocked, in progress)
  assert.equal(typeof acc.body.zones[0].lat, 'number'); // positions for the map
  const year = await api('GET', '/admin/problem-map?group=accessible&days=365', { cookie: admin }); // a whole year
  assert.deepEqual(year.body.zones.map((z) => [z.zoneId, z.total, z.unresolved]), [[1, 2, 1], [2, 1, 1]]); // + the resolved one from 40 days ago
  const odd = await api('GET', '/admin/problem-map?days=7', { cookie: admin }); // a window that is not offered
  assert.equal(odd.body.days, 90); // falls back to 90 days
  const bad = await api('GET', '/admin/problem-map?group=nonsense', { cookie: admin }); // unknown group
  assert.equal(bad.body.error.details.group, 'invalid_choice'); // rejected with a reason
}); // end of test

test('2.4 seeded zones: ids 1-6 unchanged, the new zones have no invented data', async () => { // one test case
  const { rows } = await pool.query('SELECT * FROM zones ORDER BY id'); // every zone, straight from the database
  assert.deepEqual(rows.slice(0, 6).map((z) => z.name), ['IUS Parking A', 'IUS Parking B', 'Sportsko rekreativni centar Čarli Emir Bogunić parking', 'Stadion FK Igman parking', 'Močvara 1', 'Močvara 2']); // the same six, same order
  const added = rows.slice(6); // the zones from OpenStreetMap (2.4 and 2.5)
  assert.equal(added.length, 33); // 13 + 20
  for (const z of added) { // each new zone
    assert.ok(z.lat > 43.80 && z.lat < 43.86 && z.lng > 18.25 && z.lng < 18.35, z.name); // inside Ilidža
    assert.ok(z.area, z.name); // every zone has an area
    assert.equal(z.is_accessible, false, z.name); // not in the sources, so not claimed
    assert.equal(z.has_ramp, false, z.name); // not in the sources, so not claimed
    assert.equal(z.time_limit_minutes, null, z.name); // not in the sources, so not claimed
    if (z.type === 'free') assert.equal(z.price_per_hour, 0, z.name); // free zones cost 0
  } // end of the loop
  const priced = added.filter((z) => z.type === 'paid' && z.price_per_hour !== null); // paid zones with a known price
  assert.deepEqual(priced.map((z) => [z.id, z.price_per_hour]), [[9, 1]]); // only one source states an hourly price
  const history = await pool.query('SELECT COUNT(*)::INT AS n FROM status_reports WHERE zone_id > 6'); // reports about the new zones
  assert.equal(history.rows[0].n, 0); // none in the demo data
}); // end of test

test('2.4 area filter and the list of areas', async () => { // one test case
  const all = await api('GET', '/zones'); // no filter
  assert.deepEqual([...all.body.areas].sort(), ['IUS', 'Lužani', 'Nedžarići', 'Pejton', 'Sokolović-kolonija', 'Stojčevac', 'Vrelo Bosne']); // every area once
  const pejton = await api('GET', '/zones?area=Pejton'); // one area
  assert.deepEqual(pejton.body.zones.map((z) => z.id).sort((a, b) => a - b), [7, 8, 12, 14, 15, 20, 21, 22, 23, 24, 25, 26]); // exactly its zones
  assert.ok(pejton.body.zones.every((z) => z.area === 'Pejton')); // and the field is in the answer
  assert.equal(pejton.body.areas.length, 7); // the list of areas is not filtered
  const accents = await api('GET', `/zones?area=${encodeURIComponent('Nedžarići')}`); // Bosnian letters in the address
  assert.deepEqual(accents.body.zones.map((z) => z.id), [10]); // works too
  const both = await api('GET', '/zones?area=Pejton&type=free'); // together with another filter
  assert.deepEqual(both.body.zones.map((z) => z.id).sort((a, b) => a - b), [14, 15, 22, 25]); // both conditions apply
  const none = await api('GET', `/zones?area=${encodeURIComponent("x' OR '1'='1")}`); // an attack attempt
  assert.equal(none.status, 200); // harmless ...
  assert.equal(none.body.zones.length, 0); // ... it is only a text that matches nothing
  assert.equal((await api('GET', `/zones?area=${'x'.repeat(81)}`)).status, 400); // too long
}); // end of test

test('2.4 a price that is not known stays not known', async () => { // one test case
  const admin = await login('admin@example.com', 'Admin123!'); // admin session
  const zone = (await api('GET', '/zones/7')).body.zone; // a paid zone without a price
  assert.equal(zone.type, 'paid'); // paid ...
  assert.equal(zone.pricePerHour, null); // ... but not 0: that would mean free
  const cheap = await api('GET', '/zones?maxPrice=1000'); // any known price
  assert.ok(!cheap.body.zones.some((z) => z.pricePerHour === null)); // unknown prices are left out
  assert.ok(cheap.body.zones.some((z) => z.id === 9)); // known ones are in

  const base1 = { name: 'Test 2.4', lat: 43.83, lng: 18.3, type: 'paid' }; // the smallest valid zone
  const created = await api('POST', '/zones', { cookie: admin, body: { ...base1, area: '  Otes  ' } }); // no price sent
  assert.equal(created.status, 201); // created
  assert.equal(created.body.zone.pricePerHour, null); // price not known
  assert.equal(created.body.zone.area, 'Otes'); // spaces removed
  const id = created.body.zone.id; // its number
  const free = await api('PUT', `/zones/${id}`, { cookie: admin, body: { ...base1, type: 'free', pricePerHour: null } }); // now a free zone
  assert.equal(free.body.zone.pricePerHour, 0); // free always means 0
  assert.equal(free.body.zone.area, null); // PUT replaces everything: no area sent
  const short = await api('PUT', `/zones/${id}`, { cookie: admin, body: { ...base1, area: 'x' } }); // one letter is not an area
  assert.equal(short.body.error.details.area, 'too_short'); // rejected with a reason
  await assert.rejects(pool.query("UPDATE zones SET price_per_hour = NULL WHERE id = $1", [id])); // the database refuses a free zone without a price
  assert.equal((await api('DELETE', `/zones/${id}`, { cookie: admin })).status, 204); // clean up

  const csv = await (await fetch(`${base}/admin/export?type=zones`, { headers: { Cookie: admin } })).text(); // the monthly zones CSV
  const line = csv.split(/\r?\n/).find((l) => l.includes('Parking Dr. Mustafe Pintola')); // the line of zone 7
  const cells = (text) => text.replace('\uFEFF', '').slice(1, -1).split('","'); // the values of a line: every value is in quotes
  const titles = cells(csv.split(/\r?\n/)[0]); // the column titles
  const column = (name) => cells(line)[titles.indexOf(name)]; // one value of the line
  assert.equal(column('area'), 'Pejton'); // the area is exported
  assert.equal(column('price_per_hour_km'), ''); // an unknown price is empty, not 0.00
}); // end of test

test('2.4 statistics count only known prices and list every zone with problems', async () => { // one test case
  const { body } = await api('GET', '/stats/avg-price'); // prices per type
  const paid = body.types.find((x) => x.type === 'paid'); // the paid zones
  assert.deepEqual([paid.avgPrice, paid.zoneCount, paid.pricedCount], [1, 11, 3]); // IUS A, IUS B and Terme Ilidža have a price (2.5: + Hotel Terme and SSST without one)
  const free = body.types.find((x) => x.type === 'free'); // the free zones
  assert.deepEqual([free.avgPrice, free.zoneCount, free.pricedCount], [0, 14, 14]); // all 0
  const before24 = (await api('GET', '/stats/problem-hotspots')).body.zones.length; // zones with problems now
  await pool.query("INSERT INTO problem_reports (zone_id, user_id, category, description) SELECT id, 2, 'other', 'Test 2.4 hotspot' FROM zones WHERE id > 6"); // one problem in each new zone
  const after24 = (await api('GET', '/stats/problem-hotspots')).body.zones.length; // zones with problems afterwards
  await pool.query("DELETE FROM problem_reports WHERE description = 'Test 2.4 hotspot'"); // clean up first
  assert.equal(after24, before24 + 33); // no longer cut off after 10
}); // end of test

test('2.5 the 20 new car parks: types, access and nothing invented', async () => { // one test case
  const { zones } = (await api('GET', '/zones')).body; // every zone
  const added = zones.filter((z) => z.id >= 20); // the new ones
  const ids = (list) => list.map((z) => z.id).sort((a, b) => a - b); // their numbers in order
  assert.equal(added.length, 20); // twenty
  assert.deepEqual(ids(added.filter((z) => z.type === 'paid')), [30, 31]); // Hotel Terme and SSST
  assert.deepEqual(ids(added.filter((z) => z.type === 'free')), [22, 25, 32, 38]); // ENMON, Mehmeda Mehmedbašića, Oaza and Panera
  assert.equal(added.filter((z) => z.type === 'unknown').length, 14); // the rest: nobody told us yet
  assert.ok(added.filter((z) => z.type !== 'free').every((z) => z.pricePerHour === null)); // no price was guessed
  assert.deepEqual(ids(zones.filter((z) => z.access === 'customers')), [22, 32, 38]); // ENMON, Oaza and Panera
  assert.deepEqual(ids(zones.filter((z) => z.access === 'residents')), [37]); // Vinka Šamarlića
  assert.equal(new Set(zones.map((z) => z.name)).size, 39); // no name is used twice
  assert.equal(new Set(zones.map((z) => `${z.lat},${z.lng}`)).size, 39); // no position is used twice
  const unknown = await api('GET', '/zones?type=unknown'); // the new filter
  assert.equal(unknown.body.zones.length, 14); // exactly those
  const free = await api('GET', '/zones?maxPrice=0'); // only free ones
  assert.ok(free.body.zones.every((z) => z.type !== 'unknown')); // "not known" is never shown as free
}); // end of test

test('2.5 admin: type "unknown" and who may park', async () => { // one test case
  const admin = await login('admin@example.com', 'Admin123!'); // admin session
  const base25 = { name: 'Test 2.5', lat: 43.83, lng: 18.3, type: 'unknown' }; // the smallest valid zone
  const created = await api('POST', '/zones', { cookie: admin, body: base25 }); // create it
  assert.equal(created.status, 201); // created
  const { id, access, pricePerHour } = created.body.zone; // its values
  assert.deepEqual([access, pricePerHour], ['public', null]); // everybody may park unless told otherwise; no price
  const priced = await api('PUT', `/zones/${id}`, { cookie: admin, body: { ...base25, pricePerHour: 2 } }); // a price without a type
  assert.equal(priced.status, 400); // refused ...
  assert.equal(priced.body.error.details.pricePerHour, 'unknown_zone_has_price'); // ... with a reason
  const odd = await api('PUT', `/zones/${id}`, { cookie: admin, body: { ...base25, access: 'friends' } }); // a rule that does not exist
  assert.equal(odd.body.error.details.access, 'invalid_choice'); // refused with a reason
  const changed = await api('PUT', `/zones/${id}`, { cookie: admin, body: { ...base25, type: 'paid', pricePerHour: 2, access: 'customers' } }); // now we know more
  assert.deepEqual([changed.body.zone.type, changed.body.zone.pricePerHour, changed.body.zone.access], ['paid', 2, 'customers']); // saved
  await assert.rejects(pool.query("UPDATE zones SET type = 'unknown' WHERE id = $1", [id])); // the database has the same rule
  await assert.rejects(pool.query("UPDATE zones SET access = 'friends' WHERE id = $1", [id])); // and only knows three access rules
  assert.equal((await api('DELETE', `/zones/${id}`, { cookie: admin })).status, 204); // clean up
  const { body } = await api('GET', '/stats/avg-price'); // the statistics
  const type = body.types.find((x) => x.type === 'unknown'); // the new type
  assert.deepEqual([type.avgPrice, type.zoneCount, type.pricedCount], [null, 14, 0]); // counted, but without a price
  const csv = await (await fetch(`${base}/admin/export?type=zones`, { headers: { Cookie: admin } })).text(); // the monthly zones CSV
  assert.ok(csv.split(/\r?\n/)[0].includes('"access"')); // the new column
  assert.ok(csv.split(/\r?\n/).find((l) => l.includes('Parking Oaza')).includes('"customers"')); // and its value
}); // end of test
