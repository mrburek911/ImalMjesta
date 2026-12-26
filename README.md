# ImalMjesta 2.1

**"Is there a spot?"** A community web app that shows the parking situation around the
**International University of Sarajevo (IUS), Ilidža**. Drivers report whether a zone is
free, crowded, full or closed. Each report counts for 30 minutes. The app also highlights
spots for people with disabilities, lets residents report misuse and unclear pricing, and
gives the municipality statistics and a monthly CSV report.

**Social impact:** less circling means less fuel and CO₂. Pricing becomes fairer and more
transparent, and accessible parking is better protected.

> Student project. **React** frontend (Vite, React Router, react-leaflet, react-chartjs-2),
> Node.js + Express REST API, PostgreSQL.
> **Version 2.1** builds on 2.0. It adds features that are useful **without an account**:
> live updates, directions, favourites, a parking timer, "Best spot now", typical occupancy,
> fading of old reports, dark mode and large text, ramp schedules, announcements, the number
> of accessible spots, and an automated test suite (see sections 2 and 8).
> **Every line of code has a comment** that explains what it does.

---

## 1. Setup

### Requirements
- **Node.js 22.12 or newer** (tested with Node 24). Older versions cannot run `npm test`.
- PostgreSQL 13 or newer (tested with PostgreSQL 18)

### Steps

1. **Install PostgreSQL** (Debian/Ubuntu/Kali):
   ```bash
   sudo apt install postgresql
   sudo systemctl start postgresql
   ```

2. **Create a database user** (skip this if you already have the user from v1.0 / v2.0):
   ```bash
   sudo -u postgres psql -c "CREATE ROLE imalmjesta LOGIN PASSWORD 'your_password';"
   ```

3. **Create the two 2.1 databases.** 2.1 has its own database, so v1.0 and v2.0 keep
   their data. The second database is used only by the automated tests:
   ```bash
   sudo -u postgres psql -c "CREATE DATABASE imalmjesta_21 OWNER imalmjesta;" -c "CREATE DATABASE imalmjesta_21_test OWNER imalmjesta;"
   ```
   > If you get *"template database has a collation version mismatch"* (this happens after an
   > operating system update), run this once and then repeat the command above:
   > ```bash
   > sudo -u postgres psql -d template1 -c "REINDEX DATABASE template1;" -c "ALTER DATABASE template1 REFRESH COLLATION VERSION;"
   > sudo -u postgres psql -d postgres  -c "REINDEX DATABASE postgres;"  -c "ALTER DATABASE postgres REFRESH COLLATION VERSION;"
   > ```

4. **Create the private settings file** and fill in the values:
   ```bash
   mkdir -p "#_NOT_FOR_GITHUB"     # keep the quotes: without them the terminal reads # as a comment
   cp .env.example "#_NOT_FOR_GITHUB/.env"
   ```
   - `PGDATABASE`: `imalmjesta_21` (already filled in)
   - `PGPASSWORD`: the password from step 2
   - `JWT_SECRET`: a long random string. You can generate one with:
     `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`

5. **Install the dependencies:**
   ```bash
   npm install
   ```

6. **Create the tables and load the demo data:**
   ```bash
   npm run db:reset
   ```
   ⚠ This deletes all data in `imalmjesta_21`. The seed's "active" reports are relative to
   the time you run it, so run it again before a demo if the map shows everything as unknown.

7. **Start the app.** There are two ways:

   **Development** (while you change code):
   ```bash
   npm run dev
   ```
   This starts the API on port 3000 and the Vite dev server on port 5173. Open
   <http://localhost:5173>. React changes show up instantly, and the API restarts when a
   server file changes. Vite forwards `/api` (including the live updates) and `/uploads`
   to port 3000.

   **Production / demo** (one server, no Vite):
   ```bash
   npm run build    # builds the React app into client/dist
   npm start
   ```
   Open <http://localhost:3000>. Run `npm run build` again after every frontend change.

8. **Run the automated tests** (optional, needs `imalmjesta_21_test` from step 3):
   ```bash
   npm test
   ```
   The tests only ever use a database whose name ends in `_test`. They delete and recreate
   its data, and they never touch `imalmjesta_21`.

> v1.0, v2.0 and v2.1 all use port 3000. Run only one at a time, or give one of them
> another port, e.g. `PORT=3001 npm start`.

