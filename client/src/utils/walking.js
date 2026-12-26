/**
 * walking.js - 2.2 estimated walking time from a zone to the university
 * (pure functions, no React, so Node can unit-test them).
 *
 * The estimate: straight-line distance × 1.3 (streets are never straight)
 * at 5 km/h, rounded UP to whole minutes. It is an estimate, not a route.
 * 2.4: the app covers all of Ilidža, so the time is only shown near IUS.
 *
 * Uses: client/src/utils/geo.js
 * Used by: client/src/components/ZoneDetails.jsx, client/src/components/mapConfig.js,
 *    client/src/pages/MapPage.jsx, tests/unit/client-utils.test.js
 */
import { distanceMeters } from './geo.js'; // straight-line distance. import { a } from file = take the part with the name a out of that file

// Main entrance of the International University of Sarajevo, Hrasnička cesta 15
// (OpenStreetMap). Also used as the map centre (see components/mapConfig.js).
export const IUS_ENTRANCE = { lat: 43.82155, lng: 18.3091 }; // changing it here changes the map, the walking time and the "Best spot" start point together. export = other files may import it. const = a name whose value is set once. Used by mapConfig.js, client-utils.test.js
export const DETOUR_FACTOR = 1.3; // a straight line goes through houses, a person does not; 1.3 is the usual estimate. Used by client-utils.test.js
export const WALK_METERS_PER_MINUTE = 5000 / 60; // 5000 metres / 60 minutes. Used by client-utils.test.js
export const MAX_WALK_MINUTES = 15; // 2.4: farther away nobody parks for the university, so the time would only confuse. Used by client-utils.test.js

/**
 * Estimated walking minutes between two points.
 * @param {{lat: number, lng: number}} from start (e.g. a zone)
 * @param {{lat: number, lng: number}} [to] destination (default: the university entrance)
 * @returns {number} whole minutes, at least 1
 * Used by: tests/unit/client-utils.test.js
 */
export function walkingMinutes(from, to = IUS_ENTRANCE) { // "to" can be left out; then it is the entrance of IUS
  const meters = distanceMeters(from, to) * DETOUR_FACTOR; // straight line x 1.3
  return Math.max(1, Math.ceil(meters / WALK_METERS_PER_MINUTE)); // ceil rounds up: better one minute too many; max(1, ...) because "0 min" looks wrong. Math.max = the biggest of the values. Math.ceil rounds up
} // end of walkingMinutes: } ends the function walkingMinutes

/**
 * 2.4: walking time to the university, only when the zone is close to it.
 * @param {{lat: number, lng: number}} zone a zone
 * @returns {number|null} whole minutes, or null when it is more than MAX_WALK_MINUTES
 * Used by: client/src/components/ZoneDetails.jsx, client/src/pages/MapPage.jsx,
 *    tests/unit/client-utils.test.js
 */
export function walkToIus(zone) { // used by the lists on MapPage.jsx and by ZoneDetails.jsx
  const minutes = walkingMinutes(zone); // calculated for every zone, but not always shown
  return minutes <= MAX_WALK_MINUTES ? minutes : null; // null tells the component to draw nothing. a ? b : c = if a is true take b, otherwise c. <= = smaller or equal
} // end of walkToIus: } ends the function walkToIus
