/**
 * "Leaving now" notices: a driver about to free a spot tells others.
 * Notices live 5 minutes. The map polls GET /api/leaving every 30 seconds.
 */
import { query } from '../db.js';
import { validate } from '../utils/validate.js';
import { findZoneOr404 } from './zonesController.js';

const NOTICE_LIFETIME_MINUTES = 5;
const DEFAULT_RADIUS_METERS = 1000;

/** POST /api/leaving  { zoneId } */
export async function createLeavingNotice(req, res) {
  const data = validate(req.body, {
    zoneId: { type: 'int', required: true, min: 1, max: 2147483647 },
  });
  const zone = await findZoneOr404(data.zoneId);

  // A driver can only leave one place at a time: end any earlier notice.
  await query(
    'UPDATE leaving_notices SET expires_at = now() WHERE user_id = $1 AND expires_at > now()',
    [req.user.id],
  );
  const { rows } = await query(
    `INSERT INTO leaving_notices (zone_id, user_id, expires_at)
     VALUES ($1, $2, now() + make_interval(mins => $3))
     RETURNING id, zone_id, created_at, expires_at`,
    [zone.id, req.user.id, NOTICE_LIFETIME_MINUTES],
  );
  const n = rows[0];
  res.status(201).json({
    notice: { id: n.id, zoneId: n.zone_id, zoneName: zone.name, createdAt: n.created_at, expiresAt: n.expires_at },
  });
}

/**
 * GET /api/leaving?lat=..&lng=..&radius=..
 * Without coordinates all active notices are returned. With coordinates only
 * those within `radius` metres (default 1 km), using the haversine formula
 * (earth radius 6 371 000 m) - accurate enough for a city.
 */
export async function listLeavingNotices(req, res) {
  const q = validate(req.query, {
    lat: { type: 'number', min: -90, max: 90 },
    lng: { type: 'number', min: -180, max: 180 },
    radius: { type: 'int', min: 50, max: 10000, default: DEFAULT_RADIUS_METERS },
  });
  const hasPosition = q.lat !== null && q.lng !== null;

  const { rows } = await query(
    `SELECT * FROM (
       SELECT n.id, n.zone_id, z.name AS zone_name, z.lat, z.lng, n.created_at, n.expires_at,
              CASE WHEN $1::FLOAT8 IS NULL THEN NULL ELSE
                2 * 6371000 * asin(sqrt(
                  power(sin(radians(z.lat::FLOAT8 - $1::FLOAT8) / 2), 2) +
                  cos(radians($1::FLOAT8)) * cos(radians(z.lat::FLOAT8)) *
                  power(sin(radians(z.lng::FLOAT8 - $2::FLOAT8) / 2), 2)))
              END AS distance_m
       FROM leaving_notices n JOIN zones z ON z.id = n.zone_id
       WHERE n.expires_at > now()
     ) t
     WHERE distance_m IS NULL OR distance_m <= $3
     ORDER BY created_at DESC`,
    [hasPosition ? q.lat : null, hasPosition ? q.lng : null, q.radius],
  );

  res.json({
    notices: rows.map((r) => ({
      id: r.id,
      zoneId: r.zone_id,
      zoneName: r.zone_name,
      lat: r.lat,
      lng: r.lng,
      createdAt: r.created_at,
      expiresAt: r.expires_at,
      distanceMeters: r.distance_m === null ? null : Math.round(r.distance_m),
    })),
  });
}
