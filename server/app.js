/**
 * app.js - builds the Express application (but does NOT start listening;
 * server/server.js does that, and the automated tests start their own copy).
 *
 * One process serves:
 *   /api/*      JSON REST API
 *   /api/live   2.1: instant updates (Server-Sent Events)
 *   /*          the built React app from client/dist ("npm run build")
 *
 * During development the React app is served by Vite instead
 * (http://localhost:5173), which forwards /api to this server.
 * 2.3: the /uploads address was removed (the app has no photos).
 *
 * Uses: server/config.js, server/middleware/auth.js, server/middleware/errorHandler.js,
 *    server/routes/admin.js, server/routes/alerts.js, server/routes/auth.js,
 *    server/routes/leaving.js, server/routes/live.js, server/routes/payPoints.js,
 *    server/routes/problemReports.js, server/routes/stats.js, server/routes/statusReports.js,
 *    server/routes/users.js, server/routes/zones.js
 * Used by: server/server.js, tests/api/api.test.js, tests/api/security.test.js
 */
import { ROOT, ENV_FILE } from './config.js'; // two values from config.js. This line must stay first: loading config.js fills process.env from .env, and the files below read it. import { a } from file = take the part with the name a out of that file
import path from 'node:path'; // Node's path helper, used further down to find the client/dist folder. without { } = the main thing ("export default") of that file
import { existsSync } from 'node:fs'; // one function from Node's file system module: is there a file at this path? (true or false)
import express from 'express'; // the web framework: it receives HTTP requests and passes each one through the functions registered below, in order
import helmet from 'helmet'; // library that adds security headers to every answer; the browser reads them and blocks dangerous things
import cors from 'cors'; // library that allows a different website address to call this API; only used when CORS_ORIGIN is set
import rateLimit from 'express-rate-limit'; // library that counts requests per visitor address and refuses them above a limit. rateLimit = allows only so many requests in a time

import { loadUser } from './middleware/auth.js'; // from middleware/auth.js: reads the login cookie and stores the user in req.user, where every controller finds it
import { apiNotFound, errorHandler } from './middleware/errorHandler.js'; // from middleware/errorHandler.js: the answer for unknown API addresses, and the one place that turns errors into JSON
import authRoutes from './routes/auth.js'; // routes/auth.js: register, log in, log out, "who am I"
import zoneRoutes from './routes/zones.js'; // routes/zones.js: the parking zones (list, details, forecast, and the admin's changes)
import statusReportRoutes from './routes/statusReports.js'; // routes/statusReports.js: "free / crowded / full / closed" reports from drivers
import leavingRoutes from './routes/leaving.js'; // routes/leaving.js: "I'm leaving now" notices
import problemReportRoutes from './routes/problemReports.js'; // routes/problemReports.js: broken ticket machines, missing signs and so on
import userRoutes from './routes/users.js'; // routes/users.js: the profile of the logged-in user
import statsRoutes from './routes/stats.js'; // routes/stats.js: numbers for the Statistics page
import adminRoutes from './routes/admin.js'; // routes/admin.js: dashboard, problem map and CSV export, only for the admin
import alertRoutes from './routes/alerts.js'; // 2.1: routes/alerts.js: announcements shown at the top of every page
import liveRoutes from './routes/live.js'; // 2.1: routes/live.js: the connection that stays open for instant updates
import payPointRoutes from './routes/payPoints.js'; // 2.2: routes/payPoints.js: ticket machines and other places to pay

// Stop at once if the secret is missing, instead of failing on the first login.
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) { // "!" means "not", "||" means "or": true when JWT_SECRET is missing, or when it is too short to be safe (easy to guess). This secret signs every login in middleware/auth.js. || = or
  console.error(`JWT_SECRET is missing or shorter than 32 characters. Copy .env.example to ${ENV_FILE} and set it.`); // tell the developer what is wrong and which file to edit; ${ENV_FILE} inserts the path from config.js. `text ${value}` = a text with values put into it
  process.exit(1); // stop the program with error code 1; running without a safe secret would let attackers forge logins
} // end of the secret check: } ends the "if" part

const app = express(); // calling express() creates the application: an object that will hold all the functions below and pass each request through them. const = a name whose value is set once

// Behind a reverse proxy (e.g. nginx) this makes rate limiting use the real client IP.
if (process.env.NODE_ENV === 'production') app.set('trust proxy', 1); // on a real server a proxy such as nginx stands in front of Node. "1" means: believe the visitor address that this one proxy reports, so the request limits count the real visitor and not the proxy. === = is exactly the same