### Demo accounts

| E-mail | Password | Role |
|---|---|---|
| admin@example.com | Admin123! | admin / municipality |
| amra@example.com | Demo1234! | driver (high trust) |
| emir@example.com | Demo1234! | driver |
| lejla@example.com | Demo1234! | driver |
| tarik@example.com | Demo1234! | driver (new) |

### What `package.json` and `package-lock.json` are

JSON files cannot contain comments, so they are explained here.

**`package.json`** describes the project for npm:

| Field | Meaning |
|---|---|
| `name`, `version`, `description` | The project's name, its version (`2.1.0`) and a short description. |
| `type: "module"` | Node reads the `.js` files as modern ES modules (`import` / `export`). |
| `private: true` | Stops the project from being published to the npm registry by mistake. |
| `scripts.dev` | `npm run dev`: runs the API (`node --watch server/server.js`, restarts on changes) and Vite together, using `concurrently`. |
| `scripts.build` | `npm run build`: Vite builds the React app into `client/dist`. |
| `scripts.start` | `npm start`: runs the server (`server/server.js`), which also serves `client/dist`. |
| `scripts.db:reset` | `npm run db:reset`: runs `db/schema.sql` and `db/seed.sql`. |
| `scripts.test` | `npm test`: runs every `*.test.js` file in `tests/` with Node's built-in test runner. |
| `engines.node` | The Node.js version needed (22.12 or newer). |
| `dependencies` | Packages the app needs to run. Server: `express` (web server), `pg` (PostgreSQL), `bcrypt` (password hashing), `jsonwebtoken` (login tokens), `helmet` (security headers), `express-rate-limit` (request limits), `multer` (photo uploads), `cors` (other-origin access, off by default), `dotenv` (reads `#_NOT_FOR_GITHUB/.env`). Frontend: `react`, `react-dom`, `react-router-dom` (pages), `leaflet` + `react-leaflet` (map), `chart.js` + `react-chartjs-2` (charts). |
| `devDependencies` | Only needed while developing: `vite` (dev server and build), `@vitejs/plugin-react` (JSX), `concurrently` (two programs in one terminal). |

**`package-lock.json`** is written by npm automatically. It records the exact version of
every installed package, including packages used by other packages, so every teammate gets
the same versions. Do not edit it by hand. Upload it to GitHub together with `package.json`.

---

## 2. Features

### New in 2.1 (no account needed)

| # | Feature | Where |
|---|---|---|
| 1 | **Directions**: "Google Maps" and "Apple Maps" links open driving directions to the zone. Only the zone's coordinates are sent. | zone panel, zone page |
| 2 | **Parking timer**: choose how long you park; the zone's time limit is pre-selected when it has one, otherwise 60 minutes. A countdown appears under the header on every page. A reminder appears 10 minutes before the end and again when the time is up, as an on-page message and, if allowed, as a browser notification. It survives a page reload and is saved **only in this browser**. It only works while the page is open somewhere in the browser. | zone panel, zone page, header |
| 3 | **Favourites**: ☆/★ next to every zone. Favourites are listed first, get a ★ badge on the map, and there is an "Only my favourites" filter. Saved only in this browser. | map, zone details |
| 4 | **Best spot now**: picks the best zone among those on the map: free zones first, then crowded ones, and the nearest wins. It uses your location if you allow it; otherwise it measures from the university. The result is read out by screen readers and the zone opens in the panel. | map |
| 5 | **Typical occupancy**: what a zone is usually like at each hour of a chosen weekday, from the last 8 weeks of reports (hours with fewer than 3 reports are left out). The panel shows "Usually at 08:00 on Mondays: …". | zone page, panel |
| 9 | **Old reports fade**: a report's weight falls linearly from 100 % when new to 50 % at 30 minutes, so fresh information counts more. | map status |
| 10 | **Number of accessible spots**: the admin can enter how many accessible spots a zone has (empty = "Not entered yet"). | zone details, admin |
| 11 | **Dark mode and larger text**: the "Display" menu in the header. Theme: same as the device / light / dark. Text size: normal / large (19 px). Charts follow the theme. Saved only in this browser. | header |
| 12 | **Ramp schedule**: the admin enters weekly times when a ramp is down (Sarajevo time; the end may be 24:00). While a closure applies, the zone shows "Closed" automatically with "Closed by schedule until 18:00", even if drivers report otherwise. The seed has one example: Stadion FK Igman, Sundays 14:00–18:00. | admin, zone page |
| 13 | **Time limits**: the existing field is now used as the timer's default. The admin fills it in per zone. | admin |
| 14 | **Announcements**: the admin publishes messages ("Zone 4 closed on Saturday for a match") with a period and an optional zone. They appear under the header on every page from 7 days before the start until the end. Users can hide one (remembered in this browser). The seed has one demo announcement. | every page, admin |
| 21 | **Instant live updates**: the server pushes a message (Server-Sent Events) whenever a zone or an announcement changes, and open pages reload at once. If the connection drops, pages still refresh every 30 seconds. The map shows "Live updates on" or "Refreshes every 30 seconds". | map, zone page, banner |
| 22 | **Automated tests**: 20 tests (units and the real API with a real test database), run with `npm test`. | `tests/` |

