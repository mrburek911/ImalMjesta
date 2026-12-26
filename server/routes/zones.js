/**
 * routes/zones.js - zones under /api/zones, including (2.1) typical
 * occupancy and the ramp schedule.
 */
import { Router } from 'express'; // Express router
import { requireRole } from '../middleware/auth.js'; // role check
import * as zones from '../controllers/zonesController.js'; // zone handlers
import * as ramp from '../controllers/rampSchedulesController.js'; // 2.1: ramp schedule handlers
import * as payPoints from '../controllers/payPointsController.js'; // 2.2: places to pay

const router = Router(); // create the group

router.get('/', zones.listZones); // GET /api/zones (public)
router.get('/:id', zones.getZone); // GET /api/zones/:id (public)
router.get('/:id/typical', zones.typicalOccupancy); // 2.1: GET /api/zones/:id/typical?day=1..7 (public)
router.get('/:id/forecast', zones.forecast); // 2.2: GET /api/zones/:id/forecast?minutes=20 (public)
// Only the municipality/admin can change zone data.
router.post('/', requireRole('admin'), zones.createZone); // POST /api/zones
router.put('/:id', requireRole('admin'), zones.updateZone); // PUT /api/zones/:id
router.delete('/:id', requireRole('admin'), zones.deleteZone); // DELETE /api/zones/:id
router.post('/:id/ramp-schedule', requireRole('admin'), ramp.createEntry); // 2.1: POST /api/zones/:id/ramp-schedule
router.delete('/:id/ramp-schedule/:entryId', requireRole('admin'), ramp.deleteEntry); // 2.1: DELETE /api/zones/:id/ramp-schedule/:entryId
router.post('/:id/pay-points', requireRole('admin'), payPoints.createPoint); // 2.2: POST /api/zones/:id/pay-points
router.delete('/:id/pay-points/:pointId', requireRole('admin'), payPoints.deletePoint); // 2.2: DELETE /api/zones/:id/pay-points/:pointId

export default router; // used in app.js
