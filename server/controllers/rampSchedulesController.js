/**
 * rampSchedulesController.js - 2.1 ramp schedule: weekly times when a
 * zone's ramp is planned to be down. While an entry applies, the zone is
 * shown as "closed" automatically (see utils/zoneStatus.js).
 *
 * Routes (see routes/zones.js):
 *   POST   /api/zones/:id/ramp-schedule            admin: add an entry
 *   DELETE /api/zones/:id/ramp-schedule/:entryId   admin: remove an entry
 * The entries are also included in GET /api/zones/:id (public).
 */
import { query } from '../db.js'; // database helper
import { validate, idParam } from '../utils/validate.js'; // input validation
import { HttpError, badRequest, notFound } from '../utils/httpError.js'; // error helpers
import { broadcast } from '../utils/liveEvents.js'; // tell open tabs that zones changed

const MAX_ENTRIES_PER_ZONE = 50; // protects against accidental mass entries

/**
 * Convert a database row to the API shape.
 * @param {object} row a ramp_schedules row (times already formatted as text)
 * @returns {{id: number, weekday: number, startsAt: string, endsAt: string, note: string|null}}
 */
function toEntry(row) { // used by every function below
  return { // build the object
    id: row.id, // entry number
    weekday: row.weekday, // 1 = Monday ... 7 = Sunday
    startsAt: row.starts_at, // e.g. '14:00'
    endsAt: row.ends_at, // e.g. '18:00' (or '24:00')
    note: row.note ?? null, // optional reason
  }; // end of the object
} // end of toEntry

/**
 * All schedule entries of one zone, ordered by weekday and time.
 * @param {number} zoneId the zone
 * @returns {Promise<Array>} entries in API shape
 */
export async function listScheduleForZone(zoneId) { // also used by zonesController.getZone
  const { rows } = await query( // read the entries
    `SELECT id, weekday, to_char(starts_at, 'HH24:MI') AS starts_at, -- time as 'HH:MM' text
            to_char(ends_at, 'HH24:MI') AS ends_at, note -- end time as text, plus the note
     FROM ramp_schedules WHERE zone_id = $1 -- only this zone
     ORDER BY weekday, starts_at`, // Monday first, earliest first
    [zoneId], // $1
  ); // end of query
  return rows.map(toEntry); // convert every row
} // end of listScheduleForZone

/**
 * Load a zone's ramp flag, or throw 404.
 * @param {number} zoneId the zone
 * @returns {Promise<{id: number, has_ramp: boolean}>} the zone row
 */
async function findZoneRampOr404(zoneId) { // small lookup used by both admin actions
  const { rows } = await query('SELECT id, has_ramp FROM zones WHERE id = $1', [zoneId]); // only the needed columns
  if (!rows[0]) throw notFound('Zone not found.'); // no such zone
  return rows[0]; // the zone row
} // end of findZoneRampOr404

/** POST /api/zones/:id/ramp-schedule { weekday, startsAt, endsAt, note? } (admin) */
export async function createEntry(req, res) { // add one weekly closure period
  const zoneId = idParam(req.params.id); // the zone from the address
  const data = validate(req.body, { // check the input
    weekday: { type: 'int', required: true, min: 1, max: 7 }, // 1 = Monday ... 7 = Sunday
    startsAt: { type: 'time', required: true }, // 'HH:MM'
    endsAt: { type: 'time', required: true, allowMidnightEnd: true }, // 'HH:MM' or '24:00'
    note: { type: 'string', max: 120 }, // optional reason
  }); // end of validate
  if (data.endsAt <= data.startsAt) { // 'HH:MM' texts compare correctly as text
    throw badRequest('The end time must be after the start time.', { endsAt: 'end_before_start' }); // 400 with a field reason
  } // end of the time check

  const zone = await findZoneRampOr404(zoneId); // 404 if the zone does not exist
  if (!zone.has_ramp) { // a schedule only makes sense for zones with a ramp
    throw new HttpError(400, 'NO_RAMP', 'This zone has no ramp.'); // 400 with its own code
  } // end of the ramp check

  const count = await query('SELECT COUNT(*)::INT AS n FROM ramp_schedules WHERE zone_id = $1', [zoneId]); // existing entries
  if (count.rows[0].n >= MAX_ENTRIES_PER_ZONE) { // too many already
    throw new HttpError(400, 'TOO_MANY_ENTRIES', 'This zone already has the maximum number of schedule entries.'); // 400
  } // end of the count check

  await query( // save the entry
    `INSERT INTO ramp_schedules (zone_id, weekday, starts_at, ends_at, note) -- columns
     VALUES ($1, $2, $3::TIME, $4::TIME, $5)`, // the text times are converted to TIME
    [zoneId, data.weekday, data.startsAt, data.endsAt, data.note], // the values
  ); // end of query
  broadcast('zones', { zoneId }); // the zone's status may change right now
  res.status(201).json({ schedule: await listScheduleForZone(zoneId) }); // 201 + the updated list
} // end of createEntry

/** DELETE /api/zones/:id/ramp-schedule/:entryId (admin) */
export async function deleteEntry(req, res) { // remove one entry
  const zoneId = idParam(req.params.id); // the zone
  const entryId = idParam(req.params.entryId); // the entry
  const { rowCount } = await query( // delete only if the entry belongs to this zone
    'DELETE FROM ramp_schedules WHERE id = $1 AND zone_id = $2', // both must match
    [entryId, zoneId], // $1, $2
  ); // end of query
  if (rowCount === 0) throw notFound('Schedule entry not found.'); // nothing deleted
  broadcast('zones', { zoneId }); // the zone's status may change right now
  res.status(204).end(); // 204 No Content
} // end of deleteEntry
