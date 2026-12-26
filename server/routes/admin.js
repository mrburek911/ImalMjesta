/**
 * routes/admin.js - admin-only routes under /api/admin.
 */
import { Router } from 'express'; // Express router: a group of routes
import { requireRole } from '../middleware/auth.js'; // role check
import * as admin from '../controllers/adminController.js'; // the handlers

const router = Router(); // create the group

router.use(requireRole('admin')); // every route below is admin-only
router.get('/export', admin.exportCsv); // GET /api/admin/export?type=...&month=... -> CSV download

export default router; // used in app.js
