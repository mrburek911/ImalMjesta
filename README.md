# ImalMjesta 2.0 (React)

**"Is there a spot?"** A community web app that shows the parking situation around the
**International University of Sarajevo (IUS), Ilidža**. Drivers report whether a zone is
free, crowded, full or closed. Each report counts for 30 minutes. The app also highlights
spots for people with disabilities, lets residents report misuse and unclear pricing, and
gives the municipality statistics and a monthly CSV report.

**Social impact:** less circling means less fuel and CO₂. Pricing becomes fairer and more
transparent, and accessible parking is better protected.

> Student project. **React** frontend (Vite, React Router, react-leaflet, react-chartjs-2),
> Node.js + Express REST API, PostgreSQL.
> Version 2.0 has the same features as v1.0. Only the frontend was rebuilt in React (see
> section 7).

---

## 1. Setup

### Requirements
- Node.js 20.19 or newer (tested with Node 24)
- PostgreSQL 13 or newer (tested with PostgreSQL 18)

### Steps

1. **Install PostgreSQL** (Debian/Ubuntu/Kali):
   ```bash
   sudo apt install postgresql
   sudo systemctl start postgresql
   ```

2. **Create a database user and the database** (choose your own password):
   ```bash
   sudo -u postgres psql -c "CREATE ROLE imalmjesta LOGIN PASSWORD 'your_password';"
   sudo -u postgres psql -c "CREATE DATABASE imalmjesta OWNER imalmjesta;"
   ```
   > If you get *"template database has a collation version mismatch"* (this happens after an
   > operating system update), run this once and then repeat the CREATE DATABASE command:
   > ```bash
   > sudo -u postgres psql -d template1 -c "REINDEX DATABASE template1;" -c "ALTER DATABASE template1 REFRESH COLLATION VERSION;"
   > sudo -u postgres psql -d postgres  -c "REINDEX DATABASE postgres;"  -c "ALTER DATABASE postgres REFRESH COLLATION VERSION;"
   > ```

3. **Create the private settings file** and fill in the values:
   ```bash
   mkdir -p "#_NOT_FOR_GITHUB"     # keep the quotes: without them the terminal reads # as a comment
   cp .env.example "#_NOT_FOR_GITHUB/.env"
   ```
   - `PGPASSWORD`: the password from step 2
   - `JWT_SECRET`: a long random string. You can generate one with:
     `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`

4. **Install the dependencies:**
   ```bash
   npm install
   ```

5. **Create the tables and load the demo data:**
   ```bash
   npm run db:reset
   ```
   ⚠ This deletes all existing data. The seed's "active" reports are relative to the time you
   run it, so run it again before a demo if the map shows everything as unknown.

6. **Start the app.** There are two ways:

   **Development** (while you change code):
   ```bash
   npm run dev
   ```
   This starts two programs together: the API on port 3000 and the Vite dev server on
   port 5173. Open <http://localhost:5173>. React changes show up instantly, and the API
   restarts when a server file changes. Vite forwards `/api` and `/uploads` to port 3000, so
   the login cookie works the same as in production.

   **Production / demo** (one server, no Vite):
   ```bash
   npm run build    # builds the React app into client/dist
   npm start
   ```
   Open <http://localhost:3000>. Run `npm run build` again after every frontend change.
   If you forget the build, the page says "The React app has not been built yet".

> v1.0 and v2.0 both use port 3000 and share the same database. Run only one of them at a
> time, or give one of them another port, e.g. `PORT=3001 npm start`.

### Demo accounts

| E-mail | Password | Role |
|---|---|---|
| admin@example.com | Admin123! | admin / municipality |
| amra@example.com | Demo1234! | driver (high trust) |
| emir@example.com | Demo1234! | driver |
| lejla@example.com | Demo1234! | driver |
| tarik@example.com | Demo1234! | driver (new) |

---

## 2. Features

