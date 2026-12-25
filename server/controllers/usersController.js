/**
 * Profile of the logged-in user: trust level and own reports.
 */
import { query } from '../db.js';
import { publicUser, trustLevel, TRUST_LEVELS } from '../utils/trust.js';

/** GET /api/users/me/profile */
export async function myProfile(req, res) {
  const [statusReports, problemReports] = await Promise.all([
    query(
      `SELECT sr.id, sr.zone_id, z.name AS zone_name, sr.status, sr.created_at,
              sr.expires_at, sr.expires_at > now() AS is_active
       FROM status_reports sr JOIN zones z ON z.id = sr.zone_id
       WHERE sr.user_id = $1
       ORDER BY sr.created_at DESC
       LIMIT 20`,
      [req.user.id],
    ),
    query(
      `SELECT p.id, p.zone_id, z.name AS zone_name, p.category, p.status, p.created_at
       FROM problem_reports p JOIN zones z ON z.id = p.zone_id
       WHERE p.user_id = $1
       ORDER BY p.created_at DESC`,
      [req.user.id],
    ),
  ]);

  const level = trustLevel(req.user.trust_points);
  const nextLevel = TRUST_LEVELS.find((l) => l.min === level.next) ?? null;

  res.json({
    user: publicUser(req.user),
    trust: {
      points: req.user.trust_points,
      level: level.key,
      levelMin: level.min,
      nextLevel: nextLevel?.key ?? null,
      nextLevelAt: level.next,
    },
    statusReports: statusReports.rows.map((r) => ({
      id: r.id,
      zoneId: r.zone_id,
      zoneName: r.zone_name,
      status: r.status,
      createdAt: r.created_at,
      expiresAt: r.expires_at,
      isActive: r.is_active,
    })),
    problemReports: problemReports.rows.map((r) => ({
      id: r.id,
      zoneId: r.zone_id,
      zoneName: r.zone_name,
      category: r.category,
      status: r.status,
      createdAt: r.created_at,
    })),
  });
}
