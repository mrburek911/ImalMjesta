/**
 * Zones: public listing/details, admin create/update/delete.
 */
import { query } from '../db.js';
import { validate, idParam } from '../utils/validate.js';
import { badRequest, notFound } from '../utils/httpError.js';
import { buildZoneQuery, toZone } from '../utils/zoneStatus.js';
import { trustLevel } from '../utils/trust.js';

export const ZONE_TYPES = ['free', 'paid', 'private'];
export const PAYMENT_METHODS = ['cash', 'card', 'sms', 'ticket_machine', 'mobile_app'];

/** GET /api/zones?type=free,paid&accessible=true&maxPrice=2 */
export async function listZones(req, res) {
  const filters = validate(req.query, {
    type: { type: 'enumList', values: ZONE_TYPES },
    accessible: { type: 'bool', default: false },
    maxPrice: { type: 'number', min: 0, max: 1000 },
  });
  const { text, params } = buildZoneQuery({
    types: filters.type,
    accessible: filters.accessible,
    maxPrice: filters.maxPrice,
  });
  const { rows } = await query(text, params);
  res.json({ zones: rows.map(toZone) });
}

/** Load one zone with its derived status, or throw 404. */
export async function findZoneOr404(id) {
  const { text, params } = buildZoneQuery({ id });
  const { rows } = await query(text, params);
  if (!rows[0]) throw notFound('Zone not found.');
  return toZone(rows[0]);
}

/**
 * GET /api/zones/:id - zone plus its active reports and open problem count.
 * Reporter names are not exposed, only their trust level.
 */
export async function getZone(req, res) {
  const id = idParam(req.params.id);
  const zone = await findZoneOr404(id);

  const [reports, problems] = await Promise.all([
    query(
      `SELECT sr.id, sr.status, sr.created_at, sr.expires_at, u.trust_points
       FROM status_reports sr JOIN users u ON u.id = sr.user_id
       WHERE sr.zone_id = $1 AND sr.expires_at > now()
       ORDER BY sr.created_at DESC`,
      [id],
    ),
    query(
      `SELECT COUNT(*)::INT AS open_problems
       FROM problem_reports WHERE zone_id = $1 AND status <> 'resolved'`,
      [id],
    ),
  ]);

  res.json({
    zone: {
      ...zone,
      openProblems: problems.rows[0].open_problems,
      reports: reports.rows.map((r) => ({
        id: r.id,
        status: r.status,
        createdAt: r.created_at,
        expiresAt: r.expires_at,
        reporterTrustLevel: trustLevel(r.trust_points).key,
      })),
    },
  });
}

/** Shared validation for create and update (PUT replaces the whole zone). */
function validateZoneInput(body) {
  const data = validate(body, {
    name: { type: 'string', required: true, min: 2, max: 120 },
    lat: { type: 'number', required: true, min: -90, max: 90 },
    lng: { type: 'number', required: true, min: -180, max: 180 },
    type: { type: 'enum', required: true, values: ZONE_TYPES },
    pricePerHour: { type: 'number', min: 0, max: 1000, default: 0 },
    timeLimitMinutes: { type: 'int', min: 1, max: 10080 },
    paymentMethods: { type: 'enumList', values: PAYMENT_METHODS, default: [] },
    isAccessible: { type: 'bool', default: false },
    hasRamp: { type: 'bool', default: false },
  });
  // Mirrors the database CHECK so the user gets a clear field error.
  if (data.type === 'free' && data.pricePerHour > 0) {
    throw badRequest('A free zone cannot have a price.', { pricePerHour: 'free_zone_has_price' });
  }
  return data;
}

function zoneParams(d) {
  return [d.name, d.lat, d.lng, d.type, d.pricePerHour, d.timeLimitMinutes, d.paymentMethods, d.isAccessible, d.hasRamp];
}

/** POST /api/zones (admin) */
export async function createZone(req, res) {
  const data = validateZoneInput(req.body);
  const { rows } = await query(
    `INSERT INTO zones (name, lat, lng, type, price_per_hour, time_limit_minutes, payment_methods, is_accessible, has_ramp)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING id`,
    zoneParams(data),
  );
  res.status(201).json({ zone: await findZoneOr404(rows[0].id) });
}

/** PUT /api/zones/:id (admin) */
export async function updateZone(req, res) {
  const id = idParam(req.params.id);
  const data = validateZoneInput(req.body);
  const { rowCount } = await query(
    `UPDATE zones SET name = $1, lat = $2, lng = $3, type = $4, price_per_hour = $5,
            time_limit_minutes = $6, payment_methods = $7, is_accessible = $8, has_ramp = $9
     WHERE id = $10`,
    [...zoneParams(data), id],
  );
  if (rowCount === 0) throw notFound('Zone not found.');
  res.json({ zone: await findZoneOr404(id) });
}

/** DELETE /api/zones/:id (admin) - reports for the zone are removed by ON DELETE CASCADE. */
export async function deleteZone(req, res) {
  const id = idParam(req.params.id);
  const { rowCount } = await query('DELETE FROM zones WHERE id = $1', [id]);
  if (rowCount === 0) throw notFound('Zone not found.');
  res.status(204).end();
}
