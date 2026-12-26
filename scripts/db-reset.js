/**
 * db-reset.js - development helper: recreate all tables and load the demo data.
 * Usage: npm run db:reset
 * (The same as running db/schema.sql and then db/seed.sql with psql.)
 * The database name comes from #_NOT_FOR_GITHUB/.env (PGDATABASE), unless
 * PGDATABASE is already set in the environment (the tests do that).
 */
import { readFile } from 'node:fs/promises'; // reads a whole file as text
import { pool } from '../server/db.js'; // the database pool (also loads .env)

const files = ['db/schema.sql', 'db/seed.sql']; // the two files, in this order

try { // stop at the first error
  for (const file of files) { // run each file
    const sql = await readFile(new URL(`../${file}`, import.meta.url), 'utf8'); // the file path relative to this script
    await pool.query(sql); // run all statements in the file
    console.log(`✔ ${file} (${process.env.PGDATABASE})`); // report success and the database name
  } // end of the loop
} catch (err) { // something failed
  console.error('Database reset failed:', err.message); // explain
  process.exitCode = 1; // finish with an error code
} finally { // always
  await pool.end(); // close the connections so the script can end
} // end of try/catch/finally
