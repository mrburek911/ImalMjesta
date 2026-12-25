/**
 * PostgreSQL connection pool.
 *
 * Connection settings come from the standard PG* environment variables
 * (PGHOST, PGPORT, PGDATABASE, PGUSER, PGPASSWORD) loaded from
 * #_NOT_FOR_GITHUB/.env (see config.js).
 *
 * Every query in the app goes through `query(text, params)` with
 * parameter placeholders ($1, $2, ...). User input is NEVER concatenated
 * into SQL strings - this is what prevents SQL injection.
 */
import './config.js'; // loads #_NOT_FOR_GITHUB/.env
import pg from 'pg';

// Return NUMERIC columns (prices, coordinates) as JS numbers instead of
// strings. Safe here because our numerics are small (prices, lat/lng).
pg.types.setTypeParser(pg.types.builtins.NUMERIC, (value) => parseFloat(value));

export const pool = new pg.Pool({ max: 10 });

pool.on('error', (err) => {
  // An idle client lost its connection; log it, the pool will reconnect.
  console.error('Unexpected PostgreSQL pool error:', err.message);
});

/** Run a single parameterized query. */
export function query(text, params = []) {
  return pool.query(text, params);
}

/**
 * Run several queries in one transaction. The callback receives a client
 * whose `query` must be used for all statements inside the transaction.
 */
export async function withTransaction(callback) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await callback(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}
