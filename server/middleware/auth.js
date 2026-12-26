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
 *
 * Uses: server/db.js, server/utils/httpError.js
 * Used by: server/app.js, server/controllers/authController.js, server/routes/admin.js,
 *    server/routes/alerts.js, server/routes/leaving.js, server/routes/problemReports.js,
 *    server/routes/statusReports.js, server/routes/users.js, server/routes/zones.js,
 *    server/controllers/usersController.js (2.9: endSession)
 */
import { randomUUID } from 'node:crypto'; // from Node's crypto module: creates a random id such as "3b241101-e2bb-4255-8caf-4136c566a962" that nobody can guess. import { a } from file = take the part with the name a out of that file
import jwt from 'jsonwebtoken'; // library for JSON Web Tokens: small texts with a signature that only our secret can create. without { } = the main thing ("export default") of that file
import { query } from '../db.js'; // the database function from db.js, always used with $1, $2 ... placeholders
import { unauthorized, forbidden } from '../utils/httpError.js'; // two shortcuts from utils/httpError.js that create a 401 ("log in first") and a 403 ("not allowed") error

export const AUTH_COOKIE = 'imalmjesta_token'; // the cookie's name; a constant, so that setting, reading and deleting it always use the same text. export = other files may import it. const = a name whose value is set once

/**
 * Read one cookie from the raw Cookie header (avoids an extra library).
 * @param {import('express').Request} req the request
 * @param {string} name cookie name
 * @returns {string|null} the cookie value, or null if it is not there
 */
function readCookie(req, name) { // private helper of this file (no "export"); only loadUser below calls it
  const header = req.headers.cookie; // the browser sends all cookies of our site in one header, separated by semicolons
  if (!header) return null; // "!header" is true when the header is missing: nothing to search, return null ("no value"). ! = not. if (condition) = do it only when the condition is true
  for (const part of header.split(';')) { // split(';') cuts the text at every semicolon into an array; "for ... of" takes the parts one after the other. for (... of list) = do this once for every element
    const [key, ...rest] = part.trim().split('='); // trim() removes the space at the start; split('=') cuts at "=". "[key, ...rest]" puts the first piece into key and all others into the array rest, because the value may contain "=" itself. ... = collects everything that is left
    if (key !== name) continue; // "continue" skips to the next cookie when the name is not the one we want. !== = is not the same
    try { // 2.6: decodeURIComponent fails on a broken value such as "%", so the attempt is protected. try = if something goes wrong in here, catch takes over
      return decodeURIComponent(rest.join('=')); // put the pieces back together with "=" and turn codes such as %20 into normal characters. .join() makes one text of a list
    } catch { // decoding failed, so the value was not made by us
      return null; // behave as if there were no cookie; without this, the visitor would get a server error (500)
    } // end of try/catch: } ends the "catch" part
  } // end of the loop: } ends the loop
  return null; // the loop ended without a match
} // end of readCookie: } ends the function readCookie

/**
 * Middleware: set req.user if a valid token is present. It never rejects.
 * The user is loaded from the database on every request, so a role change
 * or a deleted account takes effect at once (the token only carries the ids).
 * 2.6: the login must also still be open (a row in the sessions table).
 * Used by: server/app.js
 */
export async function loadUser(req, _res, next) { // app.js registers this for every /api request. "_res" starts with "_" to show that it is not used; "next" passes the request on. async = a function that may wait with await; it gives back a promise
  req.user = null; // start with "nobody"; controllers check req.user, so it must always exist
  req.sessionId = null; // 2.6: which login this is; endSession below needs it
  const token = readCookie(req, AUTH_COOKIE); // look for our cookie
  if (!token) return next(); // no cookie: a guest. Continue with the next function; guests may see the map

  let payload; // declared here with "let", because it is filled inside the try block but used after it. let = a name whose value may change later
  try { // jwt.verify throws an error for a forged, changed or expired token
    payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] }); // check that the token was signed with our secret and is not expired. Naming the one allowed method (HS256) stops a trick where the attacker chooses "no signature"
  } catch { // the token is not valid
    return next(); // no error message, just treat the visitor as a guest
  } // end of try/catch: } ends the "catch" part

  const { rows } = await query( // "{ rows }" takes only the property "rows" out of the result: an array with one user, or an empty one. await = wait for the answer before going on. query(sql, values) sends the command to PostgreSQL (server/db.js)
    `SELECT u.id, u.name, u.email, u.role, u.trust_points, u.created_at -- choose only the columns the app needs; the password hash is left out on purpose -- "u." means "from the users table"
     FROM sessions s JOIN users u ON u.id = s.user_id -- start from the open logins and join each one with its user -- "s" and "u" are short names for the two tables
     WHERE s.id = $1 AND s.user_id = $2 AND s.expires_at > now()`, // $1 = login id, $2 = user id, and the login must not have ended. 2.6: after logging out the row is gone, so nothing is found
    [payload.jti ?? null, payload.sub], // the values for $1 and $2. "jti" is the id of the login inside the token, "sub" the user's id. "??" means "if missing, use null" (tokens of older versions have no jti). ?? = take the value on the right if the left one is missing (null or undefined)
  ); // end of query: ) ends query(, the semicolon ends the command
  req.user = rows[0] ?? null; // rows[0] is the first (only) row. If there is none, use null: the user logged out or the account was deleted
  if (req.user) req.sessionId = payload.jti; // 2.6: remember the login's id only for a real user
  next(); // finished: Express continues with the route that fits the address
} // end of loadUser: } ends the function loadUser