| # | Feature | Where |
|---|---|---|
| 1 | **Map** of 6 parking zones around IUS (IUS Parking A and B, Čarli sports centre, Stadion FK Igman, Močvara 1 and 2). Zones are colour-coded **and** marked with symbols (✓ free, ◐ crowded, ✕ full, ⊘ closed, ? unknown). Filters: zone type (free / paid / private), accessible spots only, maximum price. Clicking a zone opens a panel with price, time limit, payment methods, status, report count and "last updated X min ago". A list of the same zones works as a keyboard and screen-reader alternative to the map. | `/` |
| 2 | **Status reports**: logged-in users report free / crowded / full. Zones behind a **ramp** (Stadion FK Igman) also offer **"Closed (ramp down)"**. The API rejects "closed" for zones without a ramp. A report counts for 30 minutes and expires through the SQL filter `expires_at > now()`, so no cron job is needed. The zone status is the trust-weighted majority of active reports. On a tie the newest report wins. A zone with no reports is "unknown". | map panel, `/zones/:id` |
| 3 | **"I'm leaving now"**: a notice that lasts 5 minutes. The map polls every 30 seconds and pauses while the browser tab is hidden. "Show notices near me" uses browser location, only if the user allows it, to show notices within 1 km. | map |
| 4 | **Accessible Parking Guard**: accessible zones are listed separately and have a ♿ badge on the map. Misuse or a blocked spot can be reported with an optional photo. | map, `/report` |
| 5 | **Price transparency**: report a broken meter, a missing sign, overcharging or unclear pricing, with a category and a description. | `/report` |
| 6 | **Trust points**: +1 when a later report from someone else agrees, −1 when it contradicts (free vs full, or closed vs free/crowded). Closed vs full is neutral. Points never go below 0. Levels: New (0–9), Reliable (10–29), Trusted (30+). Higher trust gives a report more weight. | `/profile` |
| 7 | **Roles**: driver (the default) and admin. The admin adds, edits and deletes zones (clicking the map fills in the coordinates) and moves problem reports between open, in progress and resolved. | `/admin` |
| 8 | **Statistics**: busiest hours, average price per zone type, most-reported problem locations, and estimated circling time, fuel and CO₂ saved. Charts use Chart.js, and each chart has a data table. | `/stats` |
| 9 | **Monthly CSV export** of problem reports and zone statistics (UTF-8, opens in Excel and LibreOffice). | `/admin` |
| 10 | **Languages**: Bosnian and English. The choice is remembered in `localStorage`. | header |

**Accessibility:** semantic HTML, a skip link, labels on every field, and field errors
announced with `aria-describedby`. Map markers and the panel work with the keyboard (Escape
closes the panel). On page changes, focus moves to the main content. Focus is visible, touch
targets are 44 px, contrast meets WCAG AA, and `prefers-reduced-motion` is respected. Colour
is never the only signal: every status also has a symbol and text.

**Security:** bcrypt (cost 12); JWT in an `httpOnly`, `SameSite=Strict` cookie; role
middleware; parameterized SQL only; validation on every route; rate limiting (login/register,
the API as a whole, and a 5-minute cooldown per zone for reports). Helmet sets a strict
Content-Security-Policy: scripts and styles come only from this server, with no CDNs. React
escapes all user text, and the code never uses `dangerouslySetInnerHTML`. Upload checks:
type, size (3 MB) and the file's first bytes, plus random file names. Photos are visible to
logged-in users only. The CSV export is protected against formula injection. A login
redirect (`?next=`) only accepts paths on this site. Hiding admin links in React is only for
convenience: the server checks the role on every admin request.

---

## 3. Uploading to GitHub

Upload everything **except**:
- the `#_NOT_FOR_GITHUB/` folder (your passwords, secrets and user photos)
- the `node_modules/` folder (recreated with `npm install`)
- the `client/dist/` folder (recreated with `npm run build`)

`.gitignore` skips all three automatically when you use git commands. Uploading by
drag-and-drop on the GitHub website ignores `.gitignore`, so leave them out yourself.

The **database is not in this folder.** PostgreSQL stores it in its own system folder.
GitHub only gets `db/schema.sql` and `db/seed.sql`, so each teammate builds their own local
copy with `npm run db:reset`. Data you add later (users, reports, photos) stays on your
computer.

---

## 4. Project structure

