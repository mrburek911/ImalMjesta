/**
 * security.test.js - 2.6: attacks on the real API. Every test tries something
 * an attacker would try and checks that the SERVER stops it.
 *
 * SAFETY: like api.test.js, these tests delete and recreate all data, so they
 * only ever use a database whose name ends with "_test". Both files use the
 * same database, so "npm test" runs them one after the other.
 *
 * Uses: server/app.js, server/db.js
 * Used by: the command "npm test"
 */
import { test, before, after } from 'node:test'; // test = one test case, before / after = code that runs before the first and after the last test. import { a } from file = take the part with the name a out of that file
import assert from 'node:assert/strict'; // assert stops a test with an error if something is not as expected; "strict" compares with ===. without { } = the main thing ("export default") of that file
import { execFileSync, spawn, spawnSync } from 'node:child_process'; // three ways to start another program: execFileSync waits and gives back its text, spawn goes on at once, spawnSync waits and gives its exit code
import { once } from 'node:events'; // waits until something happens once, e.g. "listening" = the server is ready
import { createServer } from 'node:net'; // a very simple server; here it only helps to find a free port
import { fileURLToPath } from 'node:url'; // turns an address like file:///home/... into a normal path like /home/...

const TEST_DB = process.env.PGDATABASE_TEST || 'imalmjesta_final_test'; // the name from outside, or our default. || = or. const = a name whose value is set once
if (!TEST_DB.endsWith('_test')) throw new Error(`Refusing to run: "${TEST_DB}" does not end with "_test".`); // these tests delete everything, so any name without "_test" at the end stops them at once. throw = stop here and report an error. .endsWith() = does the text end with it?
process.env.PGDATABASE = TEST_DB; // set BEFORE the server code is loaded, so server/config.js uses the test database
const ROOT = fileURLToPath(new URL('../../', import.meta.url)); // two folders above this file. new = make a new object of this kind
const DRIVER_PASSWORD = 'Demo1234!'; // the password of the demo drivers in db/seed.sql

let server; // the HTTP server started for the tests. let = a name whose value may change later
let base; // the beginning of every address
let pool; // the connections to the database

before(async () => { // runs once before the first test. (x) => y = a short function: it gets x and gives back y
  execFileSync(process.execPath, ['scripts/db-reset.js'], { cwd: ROOT, env: process.env, stdio: 'pipe' }); // builds all tables again and fills in the demo data, in the TEST database
  const { default: app } = await import('../../server/app.js'); // loaded only now, after PGDATABASE has been set. await = wait for the answer before going on. const { a, b } = x takes the parts a and b out of the object x
  ({ pool } = await import('../../server/db.js')); // the same pool the app uses, so a test can look directly into the tables
  app.set('trust proxy', 1); // only in this test: the server believes the line X-Forwarded-For, so one computer can play an attacker with many addresses
  server = app.listen(0, '127.0.0.1'); // port 0 = the system chooses a free port; 127.0.0.1 = only this computer
  await once(server, 'listening'); // go on only when the server accepts requests
  base = `http://127.0.0.1:${server.address().port}/api`; // with the port that the system has chosen. `text ${value}` = a text with values put into it
}); // end of before: } ends the function, ) ends before(, the semicolon ends the command

after(async () => { // runs once after the last test
  server?.closeAllConnections(); // ends connections that fetch keeps open. ?. = stop without an error if the part before it is missing
  await new Promise((resolve) => server?.close(resolve) ?? resolve()); // waits until the server has stopped; ?? resolve() if there never was one. new Promise = a result that comes later; resolve gives it, reject reports an error
  await pool?.end(); // without this line the test program would not end
}); // end of after: } ends the function, ) ends after(, the semicolon ends the command

/**
 * Call the API.
 * @param {string} method HTTP method
 * @param {string} path e.g. "/zones"
 * @param {{body?: object, cookie?: string, ip?: string}} [options] JSON body, login cookie, pretended address
 * @returns {Promise<{status: number, body: any, cookie: string|undefined}>} the response
 */
