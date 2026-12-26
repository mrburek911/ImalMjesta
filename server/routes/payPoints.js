/**
 * routes/payPoints.js - 2.2 places to pay under /api/pay-points (the
 * admin routes for adding and removing points are in routes/zones.js).
 *
 * Uses: server/controllers/payPointsController.js
 * Used by: server/app.js
 */
import { Router } from 'express'; // { Router } = the part of Express that makes a group of addresses. import { a } from file = take the part with the name a out of that file
import * as payPoints from '../controllers/payPointsController.js'; // all exported functions of the controller, in one object called "payPoints"

const router = Router(); // an empty group; app.js puts "/api/pay-points" in front of its addresses. const = a name whose value is set once

router.get('/', payPoints.listAll); // GET /api/pay-points: everybody may see where to pay (the "KM" squares on the map)

export default router; // app.js imports this group and connects it to /api/pay-points. export default = the main thing of this file; it is imported without { }
