/**
 * bestSpot.js - 2.1 "Best spot now": pick the most promising parking zone
 * (pure function, no React, so it is easy to test).
 *
 * Rules, in this order:
 *  1. Only zones whose current status is "free" or "crowded" are candidates
 *     ("full", "closed" and "unknown" are left out).
 *  2. 2.5: zones only for customers or residents are left out, because the
 *     driver may not be allowed to park there.
 *  3. "Free" beats "crowded".
 *  4. Among equals, the nearest zone wins.
 *
 * Uses: client/src/utils/geo.js
 * Used by: client/src/pages/MapPage.jsx, tests/unit/client-utils.test.js
 */
import { distanceMeters } from './geo.js'; // straight-line distance. import { a } from file = take the part with the name a out of that file

const STATUS_RANK = { free: 0, crowded: 1 }; // the smaller number wins; a status that is not in this object (full, closed, unknown) is never suggested. const = a name whose value is set once

/**
 * Find the best zone.
 * @param {Array<{id: number, lat: number, lng: number, status: string, access?: string}>} zones the zones currently shown
 * @param {{lat: number, lng: number}} origin where the driver is (or the university as a fallback)
 * @returns {{zone: object, distanceMeters: number}|null} the winner and its distance, or null if no zone qualifies
 * Used by: client/src/pages/MapPage.jsx, tests/unit/client-utils.test.js
 */
export function findBestSpot(zones, origin) { // zones = what the map shows after filtering, origin = the driver or the university. No request, only calculation. export = other files may import it
  const candidates = zones // each line below makes a new, shorter or richer list out of the previous one
    .filter((zone) => zone.status in STATUS_RANK) // "x in object" = does the object have this key? Only free and crowded do. .filter() keeps only the elements for which the condition is true. (x) => y = a short function: it gets x and gives back y
    .filter((zone) => (zone.access ?? 'public') === 'public') // 2.5: ?? 'public' = if the information is missing, treat it as open to everybody. === = is exactly the same
    .map((zone) => ({ zone, distanceMeters: distanceMeters(origin, zone) })); // makes an object with the zone and its distance in metres; the extra brackets ( { } ) are needed so JavaScript sees an object and not a block. .map() makes a new list by doing something with every element
  candidates.sort( // sort() needs a function that compares two elements: negative = a first, positive = b first. .sort() puts a list in order
    (a, b) => STATUS_RANK[a.zone.status] - STATUS_RANK[b.zone.status] || a.distanceMeters - b.distanceMeters, // the difference of the ranks; if it is 0 (same status), || takes the difference of the distances
  ); // end of sort: ) ends candidates.sort(, the semicolon ends the command
  return candidates[0] ?? null; // the first element is the best; ?? null because an empty list gives undefined. return = the result of the function
} // end of findBestSpot: } ends the function findBestSpot
