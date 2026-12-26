/**
 * alertsController.js - 2.1 event alerts: short announcements from the
 * municipality/admin, e.g. "Match on Saturday - stadium parking closed".
 *
 * Routes (see routes/alerts.js):
 *   GET    /api/alerts       public: alerts that are active now or start within 7 days
 *   GET    /api/alerts/all   admin: every alert that has not ended, plus recently ended ones
 *   POST   /api/alerts       admin: create an alert
 *   DELETE /api/alerts/:id   admin: delete an alert
 */
import { query } from '../db.js'; // database helper
import { validate, idParam } from '../utils/validate.js'; // input validation
import { badRequest, notFound } from '../utils/httpError.js'; // error helpers
import { broadcast } from '../utils/liveEvents.js'; // tell open tabs that alerts changed

const UPCOMING_DAYS = 7; // alerts appear this many days before they start
const MAX_DURATION_DAYS = 90; // an alert may last at most this long

/**
 * Convert a database row to the API shape.
 * @param {object} row an alerts row joined with the zone name
 * @returns {object} the alert as the frontend expects it
 */
function toAlert(row) { // used by every function below
  return { // build the object
    id: row.id, // alert number
    message: row.message, // the announcement text
    zoneId: row.zone_id ?? null, // the zone it is about, or null
    zoneName: row.zone_name ?? null, // that zone's name, or null
    startsAt: row.starts_at, // when it starts
    endsAt: row.ends_at, // when it ends
    isActive: row.is_active, // true if it is happening right now
  }; // end of the object
} // end of toAlert

// The shared SELECT part: alert columns, the zone name and an "active now" flag.
const SELECT_ALERTS = ` -- shared SELECT
  SELECT a.id, a.message, a.zone_id, z.name AS zone_name, a.starts_at, a.ends_at, -- alert fields + zone name
         (a.starts_at <= now() AND a.ends_at > now()) AS is_active -- happening right now?
  FROM alerts a LEFT JOIN zones z ON z.id = a.zone_id`; // LEFT JOIN: alerts without a zone are kept

/** GET /api/alerts - public list for the banner on every page. */
export async function listCurrent(_req, res) { // public
  const { rows } = await query( // alerts that have not ended and start within 7 days
    `${SELECT_ALERTS} -- shared SELECT
     WHERE a.ends_at > now() -- not ended yet
       AND a.starts_at < now() + make_interval(days => $1) -- starts within 7 days (or already started)
     ORDER BY a.starts_at, a.id`, // soonest first
    [UPCOMING_DAYS], // $1
  ); // end of query
  res.json({ alerts: rows.map(toAlert) }); // send them
} // end of listCurrent

/** GET /api/alerts/all - admin list (also future ones and those ended in the last 7 days). */
export async function listAll(_req, res) { // admin only
  const { rows } = await query( // a wider time window than the public list
    `${SELECT_ALERTS} -- shared SELECT
     WHERE a.ends_at > now() - INTERVAL '7 days' -- not ended, or ended less than a week ago
     ORDER BY a.starts_at DESC, a.id DESC -- newest start first
     LIMIT 100`, // never more than 100 rows
  ); // end of query
  res.json({ alerts: rows.map(toAlert) }); // send them
} // end of listAll

/** POST /api/alerts { message, zoneId?, startsAt, endsAt } (admin) */
export async function createAlert(req, res) { // admin only
  const data = validate(req.body, { // check the input
    message: { type: 'string', required: true, min: 3, max: 300 }, // the text
    zoneId: { type: 'int', min: 1, max: 2147483647 }, // optional zone
    startsAt: { type: 'datetime', required: true }, // ISO date-time with time zone
    endsAt: { type: 'datetime', required: true }, // ISO date-time with time zone
  }); // end of validate
  if (data.endsAt <= data.startsAt) { // the end must come after the start
    throw badRequest('The end must be after the start.', { endsAt: 'end_before_start' }); // 400
  } // end of the order check
  if (data.endsAt <= new Date()) { // an alert that has already ended is pointless
    throw badRequest('The end is in the past.', { endsAt: 'in_the_past' }); // 400
  } // end of the past check
  if (data.endsAt - data.startsAt > MAX_DURATION_DAYS * 24 * 60 * 60 * 1000) { // longer than 90 days
    throw badRequest('An alert can last at most 90 days.', { endsAt: 'too_long_period' }); // 400
  } // end of the duration check
  if (data.zoneId !== null) { // a zone was chosen
    const zone = await query('SELECT 1 FROM zones WHERE id = $1', [data.zoneId]); // does it exist?
    if (zone.rowCount === 0) throw badRequest('Unknown zone.', { zoneId: 'invalid_choice' }); // 400 field error
  } // end of the zone check

  const { rows } = await query( // save the alert
    `INSERT INTO alerts (message, zone_id, starts_at, ends_at, created_by) -- columns
     VALUES ($1, $2, $3, $4, $5) RETURNING id`, // values; give back the new id
    [data.message, data.zoneId, data.startsAt, data.endsAt, req.user.id], // the admin is the author
  ); // end of query
  const created = await query(`${SELECT_ALERTS} -- shared SELECT
     WHERE a.id = $1`, [rows[0].id]); // read it back with the zone name
  broadcast('alerts', { alertId: rows[0].id }); // open tabs show it at once
  res.status(201).json({ alert: toAlert(created.rows[0]) }); // 201 + the new alert
} // end of createAlert

/** DELETE /api/alerts/:id (admin) */
export async function deleteAlert(req, res) { // admin only
  const id = idParam(req.params.id); // which alert
  const { rowCount } = await query('DELETE FROM alerts WHERE id = $1', [id]); // delete it
  if (rowCount === 0) throw notFound('Alert not found.'); // nothing deleted
  broadcast('alerts', { alertId: id }); // open tabs remove it at once
  res.status(204).end(); // 204 No Content
} // end of deleteAlert
