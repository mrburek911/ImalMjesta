/**
 * routes/live.js - 2.1 instant updates (Server-Sent Events) under /api/live.
 */
import { Router } from 'express'; // Express router
import { addLiveClient } from '../utils/liveEvents.js'; // keeps the connection open

const router = Router(); // create the group

router.get('/', addLiveClient); // GET /api/live: an open stream of "something changed" messages (public)

export default router; // used in app.js
