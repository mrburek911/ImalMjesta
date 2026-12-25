import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import * as leaving from '../controllers/leavingController.js';

const router = Router();

router.post('/', requireAuth, leaving.createLeavingNotice);
router.get('/', leaving.listLeavingNotices);

export default router;