```
ImalMjesta_2.0/
├─ client/                     React app (Vite root)
│  ├─ index.html               the single HTML page; React renders into <div id="root">
│  ├─ public/favicon.svg
│  ├─ dist/                    build output (npm run build), not uploaded
│  └─ src/
│     ├─ main.jsx              entry: CSS + providers (Router, I18n, Toast, Auth)
│     ├─ App.jsx               routes; Stats and Admin are loaded only when opened
│     ├─ services/api.js       ← the ONLY module that calls the backend
│     ├─ i18n/                 I18nContext.jsx (useI18n → t, lang, setLang), en.json, bs.json
│     ├─ context/              AuthContext (current user), ToastContext (messages)
│     ├─ hooks/                useFormat, usePageTitle, usePolling, useZoneActions
│     ├─ components/           Layout, RequireAuth, ZoneDetails, StatusBadge, FormErrors,
│     │                        Loading, mapConfig (tiles, marker icons)
│     ├─ pages/                Map, Zone, Report, Profile, Stats, Admin, Login, Register,
│     │                        About, NotFound
│     ├─ utils/                format (numbers, prices, "x min ago"), safeNext (login redirect)
│     └─ styles/               base.css, components.css
├─ server/                     Express API (the same as v1.0, plus serving the React build)
│  ├─ app.js                   security headers, /api, /uploads, client/dist + SPA fallback
│  ├─ db.js                    pg Pool + query() + withTransaction()
│  ├─ config.js                paths to the private folder; loads #_NOT_FOR_GITHUB/.env
│  ├─ routes/                  auth, zones, statusReports, leaving, problemReports, users, stats, admin
│  ├─ controllers/             request handlers (validation → SQL → JSON)
│  ├─ middleware/              auth, upload (multer), errorHandler
│  └─ utils/                   validate, httpError, trust, zoneStatus (status SQL), csv
├─ db/                         schema.sql, seed.sql
├─ scripts/                    db-reset.js
├─ #_NOT_FOR_GITHUB/             private, never uploaded (in .gitignore)
│  ├─ .env                     passwords and secrets (your copy of .env.example)
│  ├─ uploads/                 user photos (created automatically)
│  └─ README.txt
├─ vite.config.js              dev server on 5173 + proxy to the API
├─ .env.example
└─ package.json
```

---

## 5. Database diagram

The database is the same as in v1.0.

```
┌──────────────────────────┐            ┌────────────────────────────────┐
│ users                    │            │ zones                          │
├──────────────────────────┤            ├────────────────────────────────┤
│ id            PK serial  │            │ id                 PK serial   │
│ name          varchar    │            │ name               varchar     │
│ email         UNIQUE     │            │ lat, lng           numeric(9,6)│
│ password_hash text       │            │ type               free|paid|private
│ role          driver|admin           │ price_per_hour     numeric ≥ 0 │
│ trust_points  int ≥ 0    │            │ time_limit_minutes int NULL    │
│ created_at    timestamptz│            │ payment_methods    text[]      │
└──────┬───────────────────┘            │ is_accessible      boolean     │
                                        │ has_ramp           boolean     │
       │ 1                              └──────┬─────────────────────────┘
       │                                       │ 1
       │ N  ┌──────────────────────────────┐ N │
       ├────┤ status_reports               ├───┤
       │    ├──────────────────────────────┤   │
       │    │ id, zone_id FK, user_id FK   │   │
       │    │ status free|crowded|full|closed│ │
       │    │ created_at, expires_at (+30m)│   │
       │    └──────────────────────────────┘   │
       │ N  ┌──────────────────────────────┐ N │
       ├────┤ problem_reports              ├───┤
       │    ├──────────────────────────────┤   │
       │    │ id, zone_id FK, user_id FK   │   │
       │    │ category (7 values)          │   │
       │    │ description, photo_path NULL │   │
       │    │ status open|in_progress|resolved │
       │    │ created_at                   │   │
       │    └──────────────────────────────┘   │
       │ N  ┌──────────────────────────────┐ N │
       └────┤ leaving_notices              ├───┘
            ├──────────────────────────────┤
            │ id, zone_id FK, user_id FK   │
            │ created_at, expires_at (+5m) │
            └──────────────────────────────┘
```

- All foreign keys use `ON DELETE CASCADE`: deleting a zone or a user removes its reports.
- CHECK constraints cover every enum-like column, plus: free zones have price 0, payment
  methods come from a fixed list, `expires_at > created_at`, and trust points are ≥ 0.
