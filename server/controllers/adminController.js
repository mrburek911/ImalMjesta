/**
 * adminController.js - monthly municipality report as CSV (admin only).
 * GET /api/admin/export?type=problems|zones&month=YYYY-MM
 *
 * Uses: server/db.js, server/utils/csv.js, server/utils/httpError.js, server/utils/validate.js
 * Used by: server/routes/admin.js
 */
import { query } from '../db.js'; // sends one SQL command to PostgreSQL (server/db.js). import { a } from file = take the part with the name a out of that file
import { validate } from '../utils/validate.js'; // checks the fields of the address (server/utils/validate.js)
import { badRequest } from '../utils/httpError.js'; // makes a 400 error (server/utils/httpError.js)
import { toCsv } from '../utils/csv.js'; // turns rows into the text of a CSV file, which Excel can open (server/utils/csv.js)

const MONTH_RE = /^(\d{4})-(0[1-9]|1[0-2])$/; // a pattern: ^ = start, \d{4} = four digits, - = a dash, 0[1-9] = 01 to 09, | = or, 1[0-2] = 10 to 12, $ = end. The two pairs of brackets remember the year and the month. /.../ = a pattern that a text can be compared with

/**
 * The current month as "YYYY-MM" (used when no month is given).
 * @returns {string} e.g. "2026-12"
 */
function currentMonth() { // a private helper
  return new Date().toISOString().slice(0, 7); // toISOString gives "2026-12-05T10:15:00.000Z"; slice(0, 7) keeps the first 7 characters. (Universal time: in the first one or two hours of a month this is still the old month). new Date() = a moment in time
} // end of currentMonth: } ends the function currentMonth

// Month boundaries in LOCAL time: "November" means 1 Nov 00:00 to 1 Dec 00:00
// in Sarajevo, not in UTC. $1 = year, $2 = month.
const MONTH_START_SQL = `(make_date($1, $2, 1)::TIMESTAMP AT TIME ZONE 'Europe/Sarajevo')`; // make_date builds the 1st of the month, AT TIME ZONE says that it is midnight in Sarajevo. Fixed text of ours, inserted into the queries below. const = a name whose value is set once
const MONTH_END_SQL = `((make_date($1, $2, 1) + INTERVAL '1 month')::TIMESTAMP AT TIME ZONE 'Europe/Sarajevo')`; // + 1 month gives the 1st of the next month, also from December to January

/**
 * CSV of all problem reports of one month.
 * @param {number} year e.g. 2026
 * @param {number} month 1 ... 12
 * @returns {Promise<string>} CSV text
 */
async function problemsCsv(year, month) { // a private helper for exportCsv; "async" because it waits for the database
  const { rows } = await query( // names and e-mails of drivers are deliberately not read: only a number leaves the system. await = wait for the answer before going on. query(sql, values) sends the command to PostgreSQL (server/db.js)
    `SELECT p.id, to_char(p.created_at AT TIME ZONE 'Europe/Sarajevo', 'YYYY-MM-DD HH24:MI') AS created_local, -- the time as text in local time, for example 2026-12-05 14:30
            z.id AS zone_id, z.name AS zone_name, p.category, p.status, p.description, -- the zone, the kind of problem, how far it is, and the text
            p.user_id -- a number instead of a name
     FROM problem_reports p JOIN zones z ON z.id = p.zone_id -- each report with its zone
     WHERE p.created_at >= ${MONTH_START_SQL} AND p.created_at < ${MONTH_END_SQL} -- >= start and < start of the next month = exactly this month, without gaps or doubles
     ORDER BY p.created_at`, // the oldest first, like in a diary
    [year, month], // $1 = year, $2 = month (used inside the two inserted pieces)
  ); // end of query: ) ends query(, the semicolon ends the command
  return toCsv(rows, [ // each object below is one column: header = its title, value = a function that takes the text out of a row. return = the result of the function
    { header: 'report_id', value: (r) => r.id }, // r = one row. (x) => y = a short function: it gets x and gives back y
    { header: 'created_at_local', value: (r) => r.created_local }, // when it was reported
    { header: 'zone_id', value: (r) => r.zone_id }, // the number of the zone
    { header: 'zone_name', value: (r) => r.zone_name }, // the name of the zone
    { header: 'category', value: (r) => r.category }, // the kind of problem
    { header: 'status', value: (r) => r.status }, // open, in_progress or resolved
    { header: 'description', value: (r) => r.description }, // csv.js puts a ' in front of texts that start with = + - @, so Excel does not run them as a formula
    { header: 'reporter_id', value: (r) => r.user_id }, // only the number of the reporter
  ]); // end of toCsv: ] ends the list, ) ends toCsv(, the semicolon ends the command
} // end of problemsCsv: } ends the function problemsCsv

