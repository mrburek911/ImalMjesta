/**
 * routes/stats.js - public statistics under /api/stats (open data).
 */
import { Router } from 'express'; // Express router
import * as stats from '../controllers/statsController.js'; // the handlers

const router = Router(); // create the group

router.get('/busiest-hours', stats.busiestHours); // GET /api/stats/busiest-hours
router.get('/avg-price', stats.avgPrice); // GET /api/stats/avg-price
router.get('/problem-hotspots', stats.problemHotspots); // GET /api/stats/problem-hotspots
router.get('/impact', stats.impact); // GET /api/stats/impact

export default router; // used in app.js
