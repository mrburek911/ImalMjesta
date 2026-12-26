/**
 * routes/stats.js - public statistics under /api/stats (open data).
 *
 * Uses: server/controllers/statsController.js
 * Used by: server/app.js
 */
import { Router } from 'express'; // { Router } = the part of Express that makes a group of addresses. import { a } from file = take the part with the name a out of that file
import * as stats from '../controllers/statsController.js'; // all exported functions of the controller, in one object called "stats"

const router = Router(); // an empty group; app.js puts "/api/stats" in front of its addresses. const = a name whose value is set once

router.get('/busiest-hours', stats.busiestHours); // GET /api/stats/busiest-hours: the first chart of StatsPage.jsx
router.get('/avg-price', stats.avgPrice); // GET /api/stats/avg-price: the chart with the average prices
router.get('/problem-hotspots', stats.problemHotspots); // GET /api/stats/problem-hotspots: the chart with the zones that have most problems
router.get('/impact', stats.impact); // GET /api/stats/impact: the four tiles at the top. All four are public, they contain no personal data

export default router; // app.js imports this group and connects it to /api/stats. export default = the main thing of this file; it is imported without { }
