/**
 * app.js - builds the Express application (but does NOT start listening;
 * server/server.js does that, and the automated tests start their own copy).
 *
 * One process serves:
 *   /api/*      JSON REST API
 *   /api/live   2.1: instant updates (Server-Sent Events)
 *   /uploads/*  user photos from #_NOT_FOR_GITHUB/uploads (logged-in users only)
 *   /*          the built React app from client/dist ("npm run build")
 *
 * During development the React app is served by Vite instead
 * (http://localhost:5173), which forwards /api and /uploads to this server.
 */
import { ROOT, ENV_FILE, UPLOAD_DIR } from './config.js'; // must be first: loads #_NOT_FOR_GITHUB/.env
import path from 'node:path'; // file path helper
import { existsSync } from 'node:fs'; // checks whether a file exists
import express from 'express'; // the web framework
import helmet from 'helmet'; // sets security-related HTTP headers
import cors from 'cors'; // allows another origin to call the API (only if configured)
import rateLimit from 'express-rate-limit'; // limits requests per IP address

import { loadUser, requireAuth } from './middleware/auth.js'; // login helpers
import { apiNotFound, errorHandler } from './middleware/errorHandler.js'; // error helpers
import authRoutes from './routes/auth.js'; // /api/auth
import zoneRoutes from './routes/zones.js'; // /api/zones
import statusReportRoutes from './routes/statusReports.js'; // /api/status-reports
import leavingRoutes from './routes/leaving.js'; // /api/leaving
import problemReportRoutes from './routes/problemReports.js'; // /api/problem-reports
import userRoutes from './routes/users.js'; // /api/users
import statsRoutes from './routes/stats.js'; // /api/stats
import adminRoutes from './routes/admin.js'; // /api/admin
import alertRoutes from './routes/alerts.js'; // 2.1: /api/alerts
import liveRoutes from './routes/live.js'; // 2.1: /api/live
import payPointRoutes from './routes/payPoints.js'; // 2.2: places to pay

// Stop at once if the secret is missing, instead of failing on the first login.
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) { // missing or too short to be safe
  console.error(`JWT_SECRET is missing or shorter than 32 characters. Copy .env.example to ${ENV_FILE} and set it.`); // explain what to do
  process.exit(1); // end the program with an error code
} // end of the secret check

const app = express(); // create the application

// Behind a reverse proxy (e.g. nginx) this makes rate limiting use the real client IP.
if (process.env.NODE_ENV === 'production') app.set('trust proxy', 1); // trust one proxy in front of us

// --- Security headers -------------------------------------------------
// The Content-Security-Policy only allows scripts and styles from our own
// origin (everything is bundled by Vite, no CDNs) and map tiles from
// OpenStreetMap. Inline <script> is blocked, which limits XSS.
app.use( // add the helmet middleware
  helmet({ // helmet options
    contentSecurityPolicy: { // CSP header
      directives: { // the individual rules
        defaultSrc: ["'self'"], // by default only our own origin
        scriptSrc: ["'self'"], // JavaScript only from our origin
        styleSrc: ["'self'"], // CSS only from our origin
        imgSrc: ["'self'", 'data:', 'blob:', 'https://tile.openstreetmap.org'], // images: ours, inline data, blobs, map tiles
        connectSrc: ["'self'"], // fetch() and EventSource only to our origin
        objectSrc: ["'none'"], // no plugins (Flash etc.)
        frameAncestors: ["'none'"], // nobody may show this site in a frame (clickjacking protection)
        upgradeInsecureRequests: process.env.NODE_ENV === 'production' ? [] : null, // allow plain http on localhost during development
      }, // end of directives
    }, // end of contentSecurityPolicy
    // OpenStreetMap's tile servers require a Referer header and block requests
    // without one. This policy sends only our origin to other sites, never the full path.
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' }, // Referrer-Policy header
  }), // end of helmet options
); // end of app.use

