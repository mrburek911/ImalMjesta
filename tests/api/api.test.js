/**
 * api.test.js - automated tests of the real API against a real database.
 *
 * SAFETY: these tests DELETE and recreate all data, so they only ever use a
 * database whose name ends with "_test" (default: imalmjesta_final_test).
 * Create it once:  sudo -u postgres psql -c "CREATE DATABASE imalmjesta_final_test OWNER imalmjesta;"
 * Run with:        npm test
 *
 * Uses: server/app.js, server/db.js, server/utils/liveEvents.js
 * Used by: the command "npm test"
 */
import { test, before, after } from 'node:test'; // test = one test case, before / after = code that runs before the first and after the last test; all three belong to Node itself, no extra package is needed. import { a } from file = take the part with the name a out of that file
import assert from 'node:assert/strict'; // assert stops a test with an error if something is not as expected; "strict" means it compares with === (so 1 and "1" are different). without { } = the main thing ("export default") of that file
import { execFileSync } from 'node:child_process'; // starts scripts/db-reset.js as a separate program and waits until it is finished
import { once } from 'node:events'; // waits until something happens once, e.g. "listening" = the server is ready
import { fileURLToPath } from 'node:url'; // turns an address like file:///home/... into a normal path like /home/...

const TEST_DB = process.env.PGDATABASE_TEST || 'imalmjesta_final_test'; // process.env = the settings from outside; || takes the name on the right if nothing was set. const = a name whose value is set once
if (!TEST_DB.endsWith('_test')) throw new Error(`Refusing to run: "${TEST_DB}" does not end with "_test".`); // the most important line of this file: these tests delete everything, so any name without "_test" at the end stops them at once. throw = stop here and report an error. .endsWith() = does the text end with it?
process.env.PGDATABASE = TEST_DB; // set BEFORE the server code is loaded: server/config.js reads this value, and dotenv does not replace a value that already exists
const ROOT = fileURLToPath(new URL('../../', import.meta.url)); // import.meta.url is the address of this file; '../../' goes two folders up, to the project folder. new = make a new object of this kind

let server; // the HTTP server started for the tests; "let", because it gets its value later in before(). let = a name whose value may change later
let base; // the beginning of every address, e.g. "http://127.0.0.1:41234/api"
let pool; // the connections to the database, from server/db.js
let closeAllLiveClients; // a function of server/utils/liveEvents.js that ends all open live connections

before(async () => { // runs once before the first test; async, because it has to wait for several things. (x) => y = a short function: it gets x and gives back y
  execFileSync(process.execPath, ['scripts/db-reset.js'], { cwd: ROOT, env: process.env, stdio: 'pipe' }); // process.execPath = the Node program itself; it runs scripts/db-reset.js, which builds all tables again and fills in db/seed.sql, here in the TEST database
  const { default: app } = await import('../../server/app.js'); // import() inside a function loads the file only at this moment, after PGDATABASE has been set; "default: app" gives the default export the name app. await = wait for the answer before going on
  ({ pool } = await import('../../server/db.js')); // the same pool the app uses, so a test can look directly into the tables; the outer ( ) are needed because a line may not begin with { here
  ({ closeAllLiveClients } = await import('../../server/utils/liveEvents.js')); // loaded in the same way as the pool
  server = app.listen(0, '127.0.0.1'); // port 0 means: the system may choose any free port, so the tests never disturb a running app on port 3000; 127.0.0.1 = only this computer
  await once(server, 'listening'); // go on only when the server accepts requests
  base = `http://127.0.0.1:${server.address().port}/api`; // server.address().port is the number that the system has chosen. `text ${value}` = a text with values put into it
}); // end of before: } ends the function, ) ends before(, the semicolon ends the command

after(async () => { // runs once after the last test, also if some tests failed
  closeAllLiveClients?.(); // ends the live streams, otherwise the server could not stop; ?. does nothing if before() failed and there is no function
  server?.closeAllConnections(); // ends connections that the browser part (fetch) keeps open for later
  await new Promise((resolve) => server?.close(resolve) ?? resolve()); // close() calls resolve when the server has stopped; ?? resolve() goes on at once if there never was a server. new Promise = a result that comes later; resolve gives it, reject reports an error
  await pool?.end(); // closes the database connections; without this line the test program would not end
}); // end of after: } ends the function, ) ends after(, the semicolon ends the command

/**
 * Call the API.
 * @param {string} method HTTP method
 * @param {string} path e.g. "/zones"
 * @param {{body?: object, cookie?: string}} [options] JSON body and login cookie
 * @returns {Promise<{status: number, body: any, headers: Headers}>} the response
 */
