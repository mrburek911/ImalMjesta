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
 *
 * Uses: server/db.js, server/utils/demoAccounts.js
 * Started by: the command "npm run accounts:secure"; tests/api/security.test.js too
 */
import { randomBytes } from 'node:crypto'; // randomBytes gives numbers that nobody can guess (Math.random() would not be safe enough). import { a } from file = take the part with the name a out of that file
import bcrypt from 'bcrypt'; // turns a password into a hash, the same way as authController.js does. without { } = the main thing ("export default") of that file
import { pool, query } from '../server/db.js'; // query sends one SQL command, pool is needed to close the connections at the end
import { findDemoAccounts } from '../server/utils/demoAccounts.js'; // finds all accounts whose password is one of the public demo passwords

try { // if one of the steps fails, we jump to catch. try = if something goes wrong in here, catch takes over
  const accounts = await findDemoAccounts(); // a list; empty if everything is already safe. await = wait for the answer before going on. const = a name whose value is set once
  for (const { id, email, role } of accounts) { // { id, email, role } takes these three values out of each account. for (... of list) = do this once for every element. const { a, b } = x takes the parts a and b out of the object x
    const password = randomBytes(18).toString('base64url'); // 18 random bytes written as 24 letters, digits, - and _ (base64url = without signs that make trouble in web addresses)
    await query('UPDATE users SET password_hash = $1 WHERE id = $2', [await bcrypt.hash(password, 12), id]); // $1 = the hash (12 = the same cost as in authController.js), $2 = the account. The new password itself is not stored anywhere. query(sql, values) sends the command to PostgreSQL (server/db.js)
    await query('DELETE FROM sessions WHERE user_id = $1', [id]); // whoever logged in with the public password is logged out now
    if (role === 'admin') console.log(`New admin password for ${email} (write it down, it is not shown again): ${password}`); // the admin has to be able to log in again, so this one password is shown once. `text ${value}` = a text with values put into it. === = is exactly the same
    else console.log(`${email}: the demo password no longer works.`); // nobody needs the drivers' passwords, so they are not shown
  } // end of the loop: } ends the loop
  if (accounts.length === 0) console.log('No account has a demo password. Nothing to do.'); // length = number of elements; === 0 means the list was empty. if (condition) = do it only when the condition is true
} catch (err) { // err = what went wrong, for example "database is not running"
  console.error('Securing the accounts failed:', err.message); // only the sentence is shown, without the long technical part
  process.exitCode = 1; // 1 tells the terminal that the script failed
} finally { // runs in both cases, after success and after an error. finally = runs in both cases
  await pool.end(); // closes the connections; without it the script would keep running for some seconds
} // end of try/catch/finally: } ends the "finally" part
