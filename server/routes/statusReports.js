/**
 * routes/statusReports.js - status reports under /api/status-reports.
 */
import { Router } from 'express'; // Express router
import { requireAuth } from '../middleware/auth.js'; // login check
import * as reports from '../controllers/statusReportsController.js'; // the handlers

const router = Router(); // create the group

router.post('/', requireAuth, reports.createStatusReport); // POST /api/status-reports (logged-in users)
router.get('/zone/:zoneId', reports.listActiveForZone); // GET /api/status-reports/zone/:zoneId (public)

export default router; // used in app.js
