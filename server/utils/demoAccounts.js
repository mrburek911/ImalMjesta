/**
 * demoAccounts.js - 2.6: finds accounts that still have a demo password.
 *
 * The passwords of the demo accounts are written in the README, so everybody
 * can know them. That is fine on your own computer, but on a real server
 * anybody could log in as the admin. In production the server therefore does
 * not start until "npm run accounts:secure" has replaced them.
 *
 * Uses: server/db.js
 * Used by: scripts/secure-accounts.js, server/server.js, tests/unit/server-utils.test.js
 */
import { query } from '../db.js'; // the database function from db.js. import { a } from file = take the part with the name a out of that file

// The bcrypt hashes from db/seed.sql (a unit test checks that they are the same).
export const DEMO_PASSWORD_HASHES = [ // exported for the unit test, which compares them with db/seed.sql. export = other files may import it. const = a name whose value is set once. Used by server-utils.test.js
  '$2b$12$jZguOzYsN6vELT.pXvJtQ.S6XhkLZupRODWrdJLQUFKdTYf/vjNuK', // bcrypt hash of the admin's demo password: $2b$ = method, 12 = cost, the rest = salt and result
  '$2b$12$qkXtPu4KZB5u/GH7XcplmevPpEgP2qYtk2tvKLISGj./sXZUshFgi', // bcrypt hash of the drivers' demo password (all four share it)
]; // end of DEMO_PASSWORD_HASHES: ] ends the list, the semicolon ends the command

/**
 * Find all accounts with a public demo password.
 * @returns {Promise<Array<{id: number, email: string, role: string}>>} the accounts (empty = safe)
 * Used by: scripts/secure-accounts.js, server/server.js
 */
export async function findDemoAccounts() { // server.js calls it before starting in production; scripts/secure-accounts.js calls it to find what to change. async = a function that may wait with await; it gives back a promise
  const { rows } = await query( // wait for the answer and take only its rows. await = wait for the answer before going on. query(sql, values) sends the command to PostgreSQL (server/db.js)
    'SELECT id, email, role FROM users WHERE password_hash = ANY($1::TEXT[]) ORDER BY id', // "= ANY($1)" is true when the stored hash equals one item of the list; ::TEXT[] says that $1 is a list of texts
    [DEMO_PASSWORD_HASHES], // one parameter that is itself an array, hence the double list
  ); // end of query: ) ends query(, the semicolon ends the command
  return rows; // empty when every account is safe. return = the result of the function
} // end of findDemoAccounts: } ends the function findDemoAccounts