/**
 * CSV with statistics per zone for one month.
 * @param {number} year e.g. 2026
 * @param {number} month 1 ... 12
 * @returns {Promise<string>} CSV text
 */
async function zonesCsv(year, month) { // the second export: one row for each zone
  const { rows } = await query( // the two counts are made separately. With normal JOINs every report would be combined with every problem and counted several times. const { a, b } = x takes the parts a and b out of the object x
    `SELECT z.id, z.name, z.area, z.type, z.access, z.price_per_hour, z.time_limit_minutes, -- the data of the zone
            array_to_string(z.payment_methods, ' ') AS payment_methods, z.is_accessible, z.accessible_spots, z.has_ramp, -- array_to_string turns a list into text: "card sms"
            sr.total, sr.free, sr.crowded, sr.full, sr.closed, -- comes from the first LATERAL part below
            pr.problems, pr.unresolved -- comes from the second LATERAL part below
     FROM zones z -- every zone, also those without reports
     CROSS JOIN LATERAL ( -- LATERAL = run this SELECT once for each zone; it may use z.id
        SELECT COUNT(*)::INT AS total, -- all reports of the month
               COUNT(*) FILTER (WHERE status = 'free')::INT    AS free, -- only "free"
               COUNT(*) FILTER (WHERE status = 'crowded')::INT AS crowded, -- only "crowded"
               COUNT(*) FILTER (WHERE status = 'full')::INT    AS full, -- only "full"
               COUNT(*) FILTER (WHERE status = 'closed')::INT  AS closed -- only "closed"
        FROM status_reports -- the table with the reports
        WHERE zone_id = z.id AND created_at >= ${MONTH_START_SQL} AND created_at < ${MONTH_END_SQL} -- this zone, from the first moment of the month to before the first moment of the next
     ) sr -- "sr" is the name used above
     CROSS JOIN LATERAL ( -- the same again for the problems
        SELECT COUNT(*)::INT AS problems, -- all problems of the month
               COUNT(*) FILTER (WHERE status <> 'resolved')::INT AS unresolved -- those that are not finished
        FROM problem_reports -- the table with the problems
        WHERE zone_id = z.id AND created_at >= ${MONTH_START_SQL} AND created_at < ${MONTH_END_SQL} -- the same zone and the same month
     ) pr -- "pr" is the name used above
     ORDER BY z.name`, // sorted by name
    [year, month], // $1 = year, $2 = month
  ); // end of query: ) ends query(, the semicolon ends the command
  const share = (part, total) => (total ? `${Math.round((part / total) * 100)}%` : ''); // a small function: part / total x 100, rounded, plus the sign "%". If total is 0 the text is empty, because dividing by 0 is impossible. a ? b : c = if a is true take b, otherwise c. Math.round = the nearest whole number
  return toCsv(rows, [ // the 19 columns of the file, from left to right
    { header: 'zone_id', value: (r) => r.id }, // the number of the zone
    { header: 'zone_name', value: (r) => r.name }, // the name of the zone
    { header: 'area', value: (r) => r.area ?? '' }, // 2.4: ?? '' = empty text instead of the word "null"
    { header: 'type', value: (r) => r.type }, // free, paid, private or unknown
    { header: 'access', value: (r) => r.access }, // 2.5: public, customers or residents
    { header: 'price_per_hour_km', value: (r) => r.price_per_hour?.toFixed(2) ?? '' }, // 2.4: toFixed(2) writes 2 as "2.00"; ?. skips it if there is no price, and the cell stays empty
    { header: 'time_limit_minutes', value: (r) => r.time_limit_minutes ?? '' }, // minutes, or empty for no limit
    { header: 'payment_methods', value: (r) => r.payment_methods }, // for example "card sms"
    { header: 'accessible', value: (r) => (r.is_accessible ? 'yes' : 'no') }, // true/false becomes yes/no, which is easier to read in a table
    { header: 'accessible_spots', value: (r) => r.accessible_spots ?? '' }, // 2.1: the number, or empty if it is not known
    { header: 'has_ramp', value: (r) => (r.has_ramp ? 'yes' : 'no') }, // yes or no
    { header: 'status_reports', value: (r) => r.total }, // all reports in the month
    { header: 'reports_free', value: (r) => r.free }, // only "free"
    { header: 'reports_crowded', value: (r) => r.crowded }, // only "crowded"
    { header: 'reports_full', value: (r) => r.full }, // only "full"
    { header: 'reports_closed', value: (r) => r.closed }, // only "closed"
    { header: 'share_full', value: (r) => share(r.full, r.total) }, // for example "35%"
    { header: 'problem_reports', value: (r) => r.problems }, // all problems in the month
    { header: 'problems_unresolved', value: (r) => r.unresolved }, // the ones that are not finished
  ]); // end of toCsv: ] ends the list, ) ends toCsv(, the semicolon ends the command
} // end of zonesCsv: } ends the function zonesCsv

