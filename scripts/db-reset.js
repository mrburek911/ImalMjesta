/**
 * db-reset.js - development helper: recreate all tables and load the demo data.
 * Usage: npm run db:reset
 * (The same as running db/schema.sql and then db/seed.sql with psql.)
 * The database name comes from #_NOT_FOR_GITHUB/.env (PGDATABASE), unless
 * PGDATABASE is already set in the environment (the tests do that).
 *
 * Uses: server/db.js
 * Started by: the command "npm run db:reset"; the API tests start it too
 */
import { readFile } from 'node:fs/promises'; // reads a file from the disk; "promises" is the version that works with await. import { a } from file = take the part with the name a out of that file
import { pool } from '../server/db.js'; // pool = the open connections to PostgreSQL (server/db.js). Importing it also reads the .env file

const files = ['db/schema.sql', 'db/seed.sql']; // the order matters: first the tables have to exist, then data can be put into them. const = a name whose value is set once

try { // if one of the steps fails, we jump to catch. try = if something goes wrong in here, catch takes over
  for (const file of files) { // file is first 'db/schema.sql', then 'db/seed.sql'. for (... of list) = do this once for every element
    const sql = await readFile(new URL(`../${file}`, import.meta.url), 'utf8'); // import.meta.url = the address of this script; "../" goes one folder up, so it works no matter where you start it. 'utf8' = read it as text, with č, ć, š, đ, ž. await = wait for the answer before going on
    await pool.query(sql); // one text with many SQL commands; PostgreSQL runs them one after the other
    console.log(`✔ ${file} (${process.env.PGDATABASE})`); // backticks allow ${...} inside a text; the name of the database is shown, so you see at once which one was reset. `text ${value}` = a text with values put into it
  } // end of the loop: } ends the loop
} catch (err) { // err = what went wrong, for example "database does not exist"
  console.error('Database reset failed:', err.message); // console.error writes to the terminal; err.message is only the sentence, without the long technical part
  process.exitCode = 1; // every program ends with a number; 0 = good, 1 = failed. npm then shows that the command failed
} finally { // finally runs in both cases, after success and after an error
  await pool.end(); // without this the open connections would keep the script running for some seconds
} // end of try/catch/finally: } ends the "finally" part
