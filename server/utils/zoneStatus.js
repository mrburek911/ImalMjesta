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
 */
import { TRUST_WEIGHT_SQL, FRESHNESS_SQL } from './trust.js'; // the two parts of a report's weight

// The shared query. Filters (WHERE) and ORDER BY are added by buildZoneQuery().
const ZONE_STATUS_SQL = ` -- the query text starts here
  WITH local_now AS ( -- the current weekday and clock time in Sarajevo
    SELECT EXTRACT(ISODOW FROM now() AT TIME ZONE 'Europe/Sarajevo')::INT AS weekday, -- 1 = Monday ... 7 = Sunday
           (now() AT TIME ZONE 'Europe/Sarajevo')::TIME                   AS clock -- e.g. 14:35:10
  ), -- end of local_now
  active AS ( -- active reports grouped per zone and status
    SELECT sr.zone_id, sr.status, -- group key
           SUM(${TRUST_WEIGHT_SQL} * ${FRESHNESS_SQL}) AS weight, -- total weight of this status in this zone
           COUNT(*)                                   AS report_count, -- how many reports
           MAX(sr.created_at)                         AS newest -- time of the newest report (used for ties)
    FROM status_reports sr -- all reports
    JOIN users u ON u.id = sr.user_id -- the reporter, for the trust points
    WHERE sr.expires_at > now() -- only reports that have not expired
    GROUP BY sr.zone_id, sr.status -- one row per zone + status
  ), -- end of active
  winner AS ( -- the winning status per zone
    SELECT DISTINCT ON (zone_id) zone_id, status -- keep only the first row of each zone ...
    FROM active -- ... from the grouped reports ...
    ORDER BY zone_id, weight DESC, newest DESC -- ... where "first" = highest weight, then newest
  ), -- end of winner
  totals AS ( -- report count and last update per zone
    SELECT zone_id, SUM(report_count)::INT AS active_reports, MAX(newest) AS last_updated -- totals over all statuses
    FROM active -- from the grouped reports
    GROUP BY zone_id -- one row per zone
  ), -- end of totals
  leaving AS ( -- number of active "leaving now" notices per zone
    SELECT zone_id, COUNT(*)::INT AS leaving_count -- count per zone
    FROM leaving_notices -- all notices
    WHERE expires_at > now() -- only active ones
    GROUP BY zone_id -- one row per zone
  ), -- end of leaving
  scheduled AS ( -- 2.1: ramp schedule entries that apply right now
    SELECT DISTINCT ON (rs.zone_id) rs.zone_id, rs.ends_at, rs.note -- one entry per zone ...
    FROM ramp_schedules rs CROSS JOIN local_now ln -- ... compare each entry with the current local time ...
    WHERE rs.weekday = ln.weekday -- ... same weekday ...
      AND ln.clock >= rs.starts_at -- ... already started ...
      AND ln.clock < rs.ends_at -- ... and not yet ended
    ORDER BY rs.zone_id, rs.ends_at DESC -- if entries overlap, show the one that ends last
  ) -- end of scheduled
  SELECT z.*, -- every column of the zone
         CASE WHEN z.has_ramp AND s.zone_id IS NOT NULL THEN 'closed' -- planned closure wins
              ELSE COALESCE(w.status, 'unknown') END AS status, -- otherwise the reports decide ('unknown' if none)
         (z.has_ramp AND s.zone_id IS NOT NULL)    AS closed_by_schedule, -- TRUE while a schedule entry applies
         to_char(s.ends_at, 'HH24:MI')              AS scheduled_until, -- e.g. '18:00' (NULL if no entry)
         s.note                                     AS scheduled_note, -- the entry's note (may be NULL)
         COALESCE(t.active_reports, 0)              AS active_reports, -- 0 when there are no reports
         t.last_updated, -- time of the newest active report (NULL if none)
         COALESCE(l.leaving_count, 0)               AS leaving_count -- 0 when nobody is leaving
  FROM zones z -- start from every zone ...
  LEFT JOIN winner    w ON w.zone_id = z.id -- ... add its winning status (if any)
  LEFT JOIN totals    t ON t.zone_id = z.id -- ... add its report totals (if any)
  LEFT JOIN leaving   l ON l.zone_id = z.id -- ... add its leaving count (if any)
  LEFT JOIN scheduled s ON s.zone_id = z.id -- ... add a current schedule entry (if any)
`; // the query text ends here

