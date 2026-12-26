/**
 * security.test.js - 2.6: attacks on the real API. Every test tries something
 * an attacker would try and checks that the SERVER stops it.
 *
 * SAFETY: like api.test.js, these tests delete and recreate all data, so they
 * only ever use a database whose name ends with "_test". Both files use the
 * same database, so "npm test" runs them one after the other.
 */
import { test, before, after } from 'node:test'; // Node's built-in test runner
import assert from 'node:assert/strict'; // strict comparison helpers
import { execFileSync, spawn, spawnSync } from 'node:child_process'; // run other programs
import { once } from 'node:events'; // waits for one event (e.g. "listening")
import { createServer } from 'node:net'; // finds a free port
import { fileURLToPath } from 'node:url'; // file URL -> path

const TEST_DB = process.env.PGDATABASE_TEST || 'imalmjesta_26_test'; // the test database name
if (!TEST_DB.endsWith('_test')) throw new Error(`Refusing to run: "${TEST_DB}" does not end with "_test".`); // never touch real data
process.env.PGDATABASE = TEST_DB; // set BEFORE the server code is loaded, so dotenv does not override it
const ROOT = fileURLToPath(new URL('../../', import.meta.url)); // the project folder
const DRIVER_PASSWORD = 'Demo1234!'; // password of the demo drivers (see db/seed.sql)

let server; // the HTTP server started for the tests
let base; // e.g. "http://127.0.0.1:41234/api"
let pool; // the database pool (closed at the end)

before(async () => { // runs once before all tests
  execFileSync(process.execPath, ['scripts/db-reset.js'], { cwd: ROOT, env: process.env, stdio: 'pipe' }); // fresh schema + demo data in the TEST database
  const { default: app } = await import('../../server/app.js'); // load the app only now (after PGDATABASE is set)
  ({ pool } = await import('../../server/db.js')); // the same pool the app uses
  app.set('trust proxy', 1); // only in this test: X-Forwarded-For plays the attacker's different addresses
  server = app.listen(0, '127.0.0.1'); // port 0 = any free port
  await once(server, 'listening'); // wait until it is ready
  base = `http://127.0.0.1:${server.address().port}/api`; // the API address
}); // end of before

after(async () => { // runs once after all tests
  server?.closeAllConnections(); // end idle keep-alive connections
  await new Promise((resolve) => server?.close(resolve) ?? resolve()); // stop the server
  await pool?.end(); // close the database connections
}); // end of after

/**
 * Call the API.
 * @param {string} method HTTP method
 * @param {string} path e.g. "/zones"
 * @param {{body?: object, cookie?: string, ip?: string}} [options] JSON body, login cookie, pretended address
 * @returns {Promise<{status: number, body: any, cookie: string|undefined}>} the response
 */
