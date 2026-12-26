/**
 * authController.js - register, log in, log out, and "who am I".
 *
 * Uses: server/db.js, server/middleware/auth.js, server/utils/httpError.js, server/utils/trust.js,
 *    server/utils/validate.js
 * Used by: server/routes/auth.js (2.9: BCRYPT_ROUNDS also by server/controllers/usersController.js)
 */
import bcrypt from 'bcrypt'; // bcrypt = the library that turns a password into a "hash": a long text that cannot be turned back into the password. It is slow on purpose, so guessing takes very long. without { } = the main thing ("export default") of that file
import { query } from '../db.js'; // { query } = our helper from server/db.js that sends one SQL command to PostgreSQL. "../" means: go one folder up, from controllers/ to server/. import { a } from file = take the part with the name a out of that file
import { validate } from '../utils/validate.js'; // validate() checks every field of a request against rules and answers 400 by itself when something is wrong (server/utils/validate.js)
import { HttpError, conflict } from '../utils/httpError.js'; // HttpError = an error that carries a status number for the browser; conflict() makes the ready-made 409 "already exists" error (server/utils/httpError.js)
import { startSession, endSession } from '../middleware/auth.js'; // startSession saves a login in the database and sends the cookie; endSession removes both again (server/middleware/auth.js)
import { publicUser } from '../utils/trust.js'; // publicUser() copies only the harmless fields of a user, so the password hash can never be sent to the browser (server/utils/trust.js)

export const BCRYPT_ROUNDS = 12; // 2.9: exported, so usersController.js hashes a new password with the same cost. The "cost" of bcrypt: 12 means 2 to the power of 12 = 4096 rounds of calculation for one password (about 0.25 s). Unnoticeable for one login, terrible for someone who tries millions. const = a name whose value is set once

// Used when the e-mail does not exist, so a login attempt takes the same time
// either way and attackers cannot find out which e-mails are registered.
const DUMMY_HASH = '$2b$12$gYQk9803qjKYeh5WmL8o3OtApPXAyTSOzJnVqlCzaLRqCvs3ztqb6'; // a real bcrypt hash of a random password. $2b$ = the bcrypt version, 12 = the cost, the rest = salt and result. login() below compares with it when the e-mail is unknown

/**
 * POST /api/auth/register { name, email, password }
 * Used by: server/routes/auth.js
 */
export async function register(req, res) { // export = other files may import it (routes/auth.js does); async = the function may wait with "await". req = what the browser sent, res = what we answer
  const data = validate(req.body, { // req.body is the JSON the browser sent (parsed in app.js). validate returns a new object with ONLY the fields listed here, so an extra field like role: "admin" is thrown away
    name: { type: 'string', required: true, min: 2, max: 80 }, // the name shown in the app: text, must be there, 2 to 80 characters
    email: { type: 'email', required: true }, // type "email" checks the shape (a@b.c) and changes it to small letters, so Ana@x.ba and ana@x.ba are the same account
    password: { type: 'string', required: true, min: 8, max: 72 }, // at least 8 characters; at most 72, because bcrypt silently ignores everything after 72 bytes
  }); // end of validate: } ends the object, ) ends validate(, the semicolon ends the command

  const passwordHash = await bcrypt.hash(data.password, BCRYPT_ROUNDS); // hash() adds a random "salt" and calculates 4096 rounds; await waits for the result without blocking other visitors. The plain password itself is never stored
  try { // try { ... } catch: the INSERT can fail because the e-mail is already used; that case gets its own answer below
    const { rows } = await query( // { rows } takes only the "rows" list out of the answer of the database. role and trust_points are deliberately not sent, so the database puts in "driver" and 0. query(sql, values) sends the command to PostgreSQL (server/db.js)
      `INSERT INTO users (name, email, password_hash) -- INSERT INTO = add a new row to the table users; in the brackets are the three columns we fill
       VALUES ($1, $2, $3) -- $1, $2, $3 are placeholders. PostgreSQL gets the values separately (line below), so text typed by a user can never become a part of the SQL command (no SQL injection)
       RETURNING id, name, email, role, trust_points, created_at`, // RETURNING gives the new row back at once, with the id and the time the database made, so no second query is needed
      [data.name, data.email, passwordHash], // the values for the placeholders, in the same order: $1 = name, $2 = e-mail, $3 = the hash (not the password!)
    ); // end of query: ) ends query(, the semicolon ends the command
    await startSession(res, rows[0]); // rows[0] = the first and only row = the new user. startSession logs them in at once, so nobody has to type the password twice
    res.status(201).json({ user: publicUser(rows[0]) }); // status 201 = "Created". json() sends the object as JSON text; AuthContext.jsx in the browser reads "user" from it. .json() sends or reads an object as JSON text
  } catch (err) { // we land here if anything inside try { } failed; err is the error object
    if (err.code === '23505') throw conflict('EMAIL_TAKEN', 'This e-mail is already registered.'); // '23505' is PostgreSQL's code for "unique rule broken" (schema.sql: users.email is UNIQUE). throw stops here and errorHandler.js sends 409; the register page shows the text for EMAIL_TAKEN. === = is exactly the same
    throw err; // any other error is not ours to explain: throw it again, and errorHandler.js answers 500 without showing details
  } // end of try/catch: } ends the "catch" part
} // end of register: } ends the function register