/**
 * Build the zone query with optional filters.
 * @param {{id?: number, types?: string[], accessible?: boolean, maxPrice?: number|null, area?: string|null}} filters
 * @returns {{text: string, params: Array}} SQL text and its parameter values
 */
export function buildZoneQuery(filters = {}) { // used by the list and the detail routes
  const where = []; // conditions, joined with AND
  const params = []; // values for $1, $2 ...

  if (filters.id) { // only one zone
    params.push(filters.id); // add the id as the next parameter
    where.push(`z.id = $${params.length}`); // e.g. "z.id = $1"
  } // end of the id filter
  if (filters.types?.length) { // only some zone types
    params.push(filters.types); // the array of types
    where.push(`z.type = ANY($${params.length}::TEXT[])`); // the type is one of the array items
  } // end of the type filter
  if (filters.accessible) { // only accessible zones
    where.push('z.is_accessible'); // no parameter needed
  } // end of the accessible filter
  if (filters.maxPrice !== null && filters.maxPrice !== undefined) { // a price limit was given (0 is valid!)
    params.push(filters.maxPrice); // the limit
    where.push(`z.price_per_hour <= $${params.length}`); // cheaper or equal (2.4: leaves out zones whose price is not known)
  } // end of the price filter
  if (filters.area) { // 2.4: only one part of Ilidža
    params.push(filters.area); // the area name
    where.push(`z.area = $${params.length}`); // exactly this area
  } // end of the area filter

  const text = `${ZONE_STATUS_SQL} -- the shared query
    ${where.length ? `WHERE ${where.join(' AND ')}` : ''} -- the filters (if any)
    ORDER BY z.name`; // alphabetical order
  return { text, params }; // the caller runs it with query(text, params)
} // end of buildZoneQuery

/**
 * Convert a database row to the camelCase JSON shape used by the API.
 * @param {object} row one row of the query above
 * @returns {object} the zone as the frontend expects it
 */
export function toZone(row) { // used everywhere a zone is returned
  return { // build the object field by field
    id: row.id, // zone number
    name: row.name, // zone name
    area: row.area ?? null, // 2.4: part of Ilidža, or null when not entered
    lat: row.lat, // latitude
    lng: row.lng, // longitude
    type: row.type, // 'free' | 'paid' | 'private' | 'unknown' (2.5)
    access: row.access, // 2.5: 'public' | 'customers' | 'residents'
    pricePerHour: row.price_per_hour ?? null, // KM per hour (2.4: null = price not known)
    timeLimitMinutes: row.time_limit_minutes, // maximum stay, or null
    paymentMethods: row.payment_methods, // e.g. ['cash', 'card']
    paymentNote: row.payment_note ?? null, // 2.2: how to pay, in the admin's words (or null)
    isAccessible: row.is_accessible, // has accessible spots?
    accessibleSpots: row.accessible_spots ?? null, // 2.1: number of accessible spots, or null
    hasRamp: row.has_ramp, // can be closed by a ramp?
    status: row.status ?? 'unknown', // derived status
    scheduledClosure: row.closed_by_schedule // 2.1: details of a planned closure that applies now ...
      ? { until: row.scheduled_until, note: row.scheduled_note ?? null } // ... until when, and why
      : null, // ... or null when there is none
    activeReports: row.active_reports ?? 0, // number of active reports
    lastUpdated: row.last_updated ?? null, // newest active report time
    leavingCount: row.leaving_count ?? 0, // number of "leaving now" notices
  }; // end of the returned object
} // end of toZone
