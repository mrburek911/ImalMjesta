/**
 * problemReportsController.js - problem reports about the place itself:
 * blocked accessible spots, broken meters, missing signs, unclear prices ...
 * Created by drivers, handled by the admin/municipality.
 * 2.3: no photos, and no reports about other people (reports are about places).
 *
 * Uses: server/db.js, server/utils/httpError.js, server/utils/validate.js
 * Used by: server/routes/problemReports.js
 */
import { query, withUserLock } from '../db.js'; // query sends one SQL command; withUserLock runs several as one unit, one request per user at a time (server/db.js). import { a } from file = take the part with the name a out of that file
import { validate, idParam } from '../utils/validate.js'; // validate checks the fields of a request, idParam an id in the address
import { notFound, tooMany } from '../utils/httpError.js'; // ready-made errors: notFound = 404, tooMany = 429

export const PROBLEM_CATEGORIES = [ // the list has to stay the same as the CHECK rule of problem_reports.category in db/schema.sql; the form in ReportPage.jsx offers the same words. export = other files may import it. const = a name whose value is set once
  'accessible_blocked', // somebody blocks a spot for people with a disability (the PLACE is reported, never a person)
  'broken_meter', // the machine or meter does not work
  'missing_sign', // a sign is missing or cannot be understood
  'unclear_pricing', // it is not clear how much parking costs
  'other', // everything that fits nowhere else; the description explains it
]; // end of PROBLEM_CATEGORIES: ] ends the list, the semicolon ends the command
export const PROBLEM_STATUSES = ['open', 'in_progress', 'resolved']; // open = new, in_progress = somebody works on it, resolved = done. Changed by the admin on AdminPage.jsx
const MAX_REPORTS_PER_HOUR = 10; // more than 10 reports in one hour is not normal use, it is spam

/**
 * Convert a database row to the API shape.
 * @param {object} row a problem_reports row (with zone_name, maybe reporter fields)
 * @param {{includeReporter?: boolean}} [options] add reporter name and e-mail (admin only)
 * @returns {object} the problem report
 */
function toProblem(row, { includeReporter = false } = {}) { // row = one database row. { includeReporter = false } = {} means: an optional second object; if nothing is given, the reporter is NOT included (the safe choice)
  return { // the object that will be sent as JSON. return = the result of the function
    id: row.id, // the number of the report
    zoneId: row.zone_id, // the zone it is about
    zoneName: row.zone_name, // the zone's name; missing (undefined, so not sent) when the query did not join the table zones
    category: row.category, // one of the five words above; the browser translates it
    description: row.description, // the text of the user. React shows it as plain text, so HTML inside it is harmless
    status: row.status, // how far the work is
    createdAt: row.created_at, // when it was sent
    ...(includeReporter && { reporterName: row.reporter_name, reporterEmail: row.reporter_email }), // "&&" gives the object only if includeReporter is true; "..." then puts its two fields into this object. With false nothing is added. So only listAll below reveals a name. ... = copy all parts into here
  }; // end of the object: } ends the object, the semicolon ends the command
} // end of toProblem: } ends the function toProblem

/**
 * POST /api/problem-reports (JSON: zoneId, category, description)
 * Used by: server/routes/problemReports.js
 */
export async function createProblemReport(req, res) { // called by POST /api/problem-reports, from the form in ReportPage.jsx. async = a function that may wait with await; it gives back a promise
  const data = validate(req.body, { // only these three fields are accepted. validate(input, rules) checks the input (server/utils/validate.js)
    zoneId: { type: 'int', required: true, min: 1, max: 2147483647 }, // the chosen zone, as a whole number
    category: { type: 'enum', required: true, values: PROBLEM_CATEGORIES }, // one word of the list above
    description: { type: 'string', required: true, min: 5, max: 1000 }, // between 5 and 1000 characters, so there is always a useful explanation
  }); // end of validate: } ends the object, ) ends validate(, the semicolon ends the command

  const zone = await query('SELECT id FROM zones WHERE id = $1', [data.zoneId]); // only the existence matters, so only the id is read. await = wait for the answer before going on. query(sql, values) sends the command to PostgreSQL (server/db.js)
  if (zone.rowCount === 0) throw notFound('Zone not found.'); // no row found: stop with 404. throw = stop here and report an error. === = is exactly the same

  const { rows } = await withUserLock(req.user.id, async (client) => { // the count and the insert are one unit. 2.6: without the lock, 20 requests at the same moment could all see "9 so far" and all be saved. const { a, b } = x takes the parts a and b out of the object x
    const recent = await client.query( // count first
      `SELECT COUNT(*)::INT AS n FROM problem_reports -- COUNT(*) counts rows; ::INT turns the result into a normal number; AS n gives it a name
       WHERE user_id = $1 AND created_at > now() - INTERVAL '1 hour'`, // INTERVAL '1 hour' = a length of time; now() minus it = one hour ago
      [req.user.id], // $1 = the logged-in user
    ); // end of query: ) ends client.query(, the semicolon ends the command
    if (recent.rows[0].n >= MAX_REPORTS_PER_HOUR) { // >= means "bigger than or equal": ten are allowed, the eleventh is refused. if (condition) = do it only when the condition is true
      throw tooMany('TOO_MANY_REQUESTS', 'Too many problem reports in the last hour.'); // stops, cancels the transaction and answers 429
    } // end of the limit check: } ends the "if" part

    return client.query( // the result of the INSERT becomes { rows } above
      `INSERT INTO problem_reports (zone_id, user_id, category, description) -- the columns we fill; status starts as "open" because of the DEFAULT in schema.sql
       VALUES ($1, $2, $3, $4) -- one placeholder for each column
       RETURNING *`, // * = all columns of the new row
      [data.zoneId, req.user.id, data.category, data.description], // the values, in the order of the columns
    ); // end of query: ) ends client.query(, the semicolon ends the command
  }); // end of withUserLock: } ends the function, ) ends withUserLock(, the semicolon ends the command
  res.status(201).json({ report: toProblem(rows[0]) }); // 201 = "Created", with the report in API shape (without the reporter's details). .json() sends or reads an object as JSON text. .status(n) sets the number of the answer: 200 = fine, 201 = made, 204 = done, 4xx = your mistake, 5xx = our mistake
} // end of createProblemReport: } ends the function createProblemReport

