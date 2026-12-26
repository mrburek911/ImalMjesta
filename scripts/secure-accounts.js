/**
 * secure-accounts.js - 2.6: replaces the public demo passwords. Run it once
 * before the app goes online:  npm run accounts:secure
 *
 *  - The admin gets a new random password. It is shown ONCE, here.
 *  - The demo drivers get a random password that nobody knows, so nobody can
 *    log in to them any more. Their demo reports stay.
 *  - Every open login of these accounts is ended.
 * Accounts whose password is not a demo password are never changed.
 * "npm run db:reset" brings the demo passwords back.
 */
import { randomBytes } from 'node:crypto'; // safe random numbers
import bcrypt from 'bcrypt'; // password hashing library
import { pool, query } from '../server/db.js'; // database helpers (also load .env)
import { findDemoAccounts } from '../server/utils/demoAccounts.js'; // which accounts are unsafe

try { // stop at the first error
  const accounts = await findDemoAccounts(); // accounts with a public password
  for (const { id, email, role } of accounts) { // each one
    const password = randomBytes(18).toString('base64url'); // 24 random characters
    await query('UPDATE users SET password_hash = $1 WHERE id = $2', [await bcrypt.hash(password, 12), id]); // store only the hash
    await query('DELETE FROM sessions WHERE user_id = $1', [id]); // end logins made with the public password
    if (role === 'admin') console.log(`New admin password for ${email} (write it down, it is not shown again): ${password}`); // the only time it is visible
    else console.log(`${email}: the demo password no longer works.`); // nobody needs the new one
  } // end of the loop
  if (accounts.length === 0) console.log('No account has a demo password. Nothing to do.'); // already safe
} catch (err) { // something failed
  console.error('Securing the accounts failed:', err.message); // explain
  process.exitCode = 1; // finish with an error code
} finally { // always
  await pool.end(); // close the connections so the script can end
} // end of try/catch/finally