// --- Security headers -------------------------------------------------
// The Content-Security-Policy only allows scripts and styles from our own
// origin (everything is bundled by Vite, no CDNs) and map tiles from
// OpenStreetMap. Inline <script> is blocked, which limits XSS.
app.use( // app.use(...) registers a function that runs for EVERY request; here it is the one created by helmet
  helmet({ // helmet({...}) creates that function; the object between { } holds our settings, everything else keeps helmet's safe defaults
    contentSecurityPolicy: { // the Content-Security-Policy header: a list that tells the browser from where it may load things
      directives: { // "directives" are the single rules; each name stands for one kind of content, each array for the allowed sources
        defaultSrc: ["'self'"], // the basic rule for everything not listed below: only our own address ('self', with the quotes, is a word of the CSP language)
        scriptSrc: ["'self'"], // scripts only from our own files. A script that an attacker writes into a user name or a description is therefore never run
        styleSrc: ["'self'"], // styles only from our own CSS files (client/src/styles, bundled by Vite)
        imgSrc: ["'self'", 'data:', 'blob:', 'https://tile.openstreetmap.org'], // images from us, images written directly into the page (data:, blob:), and the map pictures that Leaflet loads from OpenStreetMap
        connectSrc: ["'self'"], // fetch() in client/src/services/api.js and the live connection may talk only to our own server
        objectSrc: ["'none'"], // no plug-ins at all
        frameAncestors: ["'none'"], // no other website may show ImalMjesta inside a frame; this stops "clickjacking" (an invisible page placed over ours)
        upgradeInsecureRequests: process.env.NODE_ENV === 'production' ? [] : null, // "condition ? a : b" chooses: in production the rule is switched on (an empty array means "on, without a value"), otherwise null switches it off, because localhost has no https
      }, // end of directives: } ends the object, the comma says that something follows
    }, // end of contentSecurityPolicy: } ends the object, the comma says that something follows
    // OpenStreetMap's tile servers require a Referer header and block requests
    // without one. This policy sends only our origin to other sites, never the full path.
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' }, // which address other websites see when the browser loads something from them: only our site's address, never which page is open. OpenStreetMap refuses map pictures without it
  }), // end of helmet options: } ends the object, ) ends helmet(, the comma says that something follows
); // end of app.use: ) ends app.use(, the semicolon ends the command

// CORS is only enabled when a separate frontend origin is configured. Not
// needed normally: in development Vite forwards /api, so requests stay
// same-origin; in production Express serves the React app itself.
if (process.env.CORS_ORIGIN) { // true only when CORS_ORIGIN is filled in; an empty text counts as false. if (condition) = do it only when the condition is true
  app.use(cors({ origin: process.env.CORS_ORIGIN, credentials: true })); // let exactly this one other address call the API; credentials: true allows it to send the login cookie
} // end of the CORS block: } ends the "if" part

app.use(express.json({ limit: '20kb' })); // turns the JSON text of a request into an object in req.body, which every controller reads. More than 20 kB is refused (errorHandler.js answers with 413)

// --- API ----------------------------------------------------------------
const apiLimiter = rateLimit({ // create the general limiter and keep it in a constant; it is switched on for /api a few lines below
  windowMs: 15 * 60 * 1000, // the counting period in milliseconds: 15 minutes x 60 seconds x 1000
  limit: 600, // at most 600 requests in that period; the map asks every 30 seconds, so a normal visitor stays far below
  standardHeaders: 'draft-7', // send headers in the standard form that tell the browser how many requests are left
  legacyHeaders: false, // do not send the older, non-standard versions of those headers
  message: { error: { code: 'TOO_MANY_REQUESTS', message: 'Too many requests. Slow down a little.' } }, // the answer when the limit is reached, in the same shape as every other API error; the frontend translates the code in client/src/i18n/en.js and bs.js
}); // end of rateLimit: } ends the object, ) ends rateLimit(, the semicolon ends the command

