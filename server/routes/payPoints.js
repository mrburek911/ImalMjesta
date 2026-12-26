/**
 * routes/payPoints.js - 2.2 places to pay under /api/pay-points (the
 * admin routes for adding and removing points are in routes/zones.js).
 */
import { Router } from 'express'; // Express router
import * as payPoints from '../controllers/payPointsController.js'; // the handlers

const router = Router(); // create the group

router.get('/', payPoints.listAll); // GET /api/pay-points (public)

export default router; // used in app.js
