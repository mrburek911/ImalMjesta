/**
 * zonesController.js - zones: public list and details, typical occupancy
 * (2.1), arrival forecast (2.2), and admin create / update / delete.
 */
import { query } from '../db.js'; // database helper
import { validate, idParam } from '../utils/validate.js'; // input validation
import { badRequest, notFound } from '../utils/httpError.js'; // 400 and 404 errors
import { buildZoneQuery, toZone } from '../utils/zoneStatus.js'; // the status query and row conversion
import { trustLevel } from '../utils/trust.js'; // trust level of a reporter
import { buildTypicalDay, TYPICAL_WEEKS, TYPICAL_MIN_REPORTS } from '../utils/typical.js'; // 2.1: typical occupancy
import { listScheduleForZone } from './rampSchedulesController.js'; // 2.1: ramp schedule entries of a zone
import { broadcast } from '../utils/liveEvents.js'; // 2.1: tell open tabs that zones changed
import { listPointsForZone } from './payPointsController.js'; // 2.2: places to pay of a zone
import { usualStatus } from '../utils/typical.js'; // 2.2: the usual status of one hour
import { forecastStatus } from '../utils/forecast.js'; // 2.2: arrival forecast rules

export const ZONE_TYPES = ['free', 'paid', 'private', 'unknown']; // allowed zone types (2.5: + free or paid not known)
export const ZONE_ACCESS = ['public', 'customers', 'residents']; // 2.5: who may park there
export const PAYMENT_METHODS = ['cash', 'card', 'sms', 'ticket_machine', 'mobile_app']; // allowed payment methods

/**
 * GET /api/zones?type=free,paid&accessible=true&maxPrice=2&area=Pejton - all
 * zones with their status. 2.4: + the area filter, and `areas`: every area
 * that has a zone (not filtered), for the area select on the map page.
 */
export async function listZones(req, res) { // public
  const filters = validate(req.query, { // check the query string
    type: { type: 'enumList', values: ZONE_TYPES }, // e.g. "free,paid"
    accessible: { type: 'bool', default: false }, // "true" = only accessible zones
    maxPrice: { type: 'number', min: 0, max: 1000 }, // highest price per hour
    area: { type: 'string', max: 80 }, // 2.4: one part of Ilidža
  }); // end of validate
  const { text, params } = buildZoneQuery({ // build the SQL
    types: filters.type, // zone types (or null = all)
    accessible: filters.accessible, // accessible only?
    maxPrice: filters.maxPrice, // price limit (or null)
    area: filters.area, // 2.4: area (or null = all)
  }); // end of buildZoneQuery
  const [zones, areas] = await Promise.all([ // 2.4: two independent queries
    query(text, params), // the zones
    query('SELECT DISTINCT area FROM zones WHERE area IS NOT NULL ORDER BY area'), // 2.4: all area names
  ]); // end of Promise.all
  res.json({ zones: zones.rows.map(toZone), areas: areas.rows.map((r) => r.area) }); // send both as JSON
} // end of listZones

/**
 * Load one zone with its derived status, or throw 404.
 * @param {number} id zone id
 * @returns {Promise<object>} the zone in API shape
 */
export async function findZoneOr404(id) { // shared by several controllers
  const { text, params } = buildZoneQuery({ id }); // SQL for one zone
  const { rows } = await query(text, params); // run it
  if (!rows[0]) throw notFound('Zone not found.'); // no such zone
  return toZone(rows[0]); // convert and return
} // end of findZoneOr404

/**
 * GET /api/zones/:id - zone plus its active reports, open problem count and
 * (2.1) ramp schedule. Reporter names are not shown, only their trust level.
 */
