/**
 * geo.js - 2.1 distance between two map points (pure function, no React).
 */

const EARTH_RADIUS_M = 6_371_000; // average radius of the Earth in metres

/**
 * Convert degrees to radians (the unit Math.sin/cos expect).
 * @param {number} degrees an angle in degrees
 * @returns {number} the same angle in radians
 */
function toRadians(degrees) { // helper for the formula below
  return (degrees * Math.PI) / 180; // 180 degrees = pi radians
} // end of toRadians

/**
 * Straight-line distance between two points (haversine formula), accurate
 * to a few metres inside a city.
 * @param {{lat: number, lng: number}} a first point
 * @param {{lat: number, lng: number}} b second point
 * @returns {number} distance in metres
 */
export function distanceMeters(a, b) { // used by "best spot now"
  const dLat = toRadians(b.lat - a.lat); // difference in latitude
  const dLng = toRadians(b.lng - a.lng); // difference in longitude
  const h = // the "haversine" of the central angle
    Math.sin(dLat / 2) ** 2 + // latitude part
    Math.cos(toRadians(a.lat)) * Math.cos(toRadians(b.lat)) * Math.sin(dLng / 2) ** 2; // longitude part, corrected for latitude
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h))); // central angle times radius (min(1, ...) guards against rounding)
} // end of distanceMeters
