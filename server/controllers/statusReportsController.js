/**
 * statusReportsController.js - status reports ("free / crowded / full", plus
 * "closed" for zones with a ramp) and the trust point updates they cause.
 *
 * Uses: server/controllers/zonesController.js, server/db.js, server/utils/httpError.js,
 *    server/utils/liveEvents.js, server/utils/trust.js, server/utils/validate.js
 * Used by: server/routes/statusReports.js
 */
import { query, withUserLock } from '../db.js'; // query sends one SQL command; withUserLock runs several commands as ONE unit and lets only one request of the same user in at a time (server/db.js). import { a } from file = take the part with the name a out of that file
import { validate, idParam } from '../utils/validate.js'; // validate checks the fields of a request, idParam checks an id from the address, e.g. the 5 in /zone/5 (server/utils/validate.js)
import { tooMany, badRequest } from '../utils/httpError.js'; // tooMany makes a 429 error ("too often"), badRequest a 400 error ("something is wrong with what you sent")
import { trustDelta, trustLevel } from '../utils/trust.js'; // trustDelta says how many points an older report wins or loses; trustLevel turns points into a level name (server/utils/trust.js)
import { findZoneOr404 } from './zonesController.js'; // loads a zone with its current status, or answers 404 if it does not exist; "./" means: in this same folder
import { broadcast } from '../utils/liveEvents.js'; // broadcast tells every open browser tab that something changed (server/utils/liveEvents.js), so maps update without reloading

export const REPORT_STATUSES = ['free', 'crowded', 'full', 'closed']; // the four words a driver may report. validate() below refuses all others, and the database has the same rule (schema.sql). export = other files may import it. const = a name whose value is set once
const REPORT_LIFETIME_MINUTES = 30; // after 30 minutes a report is too old to be true and is ignored; the row stays in the table for the statistics
const COOLDOWN_MINUTES = 5; // the same user must wait 5 minutes before reporting the same zone again; otherwise one person could decide the status alone or collect points

/**
 * Compare the new report with other users' active reports on the same zone
 * and adjust their trust points (rules in server/utils/trust.js).
 * Runs inside the same transaction as the insert.
 * @param {import('pg').PoolClient} client the transaction's connection
 * @param {number} zoneId the zone
 * @param {number} reporterId the user sending the new report
 * @param {string} newStatus the new report's status
 */
async function applyTrustPoints(client, zoneId, reporterId, newStatus) { // a private helper (no "export"). client = the connection of the running transaction, so this work is undone too if something later fails. async = a function that may wait with await; it gives back a promise
  const { rows } = await client.query( // this uses client.query, not query: it has to run inside the same transaction. await = wait for the answer before going on. const { a, b } = x takes the parts a and b out of the object x
    `SELECT user_id, status FROM status_reports -- user_id = who reported, status = what they said
     WHERE zone_id = $1 AND user_id <> $2 AND expires_at > now()`, // three conditions: this zone, <> means "not equal" (not the reporter themself), and the end time still lies in the future
    [zoneId, reporterId], // the values: $1 = the zone, $2 = the user who is reporting now
  ); // end of query: ) ends client.query(, the semicolon ends the command

  const deltas = new Map(); // a Map stores pairs "key -> value"; here user id -> points to add. One user can appear several times in rows. new Map() = a list of pairs: key and value
  for (const row of rows) { // for ... of goes through the list; row is one earlier report at a time. for (... of list) = do this once for every element
    const delta = trustDelta(row.status, newStatus); // +1 when both saw the same, -1 when they contradict each other, 0 when neither can be said (rules in trust.js)
    if (delta !== 0) deltas.set(row.user_id, (deltas.get(row.user_id) ?? 0) + delta); // !== 0 means "not zero". get() reads the sum so far, ?? 0 starts at zero the first time, set() stores the new sum. if (condition) = do it only when the condition is true
  } // end of the loop: } ends the loop
  if (deltas.size === 0) return; // size = number of entries. Nobody is affected, so "return" leaves the function without touching the database. === = is exactly the same. return = leave the function here

  await client.query( // one single UPDATE for all users is faster than one per user
    `UPDATE users u SET trust_points = GREATEST(0, u.trust_points + d.delta) -- GREATEST(0, x) takes the bigger one of the two, so points can never fall below 0. u and d are short names for the two sources
     FROM unnest($1::INT[], $2::INT[]) AS d(user_id, delta) -- unnest turns two lists into a small table: 1st user with 1st change, 2nd user with 2nd change ... ::INT[] = "a list of whole numbers"
     WHERE u.id = d.user_id`, // connects each line of that small table with the right user
    [[...deltas.keys()], [...deltas.values()]], // "..." spreads the keys/values of the Map into normal lists: $1 = all user ids, $2 = all changes, in the same order. ... = copy all parts into here
  ); // end of query: ) ends client.query(, the semicolon ends the command
} // end of applyTrustPoints: } ends the function applyTrustPoints

