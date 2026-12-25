/**
 * Problem reports: accessible-spot misuse, broken meters, missing signs,
 * overcharging... Created by drivers, handled by the admin/municipality.
 */
import { query } from '../db.js';
import { validate, idParam } from '../utils/validate.js';
import { notFound, tooMany } from '../utils/httpError.js';
import { removeUpload } from '../middleware/upload.js';

export const PROBLEM_CATEGORIES = [
  'accessible_misuse',
  'accessible_blocked',
  'broken_meter',
  'missing_sign',
  'overcharging',
  'unclear_pricing',
  'other',
];
export const PROBLEM_STATUSES = ['open', 'in_progress', 'resolved'];
const MAX_REPORTS_PER_HOUR = 10;

function toProblem(row, { includeReporter = false } = {}) {
  return {
    id: row.id,
    zoneId: row.zone_id,
    zoneName: row.zone_name,
    category: row.category,
    description: row.description,
    // Served by Express under /uploads (logged-in users only).
    photoUrl: row.photo_path ? `/${row.photo_path}` : null,
    status: row.status,
    createdAt: row.created_at,
    ...(includeReporter && { reporterName: row.reporter_name, reporterEmail: row.reporter_email }),
  };
}

/** POST /api/problem-reports  (multipart: zoneId, category, description, photo?) */
export async function createProblemReport(req, res) {
  try {
    const data = validate(req.body, {
      zoneId: { type: 'int', required: true, min: 1, max: 2147483647 },
      category: { type: 'enum', required: true, values: PROBLEM_CATEGORIES },
      description: { type: 'string', required: true, min: 5, max: 1000 },
    });

    const zone = await query('SELECT id FROM zones WHERE id = $1', [data.zoneId]);
    if (zone.rowCount === 0) throw notFound('Zone not found.');

    const recent = await query(
      `SELECT COUNT(*)::INT AS n FROM problem_reports
       WHERE user_id = $1 AND created_at > now() - INTERVAL '1 hour'`,
      [req.user.id],
    );
    if (recent.rows[0].n >= MAX_REPORTS_PER_HOUR) {
      throw tooMany('TOO_MANY_REQUESTS', 'Too many problem reports in the last hour.');
    }

    const photoPath = req.file ? `uploads/${req.file.filename}` : null;
    const { rows } = await query(
      `INSERT INTO problem_reports (zone_id, user_id, category, description, photo_path)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, zone_id, category, description, photo_path, status, created_at`,
      [data.zoneId, req.user.id, data.category, data.description, photoPath],
    );
    res.status(201).json({ report: toProblem(rows[0]) });
  } catch (err) {
    // Never keep an orphaned photo if the report was not saved.
    await removeUpload(req.file);
    throw err;
  }
}

/** GET /api/problem-reports/mine */
export async function listMine(req, res) {
  const { rows } = await query(
    `SELECT p.*, z.name AS zone_name
     FROM problem_reports p JOIN zones z ON z.id = p.zone_id
     WHERE p.user_id = $1
     ORDER BY p.created_at DESC`,
    [req.user.id],
  );
  res.json({ reports: rows.map((r) => toProblem(r)) });
}

/** GET /api/problem-reports?status=open  (admin) */
export async function listAll(req, res) {
  const q = validate(req.query, { status: { type: 'enum', values: PROBLEM_STATUSES } });
  const { rows } = await query(
    `SELECT p.*, z.name AS zone_name, u.name AS reporter_name, u.email AS reporter_email
     FROM problem_reports p
     JOIN zones z ON z.id = p.zone_id
     JOIN users u ON u.id = p.user_id
     WHERE ($1::TEXT IS NULL OR p.status = $1)
     ORDER BY (p.status = 'resolved'), p.created_at DESC`,
    [q.status],
  );
  res.json({ reports: rows.map((r) => toProblem(r, { includeReporter: true })) });
}

/** PATCH /api/problem-reports/:id  { status }  (admin) */
export async function updateStatus(req, res) {
  const id = idParam(req.params.id);
  const data = validate(req.body, { status: { type: 'enum', required: true, values: PROBLEM_STATUSES } });
  const { rows } = await query(
    `UPDATE problem_reports SET status = $1 WHERE id = $2
     RETURNING id, zone_id, category, description, photo_path, status, created_at`,
    [data.status, id],
  );
  if (!rows[0]) throw notFound('Problem report not found.');
  res.json({ report: toProblem(rows[0]) });
}
