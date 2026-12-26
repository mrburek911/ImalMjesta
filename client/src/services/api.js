/**
 * api.js - the ONLY place in the frontend that talks to the backend.
 *
 * Every page imports functions from here instead of calling fetch()
 * directly. All functions return the parsed JSON body or throw an ApiError
 * with { status, code, message, details } taken from the API's error format.
 * (The live event stream /api/live is opened by LiveUpdatesContext with the
 * browser's EventSource, which is not a fetch() call.)
 */

const BASE = '/api'; // every API address starts with this

/**
 * An error from the API, with the HTTP status and the API's error code.
 */
export class ApiError extends Error { // extends the built-in Error
  /**
   * @param {number} status HTTP status (0 = no connection)
   * @param {string} code the API's error code, e.g. 'NOT_FOUND'
   * @param {string} message an English description
   * @param {object} [details] field reasons, e.g. { email: 'required' }
   */
  constructor(status, code, message, details) { // build the error
    super(message); // the normal Error message
    this.status = status; // the HTTP status
    this.code = code; // the error code (translated by useFormat().errorMessage)
    this.details = details; // the field reasons (shown by <FormErrors>)
  } // end of constructor
} // end of ApiError

/**
 * Build "?a=1&b=2", skipping empty values.
 * @param {object} [params] the values
 * @returns {string} the query string, or '' when nothing is left
 */
function toQueryString(params = {}) { // used by request()
  const search = new URLSearchParams(); // the browser's query-string builder (escapes values)
  for (const [key, value] of Object.entries(params)) { // every parameter
    if (value === undefined || value === null || value === '' || value === false) continue; // skip empty ones
    search.set(key, Array.isArray(value) ? value.join(',') : String(value)); // arrays become "a,b"
  } // end of the loop
  const text = search.toString(); // e.g. "type=free&maxPrice=2"
  return text ? `?${text}` : ''; // with the "?" or nothing
} // end of toQueryString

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
async function request(method, path, { body, query, raw = false } = {}) { // used by every function below
  const options = { method, credentials: 'same-origin', headers: { Accept: 'application/json' } }; // the fetch options
  if (body !== undefined) { // a JSON body
    options.headers['Content-Type'] = 'application/json'; // tell the server it is JSON
    options.body = JSON.stringify(body); // the object as JSON text
  } // end of the body check

  let response; // the server's answer
  try { // fetch fails only when there is no connection at all
    response = await fetch(`${BASE}${path}${toQueryString(query)}`, options); // send the request
  } catch { // offline, server down, ...
    connection.report(false); // 2.4: tell the app that the server cannot be reached
    throw new ApiError(0, 'NETWORK', 'Network error'); // status 0 = no connection
  } // end of try/catch
  connection.report(true); // 2.4: the server answered

  if (response.ok && raw) return response; // the caller wants the Response (CSV)
  if (response.status === 204) return null; // 204 No Content has no body

  const isJson = response.headers.get('content-type')?.includes('application/json'); // is the body JSON?
  const data = isJson ? await response.json() : null; // parse it, or nothing

  if (!response.ok) { // 4xx or 5xx
    const err = data?.error ?? {}; // the API's { error: { code, message, details } }
    throw new ApiError(response.status, err.code ?? 'SERVER_ERROR', err.message ?? response.statusText, err.details); // throw it
  } // end of the error case
  return data; // success
} // end of request

/**
 * Put an id safely into an address.
 * @param {number|string} id the id
 * @returns {string} the escaped id
 */
const seg = (id) => encodeURIComponent(id); // e.g. 5 -> "5"; stops "../" tricks

// ---------------------------------------------------------------------------
// 2.4: connection state (used by ConnectionContext)
// ---------------------------------------------------------------------------
const connectionListeners = new Set(); // functions that want to know about the connection
export const connection = { // tells the app whether the server can be reached
  /** Call listener(true / false) after every request; returns the unsubscribe function. */
  subscribe(listener) { // used by ConnectionProvider
    connectionListeners.add(listener); // remember it
    return () => { connectionListeners.delete(listener); }; // forget it again
  }, // end of subscribe
  /** Tell every listener whether the last request reached the server. */
  report(reachable) { // called by request() above
    connectionListeners.forEach((listener) => listener(reachable)); // pass it on
  }, // end of report
  /** Ask the server for a small answer, only to see whether it can be reached. */
  check: () => auth.me().then(() => true, (err) => err.code !== 'NETWORK'), // request() reports the result to the listeners
}; // end of connection

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------
export const auth = { // login, register, logout, who am I
  me: () => request('GET', '/auth/me'), // { user } or { user: null }
  login: (email, password) => request('POST', '/auth/login', { body: { email, password } }), // sets the cookie
  register: (name, email, password) => request('POST', '/auth/register', { body: { name, email, password } }), // sets the cookie
  logout: () => request('POST', '/auth/logout'), // removes the cookie
}; // end of auth

