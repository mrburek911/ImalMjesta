/**
 * routes/alerts.js - 2.1 event alerts under /api/alerts.
 */
import { Router } from 'express'; // Express router
import { requireRole } from '../middleware/auth.js'; // role check
import * as alerts from '../controllers/alertsController.js'; // the handlers

const router = Router(); // create the group

router.get('/', alerts.listCurrent); // GET /api/alerts (public: current and upcoming)
router.get('/all', requireRole('admin'), alerts.listAll); // GET /api/alerts/all (admin)
router.post('/', requireRole('admin'), alerts.createAlert); // POST /api/alerts (admin)
router.delete('/:id', requireRole('admin'), alerts.deleteAlert); // DELETE /api/alerts/:id (admin)

export default router; // used in app.js
