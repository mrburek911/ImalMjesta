/**
 * alertsController.js - 2.1 event alerts: short announcements from the
 * municipality/admin, e.g. "Match on Saturday - stadium parking closed".
 *
 * Routes (see routes/alerts.js):
 *   GET    /api/alerts       public: alerts that are active now or start within 7 days
 *   GET    /api/alerts/all   admin: every alert that has not ended, plus recently ended ones
 *   POST   /api/alerts       admin: create an alert
 *   DELETE /api/alerts/:id   admin: delete an alert
 *
 * Uses: server/db.js, server/utils/httpError.js, server/utils/liveEvents.js,
 *    server/utils/validate.js
 * Used by: server/routes/alerts.js
 */
import { query } from '../db.js'; // sends one SQL command to PostgreSQL (server/db.js). import { a } from file = take the part with the name a out of that file
import { validate, idParam } from '../utils/validate.js'; // validate checks the fields of a request, idParam an id in the address
import { badRequest, notFound } from '../utils/httpError.js'; // badRequest = error 400, notFound = error 404
import { broadcast } from '../utils/liveEvents.js'; // tells all open tabs to load the announcements again

const UPCOMING_DAYS = 7; // so people hear about a football match early enough, but not months before. const = a name whose value is set once
const MAX_DURATION_DAYS = 90; // protects against a typing mistake in the year, which would leave a banner standing for ages

/**
 * Convert a database row to the API shape.
 * @param {object} row an alerts row joined with the zone name
 * @returns {object} the alert as the frontend expects it
 */
function toAlert(row) { // a private helper: database names (zone_id) become JavaScript names (zoneId)
  return { // the object that is sent as JSON. return = the result of the function
    id: row.id, // the number of the announcement, needed for deleting it
    message: row.message, // shown by React as plain text, never as HTML
    zoneId: row.zone_id ?? null, // ?? null = "if there is none, use null"; an announcement can also be about the whole town
    zoneName: row.zone_name ?? null, // comes from the LEFT JOIN below
    startsAt: row.starts_at, // beginning
    endsAt: row.ends_at, // end
    isActive: row.is_active, // calculated by the database, so a wrong clock on a phone does not matter
  }; // end of the object: } ends the object, the semicolon ends the command
} // end of toAlert: } ends the function toAlert

// The shared SELECT part: alert columns, the zone name and an "active now" flag.
const SELECT_ALERTS = ` -- one piece of SQL, stored as text, used by the three functions below, so all three answer in the same form
  SELECT a.id, a.message, a.zone_id, z.name AS zone_name, a.starts_at, a.ends_at, -- a = short name for alerts, z = short name for zones
         (a.starts_at <= now() AND a.ends_at > now()) AS is_active -- the brackets give true or false: it has started AND it has not ended
  FROM alerts a LEFT JOIN zones z ON z.id = a.zone_id`; // a normal JOIN would throw away alerts without a zone; LEFT JOIN keeps them, with an empty zone name

/**
 * GET /api/alerts - public list for the banner on every page.
 * Used by: server/routes/alerts.js
 */
export async function listCurrent(_req, res) { // called by GET /api/alerts, for AlertBanner.jsx. The "_" in _req says: this parameter has to be here, but we do not use it. async = a function that may wait with await; it gives back a promise. export = other files may import it
  const { rows } = await query( // the text of the query is put together from the shared part and the conditions. await = wait for the answer before going on. const { a, b } = x takes the parts a and b out of the object x
    `${SELECT_ALERTS} -- the shared SELECT part from above is inserted here. That is safe, because it is our own fixed text, not something typed by a user
     WHERE a.ends_at > now() -- the end lies in the future
       AND a.starts_at < now() + make_interval(days => $1) -- the start lies less than 7 days ahead; announcements that already started fit as well
     ORDER BY a.starts_at, a.id`, // the earliest start first; the id decides when two start at the same time
    [UPCOMING_DAYS], // $1 = 7
  ); // end of query: ) ends query(, the semicolon ends the command
  res.json({ alerts: rows.map(toAlert) }); // map(toAlert) hands every row to toAlert. .json() sends or reads an object as JSON text. .map() makes a new list by doing something with every element
} // end of listCurrent: } ends the function listCurrent

/**
 * GET /api/alerts/all - admin list (also future ones and those ended in the last 7 days).
 * Used by: server/routes/alerts.js
 */