/**
 * GET /api/problem-reports/mine - the logged-in user's own reports.
 * Used by: server/routes/problemReports.js
 */
export async function listMine(req, res) { // called by GET /api/problem-reports/mine
  const { rows } = await query( // read this user's reports
    `SELECT p.*, z.name AS zone_name -- p.* = all columns of problem_reports; the zone's name is added
     FROM problem_reports p JOIN zones z ON z.id = p.zone_id -- connects each report with its zone
     WHERE p.user_id = $1 -- $1 comes from the login, so nobody can ask for the reports of somebody else
     ORDER BY p.created_at DESC`, // the newest first
    [req.user.id], // $1 = the logged-in user
  ); // end of query: ) ends query(, the semicolon ends the command
  res.json({ reports: rows.map((r) => toProblem(r)) }); // (r) => toProblem(r) is a small function without a name; it is used for every row. .map() makes a new list by doing something with every element. (x) => y = a short function: it gets x and gives back y
} // end of listMine: } ends the function listMine

/**
 * GET /api/problem-reports?status=open (admin) - all reports, with the reporter.
 * Used by: server/routes/problemReports.js
 */
export async function listAll(req, res) { // called by GET /api/problem-reports; requireRole('admin') in routes/problemReports.js lets only the admin through. export = other files may import it
  const q = validate(req.query, { status: { type: 'enum', values: PROBLEM_STATUSES } }); // q.status is one of the three words, or null when no filter is chosen on the admin page
  const { rows } = await query( // here two tables are added: the zone and the reporter
    `SELECT p.*, z.name AS zone_name, u.name AS reporter_name, u.email AS reporter_email -- AS gives the columns clear names, because both tables have a column "name"
     FROM problem_reports p -- the reports themselves
     JOIN zones z ON z.id = p.zone_id -- plus the zone of each report
     JOIN users u ON u.id = p.user_id -- plus the person who sent it
     WHERE ($1::TEXT IS NULL OR p.status = $1) -- if $1 is empty, the first half is true for every row, so nothing is filtered out; ::TEXT tells PostgreSQL the type of an empty value
     ORDER BY (p.status = 'resolved'), p.created_at DESC`, // (p.status = 'resolved') is false or true, and false comes first: finished reports go to the bottom
    [q.status], // $1 = the filter or null
  ); // end of query: ) ends query(, the semicolon ends the command
  res.json({ reports: rows.map((r) => toProblem(r, { includeReporter: true })) }); // here includeReporter is true: the admin may need to ask the reporter something
} // end of listAll: } ends the function listAll

/**
 * PATCH /api/problem-reports/:id { status } (admin)
 * Used by: server/routes/problemReports.js
 */
export async function updateStatus(req, res) { // called by PATCH /api/problem-reports/12; PATCH = change a part of something
  const id = idParam(req.params.id); // the 12 from the address, checked and turned into a number
  const data = validate(req.body, { status: { type: 'enum', required: true, values: PROBLEM_STATUSES } }); // one of the three words, and it must be there
  const { rows } = await query( // write it into the database
    `UPDATE problem_reports SET status = $1 WHERE id = $2 -- only the row with this id is changed
     RETURNING *`, // give the changed row back, to send it to the page
    [data.status, id], // $1 = the new status, $2 = the report's id
  ); // end of query: ) ends query(, the semicolon ends the command
  if (!rows[0]) throw notFound('Problem report not found.'); // no row came back, so there is no report with this id: 404. ! = not
  res.json({ report: toProblem(rows[0]) }); // status 200 with the changed report
} // end of updateStatus: } ends the function updateStatus
