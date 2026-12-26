/**
 * problemReportsController.js - problem reports: accessible-spot misuse,
 * broken meters, missing signs, overcharging ... Created by drivers,
 * handled by the admin/municipality.
 */
import { query } from '../db.js'; // database helper
import { validate, idParam } from '../utils/validate.js'; // input validation
import { HttpError, notFound, tooMany } from '../utils/httpError.js'; // error helpers (404, 429, and 2.2: custom codes)
import { removeUpload } from '../middleware/upload.js'; // deletes an uploaded photo
import path from 'node:path'; // 2.2: joins folder and file names
import { PRIVATE_DIR } from '../config.js'; // 2.2: the #_NOT_FOR_GITHUB folder (photo paths are relative to it)

export const PROBLEM_CATEGORIES = [ // allowed categories (same as the database rule)
  'accessible_misuse', // car without permit on an accessible spot
  'accessible_blocked', // accessible spot blocked
  'broken_meter', // ticket machine / meter broken
  'missing_sign', // sign missing or unclear
  'overcharging', // charged too much
  'unclear_pricing', // price not clear
  'other', // anything else
]; // end of PROBLEM_CATEGORIES
export const PROBLEM_STATUSES = ['open', 'in_progress', 'resolved']; // allowed handling statuses
const MAX_REPORTS_PER_HOUR = 10; // spam protection per user

/**
 * Convert a database row to the API shape.
 * @param {object} row a problem_reports row (with zone_name, maybe reporter fields)
 * @param {{includeReporter?: boolean}} [options] add reporter name and e-mail (admin only)
 * @returns {object} the problem report
 */
function toProblem(row, { includeReporter = false } = {}) { // used by every function below
  return { // build the object
    id: row.id, // number
    zoneId: row.zone_id, // zone
    zoneName: row.zone_name, // zone name
    category: row.category, // category key
    description: row.description, // the user's text
    photoUrl: row.photo_path ? `/${row.photo_path}` : null, // served under /uploads (logged-in users only)
    afterPhotoUrl: row.after_photo_path ? `/${row.after_photo_path}` : null, // 2.2: the admin's "after" photo (or null)
    afterPhotoAt: row.after_photo_at ?? null, // 2.2: when the "after" photo was added
    status: row.status, // open / in_progress / resolved
    createdAt: row.created_at, // when
    ...(includeReporter && { reporterName: row.reporter_name, reporterEmail: row.reporter_email }), // only for the admin list
  }; // end of the object
} // end of toProblem

/** POST /api/problem-reports (multipart: zoneId, category, description, photo?) */
export async function createProblemReport(req, res) { // logged-in users
  try { // if anything fails, the uploaded photo must be deleted
    const data = validate(req.body, { // check the form fields
      zoneId: { type: 'int', required: true, min: 1, max: 2147483647 }, // which zone
      category: { type: 'enum', required: true, values: PROBLEM_CATEGORIES }, // what kind of problem
      description: { type: 'string', required: true, min: 5, max: 1000 }, // what happened
    }); // end of validate

    const zone = await query('SELECT id FROM zones WHERE id = $1', [data.zoneId]); // does the zone exist?
    if (zone.rowCount === 0) throw notFound('Zone not found.'); // no: 404

    const recent = await query( // how many reports did this user send in the last hour?
      `SELECT COUNT(*)::INT AS n FROM problem_reports -- count
       WHERE user_id = $1 AND created_at > now() - INTERVAL '1 hour'`, // this user, last hour
      [req.user.id], // $1
    ); // end of query
    if (recent.rows[0].n >= MAX_REPORTS_PER_HOUR) { // limit reached
      throw tooMany('TOO_MANY_REQUESTS', 'Too many problem reports in the last hour.'); // 429
    } // end of the limit check

    const photoPath = req.file ? `uploads/${req.file.filename}` : null; // relative path of the photo, if any
    const { rows } = await query( // save the report
      `INSERT INTO problem_reports (zone_id, user_id, category, description, photo_path) -- columns
       VALUES ($1, $2, $3, $4, $5) -- values
       RETURNING *`, // give back the saved row
      [data.zoneId, req.user.id, data.category, data.description, photoPath], // the values
    ); // end of query
    res.status(201).json({ report: toProblem(rows[0]) }); // 201 Created
  } catch (err) { // something failed
    await removeUpload(req.file); // never keep an orphaned photo
    throw err; // pass the error on
  } // end of try/catch
} // end of createProblemReport

