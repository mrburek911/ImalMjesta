/**
 * typical.js - 2.1 "typical occupancy": what a zone is USUALLY like at a
 * given hour on a given weekday, based on past status reports.
 *
 * Pure functions only (no database), so they are easy to test.
 *
 * Uses: no other file of the project
 * Used by: server/controllers/zonesController.js, tests/unit/server-utils.test.js
 */

export const TYPICAL_WEEKS = 8; // used in the SQL of zonesController.js and shown to the user ("in the last 8 weeks"). export = other files may import it. const = a name whose value is set once
export const TYPICAL_MIN_REPORTS = 3; // with fewer than 3 reports, one single wrong report would decide the result. Used by zonesController.js

// When two statuses have the same count, prefer the one that is worse for a
// driver: it is safer to expect "full" and find a spot than the other way round.
const TIE_ORDER = ['full', 'closed', 'crowded', 'free']; // the order decides who wins when two counts are equal

/**
 * The usual status for one hour.
 * @param {{free: number, crowded: number, full: number, closed: number}} counts reports per status
 * @param {number} [minReports] minimum number of reports needed
 * @returns {string|null} 'free' | 'crowded' | 'full' | 'closed', or null when there is not enough data
 * Used by: server/controllers/zonesController.js, tests/unit/server-utils.test.js
 */
export function usualStatus(counts, minReports = TYPICAL_MIN_REPORTS) { // used by buildTypicalDay below and by the forecast in zonesController.js; minReports has a default
  const total = TIE_ORDER.reduce((sum, status) => sum + (counts[status] ?? 0), 0); // reduce goes through the list and carries a running sum that starts at 0; "?? 0" counts a missing number as zero. (x) => y = a short function: it gets x and gives back y
  if (total < minReports) return null; // null means "not enough data"; the page then says so instead of guessing. return = the result of the function. if (condition) = do it only when the condition is true
  let best = null; // no winner yet. let = a name whose value may change later
  for (const status of TIE_ORDER) { // from the worst for a driver to the best. for (... of list) = do this once for every element
    if (best === null || (counts[status] ?? 0) > (counts[best] ?? 0)) best = status; // the first status is taken without a comparison; later ones only win with MORE reports (">" and not ">="), so on a tie the worse one stays. || = or. === = is exactly the same
  } // end of the loop: } ends the loop
  return best; // e.g. 'crowded'
} // end of usualStatus: } ends the function usualStatus

/**
 * Turn the database rows (only hours that have reports) into a full day of
 * 24 entries, each with its counts and usual status.
 * @param {Array<{hour: number, free: number, crowded: number, full: number, closed: number}>} rows
 * @param {number} [minReports] minimum number of reports per hour
 * @returns {Array<{hour: number, free: number, crowded: number, full: number, closed: number, total: number, usual: string|null}>}
 * Used by: server/controllers/zonesController.js, tests/unit/server-utils.test.js
 */
export function buildTypicalDay(rows, minReports = TYPICAL_MIN_REPORTS) { // used by typicalOccupancy in zonesController.js for the table on the zone page
  const byHour = new Map(rows.map((row) => [Number(row.hour), row])); // a Map finds a value by its key; map() creates pairs [hour, row] for it. Number() makes a number out of text. new Map() = a list of pairs: key and value
  return Array.from({ length: 24 }, (_unused, hour) => { // creates an array with 24 places and calls the function for each; "_unused" is the empty place, "hour" its position 0 to 23. Array.from makes a list
    const row = byHour.get(hour) ?? {}; // hours without reports are missing in the database's answer; {} stands in for them
    const counts = { // a new object with four numbers
      free: Number(row.free ?? 0), // Number() because the database may send text; a missing value counts as 0
      crowded: Number(row.crowded ?? 0), // the same for "crowded"
      full: Number(row.full ?? 0), // the same for "full"
      closed: Number(row.closed ?? 0), // the same for "closed"
    }; // end of counts: } ends the object, the semicolon ends the command
    const total = counts.free + counts.crowded + counts.full + counts.closed; // all four together; the page shows it as "Reports"
    return { hour, ...counts, total, usual: usualStatus(counts, minReports) }; // "...counts" copies the four numbers; "usual" is calculated by the function above. ... = copy all parts into here
  }); // end of Array.from: } ends the function, ) ends Array.from(, the semicolon ends the command
} // end of buildTypicalDay: } ends the function buildTypicalDay
