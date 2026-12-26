/**
 * api.js - the ONLY place in the frontend that talks to the backend.
 *
 * Every page imports functions from here instead of calling fetch()
 * directly. All functions return the parsed JSON body or throw an ApiError
 * with { status, code, message, details } taken from the API's error format.
 * (The live event stream /api/live is opened by LiveUpdatesContext with the
 * browser's EventSource, which is not a fetch() call.)
 *
 * Uses: no other file of the project
 * Used by: client/src/components/AccountSettings.jsx, client/src/components/AlertBanner.jsx,
 *    client/src/components/ArrivalForecast.jsx, client/src/components/ParkingDialog.jsx,
 *    client/src/components/TypicalNow.jsx, client/src/components/admin/AdminDashboard.jsx,
 *    client/src/components/admin/AlertsAdmin.jsx,
 *    client/src/components/admin/PayPointsAdmin.jsx,
 *    client/src/components/admin/ProblemMapAdmin.jsx,
 *    client/src/components/admin/RampScheduleAdmin.jsx, client/src/context/AuthContext.jsx,
 *    client/src/context/ConnectionContext.jsx, client/src/context/WatchContext.jsx,
 *    client/src/hooks/useZoneActions.js, client/src/pages/AdminPage.jsx,
 *    client/src/pages/MapPage.jsx, client/src/pages/ProfilePage.jsx,
 *    client/src/pages/ReportPage.jsx, client/src/pages/StatsPage.jsx,
 *    client/src/pages/ZonePage.jsx
 */

const BASE = '/api'; // written once here; if the address ever changes, only this line has to change. const = a name whose value is set once

/**
 * An error from the API, with the HTTP status and the API's error code.
 * Used by: only this file
 */
export class ApiError extends Error { // "extends Error" = our own kind of error that can do everything a normal error can, plus carry the status and the code. export = other files may import it
  /**
   * @param {number} status HTTP status (0 = no connection)
   * @param {string} code the API's error code, e.g. 'NOT_FOUND'
   * @param {string} message an English description
   * @param {object} [details] field reasons, e.g. { email: 'required' }
   */
  constructor(status, code, message, details) { // constructor = the function that runs when somebody writes "new ApiError(...)"
    super(message); // super() calls the constructor of the normal Error, which stores the message
    this.status = status; // "this" = the error that is being made; 401, 404, 429 ... or 0 if there was no answer
    this.code = code; // for example 'NOT_FOUND'; hooks/useFormat.js translates it into a sentence for the user
    this.details = details; // for example { email: 'invalid' }; components/FormErrors.jsx writes the reason under the right field
  } // end of constructor: } ends the function
} // end of ApiError: } ends the class

/**
 * Build "?a=1&b=2", skipping empty values.
 * @param {object} [params] the values
 * @returns {string} the query string, or '' when nothing is left
 */
function toQueryString(params = {}) { // params = {} means: if nothing is given, use an empty object
  const search = new URLSearchParams(); // a helper of the browser that builds "a=1&b=2" and replaces dangerous signs, e.g. a space becomes "+". new = make a new object of this kind
  for (const [key, value] of Object.entries(params)) { // Object.entries turns { a: 1 } into the list [['a', 1]]; [key, value] takes both parts. for (... of list) = do this once for every element. [a, b] = takes the first and the second element out of a list
    if (value === undefined || value === null || value === '' || value === false) continue; // "continue" = skip this one and go on with the next; empty filters do not belong into the address. || = or. === = is exactly the same
    search.set(key, Array.isArray(value) ? value.join(',') : String(value)); // condition ? A : B: a list such as ['free','paid'] becomes "free,paid", everything else becomes text. Array.isArray = is it a list?. String() makes text out of a value
  } // end of the loop: } ends the loop
  const text = search.toString(); // the finished text, still without "?"
  return text ? `?${text}` : ''; // an empty text counts as false, so we get '' instead of a lonely "?". `text ${value}` = a text with values put into it. return = the result of the function
} // end of toQueryString: } ends the function toQueryString

