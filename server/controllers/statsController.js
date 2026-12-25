/**
 * Public statistics, computed with SQL aggregation (GROUP BY, AVG, COUNT
 * FILTER). Hours are grouped in local time (Europe/Sarajevo).
 */
import { query } from '../db.js';

const STATS_WINDOW_DAYS = 30;

/**
 * Impact assumptions (shown to users on the statistics page):
 *  - each "free" report saves about 5 minutes of searching for a spot
 *  - a car burns about 0.04 L of fuel per minute when circling slowly in town
 *  - burning 1 L of petrol releases about 2.3 kg of CO2
 */
export const IMPACT_ASSUMPTIONS = {
  minutesSavedPerFreeReport: 5,
  fuelLitresPerMinute: 0.04,
  co2KgPerLitre: 2.3,
};

/** GET /api/stats/busiest-hours - reports per hour of day, split by status. */
export async function busiestHours(_req, res) {
  const { rows } = await query(
    `SELECT h.hour,
            COUNT(sr.id) FILTER (WHERE sr.status = 'free')::INT    AS free,
            COUNT(sr.id) FILTER (WHERE sr.status = 'crowded')::INT AS crowded,
            COUNT(sr.id) FILTER (WHERE sr.status = 'full')::INT    AS full,
            COUNT(sr.id) FILTER (WHERE sr.status = 'closed')::INT  AS closed
     FROM generate_series(0, 23) AS h(hour)
     LEFT JOIN status_reports sr
            ON EXTRACT(HOUR FROM sr.created_at AT TIME ZONE 'Europe/Sarajevo') = h.hour
           AND sr.created_at > now() - make_interval(days => $1)
     GROUP BY h.hour
     ORDER BY h.hour`,
    [STATS_WINDOW_DAYS],
  );
  res.json({ days: STATS_WINDOW_DAYS, hours: rows });
}

/** GET /api/stats/avg-price - average price per hour for each zone type. */
export async function avgPrice(_req, res) {
  const { rows } = await query(
    `SELECT type,
            ROUND(AVG(price_per_hour), 2)::FLOAT8 AS avg_price,
            MIN(price_per_hour)::FLOAT8           AS min_price,
            MAX(price_per_hour)::FLOAT8           AS max_price,
            COUNT(*)::INT                         AS zone_count
     FROM zones
     GROUP BY type
     ORDER BY array_position(ARRAY['free', 'paid', 'private'], type::TEXT)`,
  );
  res.json({
    types: rows.map((r) => ({
      type: r.type,
      avgPrice: r.avg_price,
      minPrice: r.min_price,
      maxPrice: r.max_price,
      zoneCount: r.zone_count,
    })),
  });
}

/** GET /api/stats/problem-hotspots - zones with the most problem reports. */
export async function problemHotspots(_req, res) {
  const { rows } = await query(
    `SELECT z.id, z.name,
            COUNT(p.id)::INT                                       AS total,
            COUNT(p.id) FILTER (WHERE p.status <> 'resolved')::INT AS unresolved,
            COUNT(p.id) FILTER (WHERE p.category IN ('accessible_misuse', 'accessible_blocked'))::INT AS accessibility,
            COUNT(p.id) FILTER (WHERE p.category IN ('broken_meter', 'missing_sign', 'overcharging', 'unclear_pricing'))::INT AS pricing
     FROM zones z
     JOIN problem_reports p ON p.zone_id = z.id
     GROUP BY z.id, z.name
     ORDER BY total DESC, z.name
     LIMIT 10`,
  );
  res.json({
    zones: rows.map((r) => ({
      zoneId: r.id,
      zoneName: r.name,
      total: r.total,
      unresolved: r.unresolved,
      accessibility: r.accessibility,
      pricing: r.pricing,
    })),
  });
}

/** GET /api/stats/impact - estimated circling time, fuel and CO2 saved. */
export async function impact(_req, res) {
  const { rows } = await query(
    `SELECT COUNT(*) FILTER (WHERE status = 'free')::INT AS free_reports,
            COUNT(*)::INT                                AS total_reports,
            COUNT(DISTINCT user_id)::INT                 AS contributors
     FROM status_reports
     WHERE created_at > now() - make_interval(days => $1)`,
    [STATS_WINDOW_DAYS],
  );
  const { free_reports: freeReports, total_reports: totalReports, contributors } = rows[0];
  const a = IMPACT_ASSUMPTIONS;
  const minutesSaved = freeReports * a.minutesSavedPerFreeReport;
  const fuelLitres = minutesSaved * a.fuelLitresPerMinute;

  res.json({
    days: STATS_WINDOW_DAYS,
    freeReports,
    totalReports,
    contributors,
    minutesSaved,
    fuelLitresSaved: Math.round(fuelLitres * 10) / 10,
    co2KgSaved: Math.round(fuelLitres * a.co2KgPerLitre * 10) / 10,
    assumptions: a,
  });
}
