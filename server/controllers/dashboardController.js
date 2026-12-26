/**
 * dashboardController.js - 2.2: the admin dashboard (today at a glance) and
 * the problem map (where problems happen). Admin only.
 *
 * Uses: server/db.js, server/utils/validate.js, server/utils/zoneStatus.js
 * Used by: server/routes/admin.js
 */
import { query } from '../db.js'; // sends one SQL command to PostgreSQL (server/db.js). import { a } from file = take the part with the name a out of that file
import { validate } from '../utils/validate.js'; // checks the filters of the problem map (server/utils/validate.js)
import { buildZoneQuery, toZone } from '../utils/zoneStatus.js'; // the same SELECT and the same conversion as in the public zone list, so both always show the same status

// "Today" in LOCAL time: from 00:00 in Sarajevo until now, not from 00:00 UTC.
const TODAY_START_SQL = `(date_trunc('day', now() AT TIME ZONE 'Europe/Sarajevo') AT TIME ZONE 'Europe/Sarajevo')`; // now() as local time, date_trunc cuts it to 00:00 of that day, and the second AT TIME ZONE turns it back into an exact moment. It is fixed text of ours, so it may be inserted into the queries below. const = a name whose value is set once

export const PROBLEM_GROUPS = { // the names that the browser may send as "group". export = other files may import it
  all: null, // null = do not filter
  accessible: ['accessible_blocked'], // one category
  pricing: ['broken_meter', 'missing_sign', 'unclear_pricing'], // three categories that belong together
}; // end of PROBLEM_GROUPS: } ends the object, the semicolon ends the command
export const PROBLEM_MAP_DAYS = [30, 90, 365]; // the three choices of the select on the admin page: one month, three months, one year

/**
 * GET /api/admin/dashboard - the numbers an admin wants to see first.
 * Used by: server/routes/admin.js
 */
export async function dashboard(_req, res) { // called by GET /api/admin/dashboard, for AdminDashboard.jsx; routes/admin.js lets only the admin through. async = a function that may wait with await; it gives back a promise
  const [counts, busiest, zoneRows] = await Promise.all([ // all three start together; the results land in the three names. await = wait for the answer before going on. Promise.all waits until all are finished
    query( // eight small SELECTs in one command = one trip to the database instead of eight. query(sql, values) sends the command to PostgreSQL (server/db.js)
      `SELECT -- no table here, only the eight numbers below
         (SELECT COUNT(*) FROM status_reports WHERE created_at >= ${TODAY_START_SQL})::INT      AS reports_today, -- the inserted text is midnight in Sarajevo, so this counts from 00:00 until now
         (SELECT COUNT(*) FROM status_reports WHERE expires_at > now())::INT                    AS active_reports, -- reports whose 30 minutes are not over
         (SELECT COUNT(*) FROM problem_reports WHERE status = 'open')::INT                      AS open_problems, -- nobody has looked at these yet
         (SELECT COUNT(*) FROM problem_reports WHERE status = 'in_progress')::INT               AS in_progress_problems, -- somebody works on these
         (SELECT COUNT(*) FROM problem_reports WHERE created_at >= ${TODAY_START_SQL})::INT     AS problems_today, -- new since midnight
         (SELECT COUNT(*) FROM leaving_notices WHERE created_at >= ${TODAY_START_SQL})::INT     AS leaving_today, -- how many drivers said today that they are leaving
         (SELECT COUNT(*) FROM alerts WHERE ends_at > now())::INT                               AS active_alerts, -- running and planned ones
         (SELECT COUNT(DISTINCT user_id) FROM status_reports WHERE created_at >= ${TODAY_START_SQL})::INT AS reporters_today`, // DISTINCT = every person counts once
    ), // end of query 1: ) ends query(, the comma says that something follows
    query( // only one zone
      `SELECT z.id, z.name, COUNT(r.id)::INT AS reports -- number, name and how many reports
       FROM status_reports r JOIN zones z ON z.id = r.zone_id -- r = status_reports, z = zones
       WHERE r.created_at >= ${TODAY_START_SQL} -- only today's reports
       GROUP BY z.id, z.name -- all reports of one zone become one row
       ORDER BY reports DESC, z.name -- the biggest number first
       LIMIT 1`, // only the first row is kept
    ), // end of query 2: ) ends query(, the comma says that something follows
    (() => { const { text, params } = buildZoneQuery(); return query(text, params); })(), // a function that is written and called at once: (() => { ... })(). It is needed because two steps (build, then run) must stand in one place of the list. const { a, b } = x takes the parts a and b out of the object x
  ]); // end of Promise.all: ] ends the list, ) ends Promise.all(, the semicolon ends the command

  const c = counts.rows[0]; // c = short name for the row with the eight numbers
  const zones = zoneRows.rows.map(toZone); // every row becomes a zone object with its status. .map() makes a new list by doing something with every element
  const byStatus = { free: 0, crowded: 0, full: 0, closed: 0, unknown: 0 }; // all counters start at 0, so a status without zones is shown as 0 and not as a gap
  for (const z of zones) byStatus[z.status] = (byStatus[z.status] ?? 0) + 1; // [z.status] uses the word as the name of the counter, for example byStatus["full"]; the count so far plus 1 is stored back. for (... of list) = do this once for every element

  res.json({ // status 200. .json() sends or reads an object as JSON text
    reportsToday: c.reports_today, // reports since midnight
    reportersToday: c.reporters_today, // different people since midnight
    activeReports: c.active_reports, // reports that still count
    openProblems: c.open_problems, // new problems
    inProgressProblems: c.in_progress_problems, // problems that are being handled
    problemsToday: c.problems_today, // problems reported since midnight
    leavingToday: c.leaving_today, // "leaving now" notices since midnight
    activeAlerts: c.active_alerts, // announcements that have not ended
    busiestZone: busiest.rows[0] // is there a first row? (no reports today = no row). a ? b : c = if a is true take b, otherwise c
      ? { zoneId: busiest.rows[0].id, zoneName: busiest.rows[0].name, reports: busiest.rows[0].reports } // yes: "?" gives this object
      : null, // no: ":" gives null, and the page writes "No reports yet today."
    zonesByStatus: byStatus, // the five counters from above
    fullOrClosed: zones // the list "Full or closed right now"
      .filter((z) => z.status === 'full' || z.status === 'closed') // filter keeps only elements for which the condition is true; || = or. (x) => y = a short function: it gets x and gives back y. === = is exactly the same
      .map((z) => ({ zoneId: z.id, zoneName: z.name, status: z.status })), // only the three fields that the list shows
  }); // end of res.json: } ends the object, ) ends res.json(, the semicolon ends the command
} // end of dashboard: } ends the function dashboard