/**
 * Low-level request helper.
 * - `body` (plain object) is sent as JSON.
 * (2.3: no file uploads any more, so every body is JSON.)
 * - `raw: true` returns the Response itself (used for CSV downloads).
 * The auth cookie is sent automatically (same origin, credentials: 'same-origin').
 * @param {string} method 'GET', 'POST', ...
 * @param {string} path e.g. '/zones'
 * @param {object} [options] body / query / raw
 * @returns {Promise<any>} the JSON body, null for 204, or the Response for raw
 */
async function request(method, path, { body, query, raw = false } = {}) { // the only place that calls fetch(). method = GET/POST/..., path = e.g. '/zones'; the third value is an object whose parts are all optional. async = a function that may wait with await; it gives back a promise
  const options = { method, credentials: 'same-origin', headers: { Accept: 'application/json' } }; // 'same-origin' = send the login cookie, but only to our own server; Accept = we would like JSON
  if (body !== undefined) { // !== undefined = something was given to send. if (condition) = do it only when the condition is true
    options.headers['Content-Type'] = 'application/json'; // the server (app.js) reads the body only if this header says what it is
    options.body = JSON.stringify(body); // fetch can only send text, so the object is turned into JSON text. JSON.stringify makes text out of an object
  } // end of the body check: } ends the "if" part

  let response; // "let" instead of "const", because the value is filled in inside "try". let = a name whose value may change later
  try { // fetch throws only if there was no answer at all; a 404 is an answer and does not throw. try = if something goes wrong in here, catch takes over
    response = await fetch(`${BASE}${path}${toQueryString(query)}`, options); // `${...}` puts the three parts together, e.g. "/api" + "/zones" + "?type=free". await = wait for the answer before going on
  } catch { // no connection, or the server is not running
    connection.report(false); // false = not reachable; ConnectionContext.jsx hears it and the offline banner appears
    throw new ApiError(0, 'NETWORK', 'Network error'); // throw = stop here and give the error to whoever called us; 'NETWORK' has its own text in en.js / bs.js. new = make a new object of this kind
  } // end of try/catch: } ends the "catch" part
  connection.report(true); // any answer, even an error, proves that the server is there

  if (response.ok && raw) return response; // response.ok = status 200 to 299; for a file download the page wants the untouched answer. && = and
  if (response.status === 204) return null; // "No Content": trying to read JSON out of it would fail

  const isJson = response.headers.get('content-type')?.includes('application/json'); // ?. = only if the header exists; includes() = is this text part of it?
  const data = isJson ? await response.json() : null; // await, because reading the body takes time; null if it is not JSON (e.g. an error page of a proxy). .json() sends or reads an object as JSON text

  if (!response.ok) { // ! = not ok, so status 400 or higher
    const err = data?.error ?? {}; // our server always sends { error: { ... } }; if not, {} keeps the next line from crashing. ?? = take the value on the right if the left one is missing (null or undefined)
    throw new ApiError(response.status, err.code ?? 'SERVER_ERROR', err.message ?? response.statusText, err.details); // ?? gives a replacement if a part is missing; the page catches this error and shows it
  } // end of the error case: } ends the "if" part
  return data; // the JavaScript object with the data, e.g. { zones: [...] }
} // end of request: } ends the function request

/**
 * Put an id safely into an address.
 * @param {number|string} id the id
 * @returns {string} the escaped id
 */
const seg = (id) => encodeURIComponent(id); // a small function for one part of an address: "/" becomes "%2F", so an id can never lead to another address. encodeURIComponent writes special signs in a form that is allowed in an address. (x) => y = a short function: it gets x and gives back y

