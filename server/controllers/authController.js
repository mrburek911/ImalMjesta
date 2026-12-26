/**
 * authController.js - register, log in, log out, and "who am I".
 */
import bcrypt from 'bcrypt'; // password hashing library
import { query } from '../db.js'; // database helper
import { validate } from '../utils/validate.js'; // input validation
import { HttpError, conflict } from '../utils/httpError.js'; // error helpers
import { startSession, endSession } from '../middleware/auth.js'; // open and close a login
import { publicUser } from '../utils/trust.js'; // safe user shape (no password hash)

const BCRYPT_ROUNDS = 12; // cost factor: higher = slower to crack (12 takes about 0.25 s)

// Used when the e-mail does not exist, so a login attempt takes the same time
// either way and attackers cannot find out which e-mails are registered.
const DUMMY_HASH = '$2b$12$gYQk9803qjKYeh5WmL8o3OtApPXAyTSOzJnVqlCzaLRqCvs3ztqb6'; // a valid bcrypt hash of a random password

/** POST /api/auth/register { name, email, password } */
export async function register(req, res) { // create an account
  const data = validate(req.body, { // check the input
    name: { type: 'string', required: true, min: 2, max: 80 }, // display name
    email: { type: 'email', required: true }, // e-mail
    password: { type: 'string', required: true, min: 8, max: 72 }, // bcrypt only uses the first 72 bytes
  }); // end of validate

  const passwordHash = await bcrypt.hash(data.password, BCRYPT_ROUNDS); // hash the password (never store it in plain text)
  try { // the e-mail may already exist
    const { rows } = await query( // role and trust_points are NOT taken from the request: always driver / 0
      `INSERT INTO users (name, email, password_hash) -- columns
       VALUES ($1, $2, $3) -- values
       RETURNING id, name, email, role, trust_points, created_at`, // give back the new user
      [data.name, data.email, passwordHash], // $1, $2, $3
    ); // end of query
    await startSession(res, rows[0]); // log the new user in
    res.status(201).json({ user: publicUser(rows[0]) }); // 201 Created
  } catch (err) { // the insert failed
    if (err.code === '23505') throw conflict('EMAIL_TAKEN', 'This e-mail is already registered.'); // unique rule: e-mail exists
    throw err; // any other error goes to the error handler
  } // end of try/catch
} // end of register

/** POST /api/auth/login { email, password } */
export async function login(req, res) { // log in
  const data = validate(req.body, { // check the input
    email: { type: 'email', required: true }, // e-mail
    password: { type: 'string', required: true, max: 72 }, // password
  }); // end of validate

  const { rows } = await query( // find the user, including the hash
    'SELECT id, name, email, role, trust_points, created_at, password_hash FROM users WHERE email = $1', // by e-mail
    [data.email], // $1
  ); // end of query
  const user = rows[0]; // undefined if not found
  const ok = await bcrypt.compare(data.password, user?.password_hash ?? DUMMY_HASH); // compare with the real or the dummy hash
  if (!user || !ok) throw new HttpError(401, 'WRONG_CREDENTIALS', 'Wrong e-mail or password.'); // same message for both cases

  await startSession(res, user); // save the login and set the cookie
  res.json({ user: publicUser(user) }); // send the user (without the hash)
} // end of login

/** POST /api/auth/logout */
export async function logout(req, res) { // log out
  await endSession(req, res); // end the login on the server and remove the cookie
  res.status(204).end(); // 204 No Content
} // end of logout

/** GET /api/auth/me - the logged-in user, or { user: null } for guests (not an error). */
export function me(req, res) { // used when the app starts
  res.json({ user: req.user ? publicUser(req.user) : null }); // req.user was set by loadUser
} // end of me