async function api(method, path, { body, cookie } = {}) { // = {} means that the third value may be left out. async = a function that may wait with await; it gives back a promise
  const headers = {}; // an empty object, filled by the next two lines
  if (body !== undefined) headers['Content-Type'] = 'application/json'; // tells the server that the body is JSON; without it express.json() in server/app.js would not read the body. !== = is not the same. if (condition) = do it only when the condition is true
  if (cookie) headers.Cookie = cookie; // the cookie from login() below makes the server see a logged-in user
  const res = await fetch(`${base}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) }); // sends the request and waits for the answer; JSON.stringify turns the object into text. a ? b : c = if a is true take b, otherwise c. JSON.stringify makes text out of an object
  const text = await res.text(); // the answer as text; it is empty for the status 204
  return { status: res.status, body: text ? JSON.parse(text) : null, headers: res.headers }; // one small object for the tests; JSON.parse turns the text into an object, and null is used if there was no text. JSON.parse makes an object out of text. return = the result of the function
} // end of api: } ends the function api

/**
 * Log in and return the cookie to send with later requests.
 * @param {string} email the account
 * @param {string} password its password
 * @returns {Promise<string>} "imalmjesta_token=..."
 */
async function login(email, password) { // e.g. login('amra@example.com', 'Demo1234!'); the accounts come from db/seed.sql
  const res = await fetch(`${base}/auth/login`, { // the same request the page "Log in" sends
    method: 'POST', // POST, because something is sent to the server
    headers: { 'Content-Type': 'application/json' }, // the body is JSON
    body: JSON.stringify({ email, password }), // the object with e-mail and password as text
  }); // end of fetch: } ends the object, ) ends fetch(, the semicolon ends the command
  assert.equal(res.status, 200); // if this fails, the test stops here with a clear message. assert.equal(a, b) = the test fails if a and b are not the same
  return res.headers.getSetCookie()[0].split(';')[0]; // the cookie looks like "imalmjesta_token=...; Path=/; HttpOnly"; split(';')[0] keeps only the first part
} // end of login: } ends the function login

test('zones list: statuses after seeding and the new 2.1 fields', async () => { // checks GET /api/zones (server/controllers/zonesController.js) with the demo data
  const { status, body } = await api('GET', '/zones'); // the same request the map page sends when it opens. const { a, b } = x takes the parts a and b out of the object x
  assert.equal(status, 200); // 200 = "everything is fine"
  assert.equal(body.zones.length, 36); // 7 zones around IUS + 10 (2.4) + 19 (2.5) car parks in the rest of Ilidža
  const byId = Object.fromEntries(body.zones.map((z) => [z.id, z])); // map makes pairs [id, zone] and Object.fromEntries makes an object of them, so byId[3] is the zone with the number 3. .map() makes a new list by doing something with every element
  assert.equal(byId[1].status, 'full'); // IUS A: the demo reports say full
  assert.equal(byId[2].status, 'free'); // IUS B: the demo reports say free
  assert.equal(byId[3].status, 'crowded'); // Čarli: the demo reports say crowded
  assert.equal(byId[4].status, 'closed'); // the stadium: closed by a report or by its ramp schedule, depending on the time of the test
  assert.equal(byId[5].status, 'free'); // Močvara 1: the demo reports say free
  assert.equal(byId[6].status, 'unknown'); // Močvara 2: it only has reports that are too old, so nothing is known
  for (let id = 7; id <= 36; id += 1) assert.equal(byId[id].status, 'unknown'); // 2.4: a loop over the numbers 7 to 36; these zones have no invented reports. for (start; condition; step) = repeat as long as the condition is true. += adds to the value
  assert.equal(byId[1].accessibleSpots, null); // the field exists, but nobody has entered a number yet: null, not 0
  assert.ok('scheduledClosure' in byId[1]); // 'x' in object asks: does the object have this field?. assert.ok(x) = the test fails if x is not true. "in" = does the object have this property?
}); // end of test: } ends the function, ) ends test(, the semicolon ends the command

test('2.1 fading: a fresh report outweighs an old one from a more trusted user', async () => { // checks the "fading" of old reports in the SQL of server/utils/zoneStatus.js
  await pool.query( // writes two reports straight into the table, because the API would not allow an old time
    `INSERT INTO status_reports (zone_id, user_id, status, created_at, expires_at) VALUES -- direct insert for exact times
       (6, 2, 'full', now() - INTERVAL '28 minutes', now() + INTERVAL '2 minutes'), -- Amra (trust 34, weight 2.7) but 28 min old -> about 1.44
       (6, 3, 'free', now(), now() + INTERVAL '30 minutes')`, // Emir (trust 12, weight 1.6), brand new -> 1.6
  ); // end of query: ) ends pool.query(, the semicolon ends the command
  const { body } = await api('GET', '/zones/6'); // now ask the API what it makes of them
  assert.equal(body.zone.status, 'free'); // without fading, Amra's older "full" (weight 2.7) would win; with it, Emir's new "free" does
  await pool.query('DELETE FROM status_reports WHERE zone_id = 6 AND expires_at > now()'); // takes the two reports away, so the next tests find zone 6 as it was. await = wait for the answer before going on
}); // end of test: } ends the function, ) ends test(, the semicolon ends the command

test('2.1 typical occupancy returns 24 hours for a weekday', async () => { // checks GET /zones/:id/typical, which the bars under "Typical occupancy" are made of. (x) => y = a short function: it gets x and gives back y
  const { status, body } = await api('GET', '/zones/1/typical?day=2'); // day 2 = Tuesday (1 = Monday ... 7 = Sunday)
  assert.equal(status, 200); // the request was accepted
  assert.equal(body.day, 2); // the answer repeats the day that was asked for
  assert.equal(body.hours.length, 24); // one element for each hour from 0 to 23
  assert.ok(body.hours.some((h) => h.usual !== null)); // some() = at least one element fulfils the condition; the 8 weeks of demo history give a result for some hours. .some() = does at least one element fit?
  assert.ok(body.today >= 1 && body.today <= 7); // the server also says which weekday it is today, a number from 1 to 7. && = and. >= = bigger or equal
  const bad = await api('GET', '/zones/1/typical?day=8'); // there is no eighth weekday
  assert.equal(bad.status, 400); // 400 = "your request is wrong"
  const missing = await api('GET', '/zones/999/typical'); // a zone that does not exist
  assert.equal(missing.status, 404); // 404 = "not found"
}); // end of test: } ends the function, ) ends test(, the semicolon ends the command

test('2.1 ramp schedule closes a zone while it applies', async () => { // checks server/controllers/rampSchedulesController.js and that the plan changes the status of the zone
  const admin = await login('admin@example.com', 'Admin123!'); // an admin may change the plan
  const driver = await login('tarik@example.com', 'Demo1234!'); // a normal driver may not
  const { body: today } = await api('GET', '/zones/5/typical'); // the server's own weekday in Sarajevo is used, so the test works in every time zone

  const noRamp = await api('POST', '/zones/5/ramp-schedule', { cookie: admin, body: { weekday: today.today, startsAt: '00:00', endsAt: '24:00' } }); // zone 5 has no ramp, so a plan makes no sense there
  assert.equal(noRamp.status, 400); // the server refuses it ...
  assert.equal(noRamp.body.error.code, 'NO_RAMP'); // ... with its own code, which the app turns into a readable sentence

  await pool.query('UPDATE zones SET has_ramp = TRUE WHERE id = 5'); // gives zone 5 a ramp, only for this test
  const forbidden = await api('POST', '/zones/5/ramp-schedule', { cookie: driver, body: { weekday: 1, startsAt: '08:00', endsAt: '09:00' } }); // a driver tries to do the work of an admin
  assert.equal(forbidden.status, 403); // 403 = "I know who you are, but you may not do this"

  const reversed = await api('POST', '/zones/5/ramp-schedule', { cookie: admin, body: { weekday: 1, startsAt: '10:00', endsAt: '09:00' } }); // 10:00 to 09:00: the end lies before the start
  assert.equal(reversed.body.error.details.endsAt, 'end_before_start'); // "details" names the wrong field and the reason; the form shows it next to that field
  const badTime = await api('POST', '/zones/5/ramp-schedule', { cookie: admin, body: { weekday: 1, startsAt: '25:00', endsAt: '26:00' } }); // a day has no 25th hour
  assert.equal(badTime.body.error.details.startsAt, 'invalid_time'); // the reason belongs to the field startsAt

  const created = await api('POST', '/zones/5/ramp-schedule', { cookie: admin, body: { weekday: today.today, startsAt: '00:00', endsAt: '24:00', note: 'Test' } }); // a correct plan: closed the whole day today
  assert.equal(created.status, 201); // 201 = "a new thing was made"
  const entryId = created.body.schedule[0].id; // needed below to delete it again
  const closed = await api('GET', '/zones/5'); // read the zone the way the page does
  assert.equal(closed.body.zone.status, 'closed'); // the plan is stronger than the reports, which say "free"
  assert.deepEqual(closed.body.zone.scheduledClosure, { until: '24:00', note: 'Test' }); // deepEqual compares objects by their content; this is what the panel shows: until when and why
  assert.equal(closed.body.zone.rampSchedule.length, 1); // the plan is part of the zone's details

  const removed = await api('DELETE', `/zones/5/ramp-schedule/${entryId}`, { cookie: admin }); // the admin takes the plan away. `text ${value}` = a text with values put into it
  assert.equal(removed.status, 204); // 204 = "done, there is nothing to send back". assert.equal(a, b) = the test fails if a and b are not the same
  const open = await api('GET', '/zones/5'); // read the zone once more
  assert.equal(open.body.zone.status, 'free'); // now the reports count again
  assert.equal(open.body.zone.scheduledClosure, null); // no closure is running now
  await pool.query('UPDATE zones SET has_ramp = FALSE WHERE id = 5'); // puts zone 5 back as it was before the test
}); // end of test: } ends the function, ) ends test(, the semicolon ends the command

test('2.1 accessible spots are saved only for accessible zones', async () => { // checks that the number of accessible spots is saved only where it makes sense
  const admin = await login('admin@example.com', 'Admin123!'); // only an admin may change zones
  const { body: z1 } = await api('GET', '/zones/1'); // z1 is another name for "body"; it holds the present data of IUS A. const { a, b } = x takes the parts a and b out of the object x
  const base1 = { ...z1.zone }; // {...x} copies all fields into a new object. ... = copy all parts into here
  const ok = await api('PUT', '/zones/1', { cookie: admin, body: { ...base1, accessibleSpots: 3 } }); // PUT sends the whole zone again, here with one changed field
  assert.equal(ok.status, 200); // accepted
  assert.equal(ok.body.zone.accessibleSpots, 3); // the answer already contains the new number
  const zero = await api('PUT', '/zones/1', { cookie: admin, body: { ...base1, accessibleSpots: 0 } }); // "accessible, but 0 spots" would contradict itself
  assert.equal(zero.body.error.details.accessibleSpots, 'too_small'); // the server's rule says: at least 1
  const { body: z3 } = await api('GET', '/zones/3'); // Čarli is not marked as accessible
  const ignored = await api('PUT', '/zones/3', { cookie: admin, body: { ...z3.zone, accessibleSpots: 5 } }); // sends a number anyway
  assert.equal(ignored.body.zone.accessibleSpots, null); // the server did not save it
}); // end of test: } ends the function, ) ends test(, the semicolon ends the command

test('2.1 alerts: public list, admin create/delete, validation', async () => { // checks server/controllers/alertsController.js: who may do what, and which input is refused
  const admin = await login('admin@example.com', 'Admin123!'); // may create and delete
  const driver = await login('lejla@example.com', 'Demo1234!'); // may only read
  const pub = await api('GET', '/alerts'); // without any login
  assert.equal(pub.status, 200); // allowed for everybody
  assert.ok(pub.body.alerts.some((a) => a.message.startsWith('Demo'))); // startsWith('Demo'): the announcement from db/seed.sql is there. assert.ok(x) = the test fails if x is not true

  const start = new Date(Date.now() + 60 * 60 * 1000).toISOString(); // Date.now() is the time in milliseconds; 60 * 60 * 1000 = one hour; toISOString() writes it as text for JSON. new Date() = a moment in time
  const end = new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString(); // the same with three hours
  const guestAll = await api('GET', '/alerts/all'); // the admin's list, asked for without a login. await = wait for the answer before going on
  assert.equal(guestAll.status, 401); // 401 = "log in first"
  const byDriver = await api('POST', '/alerts', { cookie: driver, body: { message: 'Hi there', startsAt: start, endsAt: end } }); // a driver tries to write an announcement
  assert.equal(byDriver.status, 403); // 403 = not allowed for this role

  const reversed = await api('POST', '/alerts', { cookie: admin, body: { message: 'Test', startsAt: end, endsAt: start } }); // start and end are swapped on purpose
  assert.equal(reversed.body.error.details.endsAt, 'end_before_start'); // the form can show the reason at the field "end"
  const past = await api('POST', '/alerts', { cookie: admin, body: { message: 'Test', startsAt: '2020-01-01T10:00:00Z', endsAt: '2020-01-01T12:00:00Z' } }); // an announcement that was over years ago
  assert.equal(past.body.error.details.endsAt, 'in_the_past'); // nobody would ever see it, so it is refused
  const badDate = await api('POST', '/alerts', { cookie: admin, body: { message: 'Test', startsAt: 'tomorrow', endsAt: end } }); // a word instead of a date
  assert.equal(badDate.body.error.details.startsAt, 'invalid_date'); // the reason for the field startsAt
  const badZone = await api('POST', '/alerts', { cookie: admin, body: { message: 'Test', zoneId: 999, startsAt: start, endsAt: end } }); // there is no zone with the number 999
  assert.equal(badZone.body.error.details.zoneId, 'invalid_choice'); // the reason for the field zoneId

  const created = await api('POST', '/alerts', { cookie: admin, body: { message: 'Match on Saturday', zoneId: 4, startsAt: start, endsAt: end } }); // now everything is right
  assert.equal(created.status, 201); // 201 = it was made
  assert.equal(created.body.alert.zoneName, 'Stadion FK Igman parking'); // the server adds the zone's name to its number (JOIN in the SQL)
  assert.equal(created.body.alert.isActive, false); // it begins in one hour, so it is not active yet
  const listed = await api('GET', '/alerts'); // the public list again
  assert.ok(listed.body.alerts.some((a) => a.id === created.body.alert.id)); // announcements of the near future are already shown. .some() = does at least one element fit?. (x) => y = a short function: it gets x and gives back y
  const deleted = await api('DELETE', `/alerts/${created.body.alert.id}`, { cookie: admin }); // the admin takes it away
  assert.equal(deleted.status, 204); // 204 = done
  const again = await api('DELETE', `/alerts/${created.body.alert.id}`, { cookie: admin }); // the same request a second time
  assert.equal(again.status, 404); // there is nothing left to delete
}); // end of test: } ends the function, ) ends test(, the semicolon ends the command

test('2.1 live updates: a new report is announced at once', async () => { // checks GET /api/live (server/utils/liveEvents.js), from which the map learns about new reports
  const controller = new AbortController(); // abort() on this object ends the request later. new = make a new object of this kind
  const res = await fetch(`${base}/live`, { signal: controller.signal }); // this request stays open; the browser does the same with EventSource in client/src/context/LiveUpdatesContext.jsx
  assert.equal(res.status, 200); // the stream was opened
  assert.match(res.headers.get('content-type'), /text\/event-stream/); // assert.match checks a text with a pattern; text/event-stream is the type of Server-Sent Events. /.../ = a pattern that a text can be compared with
  const reader = res.body.getReader(); // a reader gives us the answer piece by piece, because it never ends
  const decoder = new TextDecoder(); // the pieces are bytes; the decoder makes letters of them. new = make a new object of this kind
  let received = ''; // the text grows with every piece. let = a name whose value may change later

  /** Read until the text contains "needle" (or fail after 5 seconds). */
  async function waitFor(needle) { // needle = the text we are looking for (as in "a needle in a haystack"). async = a function that may wait with await; it gives back a promise
    const deadline = Date.now() + 5000; // now + 5000 milliseconds
    while (!received.includes(needle)) { // ! = not: as long as the text is not there yet. while = repeat as long as the condition is true. .includes() = is it in there?
      if (Date.now() > deadline) throw new Error(`Timed out waiting for ${needle}`); // so a mistake in the app cannot make the test wait for ever. throw = stop here and report an error. new = make a new object of this kind
      const { value, done } = await reader.read(); // waits for the next piece: value = the bytes, done = true at the end
      if (done) throw new Error('Stream ended'); // this stream should never end by itself
      received += decoder.decode(value, { stream: true }); // += adds to the end; stream: true, because a letter may be cut in two between two pieces. += adds to the value
    } // end of while: } ends the loop
  } // end of waitFor: } ends the function waitFor

  await waitFor('event: hello'); // the server greets every new listener with "hello"
  const driver = await login('emir@example.com', 'Demo1234!'); // somebody who may send a report
  const report = await api('POST', '/status-reports', { cookie: driver, body: { zoneId: 3, status: 'free' } }); // the same request as the buttons in the zone panel
  assert.equal(report.status, 201); // it was saved. assert.equal(a, b) = the test fails if a and b are not the same
  await waitFor('event: zones'); // the open stream has told us at once, without asking
  assert.match(received, /"zoneId":3/); // the message names the zone that has changed
  controller.abort(); // ends the open request, otherwise the server could not stop
}); // end of test: } ends the function, ) ends test(, the semicolon ends the command

test('existing rules still hold: cooldown, ramp-only closed, errors', async () => { // checks that the basic rules of the earlier versions still work
  const driver = await login('tarik@example.com', 'Demo1234!'); // somebody who may send reports
  const first = await api('POST', '/status-reports', { cookie: driver, body: { zoneId: 2, status: 'free' } }); // the first report for zone 2
  assert.equal(first.status, 201); // it is accepted
  const second = await api('POST', '/status-reports', { cookie: driver, body: { zoneId: 2, status: 'full' } }); // the same driver, the same zone, a few milliseconds later
  assert.equal(second.status, 429); // 429 = "too often": there is a waiting time between two reports for the same zone
  const closed = await api('POST', '/status-reports', { cookie: driver, body: { zoneId: 3, status: 'closed' } }); // "Closed (ramp down)" makes sense only for zones that have a ramp
  assert.equal(closed.body.error.details.status, 'closed_not_allowed'); // the reason for the field status
  const guest = await api('POST', '/status-reports', { body: { zoneId: 2, status: 'free' } }); // a request without a cookie
  assert.equal(guest.status, 401); // guests may look, but not report
  const wrong = await api('POST', '/auth/login', { body: { email: 'amra@example.com', password: 'wrong-password' } }); // the e-mail exists, the password is wrong
  assert.equal(wrong.body.error.code, 'WRONG_CREDENTIALS'); // the same answer as for an unknown e-mail, so nobody can find out who has an account
  const unknown = await api('GET', '/does-not-exist'); // an address that the API does not know
  assert.equal(unknown.status, 404); // the answer is a normal error ...
  assert.equal(unknown.body.error.code, 'NOT_FOUND'); // ... in the same form as all others (server/middleware/errorHandler.js)
}); // end of test: } ends the function, ) ends test(, the semicolon ends the command

test('2.2 arrival forecast: rules, validation and 404', async () => { // checks GET /zones/:id/forecast (server/utils/forecast.js has the rules)
  const near = await api('GET', '/zones/2/forecast?minutes=10'); // the driver will be there in 10 minutes. await = wait for the answer before going on
  assert.equal(near.status, 200); // accepted
  assert.equal(near.body.status, 'free'); // for such a short time the present status is the best answer
  assert.equal(near.body.basis, 'current'); // "basis" says what the answer is based on; the app shows a fitting sentence
  assert.ok(near.body.arrivalDay >= 1 && near.body.arrivalDay <= 7); // && = both conditions must be true. assert.ok(x) = the test fails if x is not true. >= = bigger or equal
  assert.ok(near.body.arrivalHour >= 0 && near.body.arrivalHour <= 23); // the hours of a day are 0 to 23. <= = smaller or equal
  const later = await api('GET', '/zones/2/forecast'); // without ?minutes= the server takes its own default
  assert.equal(later.body.minutes, 20); // the default is 20
  assert.ok(['typical', 'current', 'none'].includes(later.body.basis)); // three answers are possible, because the demo history is different for every hour
  const tooFar = await api('GET', '/zones/2/forecast?minutes=500'); // more than two hours ahead: nobody can say that
  assert.equal(tooFar.body.error.details.minutes, 'too_large'); // the reason for the field minutes
  const missing = await api('GET', '/zones/999/forecast'); // a zone that does not exist
  assert.equal(missing.status, 404); // 404 = not found
}); // end of test: } ends the function, ) ends test(, the semicolon ends the command

test('2.2 forecast: a planned closure at the arrival time wins', async () => { // checks that a planned ramp closure is stronger than every other information
  await pool.query('UPDATE zones SET has_ramp = TRUE WHERE id = 5'); // only for this test
  const { rows } = await pool.query( // the database calculates the weekday, so it is the same clock the server uses; { rows } takes the list of results. const { a, b } = x takes the parts a and b out of the object x
    `SELECT EXTRACT(ISODOW FROM (now() + INTERVAL '30 minutes') AT TIME ZONE 'Europe/Sarajevo')::INT AS day`, // 1 ... 7
  ); // end of query: ) ends pool.query(, the semicolon ends the command
  await pool.query( // written straight into the table
    `INSERT INTO ramp_schedules (zone_id, weekday, starts_at, ends_at) VALUES (5, $1, '00:00', '24:00')`, // $1 is a gap for a value; the value itself is sent separately, so it can never become part of the SQL command
    [rows[0].day], // the weekday for the gap $1
  ); // end of query: ) ends pool.query(, the semicolon ends the command
  const res = await api('GET', '/zones/5/forecast?minutes=30'); // arrival in 30 minutes, inside the closed time. const = a name whose value is set once
  assert.equal(res.body.status, 'closed'); // the reports say "free", but the ramp will be down
  assert.equal(res.body.basis, 'schedule'); // the app then shows the sentence about the ramp
  assert.equal(res.body.scheduledUntil, '24:00'); // 24:00 = until midnight
  await pool.query('DELETE FROM ramp_schedules WHERE zone_id = 5'); // takes the plan away
  await pool.query('UPDATE zones SET has_ramp = FALSE WHERE id = 5'); // zone 5 is as it was before
}); // end of test: } ends the function, ) ends test(, the semicolon ends the command

test('2.2 payment note and places to pay', async () => { // checks the payment text of a zone and the "KM" points on the map (server/controllers/payPointsController.js). (x) => y = a short function: it gets x and gives back y
  const admin = await login('admin@example.com', 'Admin123!'); // may change prices and points
  const driver = await login('lejla@example.com', 'Demo1234!'); // may not
  const { body: z1 } = await api('GET', '/zones/1'); // the present data of IUS A
  assert.match(z1.zone.paymentNote, /KM/); // /KM/ = somewhere in the text stand the letters KM. /.../ = a pattern that a text can be compared with
  assert.deepEqual(z1.zone.payPoints, []); // [] = an empty list. assert.deepEqual compares lists and objects by their content

  const longNote = await api('PUT', '/zones/1', { cookie: admin, body: { ...z1.zone, paymentNote: 'x'.repeat(301) } }); // 'x'.repeat(301) makes a text of 301 letters; 300 are allowed. ... = copy all parts into here
  assert.equal(longNote.body.error.details.paymentNote, 'too_long'); // the reason for the field paymentNote
  const changed = await api('PUT', '/zones/1', { cookie: admin, body: { ...z1.zone, paymentNote: 'Cash only' } }); // a short text
  assert.equal(changed.body.zone.paymentNote, 'Cash only'); // it was saved

  const point = { lat: z1.zone.lat + 0.0002, lng: z1.zone.lng }; // 0.0002 degrees of latitude are about 22 metres
  const byDriver = await api('POST', '/zones/1/pay-points', { cookie: driver, body: point }); // a driver tries to add a point
  assert.equal(byDriver.status, 403); // 403 = only for admins. assert.equal(a, b) = the test fails if a and b are not the same
  const far = await api('POST', '/zones/1/pay-points', { cookie: admin, body: { lat: z1.zone.lat + 0.05, lng: z1.zone.lng } }); // 0.05 degrees are about 5.5 kilometres
  assert.equal(far.body.error.details.lat, 'too_far'); // a place to pay must be near its zone, so this is surely a typing mistake
  const created = await api('POST', '/zones/1/pay-points', { cookie: admin, body: { ...point, note: 'By the entrance' } }); // a correct point with a short note
  assert.equal(created.status, 201); // it was made
  assert.equal(created.body.payPoints.length, 1); // the answer is the new list of this zone
  const pointId = created.body.payPoints[0].id; // needed to delete it below

  const all = await api('GET', '/pay-points'); // all points of all zones, for the map
  assert.equal(all.status, 200); // everybody may see them
  assert.deepEqual(all.body.payPoints.map((p) => [p.zoneName, p.note]), [['IUS Parking A', 'By the entrance']]); // map takes only the two fields we want to compare. .map() makes a new list by doing something with every element
  const zone = await api('GET', '/zones/1'); // the details of one zone contain the points too
  assert.equal(zone.body.zone.payPoints[0].lat, point.lat); // a number and not a text, and nothing was rounded

  const wrongZone = await api('DELETE', `/zones/2/pay-points/${pointId}`, { cookie: admin }); // the number of the point is right, but the zone in the address is wrong. `text ${value}` = a text with values put into it
  assert.equal(wrongZone.status, 404); // so nothing is deleted by mistake
  const removed = await api('DELETE', `/zones/1/pay-points/${pointId}`, { cookie: admin }); // now with the right zone
  assert.equal(removed.status, 204); // 204 = done
  await api('PUT', '/zones/1', { cookie: admin, body: { ...z1.zone } }); // writes the first data back, so later tests find the old text
}); // end of test: } ends the function, ) ends test(, the semicolon ends the command

test('2.3 no photos and no reports about other people', async () => { // checks the rule of version 2.3: a report is about a place, never about a person, and there are no photos
  const admin = await login('admin@example.com', 'Admin123!'); // may read all reports
  const driver = await login('amra@example.com', 'Demo1234!'); // sends the reports
  const report = (category) => api('POST', '/problem-reports', { cookie: driver, body: { zoneId: 3, category, description: 'Test description' } }); // a small helper with one gap: the category

  for (const removed of ['accessible_misuse', 'overcharging']) { // a loop over the two categories that were removed in 2.3. for (... of list) = do this once for every element
    const res = await report(removed); // sends a report with the old category. await = wait for the answer before going on
    assert.equal(res.status, 400); // refused
    assert.equal(res.body.error.details.category, 'invalid_choice'); // the category is not in the list any more
  } // end of the loop: } ends the loop
  await assert.rejects( // assert.rejects expects that the promise fails; if it worked, the test would fail
    pool.query("INSERT INTO problem_reports (zone_id, user_id, category, description) VALUES (3, 1, 'accessible_misuse', 'Direct insert')"), // goes around the API, straight to the table
    { code: '23514' }, // 23514 is PostgreSQL's number for "a CHECK rule was broken" (db/schema.sql)
  ); // end of rejects: ) ends assert.rejects(, the semicolon ends the command

  const ok = await report('accessible_blocked'); // "something blocks an accessible spot" says nothing about a person, so it is allowed
  await pool.query('DELETE FROM problem_reports WHERE id = $1', [ok.body.report?.id ?? 0]); // deleted before the check, so it is gone even if the check fails; ?? 0 deletes nothing if there is no number. ?. = stop without an error if the part before it is missing
  assert.equal(ok.status, 201); // it was saved
  assert.deepEqual(Object.keys(ok.body.report).sort(), ['category', 'createdAt', 'description', 'id', 'status', 'zoneId']); // the exact list of fields: if a photo field came back, this line would notice it. Object.keys = the list of the names. .sort() puts a list in order

  const form = new FormData(); // FormData is how web pages send files. new = make a new object of this kind
  form.append('zoneId', '3'); // which zone
  form.append('category', 'broken_meter'); // which problem
  form.append('description', 'Machine is broken'); // the description
  form.append('photo', new Blob([Buffer.from([0x89, 0x50, 0x4e, 0x47])], { type: 'image/png' }), 'x.png'); // the four bytes with which every PNG picture begins, sent as a file. new = make a new object of this kind
  const multipart = await fetch(`${base}/problem-reports`, { method: 'POST', headers: { Cookie: driver }, body: form }); // fetch chooses the matching Content-Type for a FormData by itself
  assert.equal(multipart.status, 400); // the server reads only JSON, so it sees an empty request and refuses it
  assert.equal((await api('POST', '/problem-reports/4/after-photo', { cookie: admin })).status, 404); // this address existed until 2.2
  const uploads = await fetch(`${base.replace(/\/api$/, '')}/uploads/test.png`, { headers: { Cookie: admin } }); // replace cuts "/api" off the end of the address ($ = end)
  assert.ok(!uploads.headers.get('content-type')?.startsWith('image/')); // no picture is served there; at most the normal page of the app comes back. assert.ok(x) = the test fails if x is not true. .startsWith() = does the text begin with it?
  await uploads.arrayBuffer(); // a body that is not read would keep the connection busy

  const columns = await pool.query("SELECT column_name FROM information_schema.columns WHERE table_name = 'problem_reports' AND column_name LIKE '%photo%'"); // information_schema is PostgreSQL's own list of all tables and columns; % stands for any letters
  assert.equal(columns.rowCount, 0); // no column with "photo" in its name
  const list = await api('GET', '/problem-reports', { cookie: admin }); // the list for the admin page
  assert.ok(list.body.reports.every((r) => !('photoUrl' in r) && !('afterPhotoUrl' in r))); // every() = all elements fulfil the condition. && = and. ! = not
  const profile = await api('GET', '/users/me/profile', { cookie: await login('tarik@example.com', 'Demo1234!') }); // the page "My profile" of a driver who has sent problem reports
  assert.ok(profile.body.problemReports.length > 0); // otherwise the next line would check nothing
  assert.ok(profile.body.problemReports.every((r) => !('afterPhotoUrl' in r))); // no picture address there either. (x) => y = a short function: it gets x and gives back y. "in" = does the object have this property?
  const csv = await fetch(`${base}/admin/export?type=problems`, { headers: { Cookie: admin } }); // the file that the admin can download
  const csvText = await csv.text(); // its content as text
  assert.ok(csvText.includes('reporter_id') && !csvText.includes('has_photo')); // the column with the reporter's number exists, the one for photos does not. .includes() = is it in there?
}); // end of test: } ends the function, ) ends test(, the semicolon ends the command

test('2.2 admin dashboard and problem map', async () => { // checks server/controllers/dashboardController.js: the numbers at the top of the admin page and the problem map
  const admin = await login('admin@example.com', 'Admin123!'); // may see it
  const driver = await login('emir@example.com', 'Demo1234!'); // may not see it
  assert.equal((await api('GET', '/admin/dashboard', { cookie: driver })).status, 403); // 403 = only for admins
  const dash = await api('GET', '/admin/dashboard', { cookie: admin }); // all numbers in one answer
  assert.equal(dash.status, 200); // accepted. assert.equal(a, b) = the test fails if a and b are not the same
  assert.equal(dash.body.openProblems, 5); // the demo data has 5 open problems
  assert.equal(dash.body.inProgressProblems, 2); // and 2 that somebody is working on
  assert.ok(dash.body.reportsToday >= 1); // >= 1, because the tests above have sent reports today
  assert.ok(dash.body.busiestZone && dash.body.busiestZone.reports >= 1); // there is a zone with the most reports
  assert.equal(Object.values(dash.body.zonesByStatus).reduce((a, b) => a + b, 0), 36); // reduce adds up all numbers, starting with 0: every one of the 36 zones is counted exactly once. Object.values = the list of the values
  assert.ok(dash.body.fullOrClosed.every((z) => ['full', 'closed'].includes(z.status))); // includes() asks: is the value in the list?

  const acc = await api('GET', '/admin/problem-map?group=accessible&days=30', { cookie: admin }); // only problems with accessible spots from the last 30 days
  assert.deepEqual(acc.body.zones.map((z) => [z.zoneId, z.total, z.unresolved]), [[1, 1, 1], [2, 1, 1]]); // every zone becomes [number, all problems, not solved yet]: IUS A has one open, IUS B one in progress. assert.deepEqual compares lists and objects by their content
  assert.equal(typeof acc.body.zones[0].lat, 'number'); // the map needs numbers to place the circles. typeof = which kind of value is it?
  const year = await api('GET', '/admin/problem-map?group=accessible&days=365', { cookie: admin }); // the same for a whole year
  assert.deepEqual(year.body.zones.map((z) => [z.zoneId, z.total, z.unresolved]), [[1, 2, 1], [2, 1, 1]]); // now a solved problem from 40 days ago is counted too. .map() makes a new list by doing something with every element
  const odd = await api('GET', '/admin/problem-map?days=7', { cookie: admin }); // 7 days is not one of the choices
  assert.equal(odd.body.days, 90); // so the server takes 90 days
  const bad = await api('GET', '/admin/problem-map?group=nonsense', { cookie: admin }); // a group that does not exist
  assert.equal(bad.body.error.details.group, 'invalid_choice'); // the reason for the field group
}); // end of test: } ends the function, ) ends test(, the semicolon ends the command

test('2.4 seeded zones: ids 1-6 unchanged, the new zones have no invented data', async () => { // checks the real car parks in db/seed.sql: nothing may be claimed that no source has said
  const { rows } = await pool.query('SELECT * FROM zones ORDER BY id'); // read directly from the table, in the order of the numbers. const { a, b } = x takes the parts a and b out of the object x
  assert.deepEqual(rows.slice(0, 6).map((z) => z.name), ['IUS Parking A', 'IUS Parking B', 'Sportsko rekreativni centar Čarli Emir Bogunić parking', 'Stadion FK Igman parking', 'Močvara 1', 'Močvara 2']); // slice(0, 6) = the first six; their numbers must never change, because reports refer to them
  const added = rows.slice(6); // slice(6) = everything from the seventh on
  assert.equal(added.length, 30); // 1 is Free Parking, 10 came with 2.4 and 19 with 2.5
  for (const z of added) { // checks each one
    assert.ok(z.lat > 43.80 && z.lat < 43.86 && z.lng > 18.25 && z.lng < 18.35, z.name); // a rectangle around Ilidža; the last value is the text that is shown if the check fails
    assert.ok(z.area, z.name); // a text that is not empty counts as true
    assert.equal(z.is_accessible, false, z.name); // we do not know it, so we do not claim it
    assert.equal(z.has_ramp, false, z.name); // the same for the ramp
    assert.equal(z.time_limit_minutes, null, z.name); // the same for the time limit: null = not known
    if (z.type === 'free') assert.equal(z.price_per_hour, 0, z.name); // free always means a price of 0. === = is exactly the same. if (condition) = do it only when the condition is true
  } // end of the loop: } ends the loop
  const priced = added.filter((z) => z.type === 'paid' && z.price_per_hour !== null); // !== null = the price is known. .filter() keeps only the elements for which the condition is true
  assert.deepEqual(priced.map((z) => [z.id, z.price_per_hour]), [[10, 1]]); // only zone 10 (Terme Ilidža) has a source that states a price: 1 KM per hour
  const history = await pool.query('SELECT COUNT(*)::INT AS n FROM status_reports WHERE zone_id > 6'); // COUNT(*) counts the rows; ::INT makes a normal number of it. await = wait for the answer before going on
  assert.equal(history.rows[0].n, 0); // we do not invent reports about real places
}); // end of test: } ends the function, ) ends test(, the semicolon ends the command

test('2.4 area filter and the list of areas', async () => { // checks the filter "area" of the map
  const all = await api('GET', '/zones'); // every zone
  assert.deepEqual([...all.body.areas].sort(), ['IUS', 'Lužani', 'Pejton', 'Sokolović-kolonija']); // [...list] copies the list, because sort() would change the original. .sort() puts a list in order. ... = copy all parts into here
  const pejton = await api('GET', '/zones?area=Pejton'); // ?area= is part of the address
  assert.deepEqual(pejton.body.zones.map((z) => z.id).sort((a, b) => a - b), [8, 9, 12, 13, 14, 18, 19, 20, 21, 22, 23]); // (a, b) => a - b sorts by size; without it, sort() would put 12 before 7
  assert.ok(pejton.body.zones.every((z) => z.area === 'Pejton')); // every zone in the answer really lies in Pejton
  assert.equal(pejton.body.areas.length, 4); // the select must still offer all four areas
  const accents = await api('GET', `/zones?area=${encodeURIComponent('Sokolović-kolonija')}`); // encodeURIComponent writes the letter ž in a form that is allowed in an address. `text ${value}` = a text with values put into it
  assert.deepEqual(accents.body.zones.map((z) => z.id).sort((a, b) => a - b), [17, 35, 36]); // three zones lie in Sokolović-kolonija
  const both = await api('GET', '/zones?area=Pejton&type=free'); // & joins two filters
  assert.deepEqual(both.body.zones.map((z) => z.id).sort((a, b) => a - b), [13, 14, 20, 23]); // only zones that fulfil both conditions
  const none = await api('GET', `/zones?area=${encodeURIComponent("x' OR '1'='1")}`); // tries to change the SQL command by means of a quotation mark
  assert.equal(none.status, 200); // a normal answer ...
  assert.equal(none.body.zones.length, 0); // ... because the text is only compared with the names of the areas
  assert.equal((await api('GET', `/zones?area=${'x'.repeat(81)}`)).status, 400); // 80 letters are the limit. .repeat(n) = the text n times
}); // end of test: } ends the function, ) ends test(, the semicolon ends the command

test('2.4 a price that is not known stays not known', async () => { // checks the difference between "costs nothing" (0) and "we do not know" (null)
  const admin = await login('admin@example.com', 'Admin123!'); // creates and changes the test zone
  const zone = (await api('GET', '/zones/8')).body.zone; // zone 8 is a paid car park whose price nobody has told us
  assert.equal(zone.type, 'paid'); // it is known that one has to pay ...
  assert.equal(zone.pricePerHour, null); // ... but not how much; 0 would be shown as "free"
  const cheap = await api('GET', '/zones?maxPrice=1000'); // the filter "maximum price"
  assert.ok(!cheap.body.zones.some((z) => z.pricePerHour === null)); // an unknown price cannot be "at most 1000", so these zones are left out. assert.ok(x) = the test fails if x is not true. .some() = does at least one element fit?
  assert.ok(cheap.body.zones.some((z) => z.id === 10)); // zone 10 has a known price and is in the list. (x) => y = a short function: it gets x and gives back y

  const base1 = { name: 'Test 2.4', lat: 43.83, lng: 18.3, type: 'paid' }; // only the fields that must be there
  const created = await api('POST', '/zones', { cookie: admin, body: { ...base1, area: '  Otes  ' } }); // with spaces around the name of the area, as somebody could type it
  assert.equal(created.status, 201); // it was made
  assert.equal(created.body.zone.pricePerHour, null); // nothing was sent, so nothing is claimed
  assert.equal(created.body.zone.area, 'Otes'); // the server cuts off the spaces
  const id = created.body.zone.id; // needed for the next requests
  const free = await api('PUT', `/zones/${id}`, { cookie: admin, body: { ...base1, type: 'free', pricePerHour: null } }); // the type is changed to "free" and no price is sent
  assert.equal(free.body.zone.pricePerHour, 0); // the server puts 0 there by itself. assert.equal(a, b) = the test fails if a and b are not the same
  assert.equal(free.body.zone.area, null); // PUT replaces the whole zone, and this time there was no area
  const short = await api('PUT', `/zones/${id}`, { cookie: admin, body: { ...base1, area: 'x' } }); // a single letter
  assert.equal(short.body.error.details.area, 'too_short'); // at least 2 letters are needed
  await assert.rejects(pool.query("UPDATE zones SET price_per_hour = NULL WHERE id = $1", [id])); // the same rule stands in the database, in case somebody goes around the API. assert.rejects = the test fails if NO error comes
  assert.equal((await api('DELETE', `/zones/${id}`, { cookie: admin })).status, 204); // takes the test zone away

  const csv = await (await fetch(`${base}/admin/export?type=zones`, { headers: { Cookie: admin } })).text(); // two awaits: first for the answer, then for its text
  const line = csv.split(/\r?\n/).find((l) => l.includes('Parking Dr. Mustafe Pintola')); // cuts the text into lines (\r?\n = both kinds of line ends) and finds the one of zone 8. .find() gives the first element that fits, or undefined. .split() cuts a text into a list
  const cells = (text) => text.replace('\uFEFF', '').slice(1, -1).split('","'); // \uFEFF is the invisible mark at the beginning of the file; slice(1, -1) cuts off the first and last quotation mark. .replace() puts something else in the place of a text
  const titles = cells(csv.split(/\r?\n/)[0]); // line 0 holds the titles. /.../ = a pattern that a text can be compared with
  const column = (name) => cells(line)[titles.indexOf(name)]; // looks up the position of a title and takes the value at the same position
  assert.equal(column('area'), 'Pejton'); // the area is in the file
  assert.equal(column('price_per_hour_km'), ''); // an empty cell and not 0.00, because the price is not known
}); // end of test: } ends the function, ) ends test(, the semicolon ends the command

test('2.4 statistics count only known prices and list every zone with problems', async () => { // checks the page "Statistics" (server/controllers/statsController.js)
  const { body } = await api('GET', '/stats/avg-price'); // the average price of each type
  const paid = body.types.find((x) => x.type === 'paid'); // find() gives back the first element that fulfils the condition
  assert.deepEqual([paid.avgPrice, paid.zoneCount, paid.pricedCount], [1, 9, 3]); // average 1 KM, 9 paid zones, but only 3 of them with a known price. assert.deepEqual compares lists and objects by their content
  const free = body.types.find((x) => x.type === 'free'); // the free zones
  assert.deepEqual([free.avgPrice, free.zoneCount, free.pricedCount], [0, 14, 14]); // 14 zones, all with the price 0
  const before24 = (await api('GET', '/stats/problem-hotspots')).body.zones.length; // how many zones have problems at the moment
  await pool.query("INSERT INTO problem_reports (zone_id, user_id, category, description) SELECT id, 2, 'other', 'Test 2.4 hotspot' FROM zones WHERE id > 6"); // INSERT ... SELECT makes one problem in each of the 33 real zones with a single command
  const after24 = (await api('GET', '/stats/problem-hotspots')).body.zones.length; // the same question again
  await pool.query("DELETE FROM problem_reports WHERE description = 'Test 2.4 hotspot'"); // deleted before the check, so it is gone even if the check fails
  assert.equal(after24, before24 + 30); // the list used to end after 10 zones; now it is complete
}); // end of test: } ends the function, ) ends test(, the semicolon ends the command

test('2.5 the new car parks: types, access and nothing invented', async () => { // checks the car parks that came with version 2.5
  const { zones } = (await api('GET', '/zones')).body; // all zones with all their fields. const { a, b } = x takes the parts a and b out of the object x
  const added = zones.filter((z) => z.id >= 18); // they have the numbers 18 to 36. .filter() keeps only the elements for which the condition is true. >= = bigger or equal
  const ids = (list) => list.map((z) => z.id).sort((a, b) => a - b); // a helper: takes the numbers out of a list of zones and sorts them. .map() makes a new list by doing something with every element
  assert.equal(added.length, 19); // none is missing
  assert.deepEqual(ids(added.filter((z) => z.type === 'paid')), [27, 28]); // two are known to be paid. === = is exactly the same
  assert.deepEqual(ids(added.filter((z) => z.type === 'free')), [20, 23, 29, 35]); // four are known to be free
  assert.equal(added.filter((z) => z.type === 'unknown').length, 13); // for 13 of them we found no reliable information, and the app says so
  assert.ok(added.filter((z) => z.type !== 'free').every((z) => z.pricePerHour === null)); // null = the price is not known. .every() = do all elements fit?. !== = is not the same
  assert.deepEqual(ids(zones.filter((z) => z.access === 'customers')), [20, 29, 35]); // only for customers of a business
  assert.deepEqual(ids(zones.filter((z) => z.access === 'residents')), [34]); // only for the people who live there
  assert.equal(new Set(zones.map((z) => z.name)).size, 36); // a Set keeps every value only once; if its size is 36, no name appears twice. new Set() = a list in which every value exists only once
  assert.equal(new Set(zones.map((z) => `${z.lat},${z.lng}`)).size, 36); // the same check with the position; the two numbers are joined to one text
  const unknown = await api('GET', '/zones?type=unknown'); // the filter "not known". await = wait for the answer before going on
  assert.equal(unknown.body.zones.length, 13); // the same 13
  const free = await api('GET', '/zones?maxPrice=0'); // the filter "at most 0 KM" = free
  assert.ok(free.body.zones.every((z) => z.type !== 'unknown')); // somebody who filters for free parking must not get a surprise
}); // end of test: } ends the function, ) ends test(, the semicolon ends the command

test('2.5 admin: type "unknown" and who may park', async () => { // checks the two fields of 2.5 in the admin's form: "not known" and who may park
  const admin = await login('admin@example.com', 'Admin123!'); // creates and changes the test zone
  const base25 = { name: 'Test 2.5', lat: 43.83, lng: 18.3, type: 'unknown' }; // only the fields that must be there
  const created = await api('POST', '/zones', { cookie: admin, body: base25 }); // a new zone
  assert.equal(created.status, 201); // it was made
  const { id, access, pricePerHour } = created.body.zone; // takes three fields out of the answer at once
  assert.deepEqual([access, pricePerHour], ['public', null]); // without other information everybody may park, and the price is not known
  const priced = await api('PUT', `/zones/${id}`, { cookie: admin, body: { ...base25, pricePerHour: 2 } }); // a price, although we do not even know if one has to pay. ... = copy all parts into here. `text ${value}` = a text with values put into it
  assert.equal(priced.status, 400); // this contradicts itself ...
  assert.equal(priced.body.error.details.pricePerHour, 'unknown_zone_has_price'); // ... and the admin sees why
  const odd = await api('PUT', `/zones/${id}`, { cookie: admin, body: { ...base25, access: 'friends' } }); // only 'public', 'customers' and 'residents' exist
  assert.equal(odd.body.error.details.access, 'invalid_choice'); // the reason for the field access
  const changed = await api('PUT', `/zones/${id}`, { cookie: admin, body: { ...base25, type: 'paid', pricePerHour: 2, access: 'customers' } }); // later the admin finds out the facts
  assert.deepEqual([changed.body.zone.type, changed.body.zone.pricePerHour, changed.body.zone.access], ['paid', 2, 'customers']); // all three were saved
  await assert.rejects(pool.query("UPDATE zones SET type = 'unknown' WHERE id = $1", [id])); // the database refuses "unknown" together with a price
  await assert.rejects(pool.query("UPDATE zones SET access = 'friends' WHERE id = $1", [id])); // the database knows only the three words
  assert.equal((await api('DELETE', `/zones/${id}`, { cookie: admin })).status, 204); // takes the test zone away
  const { body } = await api('GET', '/stats/avg-price'); // the numbers for the page "Statistics"
  const type = body.types.find((x) => x.type === 'unknown'); // the line for the type "unknown". (x) => y = a short function: it gets x and gives back y
  assert.deepEqual([type.avgPrice, type.zoneCount, type.pricedCount], [null, 13, 0]); // 13 zones are counted, but there is no average, because no price is known
  const csv = await (await fetch(`${base}/admin/export?type=zones`, { headers: { Cookie: admin } })).text(); // the file the admin can download
  assert.ok(csv.split(/\r?\n/)[0].includes('"access"')); // the first line holds the titles; the new column is there. assert.ok(x) = the test fails if x is not true. .includes() = is it in there?
  assert.ok(csv.split(/\r?\n/).find((l) => l.includes('Parking Oaza')).includes('"customers"')); // the car park of Oaza is only for customers
}); // end of test: } ends the function, ) ends test(, the semicolon ends the command