// ---------------------------------------------------------------------------
// 2.4: connection state (used by ConnectionContext)
// ---------------------------------------------------------------------------
const connectionListeners = new Set(); // a Set = a list in which everything appears only once; here: functions that want to be told. new Set() = a list in which every value exists only once
export const connection = { // an object with three functions; ConnectionContext.jsx uses all of them. export = other files may import it. Used by ConnectionContext.jsx
  /** Call listener(true / false) after every request; returns the unsubscribe function. */
  subscribe(listener) { // "listener" is a function that takes true or false
    connectionListeners.add(listener); // from now on it is told after every request
    return () => { connectionListeners.delete(listener); }; // gives back a function that undoes the subscription; React calls it when the component disappears
  }, // end of subscribe: } ends the function, the comma says that something follows
  /** Tell every listener whether the last request reached the server. */
  report(reachable) { // reachable = true or false
    connectionListeners.forEach((listener) => listener(reachable)); // forEach calls every remembered function with this value
  }, // end of report: } ends the function, the comma says that something follows
  /** Ask the server for a small answer, only to see whether it can be reached. */
  check: () => auth.me().then(() => true, (err) => err.code !== 'NETWORK'), // a small request to /auth/me; then(A, B): A if it worked, B if it failed. Only 'NETWORK' means "not reachable". .then() runs when the answer is there
}; // end of connection: } ends the object, the semicolon ends the command

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------
export const auth = { // an object with four functions; AuthContext.jsx uses them. Used by AuthContext.jsx
  me: () => request('GET', '/auth/me'), // GET /api/auth/me: { user: {...} } if logged in, { user: null } for guests
  login: (email, password) => request('POST', '/auth/login', { body: { email, password } }), // POST /api/auth/login: { email, password } is short for { email: email, password: password }; the server answers with the cookie
  register: (name, email, password) => request('POST', '/auth/register', { body: { name, email, password } }), // POST /api/auth/register: makes the account and logs in at once
  logout: () => request('POST', '/auth/logout'), // POST /api/auth/logout: the server ends the login and deletes the cookie
}; // end of auth: } ends the object, the semicolon ends the command

// ---------------------------------------------------------------------------
// Zones (2.1: typical occupancy and the ramp schedule; 2.2: forecast and places to pay)
// ---------------------------------------------------------------------------
export const zones = { // everything about zones; the server side is server/routes/zones.js. Used by ArrivalForecast.jsx, TypicalNow.jsx, PayPointsAdmin.jsx, RampScheduleAdmin.jsx and 5 more files
  /** filters: { type: ['free','paid'], accessible: true, maxPrice: 2 } */
  list: (filters = {}) => request('GET', '/zones', { query: filters }), // GET /api/zones?type=...: gives { zones, areas }; used by MapPage, AdminPage, ReportPage and WatchContext
  get: (id) => request('GET', `/zones/${seg(id)}`), // GET /api/zones/5: gives { zone } with its reports, ramp schedule and places to pay; used by ZonePage and the admin sections. `text ${value}` = a text with values put into it
  typical: (id, day) => request('GET', `/zones/${seg(id)}/typical`, { query: { day } }), // 2.1: GET /api/zones/5/typical?day=1: 24 hours with the usual status (without "day" = today)
  forecast: (id, minutes) => request('GET', `/zones/${seg(id)}/forecast`, { query: { minutes } }), // 2.2: GET /api/zones/5/forecast?minutes=20: gives { status, basis, ... }, the guess for the arrival
  create: (zone) => request('POST', '/zones', { body: zone }), // POST /api/zones: only the admin; a new zone
  update: (id, zone) => request('PUT', `/zones/${seg(id)}`, { body: zone }), // PUT /api/zones/5: only the admin; replaces the data
  remove: (id) => request('DELETE', `/zones/${seg(id)}`), // DELETE /api/zones/5: only the admin; gives null, because 204 has no content
  /** 2.1, admin. entry: { weekday: 1..7, startsAt: 'HH:MM', endsAt: 'HH:MM' or '24:00', note? } */
  addRampEntry: (id, entry) => request('POST', `/zones/${seg(id)}/ramp-schedule`, { body: entry }), // POST .../ramp-schedule: gives { schedule }, the whole new list
  removeRampEntry: (id, entryId) => request('DELETE', `/zones/${seg(id)}/ramp-schedule/${seg(entryId)}`), // DELETE .../ramp-schedule/8: gives null
  /** 2.2, admin. point: { lat, lng, note? } */
  addPayPoint: (id, point) => request('POST', `/zones/${seg(id)}/pay-points`, { body: point }), // POST .../pay-points: gives { payPoints }, the whole new list of this zone
  removePayPoint: (id, pointId) => request('DELETE', `/zones/${seg(id)}/pay-points/${seg(pointId)}`), // DELETE .../pay-points/9: gives null
}; // end of zones: } ends the object, the semicolon ends the command