export async function listAll(_req, res) { // called by GET /api/alerts/all, for AlertsAdmin.jsx on the admin page; the route checks the role
  const { rows } = await query( // the admin also needs to see planned announcements and those that just ended
    `${SELECT_ALERTS} -- the same shared part again
     WHERE a.ends_at > now() - INTERVAL '7 days' -- now minus 7 days: what ended earlier is no longer listed
     ORDER BY a.starts_at DESC, a.id DESC -- the latest start first
     LIMIT 100`, // a safety limit, so the answer cannot grow endlessly
  ); // end of query: ) ends query(, the semicolon ends the command
  res.json({ alerts: rows.map(toAlert) }); // the same form as the public list
} // end of listAll: } ends the function listAll

/**
 * POST /api/alerts { message, zoneId?, startsAt, endsAt } (admin)
 * Used by: server/routes/alerts.js
 */
export async function createAlert(req, res) { // called by POST /api/alerts, from the form in AlertsAdmin.jsx
  const data = validate(req.body, { // only these four fields are accepted. validate(input, rules) checks the input (server/utils/validate.js)
    message: { type: 'string', required: true, min: 3, max: 300 }, // 3 to 300 characters: it must fit into a banner
    zoneId: { type: 'int', min: 1, max: 2147483647 }, // not "required": empty means the whole town
    startsAt: { type: 'datetime', required: true }, // becomes a JavaScript Date object
    endsAt: { type: 'datetime', required: true }, // becomes a JavaScript Date object as well
  }); // end of validate: } ends the object, ) ends validate(, the semicolon ends the command
  if (data.endsAt <= data.startsAt) { // Dates can be compared like numbers; <= also forbids "the same moment". if (condition) = do it only when the condition is true
    throw badRequest('The end must be after the start.', { endsAt: 'end_before_start' }); // 400 with a reason for exactly this field; the form shows it under the field. throw = stop here and report an error
  } // end of the order check: } ends the "if" part
  if (data.endsAt <= new Date()) { // new Date() without anything in the brackets = now
    throw badRequest('The end is in the past.', { endsAt: 'in_the_past' }); // 400 with another reason
  } // end of the past check: } ends the "if" part
  if (data.endsAt - data.startsAt > MAX_DURATION_DAYS * 24 * 60 * 60 * 1000) { // subtracting two Dates gives milliseconds. 90 days x 24 hours x 60 minutes x 60 seconds x 1000 = 90 days in milliseconds
    throw badRequest('An alert can last at most 90 days.', { endsAt: 'too_long_period' }); // 400 with a third reason
  } // end of the duration check: } ends the "if" part
  if (data.zoneId !== null) { // only check the zone if one was chosen. !== = is not the same
    const zone = await query('SELECT 1 FROM zones WHERE id = $1', [data.zoneId]); // SELECT 1: only whether it exists
    if (zone.rowCount === 0) throw badRequest('Unknown zone.', { zoneId: 'invalid_choice' }); // === 0 means "exactly zero": no such zone
  } // end of the zone check: } ends the "if" part

  const { rows } = await query( // save it
    `INSERT INTO alerts (message, zone_id, starts_at, ends_at, created_by) -- created_by remembers which admin wrote it
     VALUES ($1, $2, $3, $4, $5) RETURNING id`, // five placeholders; only the new number comes back
    [data.message, data.zoneId, data.startsAt, data.endsAt, req.user.id], // the values in the same order; the author comes from the login, not from the form
  ); // end of query: ) ends query(, the semicolon ends the command
  const created = await query(`${SELECT_ALERTS} -- the INSERT knows nothing about the zone's name, so the new alert is read again with the shared SELECT
     WHERE a.id = $1`, [rows[0].id]); // $1 = the number the INSERT gave back
  broadcast('alerts', { alertId: rows[0].id }); // the banner appears in every open tab without reloading
  res.status(201).json({ alert: toAlert(created.rows[0]) }); // 201 = "Created". .status(n) sets the number of the answer: 200 = fine, 201 = made, 204 = done, 4xx = your mistake, 5xx = our mistake
} // end of createAlert: } ends the function createAlert

/**
 * DELETE /api/alerts/:id (admin)
 * Used by: server/routes/alerts.js
 */
export async function deleteAlert(req, res) { // called by DELETE /api/alerts/3
  const id = idParam(req.params.id); // the 3 from the address, checked
  const { rowCount } = await query('DELETE FROM alerts WHERE id = $1', [id]); // rowCount says how many rows were removed: 1 or 0
  if (rowCount === 0) throw notFound('Alert not found.'); // nothing was removed, so it did not exist: 404
  broadcast('alerts', { alertId: id }); // the banner disappears in every open tab
  res.status(204).end(); // 204 = done, without content
} // end of deleteAlert: } ends the function deleteAlert