/**
 * GET /api/admin/export?type=problems|zones&month=YYYY-MM (admin)
 * Used by: server/routes/admin.js
 */
export async function exportCsv(req, res) { // called by GET /api/admin/export, from the download button on AdminPage.jsx; routes/admin.js lets only the admin through. async = a function that may wait with await; it gives back a promise
  const q = validate(req.query, { // two fields. validate(input, rules) checks the input (server/utils/validate.js)
    type: { type: 'enum', required: true, values: ['problems', 'zones'] }, // which of the two files
    month: { type: 'string', max: 7, default: currentMonth() }, // at most 7 characters; the present month if nothing is sent
  }); // end of validate: } ends the object, ) ends validate(, the semicolon ends the command
  const match = MONTH_RE.exec(q.month); // exec gives the remembered parts, or null if the text does not fit the pattern
  if (!match) throw badRequest('Month must look like 2026-11.', { month: 'invalid' }); // for example "2026-13": 400. throw = stop here and report an error. ! = not
  const [year, month] = [Number(match[1]), Number(match[2])]; // match[1] is the first pair of brackets (year), match[2] the second (month); Number turns text into a number. [a, b] = takes the first and the second element out of a list

  const csv = q.type === 'problems' ? await problemsCsv(year, month) : await zonesCsv(year, month); // the condition decides which of the two functions above is used. await = wait for the answer before going on. === = is exactly the same
  res.setHeader('Content-Type', 'text/csv; charset=utf-8'); // tells the browser what kind of file it is; utf-8 keeps č, ć, š, đ, ž correct
  res.setHeader('Content-Disposition', `attachment; filename="imalmjesta-${q.type}-${q.month}.csv"`); // "attachment" = save it instead of showing it. The name is safe, because type and month have been checked above. `text ${value}` = a text with values put into it
  res.send(csv); // send() sends the text itself, not JSON
} // end of exportCsv: } ends the function exportCsv
