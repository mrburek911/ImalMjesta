/**
 * routes/users.js - the user's own profile under /api/users.
 * 2.9: also "change my password" and "delete my account". Both need the
 * password, and wrong passwords are limited per account.
 *
 * Uses: server/controllers/usersController.js, server/middleware/auth.js
 * Used by: server/app.js
 */
import { Router } from 'express'; // { Router } = the part of Express that makes a group of addresses. import { a } from file = take the part with the name a out of that file
import rateLimit from 'express-rate-limit'; // 2.9: the same package that routes/auth.js uses to limit login attempts
import { requireAuth } from '../middleware/auth.js'; // a function that answers 401 if nobody is logged in (server/middleware/auth.js)
import * as users from '../controllers/usersController.js'; // all exported functions of the controller, in one object called "users"

const router = Router(); // an empty group; app.js puts "/api/users" in front of its addresses. const = a name whose value is set once

// 2.9: at most 10 wrong passwords per account in 15 minutes, like the login (routes/auth.js).
// Without it, somebody at an unlocked computer could try passwords again and again.
const passwordLimiter = rateLimit({ // rateLimit(settings) gives back a middleware that counts the requests
  windowMs: 15 * 60 * 1000, // the counting period: 15 minutes x 60 seconds x 1000 milliseconds
  limit: 10, // the 11th wrong attempt in the period gets status 429 ("too many")
  skipSuccessfulRequests: true, // answers below 400 (a correct password) are not counted
  keyGenerator: (req) => String(req.user.id), // count per account, not per address; req.user exists, because requireAuth runs first. String() = the package wants a text
  standardHeaders: false, // no extra headers about the limit in the answer
  legacyHeaders: false, // and no old-style headers either
  message: { error: { code: 'TOO_MANY_LOGIN_ATTEMPTS', message: 'Too many wrong attempts for this account. Try again in 15 minutes.' } }, // the same code as the login limit, so the browser shows the same text (errors.TOO_MANY_LOGIN_ATTEMPTS in en.js / bs.js)
}); // end of passwordLimiter: } ends the settings, ) ends rateLimit(, the semicolon ends the command

router.get('/me/profile', requireAuth, users.myProfile); // GET /api/users/me/profile: the data of the person who is logged in (ProfilePage.jsx)
router.put('/me/password', requireAuth, passwordLimiter, users.changePassword); // 2.9: PUT /api/users/me/password: logged in? then the limit, then the change. The order matters: the limit needs req.user
router.delete('/me', requireAuth, passwordLimiter, users.deleteAccount); // 2.9: DELETE /api/users/me: deletes the logged-in account, never another one ("me" comes from the login)

export default router; // app.js imports this group and connects it to /api/users. export default = the main thing of this file; it is imported without { }