async function api(method, path, { body, cookie, ip = '10.0.0.1' } = {}) { // small fetch wrapper
  const headers = { 'X-Forwarded-For': ip }; // where the request "comes from"
  if (body !== undefined) headers['Content-Type'] = 'application/json'; // we send JSON
  if (cookie) headers.Cookie = cookie; // act as a logged-in user
  const res = await fetch(`${base}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) }); // send it
  const text = await res.text(); // read the answer
  return { status: res.status, body: text ? JSON.parse(text) : null, cookie: res.headers.getSetCookie()[0]?.split(';')[0] }; // status, JSON, new cookie
} // end of api

/**
 * Try to log in.
 * @param {string} email the account
 * @param {string} password the password to try
 * @param {string} [ip] the pretended address
 * @returns {Promise<{status: number, body: any, cookie: string|undefined}>} the response
 */
function login(email, password, ip) { // used by most tests
  return api('POST', '/auth/login', { body: { email, password }, ip }); // POST the credentials
} // end of login

/**
 * Send the same request many times at the same moment.
 * @param {number} times how many requests
 * @param {() => Promise<{status: number}>} send sends one request
 * @returns {Promise<number>} how many were accepted (201)
 */
async function countAccepted(times, send) { // used by the "100 at once" tests
  const answers = await Promise.all(Array.from({ length: times }, send)); // all at once
  for (const { status } of answers) assert.ok(status === 201 || status === 429, `unexpected status ${status}`); // accepted or refused, never a crash
  return answers.filter(({ status }) => status === 201).length; // the accepted ones
} // end of countAccepted

test('2.6 attack 7: 40 status reports at once count as one and give one trust point', async () => { // one test case
  const { cookie: attacker } = await login('lejla@example.com', DRIVER_PASSWORD); // sends the 40 reports
  const { cookie: friend } = await login('tarik@example.com', DRIVER_PASSWORD); // would collect the points
  const points = async () => (await api('GET', '/users/me/profile', { cookie: friend })).body.trust.points; // the friend's points
  assert.equal((await api('POST', '/status-reports', { cookie: friend, body: { zoneId: 10, status: 'free' } })).status, 201); // the friend reports first
  const before = await points(); // points before the attack
  const accepted = await countAccepted(40, () => api('POST', '/status-reports', { cookie: attacker, body: { zoneId: 10, status: 'free' } })); // the attack
  assert.equal(accepted, 1); // the cooldown allows one report
  assert.equal(await points(), before + 1); // so the friend gets one point, not 40
}); // end of this test

test('2.6 attack 7: two people can still report the same zone at the same moment', async () => { // one test case
  const cookies = await Promise.all(['emir@example.com', 'amra@example.com'].map(async (email) => (await login(email, DRIVER_PASSWORD)).cookie)); // two honest drivers
  const answers = await Promise.all(cookies.map((cookie) => api('POST', '/status-reports', { cookie, body: { zoneId: 11, status: 'full' } }))); // both report at once
  assert.deepEqual(answers.map((a) => a.status), [201, 201]); // both are accepted
}); // end of this test

test('2.6 attack 7: at most 10 problem reports per hour, also when sent at once', async () => { // one test case
  const { cookie } = await login('lejla@example.com', DRIVER_PASSWORD); // a driver without earlier reports in the last hour
  const { rows } = await pool.query("SELECT COUNT(*)::INT AS n FROM problem_reports WHERE user_id = 4 AND created_at > now() - INTERVAL '1 hour'"); // reports in the seed that already count
  const accepted = await countAccepted(40, () => api('POST', '/problem-reports', { cookie, body: { zoneId: 10, category: 'other', description: 'Sent at once' } })); // the attack
  assert.equal(accepted, 10 - rows[0].n); // exactly up to the limit
}); // end of this test

test('2.6 attack 7: one driver has one active "leaving" notice, also when sent at once', async () => { // one test case
  const { cookie } = await login('lejla@example.com', DRIVER_PASSWORD); // one driver
  await Promise.all(Array.from({ length: 40 }, () => api('POST', '/leaving', { cookie, body: { zoneId: 10 } }))); // the attack
  const { rows } = await pool.query('SELECT COUNT(*)::INT AS n FROM leaving_notices WHERE user_id = 4 AND expires_at > now()'); // user 4 = Lejla
  assert.equal(rows[0].n, 1); // only the last one is active
}); // end of this test

test('2.6 attack 9: guessing one account from many addresses is stopped', async () => { // one test case
  const guesses = await Promise.all(Array.from({ length: 30 }, (_, i) => login('amra@example.com', `wrong${i}`, `10.0.9.${i}`))); // 30 guesses, each from another address
  assert.equal(guesses.filter(({ status }) => status === 401).length, 10); // only 10 were checked
  const refused = guesses.filter(({ status }) => status === 429); // the others
  assert.equal(refused.length, 20); // were refused
  assert.equal(refused[0].body.error.code, 'TOO_MANY_LOGIN_ATTEMPTS'); // with a clear reason
  assert.equal((await login(' AMRA@example.com ', DRIVER_PASSWORD, '10.0.9.99')).status, 429); // writing the e-mail differently does not help, and a correct guess is not revealed
  assert.equal((await login('emir@example.com', DRIVER_PASSWORD, '10.0.9.99')).status, 200); // other accounts are not affected
}); // end of this test

test('2.6 attack 9: the limit does not reveal which e-mails exist', async () => { // one test case
  const guesses = await Promise.all(Array.from({ length: 12 }, (_, i) => login('nobody@example.com', 'wrong', `10.0.8.${i}`))); // an e-mail without an account
  assert.deepEqual(guesses.map(({ status }) => status).sort(), [...Array(10).fill(401), 429, 429]); // the same answers as for a real account
}); // end of this test

test('2.6 correct logins do not use up the limit', async () => { // one test case
  for (let round = 0; round < 3; round += 1) { // 3 x 5 = 15 logins, more than the limit of 10
    const answers = await Promise.all(Array.from({ length: 5 }, () => login('tarik@example.com', DRIVER_PASSWORD, `10.0.7.${round}`))); // 5 at once
    assert.deepEqual(answers.map(({ status }) => status), Array(5).fill(200)); // always works
  } // end of the loop
}); // end of this test

test('2.6 attack 14: a hidden zero character and a broken cookie give no server error', async () => { // one test case
  const { cookie } = await login('emir@example.com', DRIVER_PASSWORD, '10.0.6.1'); // a logged-in driver
  assert.equal((await api('GET', '/zones?area=%00')).status, 400); // in the address
  assert.equal((await api('POST', '/auth/register', { ip: '10.0.6.2', body: { name: 'ab\u0000cd', email: 'zero@example.com', password: 'Password1!' } })).status, 400); // in the name
  assert.equal((await api('POST', '/auth/register', { ip: '10.0.6.2', body: { name: 'Zero', email: 'ze\u0000ro@example.com', password: 'Password1!' } })).status, 400); // in the e-mail
  assert.equal((await api('POST', '/problem-reports', { cookie, body: { zoneId: 1, category: 'other', description: 'abcde\u0000' } })).status, 400); // in a report
  assert.equal((await api('GET', '/zones', { cookie: 'imalmjesta_token=%' })).status, 200); // a cookie that cannot be decoded: simply a guest
}); // end of this test

test('attack 14: SQL in the input is treated as plain text', async () => { // one test case
  const injected = await api('GET', `/zones?area=${encodeURIComponent("' OR '1'='1")}`); // would list every zone if it worked
  assert.equal(injected.status, 200); // a normal answer
  assert.equal(injected.body.zones.length, 0); // no area has that name
  assert.equal((await api('GET', `/zones/${encodeURIComponent('1 OR 1=1')}`)).status, 400); // not a number
  assert.equal((await login("admin@example.com'--", 'x', '10.0.5.1')).status, 401); // does not cut off the password check
  assert.equal((await api('POST', '/auth/login', { ip: '10.0.5.1', body: { email: { $ne: 1 }, password: { $ne: 1 } } })).status, 400); // objects are not text
  assert.equal((await api('POST', '/auth/login', { ip: '10.0.5.1', body: { email: { toString: 1, valueOf: 1 }, password: 'x' } })).status, 400); // an object made to crash the server
}); // end of this test

test('attacks 1, 2, 4: every admin action refuses drivers and guests', async () => { // one test case
  const { cookie } = await login('emir@example.com', DRIVER_PASSWORD, '10.0.4.1'); // a normal driver
  const adminActions = [ // every admin route of the API
    ['GET', '/admin/dashboard'], ['GET', '/admin/problem-map'], ['GET', '/admin/export?type=problems&month=2026-12'], // the admin page
    ['GET', '/problem-reports'], ['PATCH', '/problem-reports/1'], // problem reports with names and e-mails
    ['GET', '/alerts/all'], ['POST', '/alerts'], ['DELETE', '/alerts/1'], // announcements
    ['POST', '/zones'], ['PUT', '/zones/1'], ['DELETE', '/zones/1'], // zones and their prices
    ['POST', '/zones/4/ramp-schedule'], ['DELETE', '/zones/4/ramp-schedule/1'], // ramp times
    ['POST', '/zones/1/pay-points'], ['DELETE', '/zones/1/pay-points/1'], // places to pay
  ]; // end of adminActions
  for (const [method, path] of adminActions) { // try each one
    const body = method === 'GET' || method === 'DELETE' ? undefined : {}; // only some requests have a body
    assert.equal((await api(method, path, { cookie, body })).status, 403, `${method} ${path} as driver`); // forbidden
    assert.equal((await api(method, path, { body })).status, 401, `${method} ${path} as guest`); // log in first
  } // end of the loop
  assert.equal((await api('GET', '/users/1/profile', { cookie })).status, 404); // no address shows another user's profile
}); // end of this test

test('attacks 8, 11: signup ignores "role", and a script in the name stays text', async () => { // one test case
  const name = '<img src=x onerror=alert(1)>'; // would run in a page that shows names as HTML
  const { status, body, cookie } = await api('POST', '/auth/register', { // sign up with extra fields
    ip: '10.0.3.1', // a new address
    body: { name, email: 'evil@example.com', password: 'Password1!', role: 'admin', trustPoints: 999, trust_points: 999, id: 1 }, // fields a client must not choose
  }); // end of the request
  assert.equal(status, 201); // the account is created
  assert.equal(body.user.role, 'driver'); // as a normal driver
  assert.equal(body.user.trustPoints, 0); // without points
  assert.equal(body.user.name, name); // stored unchanged; React shows it as text
  assert.equal((await api('GET', '/admin/dashboard', { cookie })).status, 403); // and really has no admin rights
}); // end of this test

test('2.6 logging out ends the login on the server, so a copied cookie stops working', async () => { // one test case
  const phone = (await login('lejla@example.com', DRIVER_PASSWORD, '10.0.1.1')).cookie; // logged in on the phone
  const laptop = (await login('lejla@example.com', DRIVER_PASSWORD, '10.0.1.2')).cookie; // the same user on a laptop
  const who = async (cookie) => (await api('GET', '/auth/me', { cookie })).body.user?.email ?? null; // who is this cookie?
  assert.equal(await who(phone), 'lejla@example.com'); // works before logging out
  assert.equal((await api('POST', '/auth/logout', { cookie: phone })).status, 204); // log out on the phone
  assert.equal(await who(phone), null); // the copied phone cookie is dead
  assert.equal((await api('POST', '/leaving', { cookie: phone, body: { zoneId: 1 } })).status, 401); // and can do nothing
  assert.equal(await who(laptop), 'lejla@example.com'); // the laptop stays logged in
  await pool.query("UPDATE sessions SET expires_at = now() - INTERVAL '1 second', created_at = now() - INTERVAL '8 days' WHERE user_id = 4"); // pretend 8 days have passed
  assert.equal(await who(laptop), null); // an old login has ended
  assert.equal((await api('POST', '/auth/logout')).status, 204); // logging out as a guest is harmless
}); // end of this test

test('2.6 attack 9: production does not start with the public demo passwords', async () => { // must stay the LAST test: it changes the demo passwords
  const probe = createServer().listen(0, '127.0.0.1'); // ask the system for a free port
  await once(probe, 'listening'); // wait for it
  const { port } = probe.address(); // remember it (never port 3000)
  await new Promise((resolve) => probe.close(resolve)); // give it back
  const env = { ...process.env, NODE_ENV: 'production', PORT: String(port) }; // like on a real server

  const refused = spawnSync(process.execPath, ['server/server.js'], { cwd: ROOT, env, encoding: 'utf8', timeout: 10_000 }); // try to start
  assert.equal(refused.status, 1); // it stops with an error
  assert.match(refused.stderr, /admin@example\.com/); // names the account
  assert.match(refused.stderr, /npm run accounts:secure/); // and says what to do

  const oldLogin = (await login('admin@example.com', 'Admin123!', '10.0.2.2')).cookie; // somebody is logged in with the public password
  const output = execFileSync(process.execPath, ['scripts/secure-accounts.js'], { cwd: ROOT, env, encoding: 'utf8' }); // do it
  const newPassword = output.match(/New admin password.*: (\S+)/)[1]; // shown once
  assert.equal((await login('admin@example.com', 'Admin123!', '10.0.2.1')).status, 401); // the public password is dead
  assert.equal((await api('GET', '/admin/dashboard', { cookie: oldLogin })).status, 401); // and so is the login made with it
  assert.equal((await login('tarik@example.com', DRIVER_PASSWORD, '10.0.2.1')).status, 401); // also for the demo drivers
  assert.equal((await login('admin@example.com', newPassword, '10.0.2.1')).body.user.role, 'admin'); // the new one works

  const child = spawn(process.execPath, ['server/server.js'], { cwd: ROOT, env, stdio: ['ignore', 'pipe', 'pipe'] }); // start again
  const [line] = await Promise.race([once(child.stdout, 'data'), once(child, 'exit')]); // first output, or an exit code
  assert.match(String(line), /running on/); // now it starts
  child.kill('SIGTERM'); // stop it again
  await once(child, 'exit'); // wait until it is gone
}); // end of this test
