/**
 * ImalMjesta 2.0 - Express application entry point.
 *
 * One process serves:
 *   /api/*      JSON REST API (unchanged from v1.0)
 *   /uploads/*  user photos from #_NOT_FOR_GITHUB/uploads (logged-in users only)
 *   /*          the built React app from client/dist ("npm run build")
 *
 * During development the React app is served by Vite instead
 * (http://localhost:5173), which forwards /api and /uploads to this server.
 */
import { ROOT, ENV_FILE, UPLOAD_DIR } from './config.js'; // must be first: loads #_NOT_FOR_GITHUB/.env
import path from 'node:path';
import { existsSync } from 'node:fs';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';

import { loadUser, requireAuth } from './middleware/auth.js';
import { apiNotFound, errorHandler } from './middleware/errorHandler.js';
import authRoutes from './routes/auth.js';
import zoneRoutes from './routes/zones.js';
import statusReportRoutes from './routes/statusReports.js';
import leavingRoutes from './routes/leaving.js';
import problemReportRoutes from './routes/problemReports.js';
import userRoutes from './routes/users.js';
import statsRoutes from './routes/stats.js';
import adminRoutes from './routes/admin.js';

// Fail fast on missing configuration instead of failing on the first login.
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  console.error(`JWT_SECRET is missing or shorter than 32 characters. Copy .env.example to ${ENV_FILE} and set it.`);
  process.exit(1);
}

const app = express();

// Behind a reverse proxy (e.g. nginx) this makes rate limiting use the real client IP.
if (process.env.NODE_ENV === 'production') app.set('trust proxy', 1);

// --- Security headers -------------------------------------------------
// The Content-Security-Policy only allows scripts and styles from our own
// origin (React, Leaflet and Chart.js are bundled by Vite, no CDNs), and map
// tiles from OpenStreetMap. Inline <script> is blocked, which limits XSS.
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'"],
        imgSrc: ["'self'", 'data:', 'blob:', 'https://tile.openstreetmap.org'],
        connectSrc: ["'self'"],
        objectSrc: ["'none'"],
        frameAncestors: ["'none'"],
        // Allow plain http on localhost during development.
        upgradeInsecureRequests: process.env.NODE_ENV === 'production' ? [] : null,
      },
    },
    // OpenStreetMap's tile servers require a Referer header and block
    // requests without one (Helmet's default is "no-referrer"). This policy
    // sends only our origin (e.g. "http://localhost:3000/") to other sites,
    // never the full page path.
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  }),
);

// CORS is only enabled when a separate frontend origin is configured.
// Not needed normally: in development Vite proxies /api, so requests stay
// same-origin; in production Express serves the React app itself.
if (process.env.CORS_ORIGIN) {
  app.use(cors({ origin: process.env.CORS_ORIGIN, credentials: true }));
}

app.use(express.json({ limit: '20kb' }));

// --- API ----------------------------------------------------------------
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 600, // generous: the map polls every 30 s
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: { code: 'TOO_MANY_REQUESTS', message: 'Too many requests. Slow down a little.' } },
});

const api = express.Router();
api.use(apiLimiter);
api.use(loadUser); // sets req.user (or null) for every API request
api.use('/auth', authRoutes);
api.use('/zones', zoneRoutes);
api.use('/status-reports', statusReportRoutes);
api.use('/leaving', leavingRoutes);
api.use('/problem-reports', problemReportRoutes);
api.use('/users', userRoutes);
api.use('/stats', statsRoutes);
api.use('/admin', adminRoutes);
api.use(apiNotFound);
app.use('/api', api);

// --- Uploaded photos ----------------------------------------------------
// Photos of misuse may show licence plates, so only logged-in users can
// view them. Filenames are random, and nosniff (helmet) stops the browser
// from treating an image as HTML.
// fallthrough: false -> a missing photo is a 404, not the React page.
app.use(
  '/uploads',
  loadUser,
  requireAuth,
  express.static(UPLOAD_DIR, { index: false, dotfiles: 'deny', fallthrough: false }),
);

// --- Frontend (built React app) -----------------------------------------
const CLIENT_DIST = path.join(ROOT, 'client', 'dist');
const CLIENT_INDEX = path.join(CLIENT_DIST, 'index.html');

// Files in /assets have a content hash in their name, so browsers may cache
// them forever; index.html must always be re-checked to pick up new builds.
app.use(
  express.static(CLIENT_DIST, {
    index: false,
    setHeaders: (res, filePath) => {
      if (filePath.includes(`${path.sep}assets${path.sep}`)) {
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      }
    },
  }),
);

// Client-side routing: any other GET (e.g. /zones/3, /admin) returns
// index.html and React Router shows the right page.
app.use((req, res, next) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') return next();
  if (!existsSync(CLIENT_INDEX)) {
    return res
      .status(503)
      .type('text/plain')
      .send('The React app has not been built yet. Run "npm run build", or use "npm run dev" and open http://localhost:5173');
  }
  res.setHeader('Cache-Control', 'no-cache');
  res.sendFile(CLIENT_INDEX);
});

app.use(errorHandler);

const PORT = Number(process.env.PORT) || 3000;
app.listen(PORT, () => {
  console.log(`ImalMjesta running on http://localhost:${PORT}`);
});

export default app;
