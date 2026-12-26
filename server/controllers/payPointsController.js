/**
 * payPointsController.js - 2.2 places to pay (ticket machines, kiosks...).
 * The admin places them on the map; everyone can see them.
 *
 * Routes:
 *   GET    /api/pay-points                       public: all points (for the map)
 *   POST   /api/zones/:id/pay-points             admin: add a point to a zone
 *   DELETE /api/zones/:id/pay-points/:pointId    admin: remove a point
 * The points of one zone are also included in GET /api/zones/:id.
 *
 * Uses: server/db.js, server/utils/geo.js, server/utils/httpError.js, server/utils/liveEvents.js,
 *    server/utils/validate.js
 * Used by: server/controllers/zonesController.js, server/routes/payPoints.js,
 *    server/routes/zones.js
 */
import { query } from '../db.js'; // sends one SQL command to PostgreSQL (server/db.js). import { a } from file = take the part with the name a out of that file
import { validate, idParam } from '../utils/validate.js'; // validate checks the fields of a request, idParam an id in the address
import { HttpError, badRequest, notFound } from '../utils/httpError.js'; // HttpError = an error with any status and code, badRequest = 400, notFound = 404
import { broadcast } from '../utils/liveEvents.js'; // tells all open tabs to load the zones again
import { distanceMeters } from '../utils/geo.js'; // calculates the metres between two positions (server/utils/geo.js)

const MAX_POINTS_PER_ZONE = 20; // no real parking has more than 20 machines. const = a name whose value is set once
const MAX_DISTANCE_M = 2000; // more than 2 km away is surely a wrong click on the map

/**
 * Convert a database row to the API shape.
 * @param {object} row a pay_points row (zone_name is optional)
 * @returns {{id: number, zoneId: number, zoneName?: string, lat: number, lng: number, note: string|null}}
 */
function toPoint(row) { // a private helper: one database row becomes one object for the browser
  return { // the object that is sent as JSON. return = the result of the function
    id: row.id, // the number of the point, needed for deleting it
    zoneId: row.zone_id, // the zone where this machine is used
    ...(row.zone_name !== undefined && { zoneName: row.zone_name }), // the field zoneName is only added if the query read a name; "&&" and "..." together mean "add this only if". ... = copy all parts into here. && = and
    lat: Number(row.lat), // NUMERIC columns could arrive as text like "43.83"; db.js already turns them into numbers, Number() makes doubly sure
    lng: Number(row.lng), // the same for east/west
    note: row.note ?? null, // for example "next to the kiosk"; null if there is none. ?? = take the value on the right if the left one is missing (null or undefined)
  }; // end of the object: } ends the object, the semicolon ends the command
} // end of toPoint: } ends the function toPoint

/**
 * The places to pay of one zone.
 * @param {number} zoneId the zone
 * @returns {Promise<Array>} points in API shape
 * Used by: server/controllers/zonesController.js
 */
export async function listPointsForZone(zoneId) { // not a route: a helper that zonesController.getZone and createPoint below use. async = a function that may wait with await; it gives back a promise. export = other files may import it
  const { rows } = await query( // wait for the answer of the database. await = wait for the answer before going on. query(sql, values) sends the command to PostgreSQL (server/db.js)
    'SELECT id, zone_id, lat, lng, note FROM pay_points WHERE zone_id = $1 ORDER BY id', // only the points of zone $1, in the order in which they were added
    [zoneId], // $1 = the zone id
  ); // end of query: ) ends query(, the semicolon ends the command
  return rows.map(toPoint); // toPoint is used for every row. .map() makes a new list by doing something with every element
} // end of listPointsForZone: } ends the function listPointsForZone

/**
 * GET /api/pay-points - every place to pay, with its zone name (public).
 * Used by: server/routes/payPoints.js
 */
export async function listAll(_req, res) { // called by GET /api/pay-points; the map draws all of them (ZoneLayer.jsx). _req = not used
  const { rows } = await query( // no conditions: every point. const { a, b } = x takes the parts a and b out of the object x
    `SELECT p.id, p.zone_id, p.lat, p.lng, p.note, z.name AS zone_name -- p = pay_points, z = zones; AS zone_name because the word "name" alone would be unclear
     FROM pay_points p JOIN zones z ON z.id = p.zone_id -- adds the zone of each point
     ORDER BY z.name, p.id`, // sorted by zone name, then by number
  ); // end of query: ) ends query(, the semicolon ends the command
  res.json({ payPoints: rows.map(toPoint) }); // the browser reads "payPoints" from the answer. .json() sends or reads an object as JSON text
} // end of listAll: } ends the function listAll

