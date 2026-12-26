/**
 * routes/auth.js - register, log in, log out, "who am I" under /api/auth.
 *
 * Uses: server/controllers/authController.js
 * Used by: server/app.js
 */
import { Router } from 'express'; // { Router } = the part of Express that makes a group of addresses. import { a } from file = take the part with the name a out of that file
import rateLimit from 'express-rate-limit'; // an installed package that counts requests and stops too many of them. rateLimit = allows only so many requests in a time. without { } = the main thing ("export default") of that file
import * as auth from '../controllers/authController.js'; // all exported functions of the controller, in one object called "auth"

const router = Router(); // an empty group; app.js puts "/api/auth" in front of its addresses. const = a name whose value is set once

// Slow down password guessing: 20 attempts per 15 minutes per IP address.
const authLimiter = rateLimit({ // rateLimit gives back a function that can stand in front of a route; the object says how it should work
  windowMs: 15 * 60 * 1000, // the length of the time window in milliseconds: 15 minutes x 60 seconds x 1000
  limit: 20, // 20 tries per IP address in one window; the 21st is refused with status 429
  standardHeaders: 'draft-7', // tells the browser in the answer's headers how many tries are left (the newer standard form)
  legacyHeaders: false, // the older header names are not needed
  message: { error: { code: 'TOO_MANY_REQUESTS', message: 'Too many attempts. Try again later.' } }, // the answer when it is blocked, in the same form as all our errors, so the page can translate the code
}); // end of rateLimit: } ends the object, ) ends rateLimit(, the semicolon ends the command

// 2.6: the limit above counts per address, so an attacker with many addresses
// could still guess one account's password without end. This one counts wrong
// attempts per ACCOUNT, no matter where they come from. It also counts e-mails
// that do not exist, so it does not reveal which accounts there are.
const accountLimiter = rateLimit({ // the second limiter: it stands only in front of the login
  windowMs: 15 * 60 * 1000, // again 15 minutes in milliseconds
  limit: 10, // 10 wrong passwords for one account
  skipSuccessfulRequests: true, // an answer below status 400 is not counted, so somebody who logs in correctly 20 times is never blocked
  keyGenerator: (req) => (typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : ''), // the "name" under which is counted. typeof checks that it is text; ?. avoids an error if there is no body; trim() and toLowerCase() make " Ana@X.ba" and "ana@x.ba" the same account. a ? b : c = if a is true take b, otherwise c
  standardHeaders: false, // false, because the first limiter has already sent these headers
  legacyHeaders: false, // the older header names are not needed
  message: { error: { code: 'TOO_MANY_LOGIN_ATTEMPTS', message: 'Too many wrong attempts for this account. Try again in 15 minutes.' } }, // another code than above, so the page can say "too many wrong attempts for this account"
}); // end of rateLimit: } ends the object, ) ends rateLimit(, the semicolon ends the command

router.post('/register', authLimiter, auth.register); // POST /api/auth/register: limiter 1, then the controller (RegisterPage.jsx)
router.post('/login', authLimiter, accountLimiter, auth.login); // POST /api/auth/login: limiter 1, limiter 2, then the controller (LoginPage.jsx)
router.post('/logout', auth.logout); // POST /api/auth/logout: no limiter, because logging out must always work
router.get('/me', auth.me); // GET /api/auth/me: who is logged in? No limiter, because the app asks at every start

export default router; // app.js imports this group and connects it to /api/auth. export default = the main thing of this file; it is imported without { }