export async function getZone(req, res) { // public
  const id = idParam(req.params.id); // the zone id from the address
  const zone = await findZoneOr404(id); // the zone itself (404 if missing)

  const [reports, problems, schedule, payPoints] = await Promise.all([ // four independent queries at the same time
    query( // 1: active reports with the reporter's trust points
      `SELECT sr.id, sr.status, sr.created_at, sr.expires_at, u.trust_points -- report fields + trust
       FROM status_reports sr JOIN users u ON u.id = sr.user_id -- join the reporter
       WHERE sr.zone_id = $1 AND sr.expires_at > now() -- this zone, still active
       ORDER BY sr.created_at DESC`, // newest first
      [id], // $1 = zone id
    ), // end of query 1
    query( // 2: number of problems that are not resolved
      `SELECT COUNT(*)::INT AS open_problems -- count as a whole number
       FROM problem_reports WHERE zone_id = $1 AND status <> 'resolved'`, // this zone, not resolved
      [id], // $1 = zone id
    ), // end of query 2
    listScheduleForZone(id), // 3: ramp schedule entries (2.1)
    listPointsForZone(id), // 4: places to pay (2.2)
  ]); // end of Promise.all

  res.json({ // send everything
    zone: { // the zone object
      ...zone, // all normal zone fields
      openProblems: problems.rows[0].open_problems, // number of open problems
      rampSchedule: schedule, // 2.1: weekly ramp closures
      payPoints, // 2.2: places to pay
      reports: reports.rows.map((r) => ({ // active reports without names
        id: r.id, // report number
        status: r.status, // what was reported
        createdAt: r.created_at, // when
        expiresAt: r.expires_at, // when it stops counting
        reporterTrustLevel: trustLevel(r.trust_points).key, // only the level, never the name
      })), // end of map
    }, // end of zone
  }); // end of res.json
} // end of getZone

/**
 * 2.1: GET /api/zones/:id/typical?day=1..7 - what the zone is usually like
 * at every hour of one weekday, based on the last 8 weeks of reports.
 * Without "day" the current weekday (Sarajevo time) is used.
 */
export async function typicalOccupancy(req, res) { // public
  const id = idParam(req.params.id); // the zone id
  const q = validate(req.query, { day: { type: 'int', min: 1, max: 7 } }); // optional weekday (1 = Monday)
  const zone = await findZoneOr404(id); // 404 if the zone does not exist

  const now = await query( // the current weekday and hour in Sarajevo
    `SELECT EXTRACT(ISODOW FROM now() AT TIME ZONE 'Europe/Sarajevo')::INT AS day, -- 1 ... 7
            EXTRACT(HOUR   FROM now() AT TIME ZONE 'Europe/Sarajevo')::INT AS hour`, // 0 ... 23
  ); // end of query
  const day = q.day ?? now.rows[0].day; // the requested day, or today

  const { rows } = await query( // count past reports per hour and status
    `SELECT EXTRACT(HOUR FROM sr.created_at AT TIME ZONE 'Europe/Sarajevo')::INT AS hour, -- local hour of the report
            COUNT(*) FILTER (WHERE sr.status = 'free')::INT    AS free, -- number of "free" reports
            COUNT(*) FILTER (WHERE sr.status = 'crowded')::INT AS crowded, -- number of "crowded" reports
            COUNT(*) FILTER (WHERE sr.status = 'full')::INT    AS full, -- number of "full" reports
            COUNT(*) FILTER (WHERE sr.status = 'closed')::INT  AS closed -- number of "closed" reports
     FROM status_reports sr -- all reports
     WHERE sr.zone_id = $1 -- of this zone
       AND sr.created_at > now() - make_interval(weeks => $2) -- in the last 8 weeks
       AND EXTRACT(ISODOW FROM sr.created_at AT TIME ZONE 'Europe/Sarajevo') = $3 -- on the chosen weekday
     GROUP BY 1`, // one row per hour ("1" = the first selected column)
    [id, TYPICAL_WEEKS, day], // $1, $2, $3
  ); // end of query

  res.json({ // send the result
    zoneId: zone.id, // which zone
    day, // which weekday was analysed
    today: now.rows[0].day, // today's weekday (so the page can mark it)
    currentHour: now.rows[0].hour, // the current hour in Sarajevo
    weeks: TYPICAL_WEEKS, // how far back we looked
    minReports: TYPICAL_MIN_REPORTS, // the minimum reports for a result
    hours: buildTypicalDay(rows), // 24 entries with counts and the usual status
  }); // end of res.json
} // end of typicalOccupancy

/**
 * 2.2: GET /api/zones/:id/forecast?minutes=20 - what the zone will probably
 * be like when the driver arrives (see utils/forecast.js for the rules).
 */
