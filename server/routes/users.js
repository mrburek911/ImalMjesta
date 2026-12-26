/**
 * routes/users.js - the user's own profile under /api/users.
 */
import { Router } from 'express'; // Express router
import { requireAuth } from '../middleware/auth.js'; // login check
import * as users from '../controllers/usersController.js'; // the handlers

const router = Router(); // create the group

router.get('/me/profile', requireAuth, users.myProfile); // GET /api/users/me/profile

export default router; // used in app.js
