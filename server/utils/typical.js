/**
 * typical.js - 2.1 "typical occupancy": what a zone is USUALLY like at a
 * given hour on a given weekday, based on past status reports.
 *
 * Pure functions only (no database), so they are easy to test.
 */

export const TYPICAL_WEEKS = 8; // look back this many weeks
export const TYPICAL_MIN_REPORTS = 3; // fewer reports than this in an hour = "not enough data"

// When two statuses have the same count, prefer the one that is worse for a
// driver: it is safer to expect "full" and find a spot than the other way round.
const TIE_ORDER = ['full', 'closed', 'crowded', 'free']; // first = preferred on a tie

/**
 * The usual status for one hour.
 * @param {{free: number, crowded: number, full: number, closed: number}} counts reports per status
 * @param {number} [minReports] minimum number of reports needed
 * @returns {string|null} 'free' | 'crowded' | 'full' | 'closed', or null when there is not enough data
 */
export function usualStatus(counts, minReports = TYPICAL_MIN_REPORTS) { // used by the typical-occupancy route
  const total = TIE_ORDER.reduce((sum, status) => sum + (counts[status] ?? 0), 0); // add up all reports
  if (total < minReports) return null; // too few reports to say anything
  let best = null; // the winning status so far
  for (const status of TIE_ORDER) { // go through the statuses in tie-break order
    if (best === null || (counts[status] ?? 0) > (counts[best] ?? 0)) best = status; // strictly more wins; equal keeps the earlier (worse) one
  } // end of the loop
  return best; // the most common status
} // end of usualStatus

/**
 * Turn the database rows (only hours that have reports) into a full day of
 * 24 entries, each with its counts and usual status.
 * @param {Array<{hour: number, free: number, crowded: number, full: number, closed: number}>} rows
 * @param {number} [minReports] minimum number of reports per hour
 * @returns {Array<{hour: number, free: number, crowded: number, full: number, closed: number, total: number, usual: string|null}>}
 */
export function buildTypicalDay(rows, minReports = TYPICAL_MIN_REPORTS) { // used by the typical-occupancy route
  const byHour = new Map(rows.map((row) => [Number(row.hour), row])); // look up a row by its hour
  return Array.from({ length: 24 }, (_unused, hour) => { // create the hours 0 ... 23
    const row = byHour.get(hour) ?? {}; // the data for this hour, or an empty object
    const counts = { // make sure every count is a number
      free: Number(row.free ?? 0), // "free" reports
      crowded: Number(row.crowded ?? 0), // "crowded" reports
      full: Number(row.full ?? 0), // "full" reports
      closed: Number(row.closed ?? 0), // "closed" reports
    }; // end of counts
    const total = counts.free + counts.crowded + counts.full + counts.closed; // all reports in this hour
    return { hour, ...counts, total, usual: usualStatus(counts, minReports) }; // one entry of the day
  }); // end of Array.from
} // end of buildTypicalDay