/**
 * POST /api/auth/login { email, password }
 * Used by: server/routes/auth.js
 */
export async function login(req, res) { // called by routes/auth.js for POST /api/auth/login, after two limiters have checked that there were not too many attempts
  const data = validate(req.body, { // the same check as in register: only "email" and "password" survive
    email: { type: 'email', required: true }, // also changed to small letters, so it matches the way the address was saved
    password: { type: 'string', required: true, max: 72 }, // no "min" here: a short password is simply a wrong one, we do not need to explain the rules at login
  }); // end of validate: } ends the object, ) ends validate(, the semicolon ends the command

  const { rows } = await query( // ask the database for the account with this e-mail. const { a, b } = x takes the parts a and b out of the object x
    'SELECT id, name, email, role, trust_points, created_at, password_hash FROM users WHERE email = $1', // only here the password_hash is read, because only here it is needed; $1 = the e-mail
    [data.email], // the list of values for the placeholders; here only one
  ); // end of query: ) ends query(, the semicolon ends the command
  const user = rows[0]; // rows[0] is the found user, or "undefined" (nothing) when no account has this e-mail
  const ok = await bcrypt.compare(data.password, user?.password_hash ?? DUMMY_HASH); // user?.x gives undefined instead of an error when there is no user; ?? then takes DUMMY_HASH. So bcrypt always works about 0.25 s, and the time does not reveal whether the account exists. ?. = stop without an error if the part before it is missing
  if (!user || !ok) throw new HttpError(401, 'WRONG_CREDENTIALS', 'Wrong e-mail or password.'); // ! = not, || = or: no such user, or a wrong password. Both get exactly the same 401 answer, so an attacker learns nothing about which e-mails are registered. new = make a new object of this kind

  await startSession(res, user); // from here on the password was right: save the login in the table "sessions" and send the cookie
  res.json({ user: publicUser(user) }); // status 200 is used when no other is set. The browser gets name, e-mail, role and points, never the hash
} // end of login: } ends the function login

/**
 * POST /api/auth/logout
 * Used by: server/routes/auth.js
 */
export async function logout(req, res) { // called by POST /api/auth/logout, when "Log out" is clicked in the menu (Layout.jsx)
  await endSession(req, res); // deletes the row in "sessions" (2.6: a stolen copy of the cookie stops working too) and tells the browser to delete the cookie
  res.status(204).end(); // 204 = "done, nothing to send back"; end() finishes the answer without content
} // end of logout: } ends the function logout

/**
 * GET /api/auth/me - the logged-in user, or { user: null } for guests (not an error).
 * Used by: server/routes/auth.js
 */
export function me(req, res) { // called once when the app opens (AuthContext.jsx), to find out if there is still a valid login. Not async, because there is nothing to wait for
  res.json({ user: req.user ? publicUser(req.user) : null }); // the middleware loadUser (middleware/auth.js) has already put the user into req.user. a ? b : c means "if a then b, else c": the safe user, or null for a guest
} // end of me: } ends the function me
