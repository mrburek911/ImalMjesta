/**
 * adminController.js - monthly municipality report as CSV (admin only).
 * GET /api/admin/export?type=problems|zones&month=YYYY-MM
 */
import { query } from '../db.js'; // database helper
import { validate } from '../utils/validate.js'; // input validation
import { badRequest } from '../utils/httpError.js'; // 400 error
import { toCsv } from '../utils/csv.js'; // CSV builder

const MONTH_RE = /^(\d{4})-(0[1-9]|1[0-2])$/; // "2026-12": 4-digit year, month 01-12

/**
 * The current month as "YYYY-MM" (used when no month is given).
 * @returns {string} e.g. "2026-12"
 */
function currentMonth() { // default for the month field
  return new Date().toISOString().slice(0, 7); // first 7 characters of e.g. "2026-12-05T..."
} // end of currentMonth

// Month boundaries in LOCAL time: "November" means 1 Nov 00:00 to 1 Dec 00:00
// in Sarajevo, not in UTC. $1 = year, $2 = month.
const MONTH_START_SQL = `(make_date($1, $2, 1)::TIMESTAMP AT TIME ZONE 'Europe/Sarajevo')`; // first moment of the month
const MONTH_END_SQL = `((make_date($1, $2, 1) + INTERVAL '1 month')::TIMESTAMP AT TIME ZONE 'Europe/Sarajevo')`; // first moment of the next month

/**
 * CSV of all problem reports of one month.
 * @param {number} year e.g. 2026
 * @param {number} month 1 ... 12
 * @returns {Promise<string>} CSV text
 */
async function problemsCsv(year, month) { // the "problems" export
  const { rows } = await query( // reporters are identified by id only: no names or e-mails leave the system
    `SELECT p.id, to_char(p.created_at AT TIME ZONE 'Europe/Sarajevo', 'YYYY-MM-DD HH24:MI') AS created_local, -- local date/time as text
            z.id AS zone_id, z.name AS zone_name, p.category, p.status, p.description, -- report fields
            p.user_id -- reporter id
     FROM problem_reports p JOIN zones z ON z.id = p.zone_id -- report + zone
     WHERE p.created_at >= ${MONTH_START_SQL} AND p.created_at < ${MONTH_END_SQL} -- inside the month
     ORDER BY p.created_at`, // oldest first
    [year, month], // $1, $2
  ); // end of query
  return toCsv(rows, [ // the columns of the file
    { header: 'report_id', value: (r) => r.id }, // report number
    { header: 'created_at_local', value: (r) => r.created_local }, // local date/time
    { header: 'zone_id', value: (r) => r.zone_id }, // zone number
    { header: 'zone_name', value: (r) => r.zone_name }, // zone name
    { header: 'category', value: (r) => r.category }, // category
    { header: 'status', value: (r) => r.status }, // handling status
    { header: 'description', value: (r) => r.description }, // the user's text (protected against formulas)
    { header: 'reporter_id', value: (r) => r.user_id }, // reporter number only
  ]); // end of toCsv
} // end of problemsCsv

/**
 * CSV with statistics per zone for one month.
 * @param {number} year e.g. 2026
 * @param {number} month 1 ... 12
 * @returns {Promise<string>} CSV text
 */
