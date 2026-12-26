/**
 * routes/zones.js - zones under /api/zones, including (2.1) typical
 * occupancy and the ramp schedule.
 *
 * Uses: server/controllers/payPointsController.js, server/controllers/rampSchedulesController.js,
 *    server/controllers/zonesController.js, server/middleware/auth.js
 * Used by: server/app.js
 */
import { Router } from 'express'; // { Router } = the part of Express that makes a group of addresses. import { a } from file = take the part with the name a out of that file
import { requireRole } from '../middleware/auth.js'; // makes a function that lets only one role through (server/middleware/auth.js)
import * as zones from '../controllers/zonesController.js'; // all functions for zones, in one object called "zones"
import * as ramp from '../controllers/rampSchedulesController.js'; // 2.1: all functions for the ramp schedule, in one object called "ramp"
import * as payPoints from '../controllers/payPointsController.js'; // 2.2: all functions for places to pay, in one object called "payPoints"

const router = Router(); // an empty group; app.js puts "/api/zones" in front of its addresses. const = a name whose value is set once

router.get('/', zones.listZones); // GET /api/zones: the list for the map, with filters after "?". Public
router.get('/:id', zones.getZone); // GET /api/zones/5: one zone with everything about it. ":id" is a placeholder for the 5. Public
router.get('/:id/typical', zones.typicalOccupancy); // 2.1: GET /api/zones/5/typical?day=1..7: what is it usually like? Public
router.get('/:id/forecast', zones.forecast); // 2.2: GET /api/zones/5/forecast?minutes=20: what will it be like when I arrive? Public
// Only the municipality/admin can change zone data.
router.post('/', requireRole('admin'), zones.createZone); // POST /api/zones: make a new zone; requireRole runs first and stops everybody else
router.put('/:id', requireRole('admin'), zones.updateZone); // PUT /api/zones/5: replace the data of a zone
router.delete('/:id', requireRole('admin'), zones.deleteZone); // DELETE /api/zones/5: delete a zone
router.post('/:id/ramp-schedule', requireRole('admin'), ramp.createEntry); // 2.1: POST /api/zones/5/ramp-schedule: add a weekly closure
router.delete('/:id/ramp-schedule/:entryId', requireRole('admin'), ramp.deleteEntry); // 2.1: DELETE /api/zones/5/ramp-schedule/8: two placeholders, the zone 5 and the entry 8
router.post('/:id/pay-points', requireRole('admin'), payPoints.createPoint); // 2.2: POST /api/zones/5/pay-points: add a place to pay
router.delete('/:id/pay-points/:pointId', requireRole('admin'), payPoints.deletePoint); // 2.2: DELETE /api/zones/5/pay-points/9: remove a place to pay

export default router; // app.js imports this group and connects it to /api/zones. export default = the main thing of this file; it is imported without { }
