/**
 * demoAccounts.js - 2.6: finds accounts that still have a demo password.
 *
 * The passwords of the demo accounts are written in the README, so everybody
 * can know them. That is fine on your own computer, but on a real server
 * anybody could log in as the admin. In production the server therefore does
 * not start until "npm run accounts:secure" has replaced them.
 */
import { query } from '../db.js'; // database helper

// The bcrypt hashes from db/seed.sql (a unit test checks that they are the same).
export const DEMO_PASSWORD_HASHES = [ // public anyway: they are in the seed file
  '$2b$12$jZguOzYsN6vELT.pXvJtQ.S6XhkLZupRODWrdJLQUFKdTYf/vjNuK', // the demo admin
  '$2b$12$qkXtPu4KZB5u/GH7XcplmevPpEgP2qYtk2tvKLISGj./sXZUshFgi', // the demo drivers
]; // end of DEMO_PASSWORD_HASHES

/**
 * Find all accounts with a public demo password.
 * @returns {Promise<Array<{id: number, email: string, role: string}>>} the accounts (empty = safe)
 */
export async function findDemoAccounts() { // used by server.js and scripts/secure-accounts.js
  const { rows } = await query( // compare the stored hashes
    'SELECT id, email, role FROM users WHERE password_hash = ANY($1::TEXT[]) ORDER BY id', // one of the two demo hashes
    [DEMO_PASSWORD_HASHES], // $1
  ); // end of query
  return rows; // the accounts found
} // end of findDemoAccounts
