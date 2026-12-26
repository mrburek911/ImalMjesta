/**
 * statusReportsController.js - status reports ("free / crowded / full", plus
 * "closed" for zones with a ramp) and the trust point updates they cause.
 */
import { query, withUserLock } from '../db.js'; // database helpers
import { validate, idParam } from '../utils/validate.js'; // input validation
import { tooMany, badRequest } from '../utils/httpError.js'; // 429 and 400 errors
import { trustDelta, trustLevel } from '../utils/trust.js'; // trust rules
import { findZoneOr404 } from './zonesController.js'; // load a zone or 404
import { broadcast } from '../utils/liveEvents.js'; // 2.1: instant updates

export const REPORT_STATUSES = ['free', 'crowded', 'full', 'closed']; // allowed statuses ('closed' only with a ramp)
const REPORT_LIFETIME_MINUTES = 30; // a report counts for 30 minutes
const COOLDOWN_MINUTES = 5; // one report per user per zone every 5 minutes (stops spam and point farming)

/**
 * Compare the new report with other users' active reports on the same zone
 * and adjust their trust points (rules in server/utils/trust.js).
 * Runs inside the same transaction as the insert.
 * @param {import('pg').PoolClient} client the transaction's connection
 * @param {number} zoneId the zone
 * @param {number} reporterId the user sending the new report
 * @param {string} newStatus the new report's status
 */
async function applyTrustPoints(client, zoneId, reporterId, newStatus) { // called before the insert
  const { rows } = await client.query( // other users' active reports on this zone
    `SELECT user_id, status FROM status_reports -- who reported what
     WHERE zone_id = $1 AND user_id <> $2 AND expires_at > now()`, // same zone, other users, still active
    [zoneId, reporterId], // $1, $2
  ); // end of query

  const deltas = new Map(); // user id -> total change (a user may have several active reports)
  for (const row of rows) { // compare each earlier report with the new one
    const delta = trustDelta(row.status, newStatus); // +1, -1 or 0
    if (delta !== 0) deltas.set(row.user_id, (deltas.get(row.user_id) ?? 0) + delta); // add it up per user
  } // end of the loop
  if (deltas.size === 0) return; // nobody's points change

  await client.query( // one UPDATE for all affected users
    `UPDATE users u SET trust_points = GREATEST(0, u.trust_points + d.delta) -- never below 0
     FROM unnest($1::INT[], $2::INT[]) AS d(user_id, delta) -- turn the two arrays into rows
     WHERE u.id = d.user_id`, // match each row to its user
    [[...deltas.keys()], [...deltas.values()]], // $1 = user ids, $2 = changes
  ); // end of query
} // end of applyTrustPoints

/** POST /api/status-reports { zoneId, status } (logged-in users) */
export async function createStatusReport(req, res) { // send a new report
  const data = validate(req.body, { // check the input
    zoneId: { type: 'int', required: true, min: 1, max: 2147483647 }, // which zone
    status: { type: 'enum', required: true, values: REPORT_STATUSES }, // what the driver sees
  }); // end of validate
  const zone = await findZoneOr404(data.zoneId); // 404 if the zone does not exist
  if (data.status === 'closed' && !zone.hasRamp) { // 'closed' needs a ramp
    throw badRequest('This zone has no ramp, so it cannot be reported as closed.', { status: 'closed_not_allowed' }); // 400
  } // end of the ramp check

  const report = await withUserLock(req.user.id, async (client) => { // 2.6: check + trust update + insert together, one request at a time
    const recent = await client.query( // did this user report this zone in the last 5 minutes?
      `SELECT 1 FROM status_reports -- we only need to know if a row exists
       WHERE zone_id = $1 AND user_id = $2 AND created_at > clock_timestamp() - make_interval(mins => $3) -- same zone, same user, recent
       LIMIT 1`, // one row is enough
      [data.zoneId, req.user.id, COOLDOWN_MINUTES], // $1, $2, $3
    ); // end of query
    if (recent.rowCount > 0) { // yes: too soon
      throw tooMany('REPORT_COOLDOWN', `You can report this zone again in ${COOLDOWN_MINUTES} minutes.`); // 429
    } // end of the cooldown check

    await applyTrustPoints(client, data.zoneId, req.user.id, data.status); // reward or penalise earlier reporters
    const { rows } = await client.query( // save the new report
      `INSERT INTO status_reports (zone_id, user_id, status, expires_at) -- columns
       VALUES ($1, $2, $3, now() + make_interval(mins => $4)) -- expires in 30 minutes
       RETURNING id, zone_id, status, created_at, expires_at`, // give back the saved row
      [data.zoneId, req.user.id, data.status, REPORT_LIFETIME_MINUTES], // the values
    ); // end of query
    return rows[0]; // the new report
  }); // end of the transaction

  broadcast('zones', { zoneId: data.zoneId }); // 2.1: every open map updates at once
  res.status(201).json({ // 201 Created
    report: { // the new report
      id: report.id, // number
      zoneId: report.zone_id, // zone
      status: report.status, // status
      createdAt: report.created_at, // time
      expiresAt: report.expires_at, // expiry
    }, // end of report
    zone: await findZoneOr404(data.zoneId), // the freshly derived zone, so the page can update at once
  }); // end of res.json
} // end of createStatusReport

/** GET /api/status-reports/zone/:zoneId - active reports of one zone (public). */
export async function listActiveForZone(req, res) { // public
  const zoneId = idParam(req.params.zoneId); // the zone id
  await findZoneOr404(zoneId); // 404 if it does not exist
  const { rows } = await query( // active reports with the reporter's trust
    `SELECT sr.id, sr.status, sr.created_at, sr.expires_at, u.trust_points -- fields
     FROM status_reports sr JOIN users u ON u.id = sr.user_id -- join the reporter
     WHERE sr.zone_id = $1 AND sr.expires_at > now() -- this zone, active
     ORDER BY sr.created_at DESC`, // newest first
    [zoneId], // $1
  ); // end of query
  res.json({ // send the list
    reports: rows.map((r) => ({ // without names
      id: r.id, // number
      status: r.status, // status
      createdAt: r.created_at, // time
      expiresAt: r.expires_at, // expiry
      reporterTrustLevel: trustLevel(r.trust_points).key, // only the level
    })), // end of map
  }); // end of res.json
} // end of listActiveForZone
