/**
 * geo.js - 2.2 server-side distance helper (the same formula as the
 * browser's client/src/utils/geo.js, kept separate so the server does not
 * import frontend code).
 *
 * Uses: no other file of the project
 * Used by: server/controllers/payPointsController.js, tests/unit/server-utils.test.js
 */

const EARTH_RADIUS_M = 6_371_000; // the underscores only make the number easier to read: 6371000 metres. const = a name whose value is set once

/**
 * Straight-line distance between two points (haversine formula).
 * @param {{lat: number, lng: number}} a first point
 * @param {{lat: number, lng: number}} b second point
 * @returns {number} distance in metres
 * Used by: server/controllers/payPointsController.js, tests/unit/server-utils.test.js
 */
export function distanceMeters(a, b) { // used by payPointsController.js to check that a ticket machine is close to its zone. export = other files may import it
  const rad = (deg) => (deg * Math.PI) / 180; // sine and cosine need radians; 180 degrees are PI radians. (x) => y = a short function: it gets x and gives back y
  const dLat = rad(b.lat - a.lat); // how far apart north-south, as an angle
  const dLng = rad(b.lng - a.lng); // how far apart east-west, as an angle
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2; // the haversine formula for distances on a ball: ** 2 means squared; the cosines make east-west distances shorter the farther you are from the equator
  return 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(h)); // back from the formula's value to an angle (asin of the root), times two, times the earth's radius = metres. Math.sqrt = square root. return = the result of the function
} // end of distanceMeters: } ends the function distanceMeters
