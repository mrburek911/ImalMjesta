/**
 * offline.js - 2.4 rules for statuses that cannot be refreshed (pure
 * functions, no React, so Node can unit-test them).
 *
 * A report counts for 30 minutes. So when the app has had no connection for
 * more than 30 minutes, every report it knows has certainly expired and the
 * honest status is "unknown".
 *
 * Uses: no other file of the project
 * Used by: client/src/pages/MapPage.jsx, client/src/pages/ZonePage.jsx,
 *    tests/unit/client-utils.test.js
 */

export const REPORT_LIFETIME_MS = 30 * 60 * 1000; // 30 minutes x 60 seconds x 1000 = milliseconds. The server uses the same 30 minutes (statusReportsController.js). export = other files may import it. const = a name whose value is set once. Used by client-utils.test.js

/**
 * The zone as it may be shown while there is no connection.
 * @param {object} zone the last zone data from the server
 * @param {boolean} online is there a connection?
 * @param {Date|null} loadedAt when the data was loaded
 * @param {number} [now] the current time in milliseconds
 * @returns {object} the same zone, or a copy with the status "unknown" when its reports have expired
 * Used by: client/src/pages/MapPage.jsx, client/src/pages/ZonePage.jsx,
 *    tests/unit/client-utils.test.js
 */
export function withoutExpiredStatus(zone, online, loadedAt, now = Date.now()) { // now = Date.now() can be replaced in tests, so a test does not have to wait 30 minutes
  if (online || !loadedAt || now - loadedAt.getTime() < REPORT_LIFETIME_MS) return zone; // three reasons to change nothing: there is a connection, nothing was ever loaded, or the data is not old enough. || = or. .getTime() = the moment as a number of milliseconds
  return { ...zone, status: 'unknown', activeReports: 0, leavingCount: 0, scheduledClosure: null }; // "..." copies the zone, then four fields are written over; the original object stays as it was. ... = copy all parts into here. return = the result of the function
} // end of withoutExpiredStatus: } ends the function withoutExpiredStatus