async function zonesCsv(year, month) { // the "zones" export
  const { rows } = await query( // sub-queries per zone keep the two counts independent (no join blow-up)
    `SELECT z.id, z.name, z.area, z.type, z.access, z.price_per_hour, z.time_limit_minutes, -- zone fields (2.4: + area, 2.5: + access)
            array_to_string(z.payment_methods, ' ') AS payment_methods, z.is_accessible, z.accessible_spots, z.has_ramp, -- more zone fields
            sr.total, sr.free, sr.crowded, sr.full, sr.closed, -- status report counts
            pr.problems, pr.unresolved -- problem counts
     FROM zones z -- every zone
     CROSS JOIN LATERAL ( -- status reports of this zone in the month
        SELECT COUNT(*)::INT AS total, -- all
               COUNT(*) FILTER (WHERE status = 'free')::INT    AS free, -- free
               COUNT(*) FILTER (WHERE status = 'crowded')::INT AS crowded, -- crowded
               COUNT(*) FILTER (WHERE status = 'full')::INT    AS full, -- full
               COUNT(*) FILTER (WHERE status = 'closed')::INT  AS closed -- closed
        FROM status_reports -- reports
        WHERE zone_id = z.id AND created_at >= ${MONTH_START_SQL} AND created_at < ${MONTH_END_SQL} -- this zone, this month
     ) sr -- name of the result
     CROSS JOIN LATERAL ( -- problem reports of this zone in the month
        SELECT COUNT(*)::INT AS problems, -- all
               COUNT(*) FILTER (WHERE status <> 'resolved')::INT AS unresolved -- not resolved
        FROM problem_reports -- problems
        WHERE zone_id = z.id AND created_at >= ${MONTH_START_SQL} AND created_at < ${MONTH_END_SQL} -- this zone, this month
     ) pr -- name of the result
     ORDER BY z.name`, // alphabetical
    [year, month], // $1, $2
  ); // end of query
  const share = (part, total) => (total ? `${Math.round((part / total) * 100)}%` : ''); // percentage text, empty if no reports
  return toCsv(rows, [ // the columns of the file
    { header: 'zone_id', value: (r) => r.id }, // zone number
    { header: 'zone_name', value: (r) => r.name }, // zone name
    { header: 'area', value: (r) => r.area ?? '' }, // 2.4: part of Ilidža or empty
    { header: 'type', value: (r) => r.type }, // type
    { header: 'access', value: (r) => r.access }, // 2.5: who may park there
    { header: 'price_per_hour_km', value: (r) => r.price_per_hour?.toFixed(2) ?? '' }, // price with 2 decimals (2.4: empty = not known)
    { header: 'time_limit_minutes', value: (r) => r.time_limit_minutes ?? '' }, // limit or empty
    { header: 'payment_methods', value: (r) => r.payment_methods }, // methods separated by spaces
    { header: 'accessible', value: (r) => (r.is_accessible ? 'yes' : 'no') }, // accessible?
    { header: 'accessible_spots', value: (r) => r.accessible_spots ?? '' }, // 2.1: number of accessible spots or empty
    { header: 'has_ramp', value: (r) => (r.has_ramp ? 'yes' : 'no') }, // ramp?
    { header: 'status_reports', value: (r) => r.total }, // all reports
    { header: 'reports_free', value: (r) => r.free }, // free
    { header: 'reports_crowded', value: (r) => r.crowded }, // crowded
    { header: 'reports_full', value: (r) => r.full }, // full
    { header: 'reports_closed', value: (r) => r.closed }, // closed
    { header: 'share_full', value: (r) => share(r.full, r.total) }, // share of "full"
    { header: 'problem_reports', value: (r) => r.problems }, // problems
    { header: 'problems_unresolved', value: (r) => r.unresolved }, // open problems
  ]); // end of toCsv
} // end of zonesCsv

/** GET /api/admin/export?type=problems|zones&month=YYYY-MM (admin) */
export async function exportCsv(req, res) { // admin only
  const q = validate(req.query, { // check the query string
    type: { type: 'enum', required: true, values: ['problems', 'zones'] }, // which export
    month: { type: 'string', max: 7, default: currentMonth() }, // which month (default: this month)
  }); // end of validate
  const match = MONTH_RE.exec(q.month); // check the "YYYY-MM" shape
  if (!match) throw badRequest('Month must look like 2026-11.', { month: 'invalid' }); // wrong shape: 400
  const [year, month] = [Number(match[1]), Number(match[2])]; // the numbers

  const csv = q.type === 'problems' ? await problemsCsv(year, month) : await zonesCsv(year, month); // build the file
  res.setHeader('Content-Type', 'text/csv; charset=utf-8'); // it is a CSV file
  res.setHeader('Content-Disposition', `attachment; filename="imalmjesta-${q.type}-${q.month}.csv"`); // download with this name
  res.send(csv); // send it
} // end of exportCsv
