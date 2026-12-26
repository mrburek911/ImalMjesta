/**
 * routes/problemReports.js - problem reports under /api/problem-reports.
 * 2.3: no photo uploads (plain JSON only) and no "after photo" route.
 *
 * Uses: server/controllers/problemReportsController.js, server/middleware/auth.js
 * Used by: server/app.js
 */
import { Router } from 'express'; // { Router } = the part of Express that makes a group of addresses. import { a } from file = take the part with the name a out of that file
import { requireAuth, requireRole } from '../middleware/auth.js'; // requireAuth = must be logged in, requireRole = must have this role (server/middleware/auth.js)
import * as problems from '../controllers/problemReportsController.js'; // all exported functions of the controller, in one object called "problems"

const router = Router(); // an empty group; app.js puts "/api/problem-reports" in front of its addresses. const = a name whose value is set once

router.post('/', requireAuth, problems.createProblemReport); // POST /api/problem-reports: every logged-in driver may report a problem (ReportPage.jsx)
router.get('/mine', requireAuth, problems.listMine); // GET /api/problem-reports/mine: only the reports of the person who asks
router.get('/', requireRole('admin'), problems.listAll); // GET /api/problem-reports: all reports with the reporter's name, so only for the admin
router.patch('/:id', requireRole('admin'), problems.updateStatus); // PATCH /api/problem-reports/3: the admin changes open / in progress / resolved

export default router; // app.js imports this group and connects it to /api/problem-reports. export default = the main thing of this file; it is imported without { }
