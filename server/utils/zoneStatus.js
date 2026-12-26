/**
 * zoneStatus.js - zone status derivation, the heart of the app, in ONE SQL query.
 *
 * For every zone:
 *  1. Take only ACTIVE status reports (expires_at > now()). Expired reports
 *     are ignored automatically, so no timer job is needed.
 *  2. Give each report a weight = trust weight x freshness (2.1). A fresh
 *     report counts fully; a 30-minute-old one counts half.
 *  3. Add up the weights per status. The status with the highest total wins;
 *     on a tie, the status whose newest report is the most recent wins.
 *  4. No active reports -> 'unknown'.
 *  5. 2.1: if the zone has a ramp and a ramp schedule entry applies right
 *     now (Sarajevo time), the zone is 'closed' whatever the reports say.
 *
 * Uses: server/utils/trust.js
 * Used by: server/controllers/dashboardController.js, server/controllers/zonesController.js
 */
import { TRUST_WEIGHT_SQL, FRESHNESS_SQL } from './trust.js'; // two pieces of SQL from trust.js; they are inserted into the query below, so the rules for trust stay in one file. import { a } from file = take the part with the name a out of that file

// The shared query. Filters (WHERE) and ORDER BY are added by buildZoneQuery().
const ZONE_STATUS_SQL = ` -- begin of the SQL text
  WITH local_now AS ( -- WITH gives a small query a name, so that later parts can use it like a table
    SELECT EXTRACT(ISODOW FROM now() AT TIME ZONE 'Europe/Sarajevo')::INT AS weekday, -- ISODOW is the weekday from 1 = Monday to 7 = Sunday; AT TIME ZONE turns the stored world time into Sarajevo time; ::INT makes it a whole number
           (now() AT TIME ZONE 'Europe/Sarajevo')::TIME                   AS clock -- only the time of day, e.g. 14:35:10
  ), -- end of local_now
  active AS ( -- second named part: the reports that still count, summed up per zone and status
    SELECT sr.zone_id, sr.status, -- the two columns that identify a group
           SUM(${TRUST_WEIGHT_SQL} * ${FRESHNESS_SQL}) AS weight, -- each report's trust part times its freshness part, added up; AS gives the result a name
           COUNT(*)                                   AS report_count, -- how many reports the group has
           MAX(sr.created_at)                         AS newest -- the time of its newest report; decides when two groups are equally heavy
    FROM status_reports sr -- "sr" is the short name used in the lines above and in trust.js
    JOIN users u ON u.id = sr.user_id -- the reporter's points are in the users table; ON says which rows belong together
    WHERE sr.expires_at > now() -- reports older than 30 minutes have expires_at in the past and are ignored here
    GROUP BY sr.zone_id, sr.status -- put all reports of the same zone and status into one row
  ), -- end of active
  winner AS ( -- third named part: which status wins in each zone
    SELECT DISTINCT ON (zone_id) zone_id, status -- DISTINCT ON keeps only the first row of each zone; which one is first is decided by ORDER BY below
    FROM active -- the groups from the part above
    ORDER BY zone_id, weight DESC, newest DESC -- DESC = largest first: the heaviest status wins, and on a tie the one with the newest report
  ), -- end of winner
  totals AS ( -- fourth named part: numbers for the whole zone
    SELECT zone_id, SUM(report_count)::INT AS active_reports, MAX(newest) AS last_updated -- all reports of the zone together, and the moment of the very last one
    FROM active -- again from the grouped reports
    GROUP BY zone_id -- one row per zone
  ), -- end of totals
  leaving AS ( -- fifth named part: drivers who are just leaving
    SELECT zone_id, COUNT(*)::INT AS leaving_count -- count the notices of each zone
    FROM leaving_notices -- filled by leavingController.js
    WHERE expires_at > now() -- a notice ends after 5 minutes
    GROUP BY zone_id -- one row per zone
  ), -- end of leaving
  scheduled AS ( -- sixth named part (2.1): planned closures of ramps that apply at this moment
    SELECT DISTINCT ON (rs.zone_id) rs.zone_id, rs.ends_at, rs.note -- at most one entry per zone, with its end and its note
    FROM ramp_schedules rs CROSS JOIN local_now ln -- CROSS JOIN puts the current time next to every entry, so the next lines can compare them
    WHERE rs.weekday = ln.weekday -- today is the right weekday ...
      AND ln.clock >= rs.starts_at -- ... and the closure has begun ...
      AND ln.clock < rs.ends_at -- ... and is not over yet
    ORDER BY rs.zone_id, rs.ends_at DESC -- if two entries overlap, take the one that ends later
  ) -- end of scheduled
  SELECT z.*, -- the main query: z.* means all columns of the zones table
         CASE WHEN z.has_ramp AND s.zone_id IS NOT NULL THEN 'closed' -- CASE is SQL's "if": a planned closure counts only for zones that have a ramp
              ELSE COALESCE(w.status, 'unknown') END AS status, -- COALESCE takes the first value that is not empty: the winning status, or the word unknown
         (z.has_ramp AND s.zone_id IS NOT NULL)    AS closed_by_schedule, -- tells the page WHY the zone is closed
         to_char(s.ends_at, 'HH24:MI')              AS scheduled_until, -- to_char writes the time as hours and minutes
         s.note                                     AS scheduled_note, -- the reason the admin entered, if any
         COALESCE(t.active_reports, 0)              AS active_reports, -- zones without reports have no row in "totals"; show 0 for them
         t.last_updated, -- used by the pages for "5 min ago"
         COALESCE(l.leaving_count, 0)               AS leaving_count -- the same trick for zones where nobody is leaving
  FROM zones z -- every zone appears, with or without reports
  LEFT JOIN winner    w ON w.zone_id = z.id -- LEFT JOIN keeps the zone even if there is no matching row
  LEFT JOIN totals    t ON t.zone_id = z.id -- add the totals
  LEFT JOIN leaving   l ON l.zone_id = z.id -- add the number of leaving drivers
  LEFT JOIN scheduled s ON s.zone_id = z.id -- add the planned closure
`; // the backtick ends the SQL text

