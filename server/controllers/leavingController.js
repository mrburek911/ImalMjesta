/**
 * leavingController.js - "leaving now" notices: a driver about to free a
 * spot tells others. Notices live 5 minutes.
 */
import { query, withUserLock } from '../db.js'; // database helpers
import { validate } from '../utils/validate.js'; // input validation
import { findZoneOr404 } from './zonesController.js'; // load a zone or 404
import { broadcast } from '../utils/liveEvents.js'; // 2.1: instant updates

const NOTICE_LIFETIME_MINUTES = 5; // a notice is shown for 5 minutes
const DEFAULT_RADIUS_METERS = 1000; // "near me" = within 1 km by default

/** POST /api/leaving { zoneId } (logged-in users) */
export async function createLeavingNotice(req, res) { // send a notice
  const data = validate(req.body, { // check the input
    zoneId: { type: 'int', required: true, min: 1, max: 2147483647 }, // which zone
  }); // end of validate
  const zone = await findZoneOr404(data.zoneId); // 404 if the zone does not exist

  const { rows } = await withUserLock(req.user.id, async (client) => { // 2.6: both steps together, one request at a time
    await client.query( // a driver can only leave one place at a time: end any earlier notice
      `UPDATE leaving_notices -- end it instead of deleting it (the dashboard counts today's notices)
       SET expires_at = GREATEST(clock_timestamp(), created_at + INTERVAL '1 millisecond') -- now, but always after its creation (database rule)
       WHERE user_id = $1 AND expires_at > now()`, // the user's active notices
      [req.user.id], // $1
    ); // end of query
    return client.query( // save the new notice
      `INSERT INTO leaving_notices (zone_id, user_id, expires_at) -- columns
       VALUES ($1, $2, now() + make_interval(mins => $3)) -- expires in 5 minutes
       RETURNING id, zone_id, created_at, expires_at`, // give back the saved row
      [zone.id, req.user.id, NOTICE_LIFETIME_MINUTES], // the values
    ); // end of query
  }); // end of withUserLock
  const n = rows[0]; // the new notice
  broadcast('zones', { zoneId: zone.id }); // 2.1: open maps show it at once
  res.status(201).json({ // 201 Created
    notice: { id: n.id, zoneId: n.zone_id, zoneName: zone.name, createdAt: n.created_at, expiresAt: n.expires_at }, // the notice
  }); // end of res.json
} // end of createLeavingNotice

/**
 * GET /api/leaving?lat=..&lng=..&radius=.. (public)
 * Without coordinates all active notices are returned. With coordinates only
 * those within "radius" metres (default 1 km), using the haversine formula
 * (earth radius 6 371 000 m), which is accurate enough for a city.
 */
export async function listLeavingNotices(req, res) { // public
  const q = validate(req.query, { // check the query string
    lat: { type: 'number', min: -90, max: 90 }, // optional latitude of the user
    lng: { type: 'number', min: -180, max: 180 }, // optional longitude of the user
    radius: { type: 'int', min: 50, max: 10000, default: DEFAULT_RADIUS_METERS }, // search radius in metres
  }); // end of validate
  const hasPosition = q.lat !== null && q.lng !== null; // both coordinates are needed

  const { rows } = await query( // active notices with their distance
    `SELECT * FROM ( -- outer query filters by distance
       SELECT n.id, n.zone_id, z.name AS zone_name, z.lat, z.lng, n.created_at, n.expires_at, -- notice + zone fields
              CASE WHEN $1::FLOAT8 IS NULL THEN NULL ELSE -- no position: no distance
                2 * 6371000 * asin(sqrt( -- haversine formula, result in metres
                  power(sin(radians(z.lat::FLOAT8 - $1::FLOAT8) / 2), 2) + -- latitude part
                  cos(radians($1::FLOAT8)) * cos(radians(z.lat::FLOAT8)) * -- correction for the latitude
                  power(sin(radians(z.lng::FLOAT8 - $2::FLOAT8) / 2), 2))) -- longitude part
              END AS distance_m -- distance from the user to the zone
       FROM leaving_notices n JOIN zones z ON z.id = n.zone_id -- notice + its zone
       WHERE n.expires_at > now() -- only active notices
     ) t -- name of the inner result
     WHERE distance_m IS NULL OR distance_m <= $3 -- no position, or close enough
     ORDER BY created_at DESC`, // newest first
    [hasPosition ? q.lat : null, hasPosition ? q.lng : null, q.radius], // $1, $2, $3
  ); // end of query

  res.json({ // send the list
    notices: rows.map((r) => ({ // API shape
      id: r.id, // number
      zoneId: r.zone_id, // zone
      zoneName: r.zone_name, // zone name
      lat: r.lat, // zone latitude
      lng: r.lng, // zone longitude
      createdAt: r.created_at, // when it was sent
      expiresAt: r.expires_at, // when it disappears
      distanceMeters: r.distance_m === null ? null : Math.round(r.distance_m), // whole metres, or null
    })), // end of map
  }); // end of res.json
} // end of listLeavingNotices
