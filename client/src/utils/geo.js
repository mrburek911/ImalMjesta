/**
 * geo.js - 2.1 distance between two map points (pure function, no React).
 *
 * Uses: no other file of the project
 * Used by: client/src/components/PayPointList.jsx, client/src/components/admin/PayPointsAdmin.jsx,
 *    client/src/utils/bestSpot.js, client/src/utils/walking.js, tests/unit/client-utils.test.js
 */

const EARTH_RADIUS_M = 6_371_000; // the _ only makes the number easier to read: 6371000. const = a name whose value is set once

/**
 * Convert degrees to radians (the unit Math.sin/cos expect).
 * @param {number} degrees an angle in degrees
 * @returns {number} the same angle in radians
 */
function toRadians(degrees) { // a private helper: no "export", only this file uses it
  return (degrees * Math.PI) / 180; // a full circle is 360 degrees or 2 x pi, so 180 degrees = pi. return = the result of the function
} // end of toRadians: } ends the function toRadians

/**
 * Straight-line distance between two points (haversine formula), accurate
 * to a few metres inside a city.
 * @param {{lat: number, lng: number}} a first point
 * @param {{lat: number, lng: number}} b second point
 * @returns {number} distance in metres
 * Used by: client/src/components/PayPointList.jsx, client/src/components/admin/PayPointsAdmin.jsx,
 *    client/src/utils/bestSpot.js, client/src/utils/walking.js, tests/unit/client-utils.test.js
 */
export function distanceMeters(a, b) { // used by bestSpot.js, walking.js and the lists of places to pay. The server has its own copy (server/utils/geo.js), because browser and server do not share files. export = other files may import it
  const dLat = toRadians(b.lat - a.lat); // how far north or south b lies from a, in radians
  const dLng = toRadians(b.lng - a.lng); // how far east or west
  const h = // the formula is split over three lines to be readable
    Math.sin(dLat / 2) ** 2 + // ** 2 = squared; this part comes from north/south
    Math.cos(toRadians(a.lat)) * Math.cos(toRadians(b.lat)) * Math.sin(dLng / 2) ** 2; // cos makes the east/west part smaller the farther from the equator, because the circles of the earth get smaller there
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h))); // asin(sqrt(h)) x 2 = the angle between both points; angle x radius = metres. min(1, ...) because rounding could give 1.0000001, and asin of that does not exist. Math.min = the smallest of the values
} // end of distanceMeters: } ends the function distanceMeters
