/**
 * Trust points: how reliable a user's reports have proven to be.
 *
 * Rules (kept simple and explainable to users on the About page):
 *  - When someone files a status report for a zone, every OTHER user's
 *    still-active report for that zone is compared with it:
 *        same status                      -> +1 point for the earlier reporter
 *        opposite (free vs full)          -> -1 point
 *        neighbouring (crowded vs either) ->  0 (parking fills gradually)
 *        closed (ramp down) vs full       ->  0 (both mean "cannot park")
 *        closed vs free / crowded         -> -1 (one says you can park, one not)
 *  - Each pair of reports is compared exactly once (only when the newer one
 *    is created), and points never go below 0.
 *  - A user's own reports are never compared with each other, so nobody can
 *    farm points alone.
 *
 * The weight of a report when deriving a zone's status grows with trust:
 *    weight = 1 + min(trust_points, 40) / 20      ->  range 1.0 .. 3.0
 * The same formula is used in SQL (see TRUST_WEIGHT_SQL) so both agree.
 */

export const TRUST_WEIGHT_SQL = '(1 + LEAST(u.trust_points, 40) / 20.0)';

const STATUS_ORDER = { free: 0, crowded: 1, full: 2 };

/** +1 agree, -1 contradict, 0 neutral. */
export function trustDelta(earlierStatus, newStatus) {
  if (earlierStatus === newStatus) return 1;
  if (earlierStatus === 'closed' || newStatus === 'closed') {
    const other = earlierStatus === 'closed' ? newStatus : earlierStatus;
    return other === 'full' ? 0 : -1;
  }
  const distance = Math.abs(STATUS_ORDER[earlierStatus] - STATUS_ORDER[newStatus]);
  if (distance === 2) return -1;
  return 0;
}

export const TRUST_LEVELS = [
  { key: 'new', min: 0 },
  { key: 'reliable', min: 10 },
  { key: 'trusted', min: 30 },
];

/** Returns { key, min, next } where `next` is the points needed for the next level (or null). */
export function trustLevel(points) {
  let index = 0;
  TRUST_LEVELS.forEach((level, i) => {
    if (points >= level.min) index = i;
  });
  const next = TRUST_LEVELS[index + 1]?.min ?? null;
  return { ...TRUST_LEVELS[index], next };
}

/** Public shape of a user (never includes password_hash). */
export function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    trustPoints: user.trust_points,
    trustLevel: trustLevel(user.trust_points).key,
    createdAt: user.created_at,
  };
}
