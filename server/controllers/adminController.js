/**
 * Monthly municipality report as CSV (admin only).
 * GET /api/admin/export?type=problems|zones&month=YYYY-MM
 */
import { query } from '../db.js';
import { validate } from '../utils/validate.js';
import { badRequest } from '../utils/httpError.js';
import { toCsv } from '../utils/csv.js';

const MONTH_RE = /^(\d{4})-(0[1-9]|1[0-2])$/;

function currentMonth() {
  return new Date().toISOString().slice(0, 7);
}

/**
 * Month boundaries are calculated in SQL in local time, so "November"
 * means 1 Nov 00:00 to 1 Dec 00:00 in Sarajevo, not in UTC.
 */
const MONTH_START_SQL = `(make_date($1, $2, 1)::TIMESTAMP AT TIME ZONE 'Europe/Sarajevo')`;
const MONTH_END_SQL = `((make_date($1, $2, 1) + INTERVAL '1 month')::TIMESTAMP AT TIME ZONE 'Europe/Sarajevo')`;

async function problemsCsv(year, month) {
  // Reporter is identified by id only: no names or e-mails leave the system.
  const { rows } = await query(
    `SELECT p.id, to_char(p.created_at AT TIME ZONE 'Europe/Sarajevo', 'YYYY-MM-DD HH24:MI') AS created_local,
            z.id AS zone_id, z.name AS zone_name, p.category, p.status, p.description,
            (p.photo_path IS NOT NULL) AS has_photo, p.user_id
     FROM problem_reports p JOIN zones z ON z.id = p.zone_id
     WHERE p.created_at >= ${MONTH_START_SQL} AND p.created_at < ${MONTH_END_SQL}
     ORDER BY p.created_at`,
    [year, month],
  );
  return toCsv(rows, [
    { header: 'report_id', value: (r) => r.id },
    { header: 'created_at_local', value: (r) => r.created_local },
    { header: 'zone_id', value: (r) => r.zone_id },
    { header: 'zone_name', value: (r) => r.zone_name },
    { header: 'category', value: (r) => r.category },
    { header: 'status', value: (r) => r.status },
    { header: 'description', value: (r) => r.description },
    { header: 'has_photo', value: (r) => (r.has_photo ? 'yes' : 'no') },
    { header: 'reporter_id', value: (r) => r.user_id },
  ]);
}

async function zonesCsv(year, month) {
  // Sub-queries per zone keep the two COUNTs independent (no join blow-up).
  const { rows } = await query(
    `SELECT z.id, z.name, z.type, z.price_per_hour, z.time_limit_minutes,
            array_to_string(z.payment_methods, ' ') AS payment_methods, z.is_accessible, z.has_ramp,
            sr.total, sr.free, sr.crowded, sr.full, sr.closed,
            pr.problems, pr.unresolved
     FROM zones z
     CROSS JOIN LATERAL (
        SELECT COUNT(*)::INT AS total,
               COUNT(*) FILTER (WHERE status = 'free')::INT    AS free,
               COUNT(*) FILTER (WHERE status = 'crowded')::INT AS crowded,
               COUNT(*) FILTER (WHERE status = 'full')::INT    AS full,
               COUNT(*) FILTER (WHERE status = 'closed')::INT  AS closed
        FROM status_reports
        WHERE zone_id = z.id AND created_at >= ${MONTH_START_SQL} AND created_at < ${MONTH_END_SQL}
     ) sr
     CROSS JOIN LATERAL (
        SELECT COUNT(*)::INT AS problems,
               COUNT(*) FILTER (WHERE status <> 'resolved')::INT AS unresolved
        FROM problem_reports
        WHERE zone_id = z.id AND created_at >= ${MONTH_START_SQL} AND created_at < ${MONTH_END_SQL}
     ) pr
     ORDER BY z.name`,
    [year, month],
  );
  const share = (part, total) => (total ? `${Math.round((part / total) * 100)}%` : '');
  return toCsv(rows, [
    { header: 'zone_id', value: (r) => r.id },
    { header: 'zone_name', value: (r) => r.name },
    { header: 'type', value: (r) => r.type },
    { header: 'price_per_hour_km', value: (r) => r.price_per_hour.toFixed(2) },
    { header: 'time_limit_minutes', value: (r) => r.time_limit_minutes ?? '' },
    { header: 'payment_methods', value: (r) => r.payment_methods },
    { header: 'accessible', value: (r) => (r.is_accessible ? 'yes' : 'no') },
    { header: 'has_ramp', value: (r) => (r.has_ramp ? 'yes' : 'no') },
    { header: 'status_reports', value: (r) => r.total },
    { header: 'reports_free', value: (r) => r.free },
    { header: 'reports_crowded', value: (r) => r.crowded },
    { header: 'reports_full', value: (r) => r.full },
    { header: 'reports_closed', value: (r) => r.closed },
    { header: 'share_full', value: (r) => share(r.full, r.total) },
    { header: 'problem_reports', value: (r) => r.problems },
    { header: 'problems_unresolved', value: (r) => r.unresolved },
  ]);
}

export async function exportCsv(req, res) {
  const q = validate(req.query, {
    type: { type: 'enum', required: true, values: ['problems', 'zones'] },
    month: { type: 'string', max: 7, default: currentMonth() },
  });
  const match = MONTH_RE.exec(q.month);
  if (!match) throw badRequest('Month must look like 2026-11.', { month: 'invalid' });
  const [year, month] = [Number(match[1]), Number(match[2])];

  const csv = q.type === 'problems' ? await problemsCsv(year, month) : await zonesCsv(year, month);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="imalmjesta-${q.type}-${q.month}.csv"`);
  res.send(csv);
}