The numbers match the ideas list the team agreed on. Number 6 (installable app / offline
mode) was skipped on purpose.

### From 1.0 / 2.0 (unchanged)

| Feature | Where |
|---|---|
| **Map** of 6 parking zones around IUS. Colour **and** symbols (✓ free, ◐ crowded, ✕ full, ⊘ closed, ? unknown). Filters: type, accessible only, maximum price (2.1: + favourites). A list of the same zones works with the keyboard and screen readers. | `/` |
| **Status reports** (free / crowded / full, plus "Closed" for zones with a ramp), counting for 30 minutes. The status is the trust- and freshness-weighted majority; on a tie the newest report wins. | panel, `/zones/:id` |
| **"I'm leaving now"** notices (5 minutes), "Show notices near me". | map |
| **Accessible Parking Guard**: accessible zones listed separately, misuse reports with an optional photo. | map, `/report` |
| **Price transparency** reports. | `/report` |
| **Trust points** and levels (New, Reliable, Trusted). | `/profile` |
| **Admin**: zones, problem report statuses. | `/admin` |
| **Statistics** with data tables. | `/stats` |
| **Monthly CSV export.** | `/admin` |
| **Languages**: Bosnian and English. | header |

**Accessibility:** semantic HTML, a skip link, labels on every field, and field errors
announced with `aria-describedby`. Map markers and the panel work with the keyboard. Focus is
visible, touch targets are 44 px, and contrast meets WCAG AA in **both** themes.
`prefers-reduced-motion` is respected. Colour is never the only signal. 2.1: star buttons
use `aria-pressed`, the "Display" menu closes with Escape, and the timer countdown is
deliberately not read out every second (the reminders are announced instead).

**Security:** bcrypt (cost 12); JWT in an `httpOnly`, `SameSite=Strict` cookie; role checks
on the server; parameterized SQL only; validation on every route; rate limiting; a strict
Content-Security-Policy (only `'self'`); React escapes all text; upload checks; CSV formula
protection; safe login redirects. 2.1: the live stream sends only "something changed"
messages (no personal data), allows at most 1000 open connections, and closes them when the
server stops. Favourites, the timer and the display settings never leave the browser.

---

## 3. Uploading to GitHub

Upload everything **except**:
- the `#_NOT_FOR_GITHUB/` folder (your passwords, secrets and user photos)
- the `node_modules/` folder (recreated with `npm install`)
- the `client/dist/` folder (recreated with `npm run build`)

`.gitignore` skips all three automatically when you use git commands. **Uploading by
drag-and-drop on the GitHub website ignores `.gitignore`, so leave them out yourself.**

If `#_NOT_FOR_GITHUB/.env` is ever uploaded by mistake, change the database password and
generate a new `JWT_SECRET`. Deleting the file from GitHub is not enough, because it stays in
the history.

The **database is not in this folder.** PostgreSQL stores it in its own system folder.
GitHub only gets `db/schema.sql` and `db/seed.sql`, so each teammate builds their own local
copy with `npm run db:reset`.

---

## 4. Project structure