- Indexes: `(zone_id, expires_at)` on status reports and leaving notices (the main "active
  reports for zone X" query), plus `expires_at`, `created_at` (statistics), `user_id`, and
  problem `zone_id` / `status`.

---

## 6. API

The API is the same as in v1.0. Base URL `/api`. Requests and responses are JSON, except the
photo upload and the CSV. Every error has the same shape:

```json
{ "error": { "code": "VALIDATION_ERROR", "message": "Some fields are invalid.", "details": { "email": "invalid_email" } } }
```

| Method | Route | Access | Notes |
|---|---|---|---|
| POST | `/auth/register` | public | `{name, email, password}` → sets the cookie, 201 |
| POST | `/auth/login` | public | `{email, password}` → sets the cookie |
| POST | `/auth/logout` | public | clears the cookie, 204 |
| GET | `/auth/me` | public | `{user}` or `{user: null}` |
| GET | `/zones?type=free,paid&accessible=true&maxPrice=1.5` | public | zones with derived `status`, `activeReports`, `lastUpdated`, `leavingCount` |
| GET | `/zones/:id` | public | + active `reports` (reporter trust level only) and `openProblems` |
| POST | `/zones` | admin | create |
| PUT | `/zones/:id` | admin | replace |
| DELETE | `/zones/:id` | admin | 204 |
| POST | `/status-reports` | user | `{zoneId, status}`; updates trust points; 429 `REPORT_COOLDOWN` within 5 min |
| GET | `/status-reports/zone/:zoneId` | public | active reports |
| POST | `/leaving` | user | `{zoneId}`, valid 5 minutes |
| GET | `/leaving?lat=&lng=&radius=` | public | active notices (within radius, default 1000 m, if a position is given) |
| POST | `/problem-reports` | user | multipart: `zoneId, category, description, photo?` |
| GET | `/problem-reports/mine` | user | own reports |
| GET | `/problem-reports?status=open` | admin | all reports, with reporter |
| PATCH | `/problem-reports/:id` | admin | `{status}` |
| GET | `/users/me/profile` | user | user, trust level and progress, own reports |
| GET | `/stats/busiest-hours` | public | per hour 0–23: free/crowded/full/closed (last 30 days, Sarajevo time) |
| GET | `/stats/avg-price` | public | avg/min/max price per zone type |
| GET | `/stats/problem-hotspots` | public | top 10 zones by problem reports |
| GET | `/stats/impact` | public | free reports, minutes/fuel/CO₂ saved + assumptions |
| GET | `/admin/export?type=problems\|zones&month=YYYY-MM` | admin | CSV download |

Uploaded photos are stored in `#_NOT_FOR_GITHUB/uploads/` and served from
`/uploads/<random-name>` to logged-in users only. An unknown `/api/...` route returns a JSON
404. Every other unknown address returns the React app, which shows its "Page not found"
page.

---

## 7. What changed from v1.0

| v1.0 (vanilla JavaScript) | v2.0 (React) |
|---|---|
| One HTML file per page in `public/pages/` | One `client/index.html`; React Router pages (`/stats` instead of `/pages/stats.html`) |
| `components/layout.js`, `getCurrentUser()` | `<Layout>` with `<Outlet>`, `AuthContext` |
| `data-i18n` attributes + `i18n.js` | `I18nContext` and `t()` (same `en.json` / `bs.json`, plus `notFound.*` keys) |
| DOM building with `el()` and `textContent` | JSX (React escapes text automatically) |
| `setInterval` polling in `map.js` | `usePolling` hook (pauses while the tab is hidden) |
| Leaflet code by hand | `react-leaflet` |
| Chart.js code by hand | `react-chartjs-2` |
| Leaflet and Chart.js from a CDN (with SRI hashes) | Installed with npm and bundled by Vite, so the CSP allows only `'self'` |
| `npm start` serves `public/` | `npm run dev` (Vite + API) or `npm run build` + `npm start` |

Unchanged: the database, the seed data, `services/api.js`, every API route, the business
rules (expiry, trust, ramp/closed, cooldowns), the CSS design and the translations. The
server got only two changes: it serves `client/dist` with a fallback to `index.html`, and
it returns small JSON errors for malformed requests.

---

## 8. Known limitations

- **The data is crowd-sourced**, so it can be wrong or stale. Trust weighting reduces the
  problem but doesn't solve it. There is no sensor or official data feed.
- **Zones:** the 6 zones, their coordinates, types and the IUS price (1 KM/h, cash or card at
  the ticket machine) come from the project team. Time limits are not set yet. Users and
  reports in the seed are demo data.
- **Ramp:** the app does not know when the stadium ramp is down. It relies on drivers
  reporting "Closed".
- **Trust points can still be gamed** by several cooperating accounts. There is no e-mail
  verification and no CAPTCHA.
- **Polling, not push:** updates arrive within 30 seconds rather than instantly.
- **"Near me"** uses the zone's coordinates, not the reporter's real position, and needs the
  user's permission for geolocation.
- **Impact numbers are estimates** based on fixed assumptions (5 minutes saved per free report,
  0.04 L/min, 2.3 kg CO₂/L), not measurements.
- **Photos** are stored on the local disk with no resizing, EXIF/GPS stripping or automatic
  cleanup.
- **No password reset and no account deletion** in the UI yet.
- **Rate limits are kept in memory**, so they reset on restart. Running the full test suite
  many times in a row can reach the API limit (600 requests per 15 minutes per IP).
- **No automated test suite in the repository.** Testing was done with curl and a headless
  browser (all pages, both languages, 360 px and 1280 px widths, dev and production mode).
- Map tiles come from the public OpenStreetMap servers, which is fine for a student project.
  Heavy use needs your own tile provider (see the OSM tile usage policy).