/**
 * Build the zone query with optional filters.
 * @param {{id?: number, types?: string[], accessible?: boolean, maxPrice?: number|null, area?: string|null}} filters
 * @returns {{text: string, params: Array}} SQL text and its parameter values
 * Used by: server/controllers/dashboardController.js, server/controllers/zonesController.js
 */
export function buildZoneQuery(filters = {}) { // used by zonesController.js and dashboardController.js; "= {}" allows a call without filters. export = other files may import it
  const where = []; // collects the conditions as texts. const = a name whose value is set once
  const params = []; // collects the values; the condition texts only contain $1, $2 ... and never the values themselves

  if (filters.id) { // set by findZoneOr404 when one single zone is needed. if (condition) = do it only when the condition is true
    params.push(filters.id); // push adds the value at the end; its position is its number. .push() adds something at the end of the list
    where.push(`z.id = $${params.length}`); // params.length is now that number. The first "$" is a normal character, "${...}" inserts the number: "z.id = $1". `text ${value}` = a text with values put into it
  } // end of the id filter: } ends the "if" part
  if (filters.types?.length) { // "?." avoids an error when types is missing; an empty list (length 0) counts as false. ?. = stop without an error if the part before it is missing
    params.push(filters.types); // one parameter that is a whole list
    where.push(`z.type = ANY($${params.length}::TEXT[])`); // true when the zone's type is one of the list
  } // end of the type filter: } ends the "if" part
  if (filters.accessible) { // the filter "Only with accessible spots"
    where.push('z.is_accessible'); // the column is true or false itself, so it is already a complete condition
  } // end of the accessible filter: } ends the "if" part
  if (filters.maxPrice !== null && filters.maxPrice !== undefined) { // checked against null and undefined, because the limit 0 (= only free) must work and 0 counts as false. && = and. !== = is not the same
    params.push(filters.maxPrice); // the limit in KM
    where.push(`z.price_per_hour <= $${params.length}`); // a zone without a known price has NULL there; a comparison with NULL is never true, so such zones are left out
  } // end of the price filter: } ends the "if" part
  if (filters.area) { // 2.4: filled by the area select on the map page
    params.push(filters.area); // the name, e.g. 'Pejton'
    where.push(`z.area = $${params.length}`); // exactly the same text
  } // end of the area filter: } ends the "if" part

  const text = `${ZONE_STATUS_SQL} -- put the big query and the filters together; only our own texts are inserted here, never user input
    ${where.length ? `WHERE ${where.join(' AND ')}` : ''} -- with at least one condition: the word WHERE and all of them joined with AND; otherwise nothing
    ORDER BY z.name`; // sorted by name
  return { text, params }; // short for { text: text, params: params }; db.js receives both. return = the result of the function
} // end of buildZoneQuery: } ends the function buildZoneQuery

/**
 * Convert a database row to the camelCase JSON shape used by the API.
 * @param {object} row one row of the query above
 * @returns {object} the zone as the frontend expects it
 * Used by: server/controllers/dashboardController.js, server/controllers/zonesController.js
 */
export function toZone(row) { // used by zonesController.js and dashboardController.js; other controllers get their zones through findZoneOr404 in zonesController.js
  return { // translates database names (price_per_hour) into JavaScript names (pricePerHour)
    id: row.id, // number of the zone, used in addresses such as /zones/3
    name: row.name, // name as shown on the map
    area: row.area ?? null, // 2.4: "?? null" makes sure the field always exists
    lat: row.lat, // north-south position
    lng: row.lng, // east-west position
    type: row.type, // one of 'free', 'paid', 'private' and (2.5) 'unknown'
    access: row.access, // 2.5: 'public', 'customers' or 'residents'; bestSpot.js in the frontend suggests only public places
    pricePerHour: row.price_per_hour ?? null, // 2.4: null means "price not known" and is shown like that
    timeLimitMinutes: row.time_limit_minutes, // used as the first choice of the parking timer
    paymentMethods: row.payment_methods, // e.g. ['cash', 'card']; an empty list means "not entered yet"
    paymentNote: row.payment_note ?? null, // 2.2: how to pay, in the admin's words
    isAccessible: row.is_accessible, // true or false: does it have spots for people with disabilities?
    accessibleSpots: row.accessible_spots ?? null, // 2.1: how many of them, if known
    hasRamp: row.has_ramp, // only zones with a ramp can be reported as closed
    status: row.status ?? 'unknown', // the result of the calculation above
    scheduledClosure: row.closed_by_schedule // 2.1: "condition ? a : b" over three lines: is a planned closure active?
      ? { until: row.scheduled_until, note: row.scheduled_note ?? null } // then an object with its end and its reason
      : null, // otherwise null
    activeReports: row.active_reports ?? 0, // how many reports the status is based on
    lastUpdated: row.last_updated ?? null, // null when there are no active reports
    leavingCount: row.leaving_count ?? 0, // shown as "2 leaving"
  }; // end of the returned object: } ends the object, the semicolon ends the command
} // end of toZone: } ends the function toZone