/**
 * Middleware: reject with 401 unless someone is logged in.
 * Used by: server/routes/leaving.js, server/routes/problemReports.js,
 *    server/routes/statusReports.js, server/routes/users.js
 */
export function requireAuth(req, _res, next) { // used in the routes files in front of everything that needs an account, e.g. in routes/statusReports.js
  if (!req.user) return next(unauthorized()); // next(error) skips all normal functions and goes straight to the error handler, which answers with 401
  next(); // somebody is logged in, so continue with the controller
} // end of requireAuth: } ends the function requireAuth

/**
 * Middleware factory: allow only the given roles, e.g. requireRole('admin').
 * @param {...string} roles allowed roles
 * @returns {Function} an Express middleware
 * Used by: server/routes/admin.js, server/routes/alerts.js, server/routes/problemReports.js,
 *    server/routes/zones.js
 */
export function requireRole(...roles) { // "...roles" collects all inputs in an array, e.g. requireRole('admin') gives ['admin']. Used in routes/admin.js, zones.js, alerts.js and problemReports.js
  return (req, _res, next) => { // return a new function that Express will call for each request; it still remembers "roles" (this is called a closure). (x) => y = a short function: it gets x and gives back y
    if (!req.user) return next(unauthorized()); // guests get 401: log in first
    if (!roles.includes(req.user.role)) return next(forbidden()); // includes() checks whether the user's role from the DATABASE is in the list. If not: 403. A driver who types /admin is stopped here, on the server
    next(); // the role fits, so continue with the controller
  }; // end of the middleware: } ends the function, the semicolon ends the command
} // end of requireRole: } ends the function requireRole

/**
 * Open a login: save it in the sessions table (2.6), then create a signed
 * token and set it as an httpOnly cookie.
 * @param {import('express').Response} res the response
 * @param {{id: number, role: string}} user the user who logged in
 * Used by: server/controllers/authController.js
 */
export async function startSession(res, user) { // called by register and login in controllers/authController.js. export = other files may import it
  const sessionId = randomUUID(); // 2.6: one id per login, so that the phone and the laptop can be logged out separately
  const token = jwt.sign({ sub: user.id, role: user.role }, process.env.JWT_SECRET, { // create the signed token. It contains the user's id ("sub" = subject) and role; everybody can read these, but nobody can change them without breaking the signature
    algorithm: 'HS256', // the signing method: HMAC with SHA-256
    expiresIn: process.env.JWT_EXPIRES_IN || '7d', // how long the token is valid: from .env, or 7 days ('7d') if nothing is set there. || = or
    jwtid: sessionId, // 2.6: stored in the token as "jti" and compared with the sessions table in loadUser
  }); // end of jwt.sign: } ends the object, ) ends jwt.sign(, the semicolon ends the command
  await query('DELETE FROM sessions WHERE user_id = $1 AND expires_at <= now()', [user.id]); // 2.6: delete this user's old, ended logins so that the table does not grow for ever
  await query( // 2.6: save the new login; logging out later deletes exactly this row
    'INSERT INTO sessions (id, user_id, expires_at) VALUES ($1, $2, to_timestamp($3))', // to_timestamp turns seconds since 1970 into a date and time for PostgreSQL
    [sessionId, user.id, jwt.decode(token).exp], // the values for $1, $2 and $3; jwt.decode reads the token without checking it, and "exp" is the moment it ends, so the row and the token end together
  ); // end of query: ) ends query(, the semicolon ends the command
  res.cookie(AUTH_COOKIE, token, { // add a Set-Cookie header to the answer; from now on the browser sends the cookie with every request to our site
    httpOnly: true, // scripts in the page cannot read the cookie, so an injected script cannot steal it
    sameSite: 'strict', // the browser does not send the cookie when another website triggers the request; this stops forged requests (CSRF)
    secure: process.env.NODE_ENV === 'production', // true in production: send the cookie only over https. False on localhost, which has no https. === = is exactly the same
    maxAge: 7 * 24 * 60 * 60 * 1000, // how long the browser keeps it, in milliseconds: 7 days x 24 hours x 60 minutes x 60 seconds x 1000
    path: '/', // send it for every address of the site
  }); // end of res.cookie: } ends the object, ) ends res.cookie(, the semicolon ends the command
} // end of startSession: } ends the function startSession

/**
 * Log out: end this login on the server (2.6) and remove the cookie. The
 * user's logins in other browsers stay open.
 * @param {import('express').Request} req the request
 * @param {import('express').Response} res the response
 * Used by: server/controllers/authController.js, server/controllers/usersController.js
 */
export async function endSession(req, res) { // called by logout in controllers/authController.js (2.9: also by deleteAccount in controllers/usersController.js). async = a function that may wait with await; it gives back a promise
  if (req.sessionId) await query('DELETE FROM sessions WHERE id = $1', [req.sessionId]); // 2.6: only if there is an open login. Without its row, loadUser no longer accepts the token, so even a copied cookie is useless
  res.clearCookie(AUTH_COOKIE, { httpOnly: true, sameSite: 'strict', path: '/' }); // tell the browser to delete the cookie; the options must be the same as when it was set, otherwise the browser keeps it
} // end of endSession: } ends the function endSession
