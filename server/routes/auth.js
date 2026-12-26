/**
 * routes/auth.js - register, log in, log out, "who am I" under /api/auth.
 */
import { Router } from 'express'; // Express router
import rateLimit from 'express-rate-limit'; // limits how often a route can be called
import * as auth from '../controllers/authController.js'; // the handlers

const router = Router(); // create the group

// Slow down password guessing: 20 attempts per 15 minutes per IP address.
const authLimiter = rateLimit({ // configure the limiter
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 20, // 20 requests in that time
  standardHeaders: 'draft-7', // send the standard RateLimit headers
  legacyHeaders: false, // do not send the old X-RateLimit headers
  message: { error: { code: 'TOO_MANY_REQUESTS', message: 'Too many attempts. Try again later.' } }, // JSON answer when blocked
}); // end of rateLimit

// 2.6: the limit above counts per address, so an attacker with many addresses
// could still guess one account's password without end. This one counts wrong
// attempts per ACCOUNT, no matter where they come from. It also counts e-mails
// that do not exist, so it does not reveal which accounts there are.
const accountLimiter = rateLimit({ // configure the second limiter
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 10, // 10 wrong attempts in that time
  skipSuccessfulRequests: true, // a correct login does not count
  keyGenerator: (req) => (typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : ''), // the account, written the same way as in validate.js ('' = not text, refused later)
  standardHeaders: false, // the limiter above already sends the headers
  legacyHeaders: false, // do not send the old X-RateLimit headers
  message: { error: { code: 'TOO_MANY_LOGIN_ATTEMPTS', message: 'Too many wrong attempts for this account. Try again in 15 minutes.' } }, // JSON answer when blocked
}); // end of rateLimit

router.post('/register', authLimiter, auth.register); // POST /api/auth/register
router.post('/login', authLimiter, accountLimiter, auth.login); // POST /api/auth/login
router.post('/logout', auth.logout); // POST /api/auth/logout
router.get('/me', auth.me); // GET /api/auth/me

export default router; // used in app.js
