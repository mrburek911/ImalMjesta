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
 */

// SQL expression for the trust part of a report's weight ("u" = the users table alias).
export const TRUST_WEIGHT_SQL = '(1 + LEAST(u.trust_points, 40) / 20.0)'; // 0 points -> 1.0, 40+ points -> 3.0

/**
 * 2.1: SQL expression for the freshness part of a report's weight
 * ("sr" = the status_reports alias). A brand-new report counts fully (1.0);
 * the factor falls evenly to 0.5 when the report is 30 minutes old (it then
 * expires). So a fresh report from a new user can outweigh an old one.
 */
export const FRESHNESS_SQL = // the factor goes from 1.0 down to 0.5
  '(1 - 0.5 * LEAST(GREATEST(EXTRACT(EPOCH FROM (now() - sr.created_at)), 0), 1800) / 1800.0)'; // age in seconds, kept between 0 and 1800

// Order of the "normal" statuses, used to measure how far apart two reports are.
const STATUS_ORDER = { free: 0, crowded: 1, full: 2 }; // free and full are 2 steps apart

/**
 * How an earlier report's author is rewarded when a newer report arrives.
 * @param {string} earlierStatus status of the older report
 * @param {string} newStatus     status of the new report
 * @returns {number} +1 agree, -1 contradict, 0 neutral
 */
export function trustDelta(earlierStatus, newStatus) { // pure function, easy to test
  if (earlierStatus === newStatus) return 1; // the same status: they agree
  if (earlierStatus === 'closed' || newStatus === 'closed') { // one of them says "ramp down"
    const other = earlierStatus === 'closed' ? newStatus : earlierStatus; // the status of the other report
    return other === 'full' ? 0 : -1; // closed vs full is fine (nobody can park); vs free/crowded is a contradiction
  } // end of the 'closed' case
  const distance = Math.abs(STATUS_ORDER[earlierStatus] - STATUS_ORDER[newStatus]); // 1 = neighbours, 2 = opposites
  if (distance === 2) return -1; // free vs full: contradiction
  return 0; // crowded next to free or full: neutral
} // end of trustDelta

// The trust levels and the points needed to reach them.
export const TRUST_LEVELS = [ // ordered from lowest to highest
  { key: 'new', min: 0 }, // 0-9 points
  { key: 'reliable', min: 10 }, // 10-29 points
  { key: 'trusted', min: 30 }, // 30 points or more
]; // end of TRUST_LEVELS

/**
 * Find the level for a number of points.
 * @param {number} points trust points
 * @returns {{key: string, min: number, next: number|null}} the level plus the points needed for the next one
 */
export function trustLevel(points) { // used on the profile and next to reports
  let index = 0; // start with the lowest level
  TRUST_LEVELS.forEach((level, i) => { // look at every level
    if (points >= level.min) index = i; // remember the highest level that is reached
  }); // end of forEach
  const next = TRUST_LEVELS[index + 1]?.min ?? null; // points for the next level, or null at the top
  return { ...TRUST_LEVELS[index], next }; // copy of the level plus "next"
} // end of trustLevel

/**
 * The public shape of a user. It never includes the password hash.
 * @param {object} user a database row from the users table
 * @returns {object} camelCase fields that are safe to send to the browser
 */
export function publicUser(user) { // used by login, register and /auth/me
  return { // build a new object field by field
    id: user.id, // user number
    name: user.name, // display name
    email: user.email, // e-mail
    role: user.role, // 'driver' or 'admin'
    trustPoints: user.trust_points, // current points
    trustLevel: trustLevel(user.trust_points).key, // level name, e.g. 'reliable'
    createdAt: user.created_at, // registration date
  }; // end of the returned object
} // end of publicUser