/** GET /api/problem-reports/mine - the logged-in user's own reports. */
export async function listMine(req, res) { // logged-in users
  const { rows } = await query( // own reports with the zone name
    `SELECT p.*, z.name AS zone_name -- all report columns + zone name
     FROM problem_reports p JOIN zones z ON z.id = p.zone_id -- join the zone
     WHERE p.user_id = $1 -- only this user
     ORDER BY p.created_at DESC`, // newest first
    [req.user.id], // $1
  ); // end of query
  res.json({ reports: rows.map((r) => toProblem(r)) }); // send them
} // end of listMine

/** GET /api/problem-reports?status=open (admin) - all reports, with the reporter. */
export async function listAll(req, res) { // admin only
  const q = validate(req.query, { status: { type: 'enum', values: PROBLEM_STATUSES } }); // optional status filter
  const { rows } = await query( // all reports with zone and reporter
    `SELECT p.*, z.name AS zone_name, u.name AS reporter_name, u.email AS reporter_email -- fields
     FROM problem_reports p -- reports
     JOIN zones z ON z.id = p.zone_id -- + zone
     JOIN users u ON u.id = p.user_id -- + reporter
     WHERE ($1::TEXT IS NULL OR p.status = $1) -- no filter, or the chosen status
     ORDER BY (p.status = 'resolved'), p.created_at DESC`, // unresolved first, then newest first
    [q.status], // $1 (may be null)
  ); // end of query
  res.json({ reports: rows.map((r) => toProblem(r, { includeReporter: true })) }); // send them with reporter details
} // end of listAll

/** PATCH /api/problem-reports/:id { status } (admin) */
export async function updateStatus(req, res) { // admin only
  const id = idParam(req.params.id); // which report
  const data = validate(req.body, { status: { type: 'enum', required: true, values: PROBLEM_STATUSES } }); // the new status
  const { rows } = await query( // change it
    `UPDATE problem_reports SET status = $1 WHERE id = $2 -- set the new status
     RETURNING *`, // give back the updated row
    [data.status, id], // $1, $2
  ); // end of query
  if (!rows[0]) throw notFound('Problem report not found.'); // no such report
  res.json({ report: toProblem(rows[0]) }); // send it
} // end of updateStatus

/**
 * 2.2: POST /api/problem-reports/:id/after-photo (admin, multipart field "photo").
 * Adds the "after" photo to a resolved problem, replacing an older one.
 */
export async function uploadAfterPhoto(req, res) { // admin only
  try { // if anything fails, the uploaded photo must be deleted
    const id = idParam(req.params.id); // which report
    if (!req.file) throw new HttpError(400, 'VALIDATION_ERROR', 'A photo is required.', { photo: 'required' }); // the photo is required here
    const current = await query('SELECT status, after_photo_path FROM problem_reports WHERE id = $1', [id]); // the report as it is now
    if (current.rowCount === 0) throw notFound('Problem report not found.'); // no such report
    if (current.rows[0].status !== 'resolved') { // only fixed problems get an "after" photo
      throw new HttpError(400, 'NOT_RESOLVED', 'Set the problem to "resolved" before adding an after photo.'); // 400 with its own code
    } // end of the status check
    const { rows } = await query( // save the new photo path and time, and read the zone name
      `WITH updated AS ( -- step 1: the change
         UPDATE problem_reports SET after_photo_path = $1, after_photo_at = now() -- the new "after" photo
         WHERE id = $2 RETURNING * -- this report; give back the row
       ) -- end of step 1
       SELECT updated.*, z.name AS zone_name -- step 2: the row + its zone name
       FROM updated JOIN zones z ON z.id = updated.zone_id`, // join the zone
      [`uploads/${req.file.filename}`, id], // $1 relative path, $2 id
    ); // end of query
    const old = current.rows[0].after_photo_path; // the replaced photo (if any)
    res.json({ report: toProblem(rows[0]) }); // the updated report
    if (old) await removeUpload({ path: path.join(PRIVATE_DIR, old) }); // then delete the old file (e.g. #_NOT_FOR_GITHUB/uploads/x.jpg); removeUpload never throws
  } catch (err) { // something failed
    await removeUpload(req.file); // never keep an orphaned photo
    throw err; // pass the error on
  } // end of try/catch
} // end of uploadAfterPhoto