// ---------------------------------------------------------------------------
// 2.2: Places to pay (ticket machines ...)
// ---------------------------------------------------------------------------
export const payPoints = { // server side: server/routes/payPoints.js. Used by MapPage.jsx
  list: () => request('GET', '/pay-points'), // GET /api/pay-points: gives { payPoints } of all zones, for the "KM" squares on the map
}; // end of payPoints: } ends the object, the semicolon ends the command

// ---------------------------------------------------------------------------
// Status reports & "leaving now"
// ---------------------------------------------------------------------------
export const statusReports = { // server side: server/routes/statusReports.js. Used by ParkingDialog.jsx, useZoneActions.js
  create: (zoneId, status) => request('POST', '/status-reports', { body: { zoneId, status } }), // POST /api/status-reports: gives { report, zone }; "zone" already has the new status. Used by useZoneActions.js and ParkingDialog.jsx
  listForZone: (zoneId) => request('GET', `/status-reports/zone/${seg(zoneId)}`), // GET /api/status-reports/zone/5: gives { reports }. No page needs it at the moment, because GET /zones/5 already contains them
}; // end of statusReports: } ends the object, the semicolon ends the command

export const leaving = { // server side: server/routes/leaving.js. Used by useZoneActions.js, MapPage.jsx
  create: (zoneId) => request('POST', '/leaving', { body: { zoneId } }), // POST /api/leaving: tells the others that a spot gets free; used by useZoneActions.js
  /** position: { lat, lng } or null for all notices */
  list: (position = null) => request('GET', '/leaving', { query: position ?? {} }), // GET /api/leaving?lat=..&lng=..: gives { notices }; "position ?? {}" = without a position send nothing extra
}; // end of leaving: } ends the object, the semicolon ends the command

// ---------------------------------------------------------------------------
// Problem reports
// ---------------------------------------------------------------------------
export const problemReports = { // server side: server/routes/problemReports.js. Used by AdminPage.jsx, ReportPage.jsx
  /** data: { zoneId, category, description } (2.3: no photo) */
  create: ({ zoneId, category, description }) => request('POST', '/problem-reports', { body: { zoneId, category, description } }), // POST /api/problem-reports: the { } in the brackets pick exactly three fields, so nothing else is ever sent. ({ a, b }) = the function gets one object and takes these parts out of it. (x) => y = a short function: it gets x and gives back y
  mine: () => request('GET', '/problem-reports/mine'), // GET /api/problem-reports/mine: gives { reports }. The profile page gets the same list from /users/me/profile
  /** Admin: list all, optionally filtered by status. */
  list: (status) => request('GET', '/problem-reports', { query: { status } }), // GET /api/problem-reports?status=open: only the admin; gives { reports } with the reporter
  /** Admin: change status to open / in_progress / resolved. */
  updateStatus: (id, status) => request('PATCH', `/problem-reports/${seg(id)}`, { body: { status } }), // PATCH /api/problem-reports/3: only the admin; gives { report }
}; // end of problemReports: } ends the object, the semicolon ends the command

// ---------------------------------------------------------------------------
// Users / profile
// ---------------------------------------------------------------------------
export const users = { // server side: server/routes/users.js. export = other files may import it. Used by ProfilePage.jsx, AccountSettings.jsx
  profile: () => request('GET', '/users/me/profile'), // GET /api/users/me/profile: gives { user, trust, statusReports, problemReports } for ProfilePage.jsx
  changePassword: (currentPassword, newPassword) => request('PUT', '/users/me/password', { body: { currentPassword, newPassword } }), // 2.9: PUT /api/users/me/password: gives nothing back (204); a wrong password gives 400 with details.currentPassword
  deleteAccount: (password) => request('DELETE', '/users/me', { body: { password } }), // 2.9: DELETE /api/users/me: the password goes in the body, because an address would end up in logs. Gives nothing back (204)
}; // end of users: } ends the object, the semicolon ends the command

