/**
 * rampSchedulesController.js - 2.1 ramp schedule: weekly times when a
 * zone's ramp is planned to be down. While an entry applies, the zone is
 * shown as "closed" automatically (see utils/zoneStatus.js).
 *
 * Routes (see routes/zones.js):
 *   POST   /api/zones/:id/ramp-schedule            admin: add an entry
 *   DELETE /api/zones/:id/ramp-schedule/:entryId   admin: remove an entry
 * The entries are also included in GET /api/zones/:id (public).
 *
 * Uses: server/db.js, server/utils/httpError.js, server/utils/liveEvents.js,
 *    server/utils/validate.js
 * Used by: server/controllers/zonesController.js, server/routes/zones.js
 */
import { query } from '../db.js'; // sends one SQL command to PostgreSQL (server/db.js). import { a } from file = take the part with the name a out of that file
import { validate, idParam } from '../utils/validate.js'; // validate checks the fields of a request, idParam an id in the address
import { HttpError, badRequest, notFound } from '../utils/httpError.js'; // HttpError = an error with any status and code, badRequest = 400, notFound = 404
import { broadcast } from '../utils/liveEvents.js'; // tells all open tabs to load the zones again

const MAX_ENTRIES_PER_ZONE = 50; // 7 days with several closures each fit easily; more is surely a mistake. const = a name whose value is set once

/**
 * Convert a database row to the API shape.
 * @param {object} row a ramp_schedules row (times already formatted as text)
 * @returns {{id: number, weekday: number, startsAt: string, endsAt: string, note: string|null}}
 */
function toEntry(row) { // a private helper: one database row becomes one object for the browser
  return { // the object that is sent as JSON. return = the result of the function
    id: row.id, // the number of the entry, needed for deleting it
    weekday: row.weekday, // a number, because the browser writes the name of the day in the chosen language
    startsAt: row.starts_at, // text in the form 'HH:MM'
    endsAt: row.ends_at, // '24:00' = until the end of the day
    note: row.note ?? null, // for example "football training"; null if there is none. ?? = take the value on the right if the left one is missing (null or undefined)
  }; // end of the object: } ends the object, the semicolon ends the command
} // end of toEntry: } ends the function toEntry

/**
 * All schedule entries of one zone, ordered by weekday and time.
 * @param {number} zoneId the zone
 * @returns {Promise<Array>} entries in API shape
 * Used by: server/controllers/zonesController.js
 */
export async function listScheduleForZone(zoneId) { // not a route: a helper for zonesController.getZone and for createEntry below. async = a function that may wait with await; it gives back a promise. export = other files may import it
  const { rows } = await query( // wait for the answer of the database. await = wait for the answer before going on. query(sql, values) sends the command to PostgreSQL (server/db.js)
    `SELECT id, weekday, to_char(starts_at, 'HH24:MI') AS starts_at, -- to_char writes a time as text; HH24 = hours 0 to 24, MI = minutes
            to_char(ends_at, 'HH24:MI') AS ends_at, note -- the same for the end, and the optional reason
     FROM ramp_schedules WHERE zone_id = $1 -- $1 = the zone
     ORDER BY weekday, starts_at`, // sorted like a timetable
    [zoneId], // the value for $1
  ); // end of query: ) ends query(, the semicolon ends the command
  return rows.map(toEntry); // toEntry is used for every row. .map() makes a new list by doing something with every element
} // end of listScheduleForZone: } ends the function listScheduleForZone

/**
 * Load a zone's ramp flag, or throw 404.
 * @param {number} zoneId the zone
 * @returns {Promise<{id: number, has_ramp: boolean}>} the zone row
 */
async function findZoneRampOr404(zoneId) { // a private helper, only for createEntry. It does not need the calculated status, so a small query is enough
  const { rows } = await query('SELECT id, has_ramp FROM zones WHERE id = $1', [zoneId]); // has_ramp is true or false. const { a, b } = x takes the parts a and b out of the object x
  if (!rows[0]) throw notFound('Zone not found.'); // no row: 404. throw = stop here and report an error. ! = not
  return rows[0]; // the caller checks has_ramp
} // end of findZoneRampOr404: } ends the function findZoneRampOr404

