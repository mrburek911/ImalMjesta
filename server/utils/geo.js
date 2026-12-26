/**
 * geo.js - 2.2 server-side distance helper (the same formula as the
 * browser's client/src/utils/geo.js, kept separate so the server does not
 * import frontend code).
 */

const EARTH_RADIUS_M = 6_371_000; // average radius of the earth in metres

/**
 * Straight-line distance between two points (haversine formula).
 * @param {{lat: number, lng: number}} a first point
 * @param {{lat: number, lng: number}} b second point
 * @returns {number} distance in metres
 */
export function distanceMeters(a, b) { // used by the pay points controller
  const rad = (deg) => (deg * Math.PI) / 180; // degrees -> radians
  const dLat = rad(b.lat - a.lat); // difference in latitude
  const dLng = rad(b.lng - a.lng); // difference in longitude
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2; // the haversine value
  return 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(h)); // the distance along the earth's surface
} // end of distanceMeters