/**
 * POST /api/status-reports { zoneId, status } (logged-in users)
 * Used by: server/routes/statusReports.js
 */
export async function createStatusReport(req, res) { // called by routes/statusReports.js for POST /api/status-reports; the buttons are in ZoneDetails.jsx, QuickReport.jsx (map popup) and ParkingDialog.jsx
  const data = validate(req.body, { // only the two fields listed here are accepted; the user comes from the login (req.user), never from the request body. validate(input, rules) checks the input (server/utils/validate.js)
    zoneId: { type: 'int', required: true, min: 1, max: 2147483647 }, // a whole number of at least 1; 2147483647 is the biggest number that fits into the database type INT
    status: { type: 'enum', required: true, values: REPORT_STATUSES }, // "enum" = one of a fixed list of words
  }); // end of validate: } ends the object, ) ends validate(, the semicolon ends the command
  const zone = await findZoneOr404(data.zoneId); // loads the zone and stops with 404 if there is no such zone
  if (data.status === 'closed' && !zone.hasRamp) { // && = and. "closed" means the ramp is down, so it makes no sense for a zone without a ramp. ! = not
    throw badRequest('This zone has no ramp, so it cannot be reported as closed.', { status: 'closed_not_allowed' }); // 400 plus the name of the field with a reason, so the page can show the right text. throw = stop here and report an error
  } // end of the ramp check: } ends the "if" part

  const report = await withUserLock(req.user.id, async (client) => { // everything inside runs as one unit: either all steps are saved or none. 2.6: the lock makes a double click wait, so two reports cannot both pass the check below. (x) => y = a short function: it gets x and gives back y
    const recent = await client.query( // look for a report by this same user in this same zone
      `SELECT 1 FROM status_reports -- SELECT 1 means: we do not need any data, only whether a row is found
       WHERE zone_id = $1 AND user_id = $2 AND created_at > clock_timestamp() - make_interval(mins => $3) -- clock_timestamp() is the real time right now (now() would be the start of the transaction, before waiting for the lock); make_interval builds "5 minutes"
       LIMIT 1`, // stop searching after the first hit
      [data.zoneId, req.user.id, COOLDOWN_MINUTES], // the values: $1 = zone, $2 = user, $3 = 5
    ); // end of query: ) ends client.query(, the semicolon ends the command
    if (recent.rowCount > 0) { // rowCount = number of rows found; more than 0 means: reported less than 5 minutes ago
      throw tooMany('REPORT_COOLDOWN', `You can report this zone again in ${COOLDOWN_MINUTES} minutes.`); // "throw" leaves the function and cancels the transaction; the browser gets status 429 and shows the text for REPORT_COOLDOWN. `text ${value}` = a text with values put into it
    } // end of the cooldown check: } ends the "if" part

    await applyTrustPoints(client, data.zoneId, req.user.id, data.status); // first the points of the earlier reporters, because the new report must not be compared with itself
    const { rows } = await client.query( // now save the report itself
      `INSERT INTO status_reports (zone_id, user_id, status, expires_at) -- the four columns we fill; id and created_at are filled in by the database
       VALUES ($1, $2, $3, now() + make_interval(mins => $4)) -- now() + 30 minutes = the moment from which this report no longer counts
       RETURNING id, zone_id, status, created_at, expires_at`, // the saved row comes back at once
      [data.zoneId, req.user.id, data.status, REPORT_LIFETIME_MINUTES], // the values: $1 = zone, $2 = user, $3 = status, $4 = 30
    ); // end of query: ) ends client.query(, the semicolon ends the command
    return rows[0]; // what is returned here becomes the variable "report" outside withUserLock
  }); // end of the transaction: } ends the function, ) ends withUserLock(, the semicolon ends the command

  broadcast('zones', { zoneId: data.zoneId }); // sent only after everything is safely saved. All open tabs then ask the server for the zones again (LiveUpdatesContext.jsx receives it)
  res.status(201).json({ // 201 = "Created"; the object below is sent as JSON. .json() sends or reads an object as JSON text. .status(n) sets the number of the answer: 200 = fine, 201 = made, 204 = done, 4xx = your mistake, 5xx = our mistake
    report: { // the saved report, with names in the style of JavaScript (zoneId instead of zone_id)
      id: report.id, // the number of the report in the database
      zoneId: report.zone_id, // the zone it belongs to
      status: report.status, // the reported word: free, crowded, full or closed
      createdAt: report.created_at, // when it was saved
      expiresAt: report.expires_at, // when it stops counting
    }, // end of report: } ends the object, the comma says that something follows
    zone: await findZoneOr404(data.zoneId), // the status is calculated again from all active reports, so the page can show it without asking a second time
  }); // end of res.json: } ends the object, ) ends json(, the semicolon ends the command
} // end of createStatusReport: } ends the function createStatusReport

