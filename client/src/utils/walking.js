/**
 * walking.js - 2.2 estimated walking time from a zone to the university
 * (pure functions, no React, so Node can unit-test them).
 *
 * The estimate: straight-line distance × 1.3 (streets are never straight)
 * at 5 km/h, rounded UP to whole minutes. It is an estimate, not a route.
 * 2.4: the app covers all of Ilidža, so the time is only shown near IUS.
 */
import { distanceMeters } from './geo.js'; // straight-line distance

// Main entrance of the International University of Sarajevo, Hrasnička cesta 15
// (OpenStreetMap). Also used as the map centre (see components/mapConfig.js).
export const IUS_ENTRANCE = { lat: 43.82155, lng: 18.3091 }; // latitude, longitude
export const DETOUR_FACTOR = 1.3; // streets are about 30 % longer than a straight line
export const WALK_METERS_PER_MINUTE = 5000 / 60; // 5 km/h ≈ 83.3 m per minute
export const MAX_WALK_MINUTES = 15; // 2.4: farther zones show no walking time (nobody parks there for IUS)

/**
 * Estimated walking minutes between two points.
 * @param {{lat: number, lng: number}} from start (e.g. a zone)
 * @param {{lat: number, lng: number}} [to] destination (default: the university entrance)
 * @returns {number} whole minutes, at least 1
 */
export function walkingMinutes(from, to = IUS_ENTRANCE) { // used by the zone details and the zone list
  const meters = distanceMeters(from, to) * DETOUR_FACTOR; // the likely walking distance
  return Math.max(1, Math.ceil(meters / WALK_METERS_PER_MINUTE)); // round up; never "0 min"
} // end of walkingMinutes

/**
 * 2.4: walking time to the university, only when the zone is close to it.
 * @param {{lat: number, lng: number}} zone a zone
 * @returns {number|null} whole minutes, or null when it is more than MAX_WALK_MINUTES
 */
export function walkToIus(zone) { // used by the zone details and the zone list
  const minutes = walkingMinutes(zone); // the estimate
  return minutes <= MAX_WALK_MINUTES ? minutes : null; // null = do not show it
} // end of walkToIus
