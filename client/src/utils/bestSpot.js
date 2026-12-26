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
 */
import { distanceMeters } from './geo.js'; // straight-line distance

const STATUS_RANK = { free: 0, crowded: 1 }; // lower is better; other statuses are not candidates

/**
 * Find the best zone.
 * @param {Array<{id: number, lat: number, lng: number, status: string, access?: string}>} zones the zones currently shown
 * @param {{lat: number, lng: number}} origin where the driver is (or the university as a fallback)
 * @returns {{zone: object, distanceMeters: number}|null} the winner and its distance, or null if no zone qualifies
 */
export function findBestSpot(zones, origin) { // used by the map page
  const candidates = zones // start with all shown zones
    .filter((zone) => zone.status in STATUS_RANK) // keep only "free" and "crowded"
    .filter((zone) => (zone.access ?? 'public') === 'public') // 2.5: only where everybody may park
    .map((zone) => ({ zone, distanceMeters: distanceMeters(origin, zone) })); // add the distance to each
  candidates.sort( // order the candidates
    (a, b) => STATUS_RANK[a.zone.status] - STATUS_RANK[b.zone.status] || a.distanceMeters - b.distanceMeters, // status first, then distance
  ); // end of sort
  return candidates[0] ?? null; // the best one, or null if the list is empty
} // end of findBestSpot
