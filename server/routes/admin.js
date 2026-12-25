import { Router } from 'express';
import { requireRole } from '../middleware/auth.js';
import * as admin from '../controllers/adminController.js';

const router = Router();

router.use(requireRole('admin')); // every route below is admin-only
router.get('/export', admin.exportCsv);

export default router;