export async function forecast(req, res) { // public
  const id = idParam(req.params.id); // the zone id
  const q = validate(req.query, { minutes: { type: 'int', min: 5, max: 120, default: 20 } }); // how far ahead (5-120 minutes)
  const zone = await findZoneOr404(id); // the zone now (404 if missing)

  const arrival = await query( // weekday, hour and clock time of the arrival in Sarajevo
    `SELECT EXTRACT(ISODOW FROM a)::INT AS day, -- 1 ... 7
            EXTRACT(HOUR FROM a)::INT   AS hour, -- 0 ... 23
            to_char(a, 'HH24:MI:SS')    AS clock -- e.g. '14:20:00'
     FROM (SELECT (now() + make_interval(mins => $1)) AT TIME ZONE 'Europe/Sarajevo' AS a) arrival_time`, // now + N minutes, local time
    [q.minutes], // $1
  ); // end of query
  const { day, hour, clock } = arrival.rows[0]; // the arrival moment

  const [counts, schedule] = await Promise.all([ // two independent queries
    query( // past reports in the same weekday and hour
      `SELECT COUNT(*) FILTER (WHERE status = 'free')::INT    AS free, -- "free" reports
              COUNT(*) FILTER (WHERE status = 'crowded')::INT AS crowded, -- "crowded" reports
              COUNT(*) FILTER (WHERE status = 'full')::INT    AS full, -- "full" reports
              COUNT(*) FILTER (WHERE status = 'closed')::INT  AS closed -- "closed" reports
       FROM status_reports -- all reports
       WHERE zone_id = $1 -- of this zone
         AND created_at > now() - make_interval(weeks => $2) -- in the last 8 weeks
         AND EXTRACT(ISODOW FROM created_at AT TIME ZONE 'Europe/Sarajevo') = $3 -- same weekday
         AND EXTRACT(HOUR FROM created_at AT TIME ZONE 'Europe/Sarajevo') = $4`, // same hour
      [id, TYPICAL_WEEKS, day, hour], // $1 ... $4
    ), // end of query 1
    query( // a ramp schedule entry that applies at the arrival time
      `SELECT to_char(ends_at, 'HH24:MI') AS until -- e.g. '18:00'
       FROM ramp_schedules -- all entries
       WHERE zone_id = $1 AND weekday = $2 -- this zone, the arrival weekday
         AND $3::TIME >= starts_at AND $3::TIME < ends_at -- the arrival time is inside the period
       ORDER BY ends_at DESC LIMIT 1`, // the one that ends last
      [id, day, clock], // $1 ... $3
    ), // end of query 2
  ]); // end of Promise.all

  const c = counts.rows[0]; // the four counts
  const typical = usualStatus(c); // the usual status (null with fewer than 3 reports)
  const scheduledClosed = zone.hasRamp && schedule.rowCount > 0; // closed by schedule at arrival?
  const current = zone.scheduledClosure ? null : zone.status; // a closure that applies NOW says nothing about later (rule 1 covers the arrival)
  const result = forecastStatus({ minutes: q.minutes, current, typical, scheduledClosed }); // apply the rules

  res.json({ // send the result
    zoneId: zone.id, // which zone
    minutes: q.minutes, // how far ahead
    arrivalDay: day, // weekday of the arrival (1 = Monday)
    arrivalHour: hour, // hour of the arrival
    current: zone.status, // the status now
    typical, // the usual status at that hour (or null)
    typicalReports: c.free + c.crowded + c.full + c.closed, // how many past reports that is based on
    weeks: TYPICAL_WEEKS, // how far back we looked
    scheduledUntil: scheduledClosed ? schedule.rows[0].until : null, // end of the planned closure (or null)
    status: result.status, // the forecast (or null)
    basis: result.basis, // why: schedule / current / typical / none
  }); // end of res.json
} // end of forecast

/**
 * Shared validation for create and update (PUT replaces the whole zone).
 * @param {object} body the request body
 * @returns {object} clean zone data
 */
