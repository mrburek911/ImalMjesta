/**
 * payPointsController.js - 2.2 places to pay (ticket machines, kiosks...).
 * The admin places them on the map; everyone can see them.
 *
 * Routes:
 *   GET    /api/pay-points                       public: all points (for the map)
 *   POST   /api/zones/:id/pay-points             admin: add a point to a zone
 *   DELETE /api/zones/:id/pay-points/:pointId    admin: remove a point
 * The points of one zone are also included in GET /api/zones/:id.
 */
import { query } from '../db.js'; // database helper
import { validate, idParam } from '../utils/validate.js'; // input validation
import { HttpError, badRequest, notFound } from '../utils/httpError.js'; // error helpers
import { broadcast } from '../utils/liveEvents.js'; // tell open tabs that zones changed
import { distanceMeters } from '../utils/geo.js'; // straight-line distance

const MAX_POINTS_PER_ZONE = 20; // protects against accidental mass entries
const MAX_DISTANCE_M = 2000; // a place to pay must be near its zone

/**
 * Convert a database row to the API shape.
 * @param {object} row a pay_points row (zone_name is optional)
 * @returns {{id: number, zoneId: number, zoneName?: string, lat: number, lng: number, note: string|null}}
 */
function toPoint(row) { // used by every function below
  return { // build the object
    id: row.id, // point number
    zoneId: row.zone_id, // which zone
    ...(row.zone_name !== undefined && { zoneName: row.zone_name }), // the zone name (only in the full list)
    lat: Number(row.lat), // a number (db.js already parses NUMERIC; Number() is a cheap safety net)
    lng: Number(row.lng), // the same for the longitude
    note: row.note ?? null, // optional description
  }; // end of the object
} // end of toPoint

/**
 * The places to pay of one zone.
 * @param {number} zoneId the zone
 * @returns {Promise<Array>} points in API shape
 */
export async function listPointsForZone(zoneId) { // also used by zonesController.getZone
  const { rows } = await query( // read the points
    'SELECT id, zone_id, lat, lng, note FROM pay_points WHERE zone_id = $1 ORDER BY id', // oldest first
    [zoneId], // $1
  ); // end of query
  return rows.map(toPoint); // convert them
} // end of listPointsForZone

/** GET /api/pay-points - every place to pay, with its zone name (public). */
export async function listAll(_req, res) { // used by the map
  const { rows } = await query( // all points with the zone name
    `SELECT p.id, p.zone_id, p.lat, p.lng, p.note, z.name AS zone_name -- point + zone name
     FROM pay_points p JOIN zones z ON z.id = p.zone_id -- join the zone
     ORDER BY z.name, p.id`, // grouped by zone
  ); // end of query
  res.json({ payPoints: rows.map(toPoint) }); // send them
} // end of listAll

/** POST /api/zones/:id/pay-points { lat, lng, note? } (admin) */
export async function createPoint(req, res) { // admin only
  const zoneId = idParam(req.params.id); // the zone from the address
  const data = validate(req.body, { // check the input
    lat: { type: 'number', required: true, min: -90, max: 90 }, // latitude
    lng: { type: 'number', required: true, min: -180, max: 180 }, // longitude
    note: { type: 'string', max: 120 }, // optional description
  }); // end of validate
  const zone = await query('SELECT id, lat, lng FROM zones WHERE id = $1', [zoneId]); // the zone's position
  if (zone.rowCount === 0) throw notFound('Zone not found.'); // no such zone
  const zonePos = { lat: Number(zone.rows[0].lat), lng: Number(zone.rows[0].lng) }; // as numbers
  if (distanceMeters(zonePos, data) > MAX_DISTANCE_M) { // too far away: probably a wrong click
    throw badRequest('The place to pay must be within 2 km of the zone.', { lat: 'too_far' }); // 400 with a field reason
  } // end of the distance check
  const count = await query('SELECT COUNT(*)::INT AS n FROM pay_points WHERE zone_id = $1', [zoneId]); // existing points
  if (count.rows[0].n >= MAX_POINTS_PER_ZONE) { // too many already
    throw new HttpError(400, 'TOO_MANY_ENTRIES', 'This zone already has the maximum number of places to pay.'); // 400
  } // end of the count check
  await query( // save the point
    'INSERT INTO pay_points (zone_id, lat, lng, note) VALUES ($1, $2, $3, $4)', // columns and values
    [zoneId, data.lat, data.lng, data.note], // the values
  ); // end of query
  broadcast('zones', { zoneId }); // open pages reload (the map shows the new point)
  res.status(201).json({ payPoints: await listPointsForZone(zoneId) }); // 201 + the zone's updated list
} // end of createPoint

/** DELETE /api/zones/:id/pay-points/:pointId (admin) */
export async function deletePoint(req, res) { // admin only
  const zoneId = idParam(req.params.id); // the zone
  const pointId = idParam(req.params.pointId); // the point
  const { rowCount } = await query( // delete only if the point belongs to this zone
    'DELETE FROM pay_points WHERE id = $1 AND zone_id = $2', // both must match
    [pointId, zoneId], // $1, $2
  ); // end of query
  if (rowCount === 0) throw notFound('Place to pay not found.'); // nothing deleted
  broadcast('zones', { zoneId }); // open pages reload
  res.status(204).end(); // 204 No Content
} // end of deletePoint
