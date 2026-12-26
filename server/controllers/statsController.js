/**
 * statsController.js - public statistics, computed with SQL aggregation
 * (GROUP BY, AVG, COUNT FILTER). Hours are grouped in local time (Europe/Sarajevo).
 *
 * Uses: server/db.js
 * Used by: server/routes/stats.js
 */
import { query } from '../db.js'; // sends one SQL command to PostgreSQL (server/db.js). import { a } from file = take the part with the name a out of that file

const STATS_WINDOW_DAYS = 30; // enough days for a clear picture, and still up to date. const = a name whose value is set once

/**
 * Impact assumptions (shown to users on the statistics page):
 *  - each "free" report saves about 5 minutes of searching for a spot
 *  - a car burns about 0.04 L of fuel per minute when circling slowly in town
 *  - burning 1 L of petrol releases about 2.3 kg of CO2
 * Used by: only this file
 */
export const IMPACT_ASSUMPTIONS = { // public: the page shows these three numbers, so everybody can check the calculation. They are estimates, not measurements. export = other files may import it
  minutesSavedPerFreeReport: 5, // a driver who knows where a spot is does not circle for about 5 minutes
  fuelLitresPerMinute: 0.04, // 0.04 litres per minute = 2.4 litres per hour of slow driving
  co2KgPerLitre: 2.3, // kilograms of CO2 that come out of the exhaust per litre of petrol
}; // end of IMPACT_ASSUMPTIONS: } ends the object, the semicolon ends the command

/**
 * GET /api/stats/busiest-hours - reports per hour of the day, split by status.
 * Used by: server/routes/stats.js
 */
export async function busiestHours(_req, res) { // called by GET /api/stats/busiest-hours, for the first chart on StatsPage.jsx. _req = not used. async = a function that may wait with await; it gives back a promise
  const { rows } = await query( // the result has exactly 24 rows. await = wait for the answer before going on. query(sql, values) sends the command to PostgreSQL (server/db.js)
    `SELECT h.hour, -- h.hour = the hour of this row
            COUNT(sr.id) FILTER (WHERE sr.status = 'free')::INT    AS free, -- counts only the "free" reports of this hour; COUNT(sr.id) does not count hours without a report (NULL)
            COUNT(sr.id) FILTER (WHERE sr.status = 'crowded')::INT AS crowded, -- only "crowded"
            COUNT(sr.id) FILTER (WHERE sr.status = 'full')::INT    AS full, -- only "full"
            COUNT(sr.id) FILTER (WHERE sr.status = 'closed')::INT  AS closed -- only "closed"
     FROM generate_series(0, 23) AS h(hour) -- generate_series makes a list of numbers from 0 to 23, as if it were a table
     LEFT JOIN status_reports sr -- LEFT JOIN keeps an hour even if no report fits to it; its counts are then 0
            ON EXTRACT(HOUR FROM sr.created_at AT TIME ZONE 'Europe/Sarajevo') = h.hour -- connects a report with the hour in which it was sent, in local time
           AND sr.created_at > now() - make_interval(days => $1) -- this condition stands here and not in WHERE: in WHERE it would remove the hours without reports
     GROUP BY h.hour -- all reports of one hour become one row
     ORDER BY h.hour`, // sorted from 0 to 23
    [STATS_WINDOW_DAYS], // $1 = 30
  ); // end of query: ) ends query(, the semicolon ends the command
  res.json({ days: STATS_WINDOW_DAYS, hours: rows }); // the rows can be sent as they are, their names fit already. .json() sends or reads an object as JSON text
} // end of busiestHours: } ends the function busiestHours

/**
 * GET /api/stats/avg-price - average price per hour for each zone type.
 * 2.4: zones without a known price do not count in the average (SQL ignores
 * NULL), so the answer also says how many zones have a price.
 * Used by: server/routes/stats.js
 */
export async function avgPrice(_req, res) { // called by GET /api/stats/avg-price, for the price table
  const { rows } = await query( // one row for each type of zone. const { a, b } = x takes the parts a and b out of the object x
    `SELECT type, -- free, paid, private or unknown
            ROUND(AVG(price_per_hour), 2)::FLOAT8 AS avg_price, -- AVG = average, ROUND(x, 2) = two decimals, ::FLOAT8 = a normal number for JavaScript
            MIN(price_per_hour)::FLOAT8           AS min_price, -- MIN = the smallest
            MAX(price_per_hour)::FLOAT8           AS max_price, -- MAX = the biggest
            COUNT(*)::INT                         AS zone_count, -- COUNT(*) counts all zones
            COUNT(price_per_hour)::INT            AS priced_count -- COUNT(column) counts only rows in which this column is not empty
     FROM zones -- no condition: every zone
     GROUP BY type -- all zones of one type become one row
     ORDER BY array_position(ARRAY['free', 'paid', 'private', 'unknown'], type::TEXT)`, // array_position gives the place in the list (1, 2, 3, 4); sorting by it keeps our order instead of the alphabet
  ); // end of query: ) ends query(, the semicolon ends the command
  res.json({ // status 200
    types: rows.map((r) => ({ // every row gets JavaScript-style names. .map() makes a new list by doing something with every element. (x) => y = a short function: it gets x and gives back y
      type: r.type, // the browser translates it
      avgPrice: r.avg_price, // null if no zone of this type has a known price; the page then shows a dash
      minPrice: r.min_price, // the cheapest
      maxPrice: r.max_price, // the most expensive
      zoneCount: r.zone_count, // all zones of this type
      pricedCount: r.priced_count, // shown in the table under the chart, so everybody sees how many zones the average is based on
    })), // end of map: } ends the object, ) ends the result of the short function, ) ends rows.map(, the comma says that something follows
  }); // end of res.json: } ends the object, ) ends res.json(, the semicolon ends the command
} // end of avgPrice: } ends the function avgPrice

