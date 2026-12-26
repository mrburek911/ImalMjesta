/**
 * routes/leaving.js - "leaving now" notices under /api/leaving.
 *
 * Uses: server/controllers/leavingController.js, server/middleware/auth.js
 * Used by: server/app.js
 */
import { Router } from 'express'; // { Router } = the part of Express that makes a group of addresses. import { a } from file = take the part with the name a out of that file
import { requireAuth } from '../middleware/auth.js'; // a function that answers 401 if nobody is logged in (server/middleware/auth.js)
import * as leaving from '../controllers/leavingController.js'; // all exported functions of the controller, in one object called "leaving"

const router = Router(); // an empty group; app.js puts "/api/leaving" in front of its addresses. const = a name whose value is set once

router.post('/', requireAuth, leaving.createLeavingNotice); // POST /api/leaving: first the login check, then the notice is saved
router.get('/', leaving.listLeavingNotices); // GET /api/leaving: everybody may see where a spot gets free

export default router; // app.js imports this group and connects it to /api/leaving. export default = the main thing of this file; it is imported without { }
