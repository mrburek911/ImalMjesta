/**
 * trust.js - trust points: how reliable a user's reports have proven to be.
 *
 * Rules (simple enough to explain on the About page):
 *  - When someone files a status report for a zone, every OTHER user's
 *    still-active report for that zone is compared with it:
 *        same status                      -> +1 point for the earlier reporter
 *        opposite (free vs full)          -> -1 point
 *        neighbouring (crowded vs either) ->  0 (parking fills gradually)
 *        closed (ramp down) vs full       ->  0 (both mean "cannot park")
 *        closed vs free / crowded         -> -1 (one says you can park, one not)
 *  - Each pair of reports is compared exactly once (when the newer one is
 *    created), and points never go below 0.
 *  - A user's own reports are never compared with each other, so nobody can
 *    collect points alone.
 *
 * The weight of a report when deriving a zone's status grows with trust:
 *    trust weight = 1 + min(trust_points, 40) / 20      ->  1.0 ... 3.0
 * New in 2.1: the weight also fades with age (see FRESHNESS_SQL below).
 *
 * Uses: no other file of the project
 * Used by: server/controllers/authController.js, server/controllers/statusReportsController.js,
 *    server/controllers/usersController.js, server/controllers/zonesController.js,
 *    server/utils/zoneStatus.js, tests/unit/server-utils.test.js
 */

// SQL expression for the trust part of a report's weight ("u" = the users table alias).
export const TRUST_WEIGHT_SQL = '(1 + LEAST(u.trust_points, 40) / 20.0)'; // a piece of SQL kept as text; zoneStatus.js inserts it into its query. LEAST(points, 40) never exceeds 40, divided by 20.0 gives 0 to 2, plus 1 gives 1.0 to 3.0. ".0" keeps the decimals. export = other files may import it. Used by zoneStatus.js

/**
 * 2.1: SQL expression for the freshness part of a report's weight
 * ("sr" = the status_reports alias). A brand-new report counts fully (1.0);
 * the factor falls evenly to 0.5 when the report is 30 minutes old (it then
 * expires). So a fresh report from a new user can outweigh an old one.
 * Used by: server/utils/zoneStatus.js
 */
export const FRESHNESS_SQL = // the SQL text on the next line belongs to this constant; zoneStatus.js multiplies it with the trust part. const = a name whose value is set once
  '(1 - 0.5 * LEAST(GREATEST(EXTRACT(EPOCH FROM (now() - sr.created_at)), 0), 1800) / 1800.0)'; // now() - created_at is the age, EXTRACT(EPOCH ...) turns it into seconds, GREATEST(..., 0) and LEAST(..., 1800) keep it between 0 and 30 minutes. Age / 1800 x 0.5 is taken away from 1, so the factor falls from 1.0 to 0.5

// Order of the "normal" statuses, used to measure how far apart two reports are.
const STATUS_ORDER = { free: 0, crowded: 1, full: 2 }; // numbers for the three normal statuses; their difference says how far two reports are apart

/**
 * How an earlier report's author is rewarded when a newer report arrives.
 * @param {string} earlierStatus status of the older report
 * @param {string} newStatus     status of the new report
 * @returns {number} +1 agree, -1 contradict, 0 neutral
 * Used by: server/controllers/statusReportsController.js, tests/unit/server-utils.test.js
 */
export function trustDelta(earlierStatus, newStatus) { // called by statusReportsController.js once for every older report of somebody else, and by the unit tests
  if (earlierStatus === newStatus) return 1; // both say the same: the older report was right, one point more. === = is exactly the same. return = the result of the function
  if (earlierStatus === 'closed' || newStatus === 'closed') { // "closed" is not on the free-crowded-full line, so it has its own rule. || = or. if (condition) = do it only when the condition is true
    const other = earlierStatus === 'closed' ? newStatus : earlierStatus; // find the status of the report that is NOT "closed" (if both were, the line above has already returned). a ? b : c = if a is true take b, otherwise c
    return other === 'full' ? 0 : -1; // full and closed both mean "you cannot park", so nothing happens; free or crowded contradicts closed: one point less
  } // end of the 'closed' case: } ends the "if" part
  const distance = Math.abs(STATUS_ORDER[earlierStatus] - STATUS_ORDER[newStatus]); // look up both numbers and subtract; Math.abs removes a minus sign
  if (distance === 2) return -1; // free against full: one of them must be wrong, one point less
  return 0; // neighbours such as free and crowded: parking fills up slowly, so nobody was wrong
} // end of trustDelta: } ends the function trustDelta

// The trust levels and the points needed to reach them.
export const TRUST_LEVELS = [ // exported for usersController.js, which shows the way to the next level. Used by usersController.js
  { key: 'new', min: 0 }, // everybody starts here
  { key: 'reliable', min: 10 }, // from 10 points
  { key: 'trusted', min: 30 }, // from 30 points; the frontend translates the keys (i18n, "trust")
]; // end of TRUST_LEVELS: ] ends the list, the semicolon ends the command

/**
 * Find the level for a number of points.
 * @param {number} points trust points
 * @returns {{key: string, min: number, next: number|null}} the level plus the points needed for the next one
 * Used by: server/controllers/statusReportsController.js, server/controllers/usersController.js,
 *    server/controllers/zonesController.js, tests/unit/server-utils.test.js
 */
export function trustLevel(points) { // used by publicUser below, zonesController.js, statusReportsController.js and usersController.js
  let index = 0; // position in the list above; 0 is the first level. let = a name whose value may change later
  TRUST_LEVELS.forEach((level, i) => { // forEach runs the function for each level; "i" is its position. (x) => y = a short function: it gets x and gives back y
    if (points >= level.min) index = i; // the list is sorted, so the last level that fits is the highest one reached. >= = bigger or equal
  }); // end of forEach: } ends the function, ) ends TRUST_LEVELS.forEach(, the semicolon ends the command
  const next = TRUST_LEVELS[index + 1]?.min ?? null; // "?." reads .min only if there is a next level; at the top the result is undefined and "??" makes it null. ?? = take the value on the right if the left one is missing (null or undefined). ?. = stop without an error if the part before it is missing
  return { ...TRUST_LEVELS[index], next }; // "..." copies key and min of the level into a new object; "next" is added. ... = copy all parts into here
} // end of trustLevel: } ends the function trustLevel

/**
 * The public shape of a user. It never includes the password hash.
 * @param {object} user a database row from the users table
 * @returns {object} camelCase fields that are safe to send to the browser
 * Used by: server/controllers/authController.js, server/controllers/usersController.js
 */
export function publicUser(user) { // used by authController.js and usersController.js; every user that leaves the server passes through here
  return { // building a new object by hand guarantees that nothing secret is sent by accident
    id: user.id, // the number of the account
    name: user.name, // the name shown in the menu and on the profile
    email: user.email, // the user's own e-mail (only ever sent to the user themself)
    role: user.role, // the frontend uses it to show or hide the Admin link; the server checks the role again for every request
    trustPoints: user.trust_points, // trust_points (database style) becomes trustPoints (JavaScript style)
    trustLevel: trustLevel(user.trust_points).key, // only the key of the level, e.g. 'reliable'
    createdAt: user.created_at, // when the account was created
  }; // end of the returned object: } ends the object, the semicolon ends the command
} // end of publicUser: } ends the function publicUser