async function api(method, path, { body, cookie, ip = '10.0.0.1' } = {}) { // ip = '10.0.0.1' is used if a test does not name an address. async = a function that may wait with await; it gives back a promise
  const headers = { 'X-Forwarded-For': ip }; // the address the request seems to come from
  if (body !== undefined) headers['Content-Type'] = 'application/json'; // tells the server that the body is JSON. !== = is not the same. if (condition) = do it only when the condition is true
  if (cookie) headers.Cookie = cookie; // the server sees a logged-in user
  const res = await fetch(`${base}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) }); // sends the request; JSON.stringify turns the object into text. a ? b : c = if a is true take b, otherwise c. JSON.stringify makes text out of an object
  const text = await res.text(); // the answer as text
  return { status: res.status, body: text ? JSON.parse(text) : null, cookie: res.headers.getSetCookie()[0]?.split(';')[0] }; // getSetCookie()[0] is the new cookie, if the server has sent one; ?. gives undefined if not. JSON.parse makes an object out of text. .split() cuts a text into a list
} // end of api: } ends the function api

/**
 * Try to log in.
 * @param {string} email the account
 * @param {string} password the password to try
 * @param {string} [ip] the pretended address
 * @returns {Promise<{status: number, body: any, cookie: string|undefined}>} the response
 */
function login(email, password, ip) { // e.g. login('amra@example.com', 'wrong', '10.0.9.1')
  return api('POST', '/auth/login', { body: { email, password }, ip }); // { body: { email, password }, ip } is short for { ..., ip: ip }. return = the result of the function
} // end of login: } ends the function login

/**
 * Send the same request many times at the same moment.
 * @param {number} times how many requests
 * @param {() => Promise<{status: number}>} send sends one request
 * @returns {Promise<number>} how many were accepted (201)
 */
async function countAccepted(times, send) { // "send" is a function, so it can be called many times
  const answers = await Promise.all(Array.from({ length: times }, send)); // Array.from calls send as many times as "times" says, without waiting in between; Promise.all waits for all answers together
  for (const { status } of answers) assert.ok(status === 201 || status === 429, `unexpected status ${status}`); // every answer must be 201 (accepted) or 429 (too often); 500 would mean that the server has a mistake. for (... of list) = do this once for every element. assert.ok(x) = the test fails if x is not true
  return answers.filter(({ status }) => status === 201).length; // filter keeps the accepted ones, length counts them. ({ a, b }) = the function gets one object and takes these parts out of it. === = is exactly the same
} // end of countAccepted: } ends the function countAccepted

test('2.6 attack 7: 40 status reports at once count as one and give one trust point', async () => { // attack: somebody sends one report 40 times in the same moment, to slip through the waiting time before it is saved. withUserLock in server/db.js stops it
  const { cookie: attacker } = await login('lejla@example.com', DRIVER_PASSWORD); // { cookie: attacker } takes the cookie and calls it "attacker"
  const { cookie: friend } = await login('tarik@example.com', DRIVER_PASSWORD); // gets a point whenever somebody confirms their report
  const points = async () => (await api('GET', '/users/me/profile', { cookie: friend })).body.trust.points; // a helper that reads the friend's points from the profile
  assert.equal((await api('POST', '/status-reports', { cookie: friend, body: { zoneId: 10, status: 'free' } })).status, 201); // the report that the attacker is going to confirm. assert.equal(a, b) = the test fails if a and b are not the same
  const before = await points(); // the number before the attack
  const accepted = await countAccepted(40, () => api('POST', '/status-reports', { cookie: attacker, body: { zoneId: 10, status: 'free' } })); // 40 requests at the same moment
  assert.equal(accepted, 1); // 39 were refused
  assert.equal(await points(), before + 1); // one confirmation, one point; before 2.6 it could be 40
}); // end of this test: } ends the function, ) ends test(, the semicolon ends the command

test('2.6 attack 7: two people can still report the same zone at the same moment', async () => { // the protection must not hinder honest people: the lock is for one user, not for one zone
  const cookies = await Promise.all(['emir@example.com', 'amra@example.com'].map(async (email) => (await login(email, DRIVER_PASSWORD)).cookie)); // two logins at the same time; map with an async function gives a list of promises. .map() makes a new list by doing something with every element
  const answers = await Promise.all(cookies.map((cookie) => api('POST', '/status-reports', { cookie, body: { zoneId: 11, status: 'full' } }))); // both send a report for zone 11 in the same moment
  assert.deepEqual(answers.map((a) => a.status), [201, 201]); // nobody has to wait for the other. assert.deepEqual compares lists and objects by their content
}); // end of this test: } ends the function, ) ends test(, the semicolon ends the command

test('2.6 attack 7: at most 10 problem reports per hour, also when sent at once', async () => { // attack: hundreds of invented problems in a second, to flood the admin. (x) => y = a short function: it gets x and gives back y
  const { cookie } = await login('lejla@example.com', DRIVER_PASSWORD); // a driver without earlier reports in this hour. await = wait for the answer before going on. const { a, b } = x takes the parts a and b out of the object x
  const { rows } = await pool.query("SELECT COUNT(*)::INT AS n FROM problem_reports WHERE user_id = 4 AND created_at > now() - INTERVAL '1 hour'"); // user 4 is Lejla; the reports of the last hour count towards the limit
  const accepted = await countAccepted(40, () => api('POST', '/problem-reports', { cookie, body: { zoneId: 10, category: 'other', description: 'Sent at once' } })); // 40 at the same moment
  assert.equal(accepted, 10 - rows[0].n); // exactly as many as were left up to the limit of 10
}); // end of this test: } ends the function, ) ends test(, the semicolon ends the command

test('2.6 attack 7: one driver has one active "leaving" notice, also when sent at once', async () => { // attack: one driver pretends that 40 cars are leaving
  const { cookie } = await login('lejla@example.com', DRIVER_PASSWORD); // one driver
  await Promise.all(Array.from({ length: 40 }, () => api('POST', '/leaving', { cookie, body: { zoneId: 10 } }))); // 40 requests at the same moment
  const { rows } = await pool.query('SELECT COUNT(*)::INT AS n FROM leaving_notices WHERE user_id = 4 AND expires_at > now()'); // looks into the table: how many notices of this driver are still valid?
  assert.equal(rows[0].n, 1); // every new notice replaces the one before
}); // end of this test: } ends the function, ) ends test(, the semicolon ends the command

test('2.6 attack 9: guessing one account from many addresses is stopped', async () => { // attack: a program tries many passwords for one account and changes its address each time, so a limit per address does not help
  const guesses = await Promise.all(Array.from({ length: 30 }, (_, i) => login('amra@example.com', `wrong${i}`, `10.0.9.${i}`))); // (_, i) = the first value is not needed, i is the number of the round; every guess comes from another address. `text ${value}` = a text with values put into it
  assert.equal(guesses.filter(({ status }) => status === 401).length, 10); // 401 = "wrong password": only 10 were compared at all
  const refused = guesses.filter(({ status }) => status === 429); // 429 = "too many tries"
  assert.equal(refused.length, 20); // the other 20
  assert.equal(refused[0].body.error.code, 'TOO_MANY_LOGIN_ATTEMPTS'); // the app shows a fitting sentence for this code
  assert.equal((await login(' AMRA@example.com ', DRIVER_PASSWORD, '10.0.9.99')).status, 429); // the server makes " AMRA@example.com " into "amra@example.com" first; even the RIGHT password is refused now, so the attacker does not learn that it was right
  assert.equal((await login('emir@example.com', DRIVER_PASSWORD, '10.0.9.99')).status, 200); // nobody else is locked out
}); // end of this test: } ends the function, ) ends test(, the semicolon ends the command

test('2.6 attack 9: the limit does not reveal which e-mails exist', async () => { // if only real accounts had a limit, an attacker could find out who has an account
  const guesses = await Promise.all(Array.from({ length: 12 }, (_, i) => login('nobody@example.com', 'wrong', `10.0.8.${i}`))); // nobody has registered with this address
  assert.deepEqual(guesses.map(({ status }) => status).sort(), [...Array(10).fill(401), 429, 429]); // ten times 401, then 429: exactly the same as for a real account. .sort() puts a list in order. ... = copy all parts into here
}); // end of this test: } ends the function, ) ends test(, the semicolon ends the command

test('2.6 correct logins do not use up the limit', async () => { // a family or an office behind one address must not be locked out
  for (let round = 0; round < 3; round += 1) { // three rounds with 5 logins each. for (start; condition; step) = repeat as long as the condition is true. let = a name whose value may change later
    const answers = await Promise.all(Array.from({ length: 5 }, () => login('tarik@example.com', DRIVER_PASSWORD, `10.0.7.${round}`))); // 5 logins at the same moment
    assert.deepEqual(answers.map(({ status }) => status), Array(5).fill(200)); // only wrong passwords are counted
  } // end of the loop: } ends the loop
}); // end of this test: } ends the function, ) ends test(, the semicolon ends the command

test('2.6 attack 14: a hidden zero character and a broken cookie give no server error', async () => { // attack: strange input that makes the program or the database stumble (500 = the server has a mistake)
  const { cookie } = await login('emir@example.com', DRIVER_PASSWORD, '10.0.6.1'); // one of the requests below needs a login
  assert.equal((await api('GET', '/zones?area=%00')).status, 400); // %00 is the character with the number zero; PostgreSQL cannot save it, so the server refuses it before
  assert.equal((await api('POST', '/auth/register', { ip: '10.0.6.2', body: { name: 'ab\u0000cd', email: 'zero@example.com', password: 'Password1!' } })).status, 400); // \u0000 is the same character inside a text
  assert.equal((await api('POST', '/auth/register', { ip: '10.0.6.2', body: { name: 'Zero', email: 'ze\u0000ro@example.com', password: 'Password1!' } })).status, 400); // the same in the e-mail
  assert.equal((await api('POST', '/problem-reports', { cookie, body: { zoneId: 1, category: 'other', description: 'abcde\u0000' } })).status, 400); // the same in the description of a problem
  assert.equal((await api('GET', '/zones', { cookie: 'imalmjesta_token=%' })).status, 200); // % alone is not a valid code; the cookie is then ignored
}); // end of this test: } ends the function, ) ends test(, the semicolon ends the command

test('attack 14: SQL in the input is treated as plain text', async () => { // attack "SQL injection": input that wants to become part of the database command
  const injected = await api('GET', `/zones?area=${encodeURIComponent("' OR '1'='1")}`); // if the text were put into the command, the condition would be true for all zones. encodeURIComponent writes special signs in a form that is allowed in an address
  assert.equal(injected.status, 200); // a normal answer
  assert.equal(injected.body.zones.length, 0); // the text was only compared with the names of the areas
  assert.equal((await api('GET', `/zones/${encodeURIComponent('1 OR 1=1')}`)).status, 400); // the number of a zone must be a number
  assert.equal((await login("admin@example.com'--", 'x', '10.0.5.1')).status, 401); // -- begins a comment in SQL and would switch off the rest of the command; here it is just a wrong e-mail
  assert.equal((await api('POST', '/auth/login', { ip: '10.0.5.1', body: { email: { $ne: 1 }, password: { $ne: 1 } } })).status, 400); // $ne means "not equal" in another kind of database (MongoDB); an object is not a text, so it is refused
  assert.equal((await api('POST', '/auth/login', { ip: '10.0.5.1', body: { email: { toString: 1, valueOf: 1 }, password: 'x' } })).status, 400); // this object has no usable toString, so turning it into text would throw an error
}); // end of this test: } ends the function, ) ends test(, the semicolon ends the command

test('attacks 1, 2, 4: every admin action refuses drivers and guests', async () => { // attack: calling the admin's addresses directly. Hiding a button in the page is no protection, the SERVER has to refuse
  const { cookie } = await login('emir@example.com', DRIVER_PASSWORD, '10.0.4.1'); // is logged in, but no admin
  const adminActions = [ // a list of pairs [method, address]
    ['GET', '/admin/dashboard'], ['GET', '/admin/problem-map'], ['GET', '/admin/export?type=problems&month=2026-12'], // numbers, map and download
    ['GET', '/problem-reports'], ['PATCH', '/problem-reports/1'], // lists that contain names and e-mails
    ['GET', '/alerts/all'], ['POST', '/alerts'], ['DELETE', '/alerts/1'], // announcements
    ['POST', '/zones'], ['PUT', '/zones/1'], ['DELETE', '/zones/1'], // zones and prices
    ['POST', '/zones/4/ramp-schedule'], ['DELETE', '/zones/4/ramp-schedule/1'], // plans of the ramp
    ['POST', '/zones/1/pay-points'], ['DELETE', '/zones/1/pay-points/1'], // places to pay
  ]; // end of adminActions: ] ends the list, the semicolon ends the command
  for (const [method, path] of adminActions) { // takes the pairs one after the other. for (... of list) = do this once for every element. [a, b] = takes the first and the second element out of a list
    const body = method === 'GET' || method === 'DELETE' ? undefined : {}; // GET and DELETE have no body; {} = an empty one for the others. a ? b : c = if a is true take b, otherwise c. || = or
    assert.equal((await api(method, path, { cookie, body })).status, 403, `${method} ${path} as driver`); // 403 = this role may not do it; the last value is shown if the check fails. assert.equal(a, b) = the test fails if a and b are not the same
    assert.equal((await api(method, path, { body })).status, 401, `${method} ${path} as guest`); // 401 = nobody is logged in
  } // end of the loop: } ends the loop
  assert.equal((await api('GET', '/users/1/profile', { cookie })).status, 404); // such an address does not exist: everybody only gets their own profile (/users/me/profile)
}); // end of this test: } ends the function, ) ends test(, the semicolon ends the command

test('attacks 8, 11: signup ignores "role", and a script in the name stays text', async () => { // attacks: giving oneself rights when signing up, and hiding a script in a name (XSS). (x) => y = a short function: it gets x and gives back y
  const name = '<img src=x onerror=alert(1)>'; // the picture "x" does not exist, so onerror would run the script, if a page showed the name as HTML
  const { status, body, cookie } = await api('POST', '/auth/register', { // the request of the page "Create account" ... await = wait for the answer before going on. const { a, b } = x takes the parts a and b out of the object x
    ip: '10.0.3.1', // ... from a new address, so the limits of the other tests do not matter
    body: { name, email: 'evil@example.com', password: 'Password1!', role: 'admin', trustPoints: 999, trust_points: 999, id: 1 }, // role, points and number are fields that a user must never choose
  }); // end of the request: } ends the object, ) ends api(, the semicolon ends the command
  assert.equal(status, 201); // the sign-up itself works
  assert.equal(body.user.role, 'driver'); // the extra fields were thrown away by validate() in server/utils/validate.js
  assert.equal(body.user.trustPoints, 0); // starts with 0 points like everybody
  assert.equal(body.user.name, name); // the text is saved as it is; React always shows it as letters and never as HTML
  assert.equal((await api('GET', '/admin/dashboard', { cookie })).status, 403); // a second proof: the admin page really stays closed
}); // end of this test: } ends the function, ) ends test(, the semicolon ends the command

test('2.6 logging out ends the login on the server, so a copied cookie stops working', async () => { // before 2.6 "Log out" only deleted the cookie in the browser; now the login is also deleted in the table "sessions"
  const phone = (await login('lejla@example.com', DRIVER_PASSWORD, '10.0.1.1')).cookie; // (await ...).cookie = wait first, then take the field
  const laptop = (await login('lejla@example.com', DRIVER_PASSWORD, '10.0.1.2')).cookie; // the same user, a second login
  const who = async (cookie) => (await api('GET', '/auth/me', { cookie })).body.user?.email ?? null; // asks the server "who am I?"; null = nobody. ?? = take the value on the right if the left one is missing (null or undefined). ?. = stop without an error if the part before it is missing
  assert.equal(await who(phone), 'lejla@example.com'); // the login works
  assert.equal((await api('POST', '/auth/logout', { cookie: phone })).status, 204); // 204 = done
  assert.equal(await who(phone), null); // somebody who has copied the cookie before cannot use it any more
  assert.equal((await api('POST', '/leaving', { cookie: phone, body: { zoneId: 1 } })).status, 401); // 401 = the server treats the request like a guest's
  assert.equal(await who(laptop), 'lejla@example.com'); // every device has its own login
  await pool.query("UPDATE sessions SET expires_at = now() - INTERVAL '1 second', created_at = now() - INTERVAL '8 days' WHERE user_id = 4"); // changes the times in the table instead of waiting for 8 days
  assert.equal(await who(laptop), null); // a login ends after 7 days
  assert.equal((await api('POST', '/auth/logout')).status, 204); // without a cookie: no error
}); // end of this test: } ends the function, ) ends test(, the semicolon ends the command

/**
 * 2.9: make a new account for one test, so the demo accounts stay as they are.
 * @param {string} email the e-mail of the new account
 * @param {string} ip the pretended address (the sign-up limit counts per address)
 * @returns {Promise<string>} the login cookie of the new account
 */
async function newAccount(email, ip) { // e.g. newAccount('sara@example.com', '10.0.10.1')
  const { status, cookie } = await api('POST', '/auth/register', { ip, body: { name: 'Test', email, password: 'First1234!' } }); // the same request as the page "Create account"
  assert.equal(status, 201); // 201 = the account was made
  return cookie; // a sign-up also logs in
} // end of newAccount: } ends the function newAccount

/**
 * 2.9: who is logged in with this cookie?
 * @param {string} cookie a login cookie
 * @returns {Promise<string|null>} the e-mail, or null for "nobody"
 */
const who = async (cookie) => (await api('GET', '/auth/me', { cookie })).body.user?.email ?? null; // GET /api/auth/me answers { user: null } for guests (the logout test above has its own copy inside it). ?. = stop without an error if the part before it is missing. ?? = take the value on the right if the left one is missing

test('2.9 change password: needs the current one and ends the other logins', async () => { // checks PUT /api/users/me/password (server/controllers/usersController.js)
  const here = await newAccount('sara@example.com', '10.0.10.1'); // the browser where the password is changed
  const other = (await login('sara@example.com', 'First1234!', '10.0.10.2')).cookie; // the same person in a second browser
  const change = (cookie, currentPassword, newPassword) => api('PUT', '/users/me/password', { cookie, body: { currentPassword, newPassword } }); // a short way to send the form. (x) => y = a short function: it gets x and gives back y

  assert.equal((await change(undefined, 'First1234!', 'Second1234!')).status, 401); // a guest cannot change anything: 401 = log in first
  const wrong = await change(here, 'wrong', 'Second1234!'); // a wrong current password
  assert.equal(wrong.status, 400); // 400 = the input is not right
  assert.equal(wrong.body.error.details.currentPassword, 'wrong_password'); // the reason belongs to the field "Current password"
  assert.equal((await change(here, 'First1234!', 'First1234!')).body.error.details.newPassword, 'same_as_old'); // the same password again changes nothing
  assert.equal((await change(here, 'First1234!', 'short')).body.error.details.newPassword, 'too_short'); // the same rule as at sign-up: at least 8 characters

  assert.equal((await change(here, 'First1234!', 'Second1234!')).status, 204); // 204 = done
  assert.equal(await who(here), 'sara@example.com'); // this browser stays logged in
  assert.equal(await who(other), null); // the other browser has been logged out, in case somebody else knew the old password
  assert.equal((await login('sara@example.com', 'First1234!', '10.0.10.3')).status, 401); // the old password does not work any more
  assert.equal((await login('sara@example.com', 'Second1234!', '10.0.10.3')).status, 200); // the new one does
}); // end of this test: } ends the function, ) ends test(, the semicolon ends the command

test('2.9 wrong passwords on the profile page are limited per account', async () => { // somebody at an open computer must not be able to guess the password forever
  const cookie = await newAccount('limit@example.com', '10.0.10.4'); // a new account for this test
  for (let i = 0; i < 10; i += 1) { // ten wrong tries one after the other. for (start; condition; step) = repeat as long as the condition is true
    assert.equal((await api('DELETE', '/users/me', { cookie, body: { password: `wrong${i}` } })).status, 400); // each one is refused, but the account stays
  } // end of the loop: } ends the loop
  const blocked = await api('PUT', '/users/me/password', { cookie, body: { currentPassword: 'First1234!', newPassword: 'Other1234!' } }); // the 11th try, now even with the right password
  assert.equal(blocked.status, 429); // 429 = too many: both forms share one limit
  assert.equal(blocked.body.error.code, 'TOO_MANY_LOGIN_ATTEMPTS'); // the browser shows "Too many wrong attempts for this account. Try again in 15 minutes."
  const sara = (await login('sara@example.com', 'Second1234!', '10.0.10.5')).cookie; // another account
  assert.equal((await api('DELETE', '/users/me', { cookie: sara, body: { password: 'wrong' } })).status, 400); // is not blocked: the limit counts per account
}); // end of this test: } ends the function, ) ends test(, the semicolon ends the command

test('2.9 delete account: needs the password, removes everything of the account, refuses admins', async () => { // checks DELETE /api/users/me (server/controllers/usersController.js)
  const cookie = await newAccount('gone@example.com', '10.0.11.1'); // the account that will be deleted
  const second = (await login('gone@example.com', 'First1234!', '10.0.11.2')).cookie; // a second login of the same account
  assert.equal((await api('POST', '/status-reports', { cookie, body: { zoneId: 12, status: 'free' } })).status, 201); // a status report ...
  assert.equal((await api('POST', '/leaving', { cookie, body: { zoneId: 12 } })).status, 201); // ... a "leaving now" notice ...
  assert.equal((await api('POST', '/problem-reports', { cookie, body: { zoneId: 12, category: 'other', description: 'A test problem.' } })).status, 201); // ... and a problem report
  const { rows: [{ id }] } = await pool.query("SELECT id FROM users WHERE email = 'gone@example.com'"); // the number of the account. { rows: [{ id }] } takes the id of the first row in one step
  const count = async () => (await pool.query( // how many rows of this account are left in the four tables
    `SELECT (SELECT COUNT(*) FROM status_reports WHERE user_id = $1) + (SELECT COUNT(*) FROM leaving_notices WHERE user_id = $1) -- four small counts, added up with +
          + (SELECT COUNT(*) FROM problem_reports WHERE user_id = $1) + (SELECT COUNT(*) FROM sessions WHERE user_id = $1) AS n`, // AS n = the name of the result
    [id], // $1 = the number of the account
  )).rows[0].n; // the single number; PostgreSQL sends COUNT as text, e.g. "5"

  assert.equal((await api('DELETE', '/users/me', { body: { password: 'First1234!' } })).status, 401); // a guest cannot delete anything
  const wrong = await api('DELETE', '/users/me', { cookie, body: { password: 'wrong' } }); // a wrong password
  assert.equal(wrong.status, 400); // refused
  assert.equal(wrong.body.error.details.password, 'wrong_password'); // the reason belongs to the password field
  assert.equal(await count(), '5'); // nothing was deleted: the status report, the notice and the problem report + 2 logins

  const done = await api('DELETE', '/users/me', { cookie, body: { password: 'First1234!' } }); // now with the right password
  assert.equal(done.status, 204); // 204 = done
  assert.match(done.cookie, /^imalmjesta_token=$/); // the answer tells the browser to empty its login cookie. /.../ = a pattern that a text can be compared with
  assert.equal(await count(), '0'); // the reports, the notice and both logins are gone (ON DELETE CASCADE in db/schema.sql)
  assert.equal((await pool.query("SELECT COUNT(*) FROM users WHERE email = 'gone@example.com'")).rows[0].count, '0'); // the account itself is gone
  assert.equal(await who(second), null); // the second login does not work any more
  assert.equal((await login('gone@example.com', 'First1234!', '10.0.11.3')).status, 401); // and nobody can log in with it

  const admin = (await login('admin@example.com', 'Admin123!', '10.0.11.4')).cookie; // the municipality's account
  const refused = await api('DELETE', '/users/me', { cookie: admin, body: { password: 'Admin123!' } }); // even with the right password
  assert.equal(refused.status, 403); // 403 = not allowed
  assert.equal(refused.body.error.code, 'ADMIN_CANNOT_DELETE'); // the browser shows "An admin account cannot be deleted here."
  assert.equal(await who(admin), 'admin@example.com'); // the admin account still works
}); // end of this test: } ends the function, ) ends test(, the semicolon ends the command

test('2.6 attack 9: production does not start with the public demo passwords', async () => { // everybody can read the demo passwords in the project, so a real server must not start with them. This test must stay the LAST one, because it changes the passwords
  const probe = createServer().listen(0, '127.0.0.1'); // port 0 = the system gives us a free port
  await once(probe, 'listening'); // wait until we have it
  const { port } = probe.address(); // its number (never 3000)
  await new Promise((resolve) => probe.close(resolve)); // close the helper, so our server can use the port. new Promise = a result that comes later; resolve gives it, reject reports an error
  const env = { ...process.env, NODE_ENV: 'production', PORT: String(port) }; // ...process.env copies all settings; NODE_ENV: 'production' = behave as on a real server. String() makes text out of a value. ... = copy all parts into here

  const refused = spawnSync(process.execPath, ['server/server.js'], { cwd: ROOT, env, encoding: 'utf8', timeout: 10_000 }); // starts server/server.js and waits for the end, at most 10 seconds
  assert.equal(refused.status, 1); // exit code 1 = the program ended because of an error
  assert.match(refused.stderr, /admin@example\.com/); // stderr = the text of the errors; \. in the pattern means a real dot. /.../ = a pattern that a text can be compared with
  assert.match(refused.stderr, /npm run accounts:secure/); // the message tells the administrator which command helps

  const oldLogin = (await login('admin@example.com', 'Admin123!', '10.0.2.2')).cookie; // this login was made with the public password
  const output = execFileSync(process.execPath, ['scripts/secure-accounts.js'], { cwd: ROOT, env, encoding: 'utf8' }); // the command "npm run accounts:secure" runs the same file
  const newPassword = output.match(/New admin password.*: (\S+)/)[1]; // (\S+) remembers the word behind the colon; [1] takes it. The password is shown only this one time. .match() looks for the pattern in the text
  assert.equal((await login('admin@example.com', 'Admin123!', '10.0.2.1')).status, 401); // the old password does not work any more
  assert.equal((await api('GET', '/admin/dashboard', { cookie: oldLogin })).status, 401); // the login that was made with it has ended too
  assert.equal((await login('tarik@example.com', DRIVER_PASSWORD, '10.0.2.1')).status, 401); // the demo drivers are locked as well
  assert.equal((await login('admin@example.com', newPassword, '10.0.2.1')).body.user.role, 'admin'); // the new password works

  const child = spawn(process.execPath, ['server/server.js'], { cwd: ROOT, env, stdio: ['ignore', 'pipe', 'pipe'] }); // spawn starts the server and goes on at once
  const [line] = await Promise.race([once(child.stdout, 'data'), once(child, 'exit')]); // Promise.race takes what happens first: a text on the screen, or the end of the program
  assert.match(String(line), /running on/); // server/server.js writes "... running on ..." when it is ready
  child.kill('SIGTERM'); // SIGTERM = "please stop"
  await once(child, 'exit'); // go on only when it has really stopped
}); // end of this test: } ends the function, ) ends test(, the semicolon ends the command
