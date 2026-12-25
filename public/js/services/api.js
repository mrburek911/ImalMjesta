/**
 * api.js - the ONLY place in the frontend that talks to the backend.
 *
 * Every page imports functions from here instead of calling fetch()
 * directly. When the frontend is rewritten in React, this file can be copied
 * as-is (or wrapped in hooks); the backend does not change.
 *
 * All functions return the parsed JSON body or throw an ApiError with
 * { status, code, message, details } taken from the API's error format.
 */

const BASE = '/api';

export class ApiError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

/** Build "?a=1&b=2", skipping empty values. */
function toQueryString(params = {}) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '' || value === false) continue;
    search.set(key, Array.isArray(value) ? value.join(',') : String(value));
  }
  const s = search.toString();
  return s ? `?${s}` : '';
}

/**
 * Low-level request helper.
 * - `body` (plain object) is sent as JSON.
 * - `formData` (FormData) is sent as multipart, e.g. for photo uploads.
 * - `raw: true` returns the Response itself (used for CSV downloads).
 * The auth cookie is sent automatically (same origin, credentials: 'same-origin').
 */
async function request(method, path, { body, formData, query, raw = false } = {}) {
  const options = { method, credentials: 'same-origin', headers: { Accept: 'application/json' } };
  if (formData) {
    options.body = formData; // the browser sets the multipart boundary header
  } else if (body !== undefined) {
    options.headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(`${BASE}${path}${toQueryString(query)}`, options);
  } catch {
    throw new ApiError(0, 'NETWORK', 'Network error');
  }

  if (response.ok && raw) return response;
  if (response.status === 204) return null;

  const isJson = response.headers.get('content-type')?.includes('application/json');
  const data = isJson ? await response.json() : null;

  if (!response.ok) {
    const err = data?.error ?? {};
    throw new ApiError(response.status, err.code ?? 'SERVER_ERROR', err.message ?? response.statusText, err.details);
  }
  return data;
}

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------
export const auth = {
  me: () => request('GET', '/auth/me'),
  login: (email, password) => request('POST', '/auth/login', { body: { email, password } }),
  register: (name, email, password) => request('POST', '/auth/register', { body: { name, email, password } }),
  logout: () => request('POST', '/auth/logout'),
};

// ---------------------------------------------------------------------------
// Zones
// ---------------------------------------------------------------------------
export const zones = {
  /** filters: { type: ['free','paid'], accessible: true, maxPrice: 2 } */
  list: (filters = {}) => request('GET', '/zones', { query: filters }),
  get: (id) => request('GET', `/zones/${encodeURIComponent(id)}`),
  create: (zone) => request('POST', '/zones', { body: zone }),
  update: (id, zone) => request('PUT', `/zones/${encodeURIComponent(id)}`, { body: zone }),
  remove: (id) => request('DELETE', `/zones/${encodeURIComponent(id)}`),
};

// ---------------------------------------------------------------------------
// Status reports & "leaving now"
// ---------------------------------------------------------------------------
export const statusReports = {
  create: (zoneId, status) => request('POST', '/status-reports', { body: { zoneId, status } }),
  listForZone: (zoneId) => request('GET', `/status-reports/zone/${encodeURIComponent(zoneId)}`),
};

export const leaving = {
  create: (zoneId) => request('POST', '/leaving', { body: { zoneId } }),
  /** position: { lat, lng } or null for all notices */
  list: (position = null) => request('GET', '/leaving', { query: position ?? {} }),
};

// ---------------------------------------------------------------------------
// Problem reports
// ---------------------------------------------------------------------------
export const problemReports = {
  /** data: { zoneId, category, description, photo?: File } */
  create: ({ zoneId, category, description, photo }) => {
    const form = new FormData();
    form.append('zoneId', zoneId);
    form.append('category', category);
    form.append('description', description);
    if (photo) form.append('photo', photo);
    return request('POST', '/problem-reports', { formData: form });
  },
  mine: () => request('GET', '/problem-reports/mine'),
  /** Admin: list all, optionally filtered by status. */
  list: (status) => request('GET', '/problem-reports', { query: { status } }),
  /** Admin: change status to open / in_progress / resolved. */
  updateStatus: (id, status) => request('PATCH', `/problem-reports/${encodeURIComponent(id)}`, { body: { status } }),
};

// ---------------------------------------------------------------------------
// Users / profile
// ---------------------------------------------------------------------------
export const users = {
  profile: () => request('GET', '/users/me/profile'),
};

// ---------------------------------------------------------------------------
// Statistics
// ---------------------------------------------------------------------------
export const stats = {
  busiestHours: () => request('GET', '/stats/busiest-hours'),
  avgPrice: () => request('GET', '/stats/avg-price'),
  problemHotspots: () => request('GET', '/stats/problem-hotspots'),
  impact: () => request('GET', '/stats/impact'),
};

// ---------------------------------------------------------------------------
// Admin export
// ---------------------------------------------------------------------------
export const admin = {
  /**
   * Download the monthly CSV. Returns { blob, filename } so the page can
   * offer it as a file download.
   * type: 'problems' | 'zones', month: 'YYYY-MM'
   */
  exportCsv: async (type, month) => {
    const response = await request('GET', '/admin/export', { query: { type, month }, raw: true });
    const disposition = response.headers.get('content-disposition') ?? '';
    const filename = /filename="([^"]+)"/.exec(disposition)?.[1] ?? `imalmjesta-${type}-${month}.csv`;
    return { blob: await response.blob(), filename };
  },
};
