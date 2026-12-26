/**
 * statsController.js - public statistics, computed with SQL aggregation
 * (GROUP BY, AVG, COUNT FILTER). Hours are grouped in local time (Europe/Sarajevo).
 */
import { query } from '../db.js'; // database helper

const STATS_WINDOW_DAYS = 30; // statistics look at the last 30 days

/**
 * Impact assumptions (shown to users on the statistics page):
 *  - each "free" report saves about 5 minutes of searching for a spot
 *  - a car burns about 0.04 L of fuel per minute when circling slowly in town
 *  - burning 1 L of petrol releases about 2.3 kg of CO2
 */
export const IMPACT_ASSUMPTIONS = { // the numbers used in the calculation
  minutesSavedPerFreeReport: 5, // minutes
  fuelLitresPerMinute: 0.04, // litres per minute
  co2KgPerLitre: 2.3, // kg CO2 per litre
}; // end of IMPACT_ASSUMPTIONS

/** GET /api/stats/busiest-hours - reports per hour of the day, split by status. */
export async function busiestHours(_req, res) { // public
  const { rows } = await query( // count reports per local hour
    `SELECT h.hour, -- the hour 0 ... 23
            COUNT(sr.id) FILTER (WHERE sr.status = 'free')::INT    AS free, -- "free" reports
            COUNT(sr.id) FILTER (WHERE sr.status = 'crowded')::INT AS crowded, -- "crowded" reports
            COUNT(sr.id) FILTER (WHERE sr.status = 'full')::INT    AS full, -- "full" reports
            COUNT(sr.id) FILTER (WHERE sr.status = 'closed')::INT  AS closed -- "closed" reports
     FROM generate_series(0, 23) AS h(hour) -- all 24 hours, even those without reports
     LEFT JOIN status_reports sr -- add the reports ...
            ON EXTRACT(HOUR FROM sr.created_at AT TIME ZONE 'Europe/Sarajevo') = h.hour -- ... of that local hour ...
           AND sr.created_at > now() - make_interval(days => $1) -- ... from the last 30 days
     GROUP BY h.hour -- one row per hour
     ORDER BY h.hour`, // 0 first
    [STATS_WINDOW_DAYS], // $1
  ); // end of query
  res.json({ days: STATS_WINDOW_DAYS, hours: rows }); // send the result
} // end of busiestHours

/**
 * GET /api/stats/avg-price - average price per hour for each zone type.
 * 2.4: zones without a known price do not count in the average (SQL ignores
 * NULL), so the answer also says how many zones have a price.
 */
export async function avgPrice(_req, res) { // public
  const { rows } = await query( // aggregate the prices
    `SELECT type, -- zone type
            ROUND(AVG(price_per_hour), 2)::FLOAT8 AS avg_price, -- average, 2 decimals
            MIN(price_per_hour)::FLOAT8           AS min_price, -- cheapest
            MAX(price_per_hour)::FLOAT8           AS max_price, -- most expensive
            COUNT(*)::INT                         AS zone_count, -- number of zones
            COUNT(price_per_hour)::INT            AS priced_count -- 2.4: zones with a known price
     FROM zones -- all zones
     GROUP BY type -- one row per type
     ORDER BY array_position(ARRAY['free', 'paid', 'private', 'unknown'], type::TEXT)`, // fixed order: free, paid, private, not known (2.5)
  ); // end of query
  res.json({ // send the result
    types: rows.map((r) => ({ // API shape
      type: r.type, // type
      avgPrice: r.avg_price, // average (2.4: null when no price is known)
      minPrice: r.min_price, // minimum
      maxPrice: r.max_price, // maximum
      zoneCount: r.zone_count, // count
      pricedCount: r.priced_count, // 2.4: how many of them have a known price
    })), // end of map
  }); // end of res.json
} // end of avgPrice

/**
 * GET /api/stats/problem-hotspots - problem reports per zone, most first.
 * 2.4: every zone with problems (the page draws the first 10 and lists all).
 */
export async function problemHotspots(_req, res) { // public
  const { rows } = await query( // count problems per zone
    `SELECT z.id, z.name, -- zone
            COUNT(p.id)::INT                                       AS total, -- all problems
            COUNT(p.id) FILTER (WHERE p.status <> 'resolved')::INT AS unresolved, -- not resolved yet
            COUNT(p.id) FILTER (WHERE p.category IN ('accessible_blocked'))::INT AS accessibility, -- accessibility problems
            COUNT(p.id) FILTER (WHERE p.category IN ('broken_meter', 'missing_sign', 'unclear_pricing'))::INT AS pricing -- price/sign problems
     FROM zones z -- zones ...
     JOIN problem_reports p ON p.zone_id = z.id -- ... that have problems
     GROUP BY z.id, z.name -- one row per zone
     ORDER BY total DESC, z.name`, // most problems first (2.4: no limit)
  ); // end of query
  res.json({ // send the result
    zones: rows.map((r) => ({ // API shape
      zoneId: r.id, // zone id
      zoneName: r.name, // zone name
      total: r.total, // all problems
      unresolved: r.unresolved, // open ones
      accessibility: r.accessibility, // accessibility problems
      pricing: r.pricing, // price/sign problems
    })), // end of map
  }); // end of res.json
} // end of problemHotspots

/** GET /api/stats/impact - estimated circling time, fuel and CO2 saved. */
export async function impact(_req, res) { // public
  const { rows } = await query( // count the reports of the last 30 days
    `SELECT COUNT(*) FILTER (WHERE status = 'free')::INT AS free_reports, -- "free" reports
            COUNT(*)::INT                                AS total_reports, -- all reports
            COUNT(DISTINCT user_id)::INT                 AS contributors -- different reporters
     FROM status_reports -- all reports
     WHERE created_at > now() - make_interval(days => $1)`, // last 30 days
    [STATS_WINDOW_DAYS], // $1
  ); // end of query
  const { free_reports: freeReports, total_reports: totalReports, contributors } = rows[0]; // unpack the single row
  const a = IMPACT_ASSUMPTIONS; // short name
  const minutesSaved = freeReports * a.minutesSavedPerFreeReport; // minutes of circling saved
  const fuelLitres = minutesSaved * a.fuelLitresPerMinute; // litres of fuel saved

  res.json({ // send the result
    days: STATS_WINDOW_DAYS, // the time window
    freeReports, // "free" reports
    totalReports, // all reports
    contributors, // different reporters
    minutesSaved, // minutes saved
    fuelLitresSaved: Math.round(fuelLitres * 10) / 10, // litres, 1 decimal
    co2KgSaved: Math.round(fuelLitres * a.co2KgPerLitre * 10) / 10, // kg CO2, 1 decimal
    assumptions: a, // the assumptions, shown on the page
  }); // end of res.json
} // end of impact
