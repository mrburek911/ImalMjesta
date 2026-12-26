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

router.post('/register', authLimiter, auth.register); // POST /api/auth/register
router.post('/login', authLimiter, auth.login); // POST /api/auth/login
router.post('/logout', auth.logout); // POST /api/auth/logout
router.get('/me', auth.me); // GET /api/auth/me

export default router; // used in app.js
