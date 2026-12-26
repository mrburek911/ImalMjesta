/**
 * routes/problemReports.js - problem reports under /api/problem-reports.
 */
import { Router } from 'express'; // Express router
import { requireAuth, requireRole } from '../middleware/auth.js'; // login and role checks
import { uploadPhoto, verifyPhoto } from '../middleware/upload.js'; // photo upload + content check
import * as problems from '../controllers/problemReportsController.js'; // the handlers

const router = Router(); // create the group

// requireAuth runs BEFORE multer, so guests cannot upload files at all.
router.post('/', requireAuth, uploadPhoto, verifyPhoto, problems.createProblemReport); // POST /api/problem-reports
router.get('/mine', requireAuth, problems.listMine); // GET /api/problem-reports/mine
router.get('/', requireRole('admin'), problems.listAll); // GET /api/problem-reports (admin)
router.patch('/:id', requireRole('admin'), problems.updateStatus); // PATCH /api/problem-reports/:id (admin)
router.post('/:id/after-photo', requireRole('admin'), uploadPhoto, verifyPhoto, problems.uploadAfterPhoto); // 2.2: POST /api/problem-reports/:id/after-photo (admin; role checked before the upload)

export default router; // used in app.js
