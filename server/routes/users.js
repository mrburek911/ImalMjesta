/**
 * routes/users.js - the user's own profile under /api/users.
 *
 * Uses: server/controllers/usersController.js, server/middleware/auth.js
 * Used by: server/app.js
 */
import { Router } from 'express'; // { Router } = the part of Express that makes a group of addresses. import { a } from file = take the part with the name a out of that file
import { requireAuth } from '../middleware/auth.js'; // a function that answers 401 if nobody is logged in (server/middleware/auth.js)
import * as users from '../controllers/usersController.js'; // all exported functions of the controller, in one object called "users"

const router = Router(); // an empty group; app.js puts "/api/users" in front of its addresses. const = a name whose value is set once

router.get('/me/profile', requireAuth, users.myProfile); // GET /api/users/me/profile: the data of the person who is logged in (ProfilePage.jsx)

export default router; // app.js imports this group and connects it to /api/users. export default = the main thing of this file; it is imported without { }
