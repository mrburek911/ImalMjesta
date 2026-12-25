/**
 * Zone status derivation - the heart of the app, done in ONE SQL query.
 *
 * For every zone:
 *  1. Take only ACTIVE status reports (expires_at > now()). Expired reports
 *     are ignored automatically, so no cron job is needed.
 *  2. Sum the trust weight of the reports per status (free/crowded/full).
 *  3. The status with the highest total weight wins; on a tie, the status
 *     whose newest report is most recent wins.
 *  4. No active reports -> 'unknown'.
 */
import { TRUST_WEIGHT_SQL } from './trust.js';

const ZONE_STATUS_SQL = `
  WITH active AS (
    SELECT sr.zone_id, sr.status,
           SUM(${TRUST_WEIGHT_SQL}) AS weight,
           COUNT(*)                 AS report_count,
           MAX(sr.created_at)       AS newest
    FROM status_reports sr
    JOIN users u ON u.id = sr.user_id
    WHERE sr.expires_at > now()
    GROUP BY sr.zone_id, sr.status
  ),
  winner AS (
    SELECT DISTINCT ON (zone_id) zone_id, status
    FROM active
    ORDER BY zone_id, weight DESC, newest DESC
  ),
  totals AS (
    SELECT zone_id, SUM(report_count)::INT AS active_reports, MAX(newest) AS last_updated
    FROM active
    GROUP BY zone_id
  ),
  leaving AS (
    SELECT zone_id, COUNT(*)::INT AS leaving_count
    FROM leaving_notices
    WHERE expires_at > now()
    GROUP BY zone_id
  )
  SELECT z.*,
         COALESCE(w.status, 'unknown')  AS status,
         COALESCE(t.active_reports, 0)  AS active_reports,
         t.last_updated,
         COALESCE(l.leaving_count, 0)   AS leaving_count
  FROM zones z
  LEFT JOIN winner  w ON w.zone_id = z.id
  LEFT JOIN totals  t ON t.zone_id = z.id
  LEFT JOIN leaving l ON l.zone_id = z.id
`;

/**
 * Build the zone query with optional filters. Returns { text, params }.
 * Filters: { types: ['free','paid'], accessible: true, maxPrice: 2, id: 5 }
 */
export function buildZoneQuery(filters = {}) {
  const where = [];
  const params = [];

  if (filters.id) {
    params.push(filters.id);
    where.push(`z.id = $${params.length}`);
  }
  if (filters.types?.length) {
    params.push(filters.types);
    where.push(`z.type = ANY($${params.length}::TEXT[])`);
  }
  if (filters.accessible) {
    where.push('z.is_accessible');
  }
  if (filters.maxPrice !== null && filters.maxPrice !== undefined) {
    params.push(filters.maxPrice);
    where.push(`z.price_per_hour <= $${params.length}`);
  }

  const text = `${ZONE_STATUS_SQL}
    ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
    ORDER BY z.name`;
  return { text, params };
}

/** Convert a database row to the camelCase JSON shape used by the API. */
export function toZone(row) {
  return {
    id: row.id,
    name: row.name,
    lat: row.lat,
    lng: row.lng,
    type: row.type,
    pricePerHour: row.price_per_hour,
    timeLimitMinutes: row.time_limit_minutes,
    paymentMethods: row.payment_methods,
    isAccessible: row.is_accessible,
    hasRamp: row.has_ramp,
    status: row.status ?? 'unknown',
    activeReports: row.active_reports ?? 0,
    lastUpdated: row.last_updated ?? null,
    leavingCount: row.leaving_count ?? 0,
  };
}