/**
 * GET /api/stats/problem-hotspots - problem reports per zone, most first.
 * 2.4: every zone with problems (the page draws the first 10 and lists all).
 * Used by: server/routes/stats.js
 */
export async function problemHotspots(_req, res) { // called by GET /api/stats/problem-hotspots, for the problem chart
  const { rows } = await query( // one row for each zone that has a problem
    `SELECT z.id, z.name, -- number and name of the zone
            COUNT(p.id)::INT                                       AS total, -- all problems, also the solved ones
            COUNT(p.id) FILTER (WHERE p.status <> 'resolved')::INT AS unresolved, -- <> = not equal: still waiting or being handled
            COUNT(p.id) FILTER (WHERE p.category IN ('accessible_blocked'))::INT AS accessibility, -- IN (...) = one of the listed words; here only blocked accessible spots
            COUNT(p.id) FILTER (WHERE p.category IN ('broken_meter', 'missing_sign', 'unclear_pricing'))::INT AS pricing -- three kinds together: machine, sign and price
     FROM zones z -- z = zones
     JOIN problem_reports p ON p.zone_id = z.id -- a normal JOIN: zones without problems are left out, there is nothing to show
     GROUP BY z.id, z.name -- all problems of one zone become one row
     ORDER BY total DESC, z.name`, // DESC = the biggest number first; with equal numbers the name decides
  ); // end of query: ) ends query(, the semicolon ends the command
  res.json({ // status 200
    zones: rows.map((r) => ({ // every row gets JavaScript-style names
      zoneId: r.id, // used for the link to the zone
      zoneName: r.name, // the text beside the bar
      total: r.total, // the length of the bar
      unresolved: r.unresolved, // how many are not finished
      accessibility: r.accessibility, // the part about accessible spots
      pricing: r.pricing, // the part about paying
    })), // end of map: } ends the object, ) ends the result of the short function, ) ends rows.map(, the comma says that something follows
  }); // end of res.json: } ends the object, ) ends res.json(, the semicolon ends the command
} // end of problemHotspots: } ends the function problemHotspots

/**
 * GET /api/stats/impact - estimated circling time, fuel and CO2 saved.
 * Used by: server/routes/stats.js
 */
export async function impact(_req, res) { // called by GET /api/stats/impact, for the four "Community impact" tiles on StatsPage.jsx. It counts everybody together, never a single person. async = a function that may wait with await; it gives back a promise. export = other files may import it
  const { rows } = await query( // one row with three numbers. await = wait for the answer before going on. query(sql, values) sends the command to PostgreSQL (server/db.js)
    `SELECT COUNT(*) FILTER (WHERE status = 'free')::INT AS free_reports, -- how often somebody told others about a free spot
            COUNT(*)::INT                                AS total_reports, -- how many reports there are in total
            COUNT(DISTINCT user_id)::INT                 AS contributors -- DISTINCT: a person with 20 reports is counted once
     FROM status_reports -- the table with all reports
     WHERE created_at > now() - make_interval(days => $1)`, // only the last 30 days
    [STATS_WINDOW_DAYS], // $1 = 30
  ); // end of query: ) ends query(, the semicolon ends the command
  const { free_reports: freeReports, total_reports: totalReports, contributors } = rows[0]; // takes the three values out of the row and gives them new names: free_reports becomes freeReports
  const a = IMPACT_ASSUMPTIONS; // a is shorter to write in the two lines below
  const minutesSaved = freeReports * a.minutesSavedPerFreeReport; // for example 40 free reports x 5 minutes = 200 minutes
  const fuelLitres = minutesSaved * a.fuelLitresPerMinute; // for example 200 minutes x 0.04 = 8 litres

  res.json({ // status 200. .json() sends or reads an object as JSON text
    days: STATS_WINDOW_DAYS, // 30, for the text on the page
    freeReports, // short for freeReports: freeReports
    totalReports, // the number of all reports
    contributors, // the number of different people, without names
    minutesSaved, // shown in the tile "minutes saved"
    fuelLitresSaved: Math.round(fuelLitres * 10) / 10, // x 10, round, / 10 = one digit after the point: 8.04 becomes 8
    co2KgSaved: Math.round(fuelLitres * a.co2KgPerLitre * 10) / 10, // for example 8 litres x 2.3 = 18.4 kg
    assumptions: a, // the page prints them, so the calculation is open
  }); // end of res.json: } ends the object, ) ends res.json(, the semicolon ends the command
} // end of impact: } ends the function impact
