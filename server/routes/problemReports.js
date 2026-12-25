import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { uploadPhoto, verifyPhoto } from '../middleware/upload.js';
import * as problems from '../controllers/problemReportsController.js';

const router = Router();

// requireAuth runs BEFORE multer, so guests cannot upload files at all.
router.post('/', requireAuth, uploadPhoto, verifyPhoto, problems.createProblemReport);
router.get('/mine', requireAuth, problems.listMine);
router.get('/', requireRole('admin'), problems.listAll);
router.patch('/:id', requireRole('admin'), problems.updateStatus);

export default router;
