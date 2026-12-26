/**
 * usersController.js - the logged-in user's profile: trust level and own reports.
 * 2.9: also change the password and delete the account.
 *
 * Uses: server/controllers/authController.js, server/db.js, server/middleware/auth.js,
 *    server/utils/httpError.js, server/utils/liveEvents.js, server/utils/trust.js,
 *    server/utils/validate.js
 * Used by: server/routes/users.js
 */
import bcrypt from 'bcrypt'; // 2.9: turns passwords into hashes and compares them, as in authController.js
import { query, withUserLock } from '../db.js'; // query sends one SQL command to PostgreSQL; 2.9: withUserLock runs several commands as one unit, one request of a user after the other (server/db.js). import { a } from file = take the part with the name a out of that file
import { BCRYPT_ROUNDS } from './authController.js'; // 2.9: the cost of a hash, so new passwords are as strong as the ones made at registration
import { endSession } from '../middleware/auth.js'; // 2.9: removes the login cookie after the account is deleted
import { validate } from '../utils/validate.js'; // 2.9: checks the fields of the request and answers 400 by itself (server/utils/validate.js)
import { HttpError, badRequest } from '../utils/httpError.js'; // 2.9: errors with a status number; badRequest = 400 with the reason for each field (server/utils/httpError.js)
import { broadcast } from '../utils/liveEvents.js'; // 2.9: tells open maps that zones changed (server/utils/liveEvents.js)
import { publicUser, trustLevel, TRUST_LEVELS } from '../utils/trust.js'; // publicUser = the user without secret fields, trustLevel = points to level, TRUST_LEVELS = the list of all levels (server/utils/trust.js)

/**
 * GET /api/users/me/profile (logged-in users)
 * Used by: server/routes/users.js
 */
export async function myProfile(req, res) { // called by GET /api/users/me/profile, for ProfilePage.jsx. "me" = the logged-in person; there is no way to ask for another user's profile. async = a function that may wait with await; it gives back a promise. export = other files may import it
  const [statusReports, problemReports] = await Promise.all([ // Promise.all starts both queries together and waits until both are ready: faster than one after the other. The two results land in the two names on the left. await = wait for the answer before going on
    query( // query number 1
      `SELECT sr.id, sr.zone_id, z.name AS zone_name, sr.status, sr.created_at, -- sr = short name for status_reports, z = short name for zones
              sr.expires_at, sr.expires_at > now() AS is_active -- expires_at > now() gives true or false; the page marks active reports with it
       FROM status_reports sr JOIN zones z ON z.id = sr.zone_id -- adds the zone, to show its name
       WHERE sr.user_id = $1 -- only rows of the logged-in user
       ORDER BY sr.created_at DESC -- newest first
       LIMIT 20`, // the profile page only needs the latest ones, and a short answer is a fast one
      [req.user.id], // $1 = the logged-in user
    ), // end of query 1: ) ends query(, the comma says that something follows
    query( // query number 2, independent of the first
      `SELECT p.id, p.zone_id, z.name AS zone_name, p.category, p.status, p.created_at -- no description here, the profile page does not show it
       FROM problem_reports p JOIN zones z ON z.id = p.zone_id -- adds the zone's name
       WHERE p.user_id = $1 -- only rows of the logged-in user
       ORDER BY p.created_at DESC`, // newest first
      [req.user.id], // $1 = the logged-in user
    ), // end of query 2: ) ends query(, the comma says that something follows
  ]); // end of Promise.all: ] ends the list, ) ends Promise.all(, the semicolon ends the command

  const level = trustLevel(req.user.trust_points); // for example 12 points gives the object of the level that starts at or below 12. const = a name whose value is set once
  const nextLevel = TRUST_LEVELS.find((l) => l.min === level.next) ?? null; // find() returns the first level whose starting points are equal to the "next" value of the current one; at the highest level nothing is found and ?? null makes it null. .find() gives the first element that fits, or undefined

  res.json({ // everything the profile page needs in one answer. .json() sends or reads an object as JSON text
    user: publicUser(req.user), // name, e-mail, role, points; no password hash
    trust: { // the data for the section "Trust level" of the profile page
      points: req.user.trust_points, // the points the user has now
      level: level.key, // the key of the level; the browser translates it
      levelMin: level.min, // where the present level begins (not shown at the moment, but useful for anybody who uses the API)
      nextLevel: nextLevel?.key ?? null, // ?.key gives undefined instead of an error if nextLevel is null, and ?? null turns that into null. ?. = stop without an error if the part before it is missing
      nextLevelAt: level.next, // the full length of the progress bar on the profile page, and used for "18 more points to ..."
    }, // end of trust: } ends the object, the comma says that something follows
    statusReports: statusReports.rows.map((r) => ({ // every row is changed to JavaScript-style names. .map() makes a new list by doing something with every element. (x) => y = a short function: it gets x and gives back y
      id: r.id, // the number of the report
      zoneId: r.zone_id, // used for the link to the zone's page
      zoneName: r.zone_name, // the name shown in the list
      status: r.status, // free, crowded, full or closed
      createdAt: r.created_at, // when it was sent
      expiresAt: r.expires_at, // when it stops counting
      isActive: r.is_active, // true while it still influences the zone's status
    })), // end of map: } ends the object, ) ends the result of the short function, ) ends .map(, the comma says that something follows
    problemReports: problemReports.rows.map((r) => ({ // the same for the problem reports
      id: r.id, // the number of the report
      zoneId: r.zone_id, // used for the link to the zone's page
      zoneName: r.zone_name, // the name shown in the list
      category: r.category, // which kind of problem
      status: r.status, // open, in progress or resolved: so the user sees that something happens
      createdAt: r.created_at, // when it was sent
    })), // end of map: } ends the object, ) ends the result of the short function, ) ends .map(, the comma says that something follows
  }); // end of res.json: } ends the object, ) ends res.json(, the semicolon ends the command
} // end of myProfile: } ends the function myProfile