/**
 * GET /api/status-reports/zone/:zoneId - active reports of one zone (public).
 * Used by: server/routes/statusReports.js
 */
export async function listActiveForZone(req, res) { // called by GET /api/status-reports/zone/5. Everybody may read it, no login needed. export = other files may import it
  const zoneId = idParam(req.params.zoneId); // idParam turns the text "5" from the address into the number 5, or answers 400 for something like "abc"
  await findZoneOr404(zoneId); // the result is not needed, only the 404 if the zone does not exist
  const { rows } = await query( // read the reports together with the points of the person who sent them. await = wait for the answer before going on. query(sql, values) sends the command to PostgreSQL (server/db.js)
    `SELECT sr.id, sr.status, sr.created_at, sr.expires_at, u.trust_points -- sr = short name for status_reports, u = short name for users
     FROM status_reports sr JOIN users u ON u.id = sr.user_id -- JOIN puts two tables side by side: each report with the user whose id fits
     WHERE sr.zone_id = $1 AND sr.expires_at > now() -- only this zone, and only reports that have not run out
     ORDER BY sr.created_at DESC`, // DESC = descending: the newest is first
    [zoneId], // $1 = the zone id
  ); // end of query: ) ends query(, the semicolon ends the command
  res.json({ // no status is set, so it is 200 "OK"
    reports: rows.map((r) => ({ // map() makes a new list by changing every element; r is one database row. .map() makes a new list by doing something with every element
      id: r.id, // the number of the report
      status: r.status, // the reported status
      createdAt: r.created_at, // when it was sent
      expiresAt: r.expires_at, // when it stops counting
      reporterTrustLevel: trustLevel(r.trust_points).key, // only "new", "reliable" or "trusted" is sent, never the name: nobody can see who reported what
    })), // end of map: } ends the object, ) ends the result of the short function, ) ends rows.map(, the comma says that something follows
  }); // end of res.json: } ends the object, ) ends res.json(, the semicolon ends the command
} // end of listActiveForZone: } ends the function listActiveForZone