function validateZoneInput(body) { // used by createZone and updateZone
  const data = validate(body, { // check every field
    name: { type: 'string', required: true, min: 2, max: 120 }, // zone name
    area: { type: 'string', min: 2, max: 80 }, // 2.4: part of Ilidža (optional)
    lat: { type: 'number', required: true, min: -90, max: 90 }, // latitude
    lng: { type: 'number', required: true, min: -180, max: 180 }, // longitude
    type: { type: 'enum', required: true, values: ZONE_TYPES }, // zone type
    access: { type: 'enum', values: ZONE_ACCESS, default: 'public' }, // 2.5: who may park there
    pricePerHour: { type: 'number', min: 0, max: 1000 }, // price (2.4: null if empty = not known)
    timeLimitMinutes: { type: 'int', min: 1, max: 10080 }, // up to one week; empty = no limit
    paymentMethods: { type: 'enumList', values: PAYMENT_METHODS, default: [] }, // list of methods
    isAccessible: { type: 'bool', default: false }, // has accessible spots?
    accessibleSpots: { type: 'int', min: 1, max: 500 }, // 2.1: number of accessible spots (optional)
    hasRamp: { type: 'bool', default: false }, // has a ramp?
    paymentNote: { type: 'string', max: 300 }, // 2.2: how to pay (optional)
  }); // end of validate
  if (data.type === 'free' && data.pricePerHour > 0) { // mirrors the database rule with a clear field error
    throw badRequest('A free zone cannot have a price.', { pricePerHour: 'free_zone_has_price' }); // 400
  } // end of the price rule
  if (data.type === 'unknown' && data.pricePerHour !== null) { // 2.5: whoever knows the price also knows the type
    throw badRequest('A zone with a price cannot have the type "unknown".', { pricePerHour: 'unknown_zone_has_price' }); // 400
  } // end of the second price rule
  if (data.type === 'free') data.pricePerHour = 0; // 2.4: a free zone always costs 0, also when no price was sent
  if (!data.isAccessible) data.accessibleSpots = null; // 2.1: no accessible spots -> no number (mirrors the database rule)
  return data; // the clean data
} // end of validateZoneInput

/**
 * The values for the INSERT/UPDATE placeholders, in a fixed order.
 * @param {object} d clean zone data
 * @returns {Array} values $1 ... $13
 */
function zoneParams(d) { // keeps the two SQL statements in sync
  return [d.name, d.lat, d.lng, d.type, d.pricePerHour, d.timeLimitMinutes, d.paymentMethods, d.isAccessible, d.accessibleSpots, d.hasRamp, d.paymentNote, d.area, d.access]; // 13 values (2.2: + payment note, 2.4: + area, 2.5: + access)
} // end of zoneParams

/** POST /api/zones (admin) - create a zone. */
export async function createZone(req, res) { // admin only (see routes/zones.js)
  const data = validateZoneInput(req.body); // check the input
  const { rows } = await query( // insert the new zone
    `INSERT INTO zones (name, lat, lng, type, price_per_hour, time_limit_minutes, payment_methods, is_accessible, accessible_spots, has_ramp, payment_note, area, access) -- columns
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13) RETURNING id`, // values; give back the new id
    zoneParams(data), // the 13 values
  ); // end of query
  broadcast('zones', { zoneId: rows[0].id }); // 2.1: open maps show the new zone at once
  res.status(201).json({ zone: await findZoneOr404(rows[0].id) }); // 201 Created + the full zone
} // end of createZone

/** PUT /api/zones/:id (admin) - replace a zone's data. */
export async function updateZone(req, res) { // admin only
  const id = idParam(req.params.id); // which zone
  const data = validateZoneInput(req.body); // check the input
  const { rowCount } = await query( // update the row
    `UPDATE zones SET name = $1, lat = $2, lng = $3, type = $4, price_per_hour = $5, -- first five columns
            time_limit_minutes = $6, payment_methods = $7, is_accessible = $8, accessible_spots = $9, has_ramp = $10, -- more columns
            payment_note = $11, area = $12, access = $13 -- 2.2: the payment note, 2.4: the area, 2.5: who may park
     WHERE id = $14`, // only this zone
    [...zoneParams(data), id], // 13 values + the id
  ); // end of query
  if (rowCount === 0) throw notFound('Zone not found.'); // nothing was updated: no such zone
  broadcast('zones', { zoneId: id }); // 2.1: open maps update at once
  res.json({ zone: await findZoneOr404(id) }); // the updated zone
} // end of updateZone

/** DELETE /api/zones/:id (admin) - its reports are removed by ON DELETE CASCADE. */
export async function deleteZone(req, res) { // admin only
  const id = idParam(req.params.id); // which zone
  const { rowCount } = await query('DELETE FROM zones WHERE id = $1', [id]); // delete it
  if (rowCount === 0) throw notFound('Zone not found.'); // nothing deleted: no such zone
  broadcast('zones', { zoneId: id }); // 2.1: open maps remove it at once
  broadcast('alerts', { zoneId: id }); // alerts about this zone were deleted too (cascade)
  res.status(204).end(); // 204 No Content
} // end of deleteZone