/**
 * POST /api/zones/:id/ramp-schedule { weekday, startsAt, endsAt, note? } (admin)
 * Used by: server/routes/zones.js
 */
export async function createEntry(req, res) { // called by POST /api/zones/5/ramp-schedule, from RampScheduleAdmin.jsx; the route lets only the admin through
  const zoneId = idParam(req.params.id); // the 5 from the address
  const data = validate(req.body, { // only these four fields are accepted. validate(input, rules) checks the input (server/utils/validate.js)
    weekday: { type: 'int', required: true, min: 1, max: 7 }, // a day of the week
    startsAt: { type: 'time', required: true }, // type "time" accepts 00:00 to 23:59
    endsAt: { type: 'time', required: true, allowMidnightEnd: true }, // allowMidnightEnd also accepts 24:00, otherwise a closure until midnight could not be entered
    note: { type: 'string', max: 120 }, // optional text of up to 120 characters
  }); // end of validate: } ends the object, ) ends validate(, the semicolon ends the command
  if (data.endsAt <= data.startsAt) { // text is compared letter by letter; because of the leading zeros "09:00" is correctly smaller than "10:00". <= = smaller or equal. if (condition) = do it only when the condition is true
    throw badRequest('The end time must be after the start time.', { endsAt: 'end_before_start' }); // 400; a closure over midnight has to be entered as two entries (until 24:00, and from 00:00 on the next day)
  } // end of the time check: } ends the "if" part

  const zone = await findZoneRampOr404(zoneId); // loads id and has_ramp, or stops with 404
  if (!zone.has_ramp) { // without a ramp nothing can be closed
    throw new HttpError(400, 'NO_RAMP', 'This zone has no ramp.'); // 400 with the code NO_RAMP, which the browser translates. new = make a new object of this kind
  } // end of the ramp check: } ends the "if" part

  const count = await query('SELECT COUNT(*)::INT AS n FROM ramp_schedules WHERE zone_id = $1', [zoneId]); // how many entries does this zone have?
  if (count.rows[0].n >= MAX_ENTRIES_PER_ZONE) { // 50 exist: no more. >= = bigger or equal
    throw new HttpError(400, 'TOO_MANY_ENTRIES', 'This zone already has the maximum number of schedule entries.'); // 400 with the code TOO_MANY_ENTRIES
  } // end of the count check: } ends the "if" part

  await query( // save it
    `INSERT INTO ramp_schedules (zone_id, weekday, starts_at, ends_at, note) -- the five columns
     VALUES ($1, $2, $3::TIME, $4::TIME, $5)`, // ::TIME turns the text '14:00' into a real time of the database
    [zoneId, data.weekday, data.startsAt, data.endsAt, data.note], // the values in the same order
  ); // end of query: ) ends query(, the semicolon ends the command
  broadcast('zones', { zoneId }); // if the closure applies at this moment, the zone turns "closed" on every open map immediately
  res.status(201).json({ schedule: await listScheduleForZone(zoneId) }); // 201, with the whole new list. .json() sends or reads an object as JSON text. .status(n) sets the number of the answer: 200 = fine, 201 = made, 204 = done, 4xx = your mistake, 5xx = our mistake
} // end of createEntry: } ends the function createEntry

/**
 * DELETE /api/zones/:id/ramp-schedule/:entryId (admin)
 * Used by: server/routes/zones.js
 */
export async function deleteEntry(req, res) { // called by DELETE /api/zones/5/ramp-schedule/8
  const zoneId = idParam(req.params.id); // the 5: which zone
  const entryId = idParam(req.params.entryId); // the 8: which entry
  const { rowCount } = await query( // rowCount = number of deleted rows
    'DELETE FROM ramp_schedules WHERE id = $1 AND zone_id = $2', // AND: an entry of another zone is never deleted
    [entryId, zoneId], // $1 = entry, $2 = zone
  ); // end of query: ) ends query(, the semicolon ends the command
  if (rowCount === 0) throw notFound('Schedule entry not found.'); // 0 rows: wrong number or wrong zone, 404. === = is exactly the same
  broadcast('zones', { zoneId }); // the zone may open again at this moment
  res.status(204).end(); // 204 = done, without content
} // end of deleteEntry: } ends the function deleteEntry
