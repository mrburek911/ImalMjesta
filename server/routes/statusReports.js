import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import * as reports from '../controllers/statusReportsController.js';

const router = Router();

router.post('/', requireAuth, reports.createStatusReport);
router.get('/zone/:zoneId', reports.listActiveForZone);

export default router;
