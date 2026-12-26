/**
 * offline.js - 2.4 rules for statuses that cannot be refreshed (pure
 * functions, no React, so Node can unit-test them).
 *
 * A report counts for 30 minutes. So when the app has had no connection for
 * more than 30 minutes, every report it knows has certainly expired and the
 * honest status is "unknown".
 */

export const REPORT_LIFETIME_MS = 30 * 60 * 1000; // a report is valid for 30 minutes (same as the server)

/**
 * The zone as it may be shown while there is no connection.
 * @param {object} zone the last zone data from the server
 * @param {boolean} online is there a connection?
 * @param {Date|null} loadedAt when the data was loaded
 * @param {number} [now] the current time in milliseconds
 * @returns {object} the same zone, or a copy with the status "unknown" when its reports have expired
 */
export function withoutExpiredStatus(zone, online, loadedAt, now = Date.now()) { // used by the map and the zone page
  if (online || !loadedAt || now - loadedAt.getTime() < REPORT_LIFETIME_MS) return zone; // fresh, or not old enough
  return { ...zone, status: 'unknown', activeReports: 0, leavingCount: 0, scheduledClosure: null }; // nothing we know still counts
} // end of withoutExpiredStatus