/**
 * POST /api/zones/:id/pay-points { lat, lng, note? } (admin)
 * Used by: server/routes/zones.js
 */
export async function createPoint(req, res) { // called by POST /api/zones/5/pay-points, from PayPointsAdmin.jsx; the route lets only the admin through
  const zoneId = idParam(req.params.id); // the 5 from the address
  const data = validate(req.body, { // only these three fields are accepted. validate(input, rules) checks the input (server/utils/validate.js)
    lat: { type: 'number', required: true, min: -90, max: 90 }, // north/south, must be there
    lng: { type: 'number', required: true, min: -180, max: 180 }, // east/west, must be there
    note: { type: 'string', max: 120 }, // optional text of up to 120 characters
  }); // end of validate: } ends the object, ) ends validate(, the semicolon ends the command
  const zone = await query('SELECT id, lat, lng FROM zones WHERE id = $1', [zoneId]); // the position of the zone is needed for the distance check
  if (zone.rowCount === 0) throw notFound('Zone not found.'); // no such zone: 404. throw = stop here and report an error. === = is exactly the same
  const zonePos = { lat: Number(zone.rows[0].lat), lng: Number(zone.rows[0].lng) }; // the same form { lat, lng } that distanceMeters expects
  if (distanceMeters(zonePos, data) > MAX_DISTANCE_M) { // distance from the zone to the new point in metres; > means "bigger than". if (condition) = do it only when the condition is true
    throw badRequest('The place to pay must be within 2 km of the zone.', { lat: 'too_far' }); // 400; the form shows the text for "too_far"
  } // end of the distance check: } ends the "if" part
  const count = await query('SELECT COUNT(*)::INT AS n FROM pay_points WHERE zone_id = $1', [zoneId]); // how many are there already?
  if (count.rows[0].n >= MAX_POINTS_PER_ZONE) { // >= : 20 exist, so a 21st is refused
    throw new HttpError(400, 'TOO_MANY_ENTRIES', 'This zone already has the maximum number of places to pay.'); // 400 with the code that the browser translates. new = make a new object of this kind
  } // end of the count check: } ends the "if" part
  await query( // save the point
    'INSERT INTO pay_points (zone_id, lat, lng, note) VALUES ($1, $2, $3, $4)', // four columns and four placeholders
    [zoneId, data.lat, data.lng, data.note], // the values in the same order
  ); // end of query: ) ends query(, the semicolon ends the command
  broadcast('zones', { zoneId }); // { zoneId } is short for { zoneId: zoneId }. Open maps now show the new "KM" marker
  res.status(201).json({ payPoints: await listPointsForZone(zoneId) }); // 201, with the whole new list, so the admin form can show it without asking again. .status(n) sets the number of the answer: 200 = fine, 201 = made, 204 = done, 4xx = your mistake, 5xx = our mistake
} // end of createPoint: } ends the function createPoint

/**
 * DELETE /api/zones/:id/pay-points/:pointId (admin)
 * Used by: server/routes/zones.js
 */
export async function deletePoint(req, res) { // called by DELETE /api/zones/5/pay-points/9
  const zoneId = idParam(req.params.id); // the 5: which zone
  const pointId = idParam(req.params.pointId); // the 9: which point
  const { rowCount } = await query( // rowCount = number of deleted rows
    'DELETE FROM pay_points WHERE id = $1 AND zone_id = $2', // AND: a point of another zone is not deleted, even with a right number
    [pointId, zoneId], // $1 = point, $2 = zone
  ); // end of query: ) ends query(, the semicolon ends the command
  if (rowCount === 0) throw notFound('Place to pay not found.'); // 0 rows: wrong number or wrong zone, 404
  broadcast('zones', { zoneId }); // the marker disappears from open maps
  res.status(204).end(); // 204 = done, without content
} // end of deletePoint: } ends the function deletePoint