/**
 * GET /api/admin/problem-map?group=all|accessible|pricing&days=30|90|365 - problems per zone, with coordinates.
 * Used by: server/routes/admin.js
 */
export async function problemMap(req, res) { // called by GET /api/admin/problem-map, for ProblemMapAdmin.jsx
  const q = validate(req.query, { // both filters are optional. validate(input, rules) checks the input (server/utils/validate.js)
    group: { type: 'enum', values: Object.keys(PROBLEM_GROUPS), default: 'all' }, // Object.keys gives the list of names: all, accessible, pricing
    days: { type: 'int', default: 90 }, // a whole number; the next line checks which one
  }); // end of validate: } ends the object, ) ends validate(, the semicolon ends the command
  const days = PROBLEM_MAP_DAYS.includes(q.days) ? q.days : 90; // includes() = is it in the list? Anything else than 30, 90 or 365 becomes 90
  const categories = PROBLEM_GROUPS[q.group]; // [q.group] picks the matching list, for example the three price categories

  const { rows } = await query( // one row for each zone that has problems
    `SELECT z.id, z.name, z.lat, z.lng, -- the position is needed to draw the circle on the map
            COUNT(p.id)::INT                                       AS total, -- the number decides the size of the circle
            COUNT(p.id) FILTER (WHERE p.status <> 'resolved')::INT AS unresolved -- how many are not finished
     FROM zones z -- z = zones
     JOIN problem_reports p ON p.zone_id = z.id -- a normal JOIN: zones without problems are left out
     WHERE p.created_at > now() - make_interval(days => $1) -- $1 = how many days back
       AND ($2::TEXT[] IS NULL OR p.category = ANY($2::TEXT[])) -- if $2 is empty, everything fits; otherwise the category has to be = ANY (one of) the list
     GROUP BY z.id, z.name, z.lat, z.lng -- one row for each zone
     ORDER BY total DESC, z.name`, // most problems first
    [days, categories], // $1 = days, $2 = the list or null
  ); // end of query: ) ends query(, the semicolon ends the command

  res.json({ // status 200
    group: q.group, // the page checks which filter this answer belongs to
    days, // the days that were really used
    zones: rows.map((r) => ({ // every row gets JavaScript-style names
      zoneId: r.id, // used for the link to the zone
      zoneName: r.name, // shown when the mouse is over the circle, and in the table below the map
      lat: Number(r.lat), // Number() makes sure that the map gets a number and not a text
      lng: Number(r.lng), // the same for east/west
      total: r.total, // all problems in this window
      unresolved: r.unresolved, // the ones that are not finished
    })), // end of map: } ends the object, ) ends the result of the short function, ) ends rows.map(, the comma says that something follows
  }); // end of res.json: } ends the object, ) ends res.json(, the semicolon ends the command
} // end of problemMap: } ends the function problemMap
