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
 */
import './config.js'; // load #_NOT_FOR_GITHUB/.env before the pool reads the PG* variables
import pg from 'pg'; // the PostgreSQL client library for Node.js

// Return NUMERIC columns (prices, coordinates) as JavaScript numbers instead
// of strings. Safe here because our numeric values are small.
pg.types.setTypeParser(pg.types.builtins.NUMERIC, (value) => parseFloat(value)); // convert "1.00" to 1

export const pool = new pg.Pool({ max: 10 }); // a pool keeps up to 10 open connections and reuses them

pool.on('error', (err) => { // runs if an idle connection breaks (e.g. the database restarted)
  console.error('Unexpected PostgreSQL pool error:', err.message); // log it; the pool opens a new connection when needed
}); // end of the error listener

/**
 * Run one parameterized query.
 * @param {string} text   SQL with $1, $2 ... placeholders
 * @param {Array}  params values for the placeholders
 * @returns {Promise<pg.QueryResult>} the result (rows, rowCount ...)
 */
export function query(text, params = []) { // params defaults to "no values"
  return pool.query(text, params); // the pool picks a free connection, runs the query and returns it
} // end of query

/**
 * Run several queries in one transaction (all succeed or none do).
 * The callback receives a client; use client.query() for every statement inside.
 * @param {(client: pg.PoolClient) => Promise<any>} callback the work to do
 * @returns {Promise<any>} whatever the callback returns
 */
export async function withTransaction(callback) { // used e.g. when a report also changes trust points
  const client = await pool.connect(); // take one connection for the whole transaction
  try { // run the work
    await client.query('BEGIN'); // start the transaction
    const result = await callback(client); // do the caller's queries
    await client.query('COMMIT'); // save all changes
    return result; // give the caller its result
  } catch (err) { // something failed
    await client.query('ROLLBACK'); // undo every change made in this transaction
    throw err; // pass the error on to the error handler
  } finally { // always, success or failure
    client.release(); // give the connection back to the pool
  } // end of try/catch/finally
} // end of withTransaction
