/**
 * auth.js - authentication (who are you?) and authorization (what may you do?).
 *
 * Why an httpOnly cookie instead of an Authorization header?
 *  - JavaScript (including any injected script) cannot read the token,
 *    so an XSS bug cannot steal the session.
 *  - The browser sends it automatically; the frontend needs no token code.
 *  - SameSite=Strict stops other websites from sending it (CSRF protection).
 *
 * 2.6: every login also has a row in the sessions table. Logging out deletes
 * the row, so a copy of the cookie stops working at once.
 */
import { randomUUID } from 'node:crypto'; // makes the random session id
import jwt from 'jsonwebtoken'; // library that signs and checks JSON Web Tokens
import { query } from '../db.js'; // database helper
import { unauthorized, forbidden } from '../utils/httpError.js'; // 401 and 403 errors

export const AUTH_COOKIE = 'imalmjesta_token'; // the name of the login cookie

/**
 * Read one cookie from the raw Cookie header (avoids an extra library).
 * @param {import('express').Request} req the request
 * @param {string} name cookie name
 * @returns {string|null} the cookie value, or null if it is not there
 */
function readCookie(req, name) { // e.g. readCookie(req, 'imalmjesta_token')
  const header = req.headers.cookie; // e.g. "a=1; imalmjesta_token=abc"
  if (!header) return null; // no cookies at all
  for (const part of header.split(';')) { // look at each "key=value" part
    const [key, ...rest] = part.trim().split('='); // split at "=" (the value itself may contain "=")
    if (key !== name) continue; // another cookie
    try { // 2.6: a broken value such as "%" cannot be decoded
      return decodeURIComponent(rest.join('=')); // found it: rebuild and decode the value
    } catch { // not a cookie we made
      return null; // treat it as missing (would be a 500)
    } // end of try/catch
  } // end of the loop
  return null; // the cookie was not found
} // end of readCookie

/**
 * Middleware: set req.user if a valid token is present. It never rejects.
 * The user is loaded from the database on every request, so a role change
 * or a deleted account takes effect at once (the token only carries the ids).
 * 2.6: the login must also still be open (a row in the sessions table).
 */
export async function loadUser(req, _res, next) { // runs for every API request
  req.user = null; // default: a guest
  req.sessionId = null; // 2.6: no open login
  const token = readCookie(req, AUTH_COOKIE); // the login token, if any
  if (!token) return next(); // no token: continue as a guest

  let payload; // the data inside the token
  try { // the token may be expired or fake
    payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] }); // check the signature and expiry
  } catch { // invalid token
    return next(); // treat the visitor as logged out
  } // end of try/catch

  const { rows } = await query( // load the current user data
    `SELECT u.id, u.name, u.email, u.role, u.trust_points, u.created_at -- never select the password hash here
     FROM sessions s JOIN users u ON u.id = s.user_id -- the login and its user
     WHERE s.id = $1 AND s.user_id = $2 AND s.expires_at > now()`, // 2.6: only while the login is open
    [payload.jti ?? null, payload.sub], // "jti" holds the session id (older versions had none), "sub" (subject) the user id
  ); // end of query
  req.user = rows[0] ?? null; // null if logged out, or if the account was deleted meanwhile
  if (req.user) req.sessionId = payload.jti; // 2.6: remembered for logging out
  next(); // continue with the next middleware
} // end of loadUser

/** Middleware: reject with 401 unless someone is logged in. */
export function requireAuth(req, _res, next) { // e.g. for "send a report"
  if (!req.user) return next(unauthorized()); // guests get 401
  next(); // logged in: continue
} // end of requireAuth

/**
 * Middleware factory: allow only the given roles, e.g. requireRole('admin').
 * @param {...string} roles allowed roles
 * @returns {Function} an Express middleware
 */
export function requireRole(...roles) { // returns a new middleware each time it is called
  return (req, _res, next) => { // the middleware itself
    if (!req.user) return next(unauthorized()); // not logged in: 401
    if (!roles.includes(req.user.role)) return next(forbidden()); // wrong role: 403
    next(); // allowed: continue
  }; // end of the middleware
} // end of requireRole

/**
 * Open a login: save it in the sessions table (2.6), then create a signed
 * token and set it as an httpOnly cookie.
 * @param {import('express').Response} res the response
 * @param {{id: number, role: string}} user the user who logged in
 */
export async function startSession(res, user) { // used by login and register
  const sessionId = randomUUID(); // 2.6: a new random id for this login
  const token = jwt.sign({ sub: user.id, role: user.role }, process.env.JWT_SECRET, { // sign the user id with the secret
    algorithm: 'HS256', // HMAC-SHA256 signature
    expiresIn: process.env.JWT_EXPIRES_IN || '7d', // the token stops working after 7 days by default
    jwtid: sessionId, // 2.6: "jti" = which login this is
  }); // end of jwt.sign
  await query('DELETE FROM sessions WHERE user_id = $1 AND expires_at <= now()', [user.id]); // 2.6: tidy up this user's ended logins
  await query( // 2.6: remember the open login
    'INSERT INTO sessions (id, user_id, expires_at) VALUES ($1, $2, to_timestamp($3))', // it ends together with the token
    [sessionId, user.id, jwt.decode(token).exp], // "exp" = the token's end, in seconds
  ); // end of query
  res.cookie(AUTH_COOKIE, token, { // send the cookie to the browser
    httpOnly: true, // JavaScript cannot read it
    sameSite: 'strict', // other websites cannot send it
    secure: process.env.NODE_ENV === 'production', // HTTPS-only in production
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days in milliseconds
    path: '/', // valid for the whole site
  }); // end of res.cookie
} // end of startSession

/**
 * Log out: end this login on the server (2.6) and remove the cookie. The
 * user's logins in other browsers stay open.
 * @param {import('express').Request} req the request
 * @param {import('express').Response} res the response
 */
export async function endSession(req, res) { // used by logout
  if (req.sessionId) await query('DELETE FROM sessions WHERE id = $1', [req.sessionId]); // copies of the cookie stop working
  res.clearCookie(AUTH_COOKIE, { httpOnly: true, sameSite: 'strict', path: '/' }); // same options as when it was set
} // end of endSession
