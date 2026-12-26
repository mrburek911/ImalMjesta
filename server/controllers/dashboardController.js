/**
 * dashboardController.js - 2.2: the admin dashboard (today at a glance) and
 * the problem map (where problems happen). Admin only.
 */
import { query } from '../db.js'; // database helper
import { validate } from '../utils/validate.js'; // input validation
import { buildZoneQuery, toZone } from '../utils/zoneStatus.js'; // zones with their current status

// "Today" in LOCAL time: from 00:00 in Sarajevo until now, not from 00:00 UTC.
const TODAY_START_SQL = `(date_trunc('day', now() AT TIME ZONE 'Europe/Sarajevo') AT TIME ZONE 'Europe/Sarajevo')`; // midnight in Sarajevo, as a timestamp

export const PROBLEM_GROUPS = { // which categories each filter of the problem map includes
  all: null, // null = every category
  accessible: ['accessible_misuse', 'accessible_blocked'], // accessible spots
  pricing: ['broken_meter', 'missing_sign', 'overcharging', 'unclear_pricing'], // prices, meters and signs
}; // end of PROBLEM_GROUPS
export const PROBLEM_MAP_DAYS = [30, 90, 365]; // allowed time windows of the problem map

/** GET /api/admin/dashboard - the numbers an admin wants to see first. */
export async function dashboard(_req, res) { // admin only
  const [counts, busiest, zoneRows] = await Promise.all([ // three independent queries
    query( // several counts in one query
      `SELECT -- one row with all counts
         (SELECT COUNT(*) FROM status_reports WHERE created_at >= ${TODAY_START_SQL})::INT      AS reports_today, -- reports since midnight
         (SELECT COUNT(*) FROM status_reports WHERE expires_at > now())::INT                    AS active_reports, -- reports that still count
         (SELECT COUNT(*) FROM problem_reports WHERE status = 'open')::INT                      AS open_problems, -- new problems
         (SELECT COUNT(*) FROM problem_reports WHERE status = 'in_progress')::INT               AS in_progress_problems, -- problems being handled
         (SELECT COUNT(*) FROM problem_reports WHERE created_at >= ${TODAY_START_SQL})::INT     AS problems_today, -- problems reported since midnight
         (SELECT COUNT(*) FROM leaving_notices WHERE created_at >= ${TODAY_START_SQL})::INT     AS leaving_today, -- "leaving now" notices since midnight
         (SELECT COUNT(*) FROM alerts WHERE ends_at > now())::INT                               AS active_alerts, -- announcements not ended yet
         (SELECT COUNT(DISTINCT user_id) FROM status_reports WHERE created_at >= ${TODAY_START_SQL})::INT AS reporters_today`, // different reporters since midnight
    ), // end of query 1
    query( // the zone with the most reports today
      `SELECT z.id, z.name, COUNT(r.id)::INT AS reports -- zone and its report count
       FROM status_reports r JOIN zones z ON z.id = r.zone_id -- reports with their zone
       WHERE r.created_at >= ${TODAY_START_SQL} -- since midnight
       GROUP BY z.id, z.name -- one row per zone
       ORDER BY reports DESC, z.name -- most reports first
       LIMIT 1`, // only the top one
    ), // end of query 2
    (() => { const { text, params } = buildZoneQuery(); return query(text, params); })(), // every zone with its status now
  ]); // end of Promise.all

  const c = counts.rows[0]; // the single row of counts
  const zones = zoneRows.rows.map(toZone); // API shape
  const byStatus = { free: 0, crowded: 0, full: 0, closed: 0, unknown: 0 }; // how many zones have each status
  for (const z of zones) byStatus[z.status] = (byStatus[z.status] ?? 0) + 1; // count them

  res.json({ // send the dashboard
    reportsToday: c.reports_today, // reports since midnight
    reportersToday: c.reporters_today, // different reporters since midnight
    activeReports: c.active_reports, // reports that still count
    openProblems: c.open_problems, // new problems
    inProgressProblems: c.in_progress_problems, // problems being handled
    problemsToday: c.problems_today, // problems since midnight
    leavingToday: c.leaving_today, // "leaving now" notices since midnight
    activeAlerts: c.active_alerts, // announcements not ended yet
    busiestZone: busiest.rows[0] // the zone with most reports today ...
      ? { zoneId: busiest.rows[0].id, zoneName: busiest.rows[0].name, reports: busiest.rows[0].reports } // ... its id, name and count
      : null, // ... or null when nobody reported today
    zonesByStatus: byStatus, // how many zones are free / crowded / full / closed / unknown
    fullOrClosed: zones // zones a driver should avoid right now
      .filter((z) => z.status === 'full' || z.status === 'closed') // only full and closed
      .map((z) => ({ zoneId: z.id, zoneName: z.name, status: z.status })), // short shape
  }); // end of res.json
} // end of dashboard

/** GET /api/admin/problem-map?group=all|accessible|pricing&days=30|90|365 - problems per zone, with coordinates. */
export async function problemMap(req, res) { // admin only
  const q = validate(req.query, { // check the filters
    group: { type: 'enum', values: Object.keys(PROBLEM_GROUPS), default: 'all' }, // which categories
    days: { type: 'int', default: 90 }, // time window
  }); // end of validate
  const days = PROBLEM_MAP_DAYS.includes(q.days) ? q.days : 90; // only the allowed windows; anything else means 90
  const categories = PROBLEM_GROUPS[q.group]; // the categories (or null for all)

  const { rows } = await query( // problems per zone in the window
    `SELECT z.id, z.name, z.lat, z.lng, -- zone and its position
            COUNT(p.id)::INT                                       AS total, -- all matching problems
            COUNT(p.id) FILTER (WHERE p.status <> 'resolved')::INT AS unresolved -- not resolved yet
     FROM zones z -- zones ...
     JOIN problem_reports p ON p.zone_id = z.id -- ... with their problems
     WHERE p.created_at > now() - make_interval(days => $1) -- inside the window
       AND ($2::TEXT[] IS NULL OR p.category = ANY($2::TEXT[])) -- in the chosen group (NULL = all)
     GROUP BY z.id, z.name, z.lat, z.lng -- one row per zone
     ORDER BY total DESC, z.name`, // most problems first
    [days, categories], // $1, $2
  ); // end of query

  res.json({ // send the result
    group: q.group, // the group used
    days, // the window used
    zones: rows.map((r) => ({ // API shape
      zoneId: r.id, // zone id
      zoneName: r.name, // zone name
      lat: Number(r.lat), // latitude (db.js already parses NUMERIC; Number() is a safety net)
      lng: Number(r.lng), // longitude as a number
      total: r.total, // all matching problems
      unresolved: r.unresolved, // not resolved yet
    })), // end of map
  }); // end of res.json
} // end of problemMap