// ---------------------------------------------------------------------------
// Zones (2.1: typical occupancy and the ramp schedule; 2.2: forecast and places to pay)
// ---------------------------------------------------------------------------
export const zones = { // parking zones
  /** filters: { type: ['free','paid'], accessible: true, maxPrice: 2 } */
  list: (filters = {}) => request('GET', '/zones', { query: filters }), // { zones }
  get: (id) => request('GET', `/zones/${seg(id)}`), // { zone, history, problems, leaving, rampSchedule }
  typical: (id, day) => request('GET', `/zones/${seg(id)}/typical`, { query: { day } }), // 2.1: typical day (day 1..7, empty = today)
  forecast: (id, minutes) => request('GET', `/zones/${seg(id)}/forecast`, { query: { minutes } }), // 2.2: { status, basis, ... } in N minutes
  create: (zone) => request('POST', '/zones', { body: zone }), // admin: new zone
  update: (id, zone) => request('PUT', `/zones/${seg(id)}`, { body: zone }), // admin: change a zone
  remove: (id) => request('DELETE', `/zones/${seg(id)}`), // admin: delete a zone
  /** 2.1, admin. entry: { weekday: 1..7, startsAt: 'HH:MM', endsAt: 'HH:MM' or '24:00', note? } */
  addRampEntry: (id, entry) => request('POST', `/zones/${seg(id)}/ramp-schedule`, { body: entry }), // { schedule }
  removeRampEntry: (id, entryId) => request('DELETE', `/zones/${seg(id)}/ramp-schedule/${seg(entryId)}`), // null
  /** 2.2, admin. point: { lat, lng, note? } */
  addPayPoint: (id, point) => request('POST', `/zones/${seg(id)}/pay-points`, { body: point }), // { payPoints } of the zone
  removePayPoint: (id, pointId) => request('DELETE', `/zones/${seg(id)}/pay-points/${seg(pointId)}`), // null
}; // end of zones

// ---------------------------------------------------------------------------
// 2.2: Places to pay (ticket machines ...)
// ---------------------------------------------------------------------------
export const payPoints = { // shown on the map
  list: () => request('GET', '/pay-points'), // public: { payPoints } of every zone
}; // end of payPoints

// ---------------------------------------------------------------------------
// Status reports & "leaving now"
// ---------------------------------------------------------------------------
export const statusReports = { // "free / crowded / full / closed"
  create: (zoneId, status) => request('POST', '/status-reports', { body: { zoneId, status } }), // { report, zone }
  listForZone: (zoneId) => request('GET', `/status-reports/zone/${seg(zoneId)}`), // the zone's recent reports
}; // end of statusReports

export const leaving = { // "I'm leaving now"
  create: (zoneId) => request('POST', '/leaving', { body: { zoneId } }), // send a notice
  /** position: { lat, lng } or null for all notices */
  list: (position = null) => request('GET', '/leaving', { query: position ?? {} }), // { notices }
}; // end of leaving

// ---------------------------------------------------------------------------
// Problem reports
// ---------------------------------------------------------------------------
export const problemReports = { // broken machine, blocked entrance, ...
  /** data: { zoneId, category, description } (2.3: no photo) */
  create: ({ zoneId, category, description }) => request('POST', '/problem-reports', { body: { zoneId, category, description } }), // { report }
  mine: () => request('GET', '/problem-reports/mine'), // the user's own reports
  /** Admin: list all, optionally filtered by status. */
  list: (status) => request('GET', '/problem-reports', { query: { status } }), // { reports }
  /** Admin: change status to open / in_progress / resolved. */
  updateStatus: (id, status) => request('PATCH', `/problem-reports/${seg(id)}`, { body: { status } }), // { report }
}; // end of problemReports

// ---------------------------------------------------------------------------
// Users / profile
// ---------------------------------------------------------------------------
export const users = { // the user's own data
  profile: () => request('GET', '/users/me/profile'), // { user, stats, ... }
}; // end of users

// ---------------------------------------------------------------------------
// Statistics
// ---------------------------------------------------------------------------
export const stats = { // public statistics
  busiestHours: () => request('GET', '/stats/busiest-hours'), // reports per hour
  avgPrice: () => request('GET', '/stats/avg-price'), // average prices
  problemHotspots: () => request('GET', '/stats/problem-hotspots'), // zones with most problems
  impact: () => request('GET', '/stats/impact'), // the community's impact
}; // end of stats

// ---------------------------------------------------------------------------
// 2.1: Event alerts (announcements from the municipality)
// ---------------------------------------------------------------------------
export const alerts = { // shown as a banner on every page
  current: () => request('GET', '/alerts'), // public: { alerts } current and upcoming (next 7 days)
  all: () => request('GET', '/alerts/all'), // admin: { alerts } including past ones
  /** admin. alert: { message, zoneId?, startsAt: ISO, endsAt: ISO } */
  create: (alert) => request('POST', '/alerts', { body: alert }), // { alert }
  remove: (id) => request('DELETE', `/alerts/${seg(id)}`), // admin: delete, null
}; // end of alerts

// ---------------------------------------------------------------------------
// Admin export (2.2: dashboard and problem map)
// ---------------------------------------------------------------------------
export const admin = { // municipality tools
  /**
   * Download the monthly CSV. Returns { blob, filename } so the page can
   * offer it as a file download.
   * @param {'problems'|'zones'} type which data
   * @param {string} month 'YYYY-MM'
   * @returns {Promise<{blob: Blob, filename: string}>} the file
   */
  exportCsv: async (type, month) => { // used by the admin page
    const response = await request('GET', '/admin/export', { query: { type, month }, raw: true }); // the raw Response
    const disposition = response.headers.get('content-disposition') ?? ''; // 'attachment; filename="..."'
    const filename = /filename="([^"]+)"/.exec(disposition)?.[1] ?? `imalmjesta-${type}-${month}.csv`; // the server's name, or ours
    return { blob: await response.blob(), filename }; // the file data + its name
  }, // end of exportCsv
  dashboard: () => request('GET', '/admin/dashboard'), // 2.2: today at a glance
  /** 2.2. group: 'all' | 'accessible' | 'pricing'; days: 30 | 90 | 365 */
  problemMap: (group, days) => request('GET', '/admin/problem-map', { query: { group, days } }), // { zones } with counts and positions
}; // end of admin
