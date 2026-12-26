/**
 * routes/statusReports.js - status reports under /api/status-reports.
 *
 * Uses: server/controllers/statusReportsController.js, server/middleware/auth.js
 * Used by: server/app.js
 */
import { Router } from 'express'; // { Router } = the part of Express that makes a group of addresses. import { a } from file = take the part with the name a out of that file
import { requireAuth } from '../middleware/auth.js'; // a function that answers 401 if nobody is logged in (server/middleware/auth.js)
import * as reports from '../controllers/statusReportsController.js'; // all exported functions of the controller, in one object called "reports"

const router = Router(); // an empty group; app.js puts "/api/status-reports" in front of its addresses. const = a name whose value is set once

router.post('/', requireAuth, reports.createStatusReport); // POST /api/status-reports: first the login check, then the report is saved
router.get('/zone/:zoneId', reports.listActiveForZone); // GET /api/status-reports/zone/5: ":zoneId" is a placeholder for the number; everybody may read

export default router; // app.js imports this group and connects it to /api/status-reports. export default = the main thing of this file; it is imported without { }
