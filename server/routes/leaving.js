/**
 * routes/leaving.js - "leaving now" notices under /api/leaving.
 */
import { Router } from 'express'; // Express router
import { requireAuth } from '../middleware/auth.js'; // login check
import * as leaving from '../controllers/leavingController.js'; // the handlers

const router = Router(); // create the group

router.post('/', requireAuth, leaving.createLeavingNotice); // POST /api/leaving (logged-in users)
router.get('/', leaving.listLeavingNotices); // GET /api/leaving (public)

export default router; // used in app.js
