/**
 * db.js - PostgreSQL connection pool.
 *
 * Connection settings come from the standard PG* environment variables
 * (PGHOST, PGPORT, PGDATABASE, PGUSER, PGPASSWORD) loaded from
 * #_NOT_FOR_GITHUB/.env (see config.js). The "pg" library reads them itself.
 *
 * Every query in the app goes through query(text, params) with
 * placeholders ($1, $2, ...). User input is NEVER glued into SQL text -
 * this is what prevents SQL injection.
 *
 * Uses: server/config.js
 * Used by: scripts/db-reset.js, scripts/secure-accounts.js, server/controllers/adminController.js,
 *    server/controllers/alertsController.js, server/controllers/authController.js,
 *    server/controllers/dashboardController.js, server/controllers/leavingController.js,
 *    server/controllers/payPointsController.js, server/controllers/problemReportsController.js,
 *    server/controllers/rampSchedulesController.js, server/controllers/statsController.js,
 *    server/controllers/statusReportsController.js, server/controllers/usersController.js,
 *    server/controllers/zonesController.js, server/middleware/auth.js, server/server.js,
 *    server/utils/demoAccounts.js, tests/api/api.test.js, tests/api/security.test.js
 */
import './config.js'; // import without a name: only run config.js, so that process.env contains the database settings before the pool below is created
import pg from 'pg'; // the "pg" library, which speaks PostgreSQL's network language. without { } = the main thing ("export default") of that file

// Return NUMERIC columns (prices, coordinates) as JavaScript numbers instead
// of strings. Safe here because our numeric values are small.
pg.types.setTypeParser(pg.types.builtins.NUMERIC, (value) => parseFloat(value)); // PostgreSQL sends NUMERIC values (prices, latitude) as text to avoid rounding. This tells pg to pass such text through parseFloat, so "1.00" becomes the number 1 in every query of the app. (x) => y = a short function: it gets x and gives back y

export const pool = new pg.Pool({ max: 10 }); // opening a connection is slow, so a "pool" keeps up to 10 open and lends them out. server.js, the tests and the scripts import it to close it at the end. export = other files may import it. Used by db-reset.js, secure-accounts.js, server.js, api.test.js and security.test.js

pool.on('error', (err) => { // register a listener for problems on connections that nobody is using at the moment; without it, such an error would stop the whole program
  console.error('Unexpected PostgreSQL pool error:', err.message); // only write it to the log: the pool throws the broken connection away and opens a new one when needed
}); // end of the error listener: } ends the function, ) ends pool.on(, the semicolon ends the command

/**
 * Run one parameterized query.
 * @param {string} text   SQL with $1, $2 ... placeholders
 * @param {Array}  params values for the placeholders
 * @returns {Promise<pg.QueryResult>} the result (rows, rowCount ...)
 * Used by: scripts/secure-accounts.js, server/controllers/adminController.js,
 *    server/controllers/alertsController.js, server/controllers/authController.js,
 *    server/controllers/dashboardController.js, server/controllers/leavingController.js,
 *    server/controllers/payPointsController.js, server/controllers/problemReportsController.js,
 *    server/controllers/rampSchedulesController.js, server/controllers/statsController.js,
 *    server/controllers/statusReportsController.js, server/controllers/usersController.js,
 *    server/controllers/zonesController.js, server/middleware/auth.js, server/utils/demoAccounts.js
 */
export function query(text, params = []) { // the function every controller uses for the database. "params = []" is a default: a call without values gets an empty list
  return pool.query(text, params); // the SQL text and the values travel separately to PostgreSQL, so a value can never be read as SQL. Returns a promise, therefore callers write "await query(...)". return = the result of the function
} // end of query: } ends the function query

/**
 * Run several queries in one transaction (all succeed or none do).
 * The callback receives a client; use client.query() for every statement inside.
 * @param {(client: pg.PoolClient) => Promise<any>} callback the work to do
 * @returns {Promise<any>} whatever the callback returns
 * Used by: only this file
 */
export async function withTransaction(callback) { // "async" allows "await" inside. The input is itself a function: the work that must succeed completely or not at all. Used by withUserLock below
  const client = await pool.connect(); // borrow ONE connection for everything: a transaction belongs to a single connection. await = wait for the answer before going on. const = a name whose value is set once
  try { // try: if any line in this block fails, continue at catch. try = if something goes wrong in here, catch takes over
    await client.query('BEGIN'); // BEGIN: from now on PostgreSQL only prepares the changes; nobody else can see them yet
    const result = await callback(client); // run the caller's work and give it the connection; wait for its result
    await client.query('COMMIT'); // COMMIT: make all prepared changes final at the same moment
    return result; // hand the result back, e.g. the saved report
  } catch (err) { // something in the block above failed; "err" holds the error
    await client.query('ROLLBACK'); // ROLLBACK: forget all changes since BEGIN, as if nothing had happened
    throw err; // throw the same error again, so that Express passes it to middleware/errorHandler.js
  } finally { // finally runs in both cases, after success and after an error
    client.release(); // give the connection back; without this line the pool would be empty after 10 calls and the app would hang
  } // end of try/catch/finally: } ends the "finally" part
} // end of withTransaction: } ends the function withTransaction

const USER_LOCK = 1; // PostgreSQL's advisory locks are identified by two numbers. The first one says what kind of lock it is (1 = "a user"), the second one which user

/**
 * 2.6: like withTransaction, but one user's calls run one after the other.
 * Without this, 100 requests sent at the same moment all pass a check such as
 * "only one report every 5 minutes", because none of them is saved yet.
 * Other users do not wait. PostgreSQL frees the lock when the transaction ends.
 * Use only client.query() in the callback, never query(): waiting requests may
 * be holding all the other connections.
 * @param {number} userId the logged-in user
 * @param {(client: pg.PoolClient) => Promise<any>} callback the check AND the insert
 * @returns {Promise<any>} whatever the callback returns
 * Used by: server/controllers/leavingController.js,
 *    server/controllers/problemReportsController.js,
 *    server/controllers/statusReportsController.js, server/controllers/usersController.js
 */
export function withUserLock(userId, callback) { // used by the controllers for status reports, problem reports and "leaving" notices, i.e. everything that has a limit per user
  return withTransaction(async (client) => { // start a transaction with the function above; the arrow function receives its connection as "client"
    await client.query('SELECT pg_advisory_xact_lock($1::INT, $2::INT)', [USER_LOCK, userId]); // ask for the lock "1, user number". If another request of the same user holds it, PostgreSQL makes this line wait until that transaction is finished; "::INT" states that the value is a whole number
    return callback(client); // now it is this request's turn: the caller checks the limit and saves, and no second request can slip in between
  }); // end of the transaction: } ends the function, ) ends withTransaction(, the semicolon ends the command
} // end of withUserLock: } ends the function withUserLock
