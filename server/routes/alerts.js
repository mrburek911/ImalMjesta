/**
 * routes/alerts.js - 2.1 event alerts under /api/alerts.
 *
 * Uses: server/controllers/alertsController.js, server/middleware/auth.js
 * Used by: server/app.js
 */
import { Router } from 'express'; // { Router } = the part of Express that makes a group of addresses. import { a } from file = take the part with the name a out of that file
import { requireRole } from '../middleware/auth.js'; // makes a function that lets only one role through (server/middleware/auth.js)
import * as alerts from '../controllers/alertsController.js'; // all exported functions of the controller, in one object called "alerts"

const router = Router(); // an empty group; app.js puts "/api/alerts" in front of its addresses. const = a name whose value is set once

router.get('/', alerts.listCurrent); // GET /api/alerts: "/" means nothing more behind /api/alerts. Everybody may read (AlertBanner.jsx)
router.get('/all', requireRole('admin'), alerts.listAll); // GET /api/alerts/all: first the role check, and only if it says yes the controller. The functions run from left to right
router.post('/', requireRole('admin'), alerts.createAlert); // POST /api/alerts: only the admin may write one (AlertsAdmin.jsx)
router.delete('/:id', requireRole('admin'), alerts.deleteAlert); // DELETE /api/alerts/3: ":id" is a placeholder, the controller reads the 3 from req.params.id

export default router; // app.js imports this group and connects it to /api/alerts. export default = the main thing of this file; it is imported without { }