// ---------------------------------------------------------------------------
// Statistics
// ---------------------------------------------------------------------------
export const stats = { // server side: server/routes/stats.js; used by StatsPage.jsx
  busiestHours: () => request('GET', '/stats/busiest-hours'), // GET /api/stats/busiest-hours: gives { days, hours }, 24 rows
  avgPrice: () => request('GET', '/stats/avg-price'), // GET /api/stats/avg-price: gives { types }, one row for each type of zone
  problemHotspots: () => request('GET', '/stats/problem-hotspots'), // GET /api/stats/problem-hotspots: gives { zones }, most problems first
  impact: () => request('GET', '/stats/impact'), // GET /api/stats/impact: gives the numbers of the four tiles
}; // end of stats: } ends the object, the semicolon ends the command

// ---------------------------------------------------------------------------
// 2.1: Event alerts (announcements from the municipality)
// ---------------------------------------------------------------------------
export const alerts = { // server side: server/routes/alerts.js. Used by AlertBanner.jsx, AlertsAdmin.jsx
  current: () => request('GET', '/alerts'), // GET /api/alerts: gives { alerts } for the banner (AlertBanner.jsx), now and the next 7 days
  all: () => request('GET', '/alerts/all'), // GET /api/alerts/all: only the admin; also future ones and those that ended in the last 7 days
  /** admin. alert: { message, zoneId?, startsAt: ISO, endsAt: ISO } */
  create: (alert) => request('POST', '/alerts', { body: alert }), // POST /api/alerts: only the admin; gives { alert }
  remove: (id) => request('DELETE', `/alerts/${seg(id)}`), // DELETE /api/alerts/3: only the admin; gives null. `text ${value}` = a text with values put into it
}; // end of alerts: } ends the object, the semicolon ends the command

// ---------------------------------------------------------------------------
// Admin export (2.2: dashboard and problem map)
// ---------------------------------------------------------------------------
export const admin = { // server side: server/routes/admin.js. Used by AdminDashboard.jsx, ProblemMapAdmin.jsx, AdminPage.jsx
  /**
   * Download the monthly CSV. Returns { blob, filename } so the page can
   * offer it as a file download.
   * @param {'problems'|'zones'} type which data
   * @param {string} month 'YYYY-MM'
   * @returns {Promise<{blob: Blob, filename: string}>} the file
   */
  exportCsv: async (type, month) => { // GET /api/admin/export; used by the two download buttons on AdminPage.jsx
    const response = await request('GET', '/admin/export', { query: { type, month }, raw: true }); // raw: true, because the answer is a file and not JSON. await = wait for the answer before going on
    const disposition = response.headers.get('content-disposition') ?? ''; // this header contains the file name that the server chose
    const filename = /filename="([^"]+)"/.exec(disposition)?.[1] ?? `imalmjesta-${type}-${month}.csv`; // the pattern takes the text between the quotes: [^"]+ = one or more signs that are not a quote; [1] = the part in the brackets. ?. = stop without an error if the part before it is missing. /.../ = a pattern that a text can be compared with
    return { blob: await response.blob(), filename }; // blob = the content of the file; the page turns it into a download
  }, // end of exportCsv: } ends the function, the comma says that something follows
  dashboard: () => request('GET', '/admin/dashboard'), // 2.2: GET /api/admin/dashboard, for AdminDashboard.jsx
  /** 2.2. group: 'all' | 'accessible' | 'pricing'; days: 30 | 90 | 365 */
  problemMap: (group, days) => request('GET', '/admin/problem-map', { query: { group, days } }), // 2.2: GET /api/admin/problem-map, for ProblemMapAdmin.jsx; gives { group, days, zones }
}; // end of admin: } ends the object, the semicolon ends the command
