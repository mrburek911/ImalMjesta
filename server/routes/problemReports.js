/**
 * routes/problemReports.js - problem reports under /api/problem-reports.
 * 2.3: no photo uploads (plain JSON only) and no "after photo" route.
 */
import { Router } from 'express'; // Express router
import { requireAuth, requireRole } from '../middleware/auth.js'; // login and role checks
import * as problems from '../controllers/problemReportsController.js'; // the handlers

const router = Router(); // create the group

router.post('/', requireAuth, problems.createProblemReport); // POST /api/problem-reports (logged-in users)
router.get('/mine', requireAuth, problems.listMine); // GET /api/problem-reports/mine
router.get('/', requireRole('admin'), problems.listAll); // GET /api/problem-reports (admin)
router.patch('/:id', requireRole('admin'), problems.updateStatus); // PATCH /api/problem-reports/:id (admin)

export default router; // used in app.js
