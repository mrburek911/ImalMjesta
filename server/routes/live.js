/**
 * routes/live.js - 2.1 instant updates (Server-Sent Events) under /api/live.
 *
 * Uses: server/utils/liveEvents.js
 * Used by: server/app.js
 */
import { Router } from 'express'; // { Router } = the part of Express that makes a group of addresses. import { a } from file = take the part with the name a out of that file
import { addLiveClient } from '../utils/liveEvents.js'; // keeps the connection of one browser tab open and remembers it (server/utils/liveEvents.js)

const router = Router(); // an empty group; app.js puts "/api/live" in front of its addresses. const = a name whose value is set once

router.get('/', addLiveClient); // GET /api/live: the answer never ends, new messages are written into it. LiveUpdatesContext.jsx opens it. The messages only say "something changed", so no login is needed

export default router; // app.js imports this group and connects it to /api/live. export default = the main thing of this file; it is imported without { }
