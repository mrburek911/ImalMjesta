import { Router } from 'express';
import * as stats from '../controllers/statsController.js';

// Statistics are public: open data for residents and the municipality.
const router = Router();

router.get('/busiest-hours', stats.busiestHours);
router.get('/avg-price', stats.avgPrice);
router.get('/problem-hotspots', stats.problemHotspots);
router.get('/impact', stats.impact);

export default router;
