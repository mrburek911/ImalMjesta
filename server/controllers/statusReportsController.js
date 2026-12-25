/**
 * Status reports ("free / crowded / full", plus "closed" for zones with a
 * ramp) and trust point updates.
 */
import { query, withTransaction } from '../db.js';
import { validate, idParam } from '../utils/validate.js';
import { tooMany, badRequest } from '../utils/httpError.js';
import { trustDelta, trustLevel } from '../utils/trust.js';
import { findZoneOr404 } from './zonesController.js';

// 'closed' (ramp down) is only allowed for zones with a ramp (has_ramp).
export const REPORT_STATUSES = ['free', 'crowded', 'full', 'closed'];
const REPORT_LIFETIME_MINUTES = 30;
// One report per user per zone every 5 minutes: stops spam and point farming.
const COOLDOWN_MINUTES = 5;

/**
 * Compare the new report with other users' active reports on the same zone
 * and adjust their trust points (see server/utils/trust.js for the rules).
 * Runs inside the same transaction as the insert.
 */
async function applyTrustPoints(client, zoneId, reporterId, newStatus) {
  const { rows } = await client.query(
    `SELECT user_id, status FROM status_reports
     WHERE zone_id = $1 AND user_id <> $2 AND expires_at > now()`,
    [zoneId, reporterId],
  );

  // Sum the change per user (a user may have several active reports).
  const deltas = new Map();
  for (const row of rows) {
    const delta = trustDelta(row.status, newStatus);
    if (delta !== 0) deltas.set(row.user_id, (deltas.get(row.user_id) ?? 0) + delta);
  }
  if (deltas.size === 0) return;

  // One UPDATE for all affected users; GREATEST keeps points >= 0.
  await client.query(
    `UPDATE users u SET trust_points = GREATEST(0, u.trust_points + d.delta)
     FROM unnest($1::INT[], $2::INT[]) AS d(user_id, delta)
     WHERE u.id = d.user_id`,
    [[...deltas.keys()], [...deltas.values()]],
  );
}

/** POST /api/status-reports  { zoneId, status } */
export async function createStatusReport(req, res) {
  const data = validate(req.body, {
    zoneId: { type: 'int', required: true, min: 1, max: 2147483647 },
    status: { type: 'enum', required: true, values: REPORT_STATUSES },
  });
  const zone = await findZoneOr404(data.zoneId);
  if (data.status === 'closed' && !zone.hasRamp) {
    throw badRequest('This zone has no ramp, so it cannot be reported as closed.', { status: 'closed_not_allowed' });
  }

  const recent = await query(
    `SELECT 1 FROM status_reports
     WHERE zone_id = $1 AND user_id = $2 AND created_at > now() - make_interval(mins => $3)
     LIMIT 1`,
    [data.zoneId, req.user.id, COOLDOWN_MINUTES],
  );
  if (recent.rowCount > 0) {
    throw tooMany('REPORT_COOLDOWN', `You can report this zone again in ${COOLDOWN_MINUTES} minutes.`);
  }

  const report = await withTransaction(async (client) => {
    await applyTrustPoints(client, data.zoneId, req.user.id, data.status);
    const { rows } = await client.query(
      `INSERT INTO status_reports (zone_id, user_id, status, expires_at)
       VALUES ($1, $2, $3, now() + make_interval(mins => $4))
       RETURNING id, zone_id, status, created_at, expires_at`,
      [data.zoneId, req.user.id, data.status, REPORT_LIFETIME_MINUTES],
    );
    return rows[0];
  });

  // Return the freshly derived zone too, so the UI can update immediately.
  res.status(201).json({
    report: {
      id: report.id,
      zoneId: report.zone_id,
      status: report.status,
      createdAt: report.created_at,
      expiresAt: report.expires_at,
    },
    zone: await findZoneOr404(data.zoneId),
  });
}

/** GET /api/status-reports/zone/:zoneId - active reports only. */
export async function listActiveForZone(req, res) {
  const zoneId = idParam(req.params.zoneId);
  await findZoneOr404(zoneId);
  const { rows } = await query(
    `SELECT sr.id, sr.status, sr.created_at, sr.expires_at, u.trust_points
     FROM status_reports sr JOIN users u ON u.id = sr.user_id
     WHERE sr.zone_id = $1 AND sr.expires_at > now()
     ORDER BY sr.created_at DESC`,
    [zoneId],
  );
  res.json({
    reports: rows.map((r) => ({
      id: r.id,
      status: r.status,
      createdAt: r.created_at,
      expiresAt: r.expires_at,
      reporterTrustLevel: trustLevel(r.trust_points).key,
    })),
  });
}