const api = express.Router(); // a Router is a small app inside the app: it groups all addresses that begin with /api
api.use(apiLimiter); // first station of every API request: count it
api.use(loadUser); // second station: find out who is asking; middleware/auth.js sets req.user to the user or to null
api.use('/auth', authRoutes); // requests to /api/auth/... go on to routes/auth.js; the same pattern follows for every other group
api.use('/zones', zoneRoutes); // /api/zones/... goes to routes/zones.js
api.use('/status-reports', statusReportRoutes); // /api/status-reports/... goes to routes/statusReports.js
api.use('/leaving', leavingRoutes); // /api/leaving/... goes to routes/leaving.js
api.use('/problem-reports', problemReportRoutes); // /api/problem-reports/... goes to routes/problemReports.js
api.use('/users', userRoutes); // /api/users/... goes to routes/users.js
api.use('/stats', statsRoutes); // /api/stats/... goes to routes/stats.js
api.use('/admin', adminRoutes); // /api/admin/... goes to routes/admin.js, which lets only admins through
api.use('/alerts', alertRoutes); // 2.1: /api/alerts/... goes to routes/alerts.js
api.use('/live', liveRoutes); // 2.1: /api/live goes to routes/live.js
api.use('/pay-points', payPointRoutes); // 2.2: /api/pay-points goes to routes/payPoints.js
api.use(apiNotFound); // nothing above has answered, so this address does not exist: answer with a JSON 404. This must be the last line of the group, because the order matters
app.use('/api', api); // connect the whole group to the application under the beginning "/api"

// --- Frontend (built React app) -----------------------------------------
const CLIENT_DIST = path.join(ROOT, 'client', 'dist'); // the full path of <project>/client/dist, where "npm run build" puts the finished React app. path.join puts the parts of a path together with the right slash
const CLIENT_INDEX = path.join(CLIENT_DIST, 'index.html'); // the only HTML page of the app; React draws every page inside it

// Files in /assets have a content hash in their name, so browsers may cache
// them forever; index.html must always be checked again to pick up new builds.
// 2.4: the same is true for sw.js (the service worker) and the app manifest.
app.use( // register the function that delivers files: JavaScript, CSS, icons
  express.static(CLIENT_DIST, { // express.static looks in client/dist for a file with the requested name; if there is none, it passes the request on
    index: false, // do not answer "/" with index.html here; the last function below does that with the right headers
    setHeaders: (res, filePath) => { // called by express.static just before it sends a file; "res" is the answer, "filePath" the file's path on the disk. (x) => y = a short function: it gets x and gives back y
      if (filePath.includes(`${path.sep}assets${path.sep}`)) { // path.sep is "/" or "\" depending on the system; true for files in an "assets" folder, whose names contain a code that changes with their content. .includes() = is it in there?. `text ${value}` = a text with values put into it
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable'); // the browser may keep such a file for a year (31,536,000 seconds) without asking again: changed content gets a new name anyway
      } else { // every other file keeps its name after an update (2.4: sw.js, the app manifest, icons)
        res.setHeader('Cache-Control', 'no-cache'); // "no-cache" does not forbid storing: it means "always ask the server first whether your copy is still current"
      } // end of the asset check: } ends the "else" part
    }, // end of setHeaders: } ends the function, the comma says that something follows
  }), // end of express.static: } ends the object, ) ends express.static(, the comma says that something follows
); // end of app.use: ) ends app.use(, the semicolon ends the command

// Client-side routing: any other GET (e.g. /zones/3, /admin) returns
// index.html and React Router shows the right page.
app.use((req, res, next) => { // the last station for page addresses. req = the request, res = the answer, next = "pass it on to the next function"
  if (req.method !== 'GET' && req.method !== 'HEAD') return next(); // "&&" means "and", "!==" means "is not": anything other than loading a page (GET, or HEAD = only the headers) is passed on and gets a 404. && = and. !== = is not the same
  if (!existsSync(CLIENT_INDEX)) { // is there no built page yet? existsSync looks on the disk. ! = not
    return res // "return" ends the function here; the three calls below are chained on res, one after the other. return = the result of the function
      .status(503) // status 503: "service unavailable at the moment"
      .type('text/plain') // the answer is simple text, not HTML
      .send('The React app has not been built yet. Run "npm run build", or use "npm run dev" and open http://localhost:5173'); // send the text that explains what to do; this also ends the answer
  } // end of the build check: } ends the "if" part
  res.setHeader('Cache-Control', 'no-cache'); // the page itself must always be checked, because it names the current JavaScript files
  res.sendFile(CLIENT_INDEX); // send index.html for any address such as /zones/3; React Router (client/src/App.jsx) then reads the address and shows the right page
}); // end of the catch-all: } ends the function, ) ends app.use(, the semicolon ends the command

app.use(errorHandler); // Express recognises an error handler by its four inputs and jumps here whenever a function above fails; it must be registered last

export default app; // make the application available to server.js (which starts it) and to the tests in tests/api (which start their own copy). export default = the main thing of this file; it is imported without { }