```
ImalMjesta_2.1/
├─ client/                       React app (Vite root)
│  ├─ index.html                 the single HTML page; React renders into <div id="root">
│  ├─ public/favicon.svg
│  ├─ dist/                      build output (npm run build), not uploaded
│  └─ src/
│     ├─ main.jsx                entry: CSS + providers (Settings, I18n, Toast, LiveUpdates,
│     │                          Favorites, ParkingTimer, Auth)
│     ├─ App.jsx                 routes; Stats and Admin are loaded only when opened
│     ├─ services/api.js         ← the ONLY module that calls the backend
│     ├─ i18n/                   I18nContext.jsx, en.js, bs.js (translations, with comments)
│     ├─ context/                Auth, Toast, Settings (2.1), Favorites (2.1),
│     │                          ParkingTimer (2.1), LiveUpdates (2.1)
│     ├─ hooks/                  useFormat, usePageTitle, usePolling, useZoneActions
│     ├─ components/             Layout, ZoneDetails, StatusBadge, FormErrors, Loading,
│     │                          RequireAuth, mapConfig, and 2.1: DisplaySettings,
│     │                          AlertBanner, TimerBanner, TimerControls, FavoriteButton,
│     │                          NavigateLinks, TypicalNow, admin/RampScheduleAdmin,
│     │                          admin/AlertsAdmin
│     ├─ pages/                  Map, Zone, Report, Profile, Stats, Admin, Login, Register,
│     │                          About, NotFound
│     ├─ utils/                  format, safeNext, and 2.1: storage, geo, bestSpot, timerMath
│     └─ styles/                 base.css (tokens, dark mode, large text), components.css
├─ server/                       Express API
│  ├─ app.js                     the app: security, /api routes, uploads, client/dist (no listen)
│  ├─ server.js                  2.1: starts the app on PORT and shuts it down cleanly
│  ├─ db.js, config.js
│  ├─ routes/                    auth, zones, statusReports, leaving, problemReports, users,
│  │                             stats, admin, and 2.1: alerts, live
│  ├─ controllers/               request handlers (validation → SQL → JSON), and 2.1:
│  │                             alertsController, rampSchedulesController
│  ├─ middleware/                auth, upload (multer), errorHandler
│  └─ utils/                     validate, httpError, trust, zoneStatus, csv, and 2.1:
│                                typical, liveEvents
├─ db/                           schema.sql, seed.sql
├─ scripts/                      db-reset.js
├─ tests/                        2.1: unit/ (pure functions), api/ (real API + test database)
├─ #_NOT_FOR_GITHUB/               private, never uploaded
│  ├─ .env                       passwords and secrets (your copy of .env.example)
│  ├─ uploads/                   user photos
│  └─ README.txt
├─ vite.config.js                dev server on 5173 + proxy to the API
├─ .env.example, .gitignore
└─ package.json, package-lock.json
```

---

## 5. Database

The 1.0/2.0 tables (`users`, `zones`, `status_reports`, `problem_reports`,
`leaving_notices`) are unchanged, except for these 2.1 changes:

- `zones.accessible_spots INTEGER NULL`: the number of accessible spots (1–500). A CHECK
  constraint only allows it when `is_accessible` is true.
- New index `status_reports (zone_id, created_at)` for typical occupancy.
- New table **`ramp_schedules`**: `id`, `zone_id` (FK → zones, cascade), `weekday` (1 = Monday …
  7 = Sunday), `starts_at TIME`, `ends_at TIME` (24:00 allowed), `note` (≤ 120 characters),
  `created_at`. CHECK: `ends_at > starts_at`. A closure over midnight needs two entries.
- New table **`alerts`**: `id`, `message` (3–300 characters), `zone_id` (FK → zones, cascade,
  optional), `starts_at`, `ends_at` (timestamptz), `created_by` (FK → users, set null),
  `created_at`. CHECK: `ends_at > starts_at`.

How the status is calculated (in `server/utils/zoneStatus.js`): every active report gets the
weight `trust weight × (1 − 0.5 × age / 30 min)`; the status with the biggest total weight
wins; a tie goes to the newest report. If a ramp schedule entry applies now (Sarajevo time) to
a zone with a ramp, the status is "closed" no matter what was reported.

---

## 6. API

All 1.0/2.0 routes are unchanged (see the 2.0 README). Zone objects now also contain
`accessibleSpots` (number or null) and `scheduledClosure` (`{until, note}` or null), and
`GET /zones/:id` also returns `rampSchedule`.

New in 2.1:

| Method | Route | Access | Notes |
|---|---|---|---|
| GET | `/zones/:id/typical?day=1..7` | public | `{zoneId, day, today, currentHour, weeks, minReports, hours[24]}`; each hour has `free, crowded, full, closed, total, usual` (`usual` is null with fewer than 3 reports). Without `day`: today. |
| POST | `/zones/:id/ramp-schedule` | admin | `{weekday, startsAt: "HH:MM", endsAt: "HH:MM" or "24:00", note?}` → 201 `{schedule}`. Errors: `NO_RAMP`, `TOO_MANY_ENTRIES` (50), field reasons `invalid_time`, `end_before_start`. |
| DELETE | `/zones/:id/ramp-schedule/:entryId` | admin | 204 |
| GET | `/alerts` | public | current and upcoming announcements (not ended, starting within 7 days) |
| GET | `/alerts/all` | admin | the latest 100, including ended ones |
| POST | `/alerts` | admin | `{message, zoneId?, startsAt, endsAt}` (ISO dates with a time zone) → 201. Field reasons: `invalid_date`, `end_before_start`, `in_the_past`, `too_long_period` (90 days), `invalid_choice` (unknown zone). |
| DELETE | `/alerts/:id` | admin | 204 |
| GET | `/live` | public | Server-Sent Events stream: `hello` on connect, then `zones` / `alerts` events with `{zoneId}` or `{alertId}`, and a heartbeat every 25 s. 503 `TOO_MANY_LISTENERS` above 1000 connections. |

---

## 7. Tests

`npm test` runs `node --test "tests/**/*.test.js"`:

- `tests/unit/server-utils.test.js`: validation (including the new time/date types), trust
  rules, CSV safety, typical occupancy.
- `tests/unit/client-utils.test.js`: distance, "best spot", timer maths, safe redirects,
  formatting.
- `tests/api/api.test.js`: starts the real server on a random port against
  `imalmjesta_21_test` and checks seeded statuses, fading, typical occupancy, ramp schedules,
  accessible spots, announcements, live updates, cooldowns and error answers.

Before release, the app was also tested in a headless browser: every page, both languages,
360 px and 1280 px widths, light and dark themes, normal and large text, automatic contrast
and overflow checks, console errors, development mode (Vite proxy) and production mode.

---

## 8. What changed from 2.0

| 2.0 | 2.1 |
|---|---|
| Shared the `imalmjesta` database with v1.0 | Own database `imalmjesta_21` (+ `imalmjesta_21_test`) |
| `server/app.js` started the server | `server/app.js` only builds the app (so tests can start it); `server/server.js` starts it and shuts down cleanly |
| Updates every 30 seconds | Instant live updates (SSE) + 30-second fallback |
| All active reports weighed by trust only | Also by age (fading) |
| Ramp closures only through reports | Weekly ramp schedule |
| — | Directions, favourites, parking timer, best spot, typical occupancy, announcements, accessible spot count, dark mode, large text |
| Translations in `en.json` / `bs.json` | `en.js` / `bs.js`, so every line can have a comment |
| No automated tests | 20 automated tests (`npm test`) |
| Footer said "v1.0" by mistake | Footer says "v2.1" |
| Some code comments | A comment on every line |

---

## 9. Known limitations

- **The data is crowd-sourced**, so it can be wrong or stale. Trust and freshness weighting
  reduce the problem but don't solve it.
- **Zones:** time limits, the numbers of accessible spots and real ramp times are not entered
  yet; the admin fills them in. The ramp entry and the announcement in the seed are examples.
- **Parking timer reminders** only work while the page is open in the browser (no push
  server). Browser notifications need the user's permission and are not shown on every phone.
- **Favourites, the timer and the display settings** are stored per browser. They do not
  move to another device.
- **Typical occupancy** is only as good as the number of past reports. The seed contains 8
  weeks of generated demo history.
- **"Best spot now"** uses straight-line distance, not driving distance.
- **Live updates** keep one connection per open tab. Very old browsers without EventSource
  use the 30-second refresh.
- **Trust points can still be gamed** by several cooperating accounts. There is no e-mail
  verification and no CAPTCHA.
- **Impact numbers are estimates** based on fixed assumptions.
- **Photos** are stored on the local disk with no resizing, EXIF/GPS stripping or automatic
  cleanup.
- **No password reset and no account deletion** in the UI yet.
- **Rate limits are kept in memory**, so they reset on restart.
- **No installable app / offline mode** (idea 6, skipped).
- Map tiles come from the public OpenStreetMap servers, which is fine for a student project.
