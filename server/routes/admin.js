/**
 * routes/admin.js - admin-only routes under /api/admin.
 *
 * Uses: server/controllers/adminController.js, server/controllers/dashboardController.js,
 *    server/middleware/auth.js
 * Used by: server/app.js
 */
import { Router } from 'express'; // { Router } = the part of Express that makes a group of addresses. import { a } from file = take the part with the name a out of that file
import { requireRole } from '../middleware/auth.js'; // requireRole('admin') gives a function that stops everybody who is not an admin (server/middleware/auth.js)
import * as admin from '../controllers/adminController.js'; // "* as admin" takes everything the file exports and puts it into one object: admin.exportCsv
import * as dashboard from '../controllers/dashboardController.js'; // 2.2: the same for the numbers and the problem map

const router = Router(); // an empty group; the lines below fill it. app.js puts "/api/admin" in front of all its addresses. const = a name whose value is set once

router.use(requireRole('admin')); // router.use = "do this before every route below". Written once here, so no route can be forgotten: guests get 401, normal users 403
router.get('/export', admin.exportCsv); // GET /api/admin/export?type=...&month=... runs exportCsv and answers with a CSV file
router.get('/dashboard', dashboard.dashboard); // 2.2: GET /api/admin/dashboard, the numbers for AdminDashboard.jsx
router.get('/problem-map', dashboard.problemMap); // 2.2: GET /api/admin/problem-map?group=...&days=..., the circles for ProblemMapAdmin.jsx

export default router; // "default" = the main thing of this file; app.js imports it and connects it to /api/admin. export default = the main thing of this file; it is imported without { }
