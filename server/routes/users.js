import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import * as users from '../controllers/usersController.js';

const router = Router();

router.get('/me/profile', requireAuth, users.myProfile);

export default router;