// CORS is only enabled when a separate frontend origin is configured. Not
// needed normally: in development Vite forwards /api, so requests stay
// same-origin; in production Express serves the React app itself.
if (process.env.CORS_ORIGIN) { // only if set in .env
  app.use(cors({ origin: process.env.CORS_ORIGIN, credentials: true })); // allow that one origin, with cookies
} // end of the CORS block

app.use(express.json({ limit: '20kb' })); // parse JSON request bodies (at most 20 kB)

// --- API ----------------------------------------------------------------
const apiLimiter = rateLimit({ // a general limit for the whole API
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 600, // generous: the map refreshes every 30 seconds
  standardHeaders: 'draft-7', // standard RateLimit headers
  legacyHeaders: false, // no old X-RateLimit headers
  message: { error: { code: 'TOO_MANY_REQUESTS', message: 'Too many requests. Slow down a little.' } }, // JSON answer when blocked
}); // end of rateLimit

const api = express.Router(); // a group for everything under /api
api.use(apiLimiter); // apply the limit
api.use(loadUser); // set req.user (or null) for every API request
api.use('/auth', authRoutes); // /api/auth/...
api.use('/zones', zoneRoutes); // /api/zones/...
api.use('/status-reports', statusReportRoutes); // /api/status-reports/...
api.use('/leaving', leavingRoutes); // /api/leaving/...
api.use('/problem-reports', problemReportRoutes); // /api/problem-reports/...
api.use('/users', userRoutes); // /api/users/...
api.use('/stats', statsRoutes); // /api/stats/...
api.use('/admin', adminRoutes); // /api/admin/...
api.use('/alerts', alertRoutes); // 2.1: /api/alerts/...
api.use('/live', liveRoutes); // 2.1: /api/live
api.use('/pay-points', payPointRoutes); // 2.2: /api/pay-points
api.use(apiNotFound); // any other /api address: JSON 404
app.use('/api', api); // mount the group at /api

// --- Uploaded photos ----------------------------------------------------
// Photos of misuse may show licence plates, so only logged-in users can see
// them. File names are random, and "nosniff" (helmet) stops the browser from
// treating an image as HTML. fallthrough: false -> a missing photo is a 404.
app.use( // the /uploads address
  '/uploads', // path prefix
  loadUser, // who is asking?
  requireAuth, // must be logged in
  express.static(UPLOAD_DIR, { index: false, dotfiles: 'deny', fallthrough: false }), // serve files from the uploads folder
); // end of app.use

// --- Frontend (built React app) -----------------------------------------
const CLIENT_DIST = path.join(ROOT, 'client', 'dist'); // the build output folder
const CLIENT_INDEX = path.join(CLIENT_DIST, 'index.html'); // the single HTML page

// Files in /assets have a content hash in their name, so browsers may cache
// them forever; index.html must always be checked again to pick up new builds.
app.use( // serve the built files
  express.static(CLIENT_DIST, { // from client/dist
    index: false, // index.html is handled below
    setHeaders: (res, filePath) => { // runs for every file sent
      if (filePath.includes(`${path.sep}assets${path.sep}`)) { // a hashed asset
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable'); // cache for one year
      } // end of the asset check
    }, // end of setHeaders
  }), // end of express.static
); // end of app.use

// Client-side routing: any other GET (e.g. /zones/3, /admin) returns
// index.html and React Router shows the right page.
app.use((req, res, next) => { // a catch-all middleware
  if (req.method !== 'GET' && req.method !== 'HEAD') return next(); // only for page loads
  if (!existsSync(CLIENT_INDEX)) { // the React app was not built yet
    return res // answer with a helpful message
      .status(503) // 503 Service Unavailable
      .type('text/plain') // plain text
      .send('The React app has not been built yet. Run "npm run build", or use "npm run dev" and open http://localhost:5173'); // what to do
  } // end of the build check
  res.setHeader('Cache-Control', 'no-cache'); // always re-check index.html
  res.sendFile(CLIENT_INDEX); // send the page
}); // end of the catch-all

app.use(errorHandler); // last: turns every error into the JSON error shape

export default app; // used by server.js and the tests