/**
 * 2.9: stop with 400 if the password is not the user's password.
 * The comparison is made inside the transaction of the caller, after the lock.
 * @param {import('pg').PoolClient} client the connection of the transaction
 * @param {number} userId the logged-in user
 * @param {string} password what the user typed
 * @param {string} field the name of the form field, so the error appears next to it
 * Used by: only this file
 */
async function checkPassword(client, userId, password, field) { // not exported: only the two functions below use it
  const { rows } = await client.query('SELECT password_hash FROM users WHERE id = $1', [userId]); // the stored hash; the user exists, because loadUser has just found them. const { a, b } = x takes the parts a and b out of the object x
  const ok = await bcrypt.compare(password, rows[0].password_hash); // compare() hashes the typed password in the same way and says true if both are the same. await = wait for the answer before going on
  if (!ok) throw badRequest('The password is wrong.', { [field]: 'wrong_password' }); // { [field]: ... } uses the value of field as the name, e.g. { currentPassword: 'wrong_password' }; the form shows form.wrong_password from en.js / bs.js. throw = stop here and report an error
} // end of checkPassword: } ends the function checkPassword

/**
 * 2.9: PUT /api/users/me/password { currentPassword, newPassword } (logged-in users)
 * The login in this browser stays open; logins in other browsers are ended,
 * in case somebody else knew the old password.
 * Used by: server/routes/users.js
 */
export async function changePassword(req, res) { // called by routes/users.js; the form is in client/src/components/AccountSettings.jsx. async = a function that may wait with await; it gives back a promise. export = other files may import it
  const data = validate(req.body, { // only these two fields are accepted. validate(input, rules) checks the input (server/utils/validate.js)
    currentPassword: { type: 'string', required: true, max: 72 }, // no "min": an old password is checked by comparing, not by its length. bcrypt reads at most 72 bytes
    newPassword: { type: 'string', required: true, min: 8, max: 72 }, // the same rules as at registration (authController.js)
  }); // end of validate: } ends the object, ) ends validate(, the semicolon ends the command
  if (data.newPassword === data.currentPassword) { // the same password again would change nothing. === = is exactly the same. if (condition) = do it only when the condition is true
    throw badRequest('The new password must be different from the current one.', { newPassword: 'same_as_old' }); // 400 with the reason next to the field "New password"
  } // end of the same-password check: } ends the "if" part
  const newHash = await bcrypt.hash(data.newPassword, BCRYPT_ROUNDS); // calculated before the lock, because it takes about 0.25 s. The plain password is never saved

  await withUserLock(req.user.id, async (client) => { // everything inside is one unit: either all three steps are saved or none
    await checkPassword(client, req.user.id, data.currentPassword, 'currentPassword'); // stops here with 400 if the current password is wrong
    await client.query('UPDATE users SET password_hash = $1 WHERE id = $2', [newHash, req.user.id]); // save the new hash; $1 and $2 are placeholders, the values come separately
    await client.query('DELETE FROM sessions WHERE user_id = $1 AND id <> $2', [req.user.id, req.sessionId]); // end all other logins of this user; <> = "not equal", so the login in this browser stays (req.sessionId comes from middleware/auth.js)
  }); // end of the transaction: } ends the function, ) ends withUserLock(, the semicolon ends the command
  res.status(204).end(); // 204 = done, there is nothing to send back. .end() finishes the answer
} // end of changePassword: } ends the function changePassword

/**
 * 2.9: DELETE /api/users/me { password } (logged-in drivers)
 * Deletes the account. The database deletes its logins, status reports,
 * problem reports and "leaving now" notices with it (ON DELETE CASCADE in
 * db/schema.sql). Admin accounts are refused, so the municipality cannot lock
 * itself out by mistake.
 * Used by: server/routes/users.js
 */
export async function deleteAccount(req, res) { // called by routes/users.js; the form is in client/src/components/AccountSettings.jsx
  if (req.user.role === 'admin') { // checked first: an admin gets the same answer whatever was typed
    throw new HttpError(403, 'ADMIN_CANNOT_DELETE', 'An admin account cannot be deleted here.'); // 403 = not allowed; the browser translates the code (errors.ADMIN_CANNOT_DELETE). new = make a new object of this kind
  } // end of the admin check: } ends the "if" part
  const data = validate(req.body, { password: { type: 'string', required: true, max: 72 } }); // the password confirms that the owner really wants this

  await withUserLock(req.user.id, async (client) => { // one unit: the check and the deletion cannot be separated
    await checkPassword(client, req.user.id, data.password, 'password'); // stops here with 400 if the password is wrong; then nothing is deleted
    await client.query('DELETE FROM users WHERE id = $1', [req.user.id]); // one command: the database deletes the rows of the other tables by itself
  }); // end of the transaction: } ends the function, ) ends withUserLock(, the semicolon ends the command
  await endSession(req, res); // remove the cookie from the browser (the row in "sessions" is already gone)
  broadcast('zones', {}); // the deleted reports no longer count, so open maps load the zones again
  res.status(204).end(); // 204 = done, nothing to send back
} // end of deleteAccount: } ends the function deleteAccount
