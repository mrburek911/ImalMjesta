/**
 * leavingController.js - "leaving now" notices: a driver about to free a
 * spot tells others. Notices live 5 minutes.
 *
 * Uses: server/controllers/zonesController.js, server/db.js, server/utils/liveEvents.js,
 *    server/utils/validate.js
 * Used by: server/routes/leaving.js
 */
import { query, withUserLock } from '../db.js'; // query sends one SQL command; withUserLock runs several as one unit, one request per user at a time (server/db.js). import { a } from file = take the part with the name a out of that file
import { validate } from '../utils/validate.js'; // checks every field that comes from outside (server/utils/validate.js)
import { findZoneOr404 } from './zonesController.js'; // loads a zone or answers 404
import { broadcast } from '../utils/liveEvents.js'; // tells all open tabs to load fresh data (server/utils/liveEvents.js)

const NOTICE_LIFETIME_MINUTES = 5; // after 5 minutes the spot has probably been taken, so the notice disappears by itself. const = a name whose value is set once
const DEFAULT_RADIUS_METERS = 1000; // used when the request does not say how far "near" is

/**
 * POST /api/leaving { zoneId } (logged-in users)
 * Used by: server/routes/leaving.js
 */
export async function createLeavingNotice(req, res) { // called by POST /api/leaving; in the app that happens in useZoneActions.js when a driver presses "I'm leaving now". async = a function that may wait with await; it gives back a promise. export = other files may import it
  const data = validate(req.body, { // only the zone comes from the request; who is leaving comes from the login. validate(input, rules) checks the input (server/utils/validate.js)
    zoneId: { type: 'int', required: true, min: 1, max: 2147483647 }, // a whole number from 1 to the biggest INT of the database
  }); // end of validate: } ends the object, ) ends validate(, the semicolon ends the command
  const zone = await findZoneOr404(data.zoneId); // the zone is needed below for its id and name. await = wait for the answer before going on

  const { rows } = await withUserLock(req.user.id, async (client) => { // the UPDATE and the INSERT belong together: if the second one fails, the first one is undone. 2.6: a double click cannot create two active notices. const { a, b } = x takes the parts a and b out of the object x
    await client.query( // step 1: end the old notice
      `UPDATE leaving_notices -- the row is kept, because dashboardController.js counts the notices of today
       SET expires_at = GREATEST(clock_timestamp(), created_at + INTERVAL '1 millisecond') -- GREATEST takes the later one of the two times: schema.sql demands that the end is after the start, even if both happen in the same moment
       WHERE user_id = $1 AND expires_at > now()`, // only notices of this user that are still running
      [req.user.id], // $1 = the logged-in user
    ); // end of query: ) ends client.query(, the semicolon ends the command
    return client.query( // step 2: "return" hands the result of the INSERT out of withUserLock, into { rows } above. return = the result of the function
      `INSERT INTO leaving_notices (zone_id, user_id, expires_at) -- the columns we fill
       VALUES ($1, $2, now() + make_interval(mins => $3)) -- the end time is now + 5 minutes
       RETURNING id, zone_id, created_at, expires_at`, // the new row comes back at once
      [zone.id, req.user.id, NOTICE_LIFETIME_MINUTES], // the values: $1 = zone, $2 = user, $3 = 5
    ); // end of query: ) ends client.query(, the semicolon ends the command
  }); // end of withUserLock: } ends the function, ) ends withUserLock(, the semicolon ends the command
  const n = rows[0]; // n = short name for the one new row
  broadcast('zones', { zoneId: zone.id }); // open maps and zone pages load the notices again and show it at once
  res.status(201).json({ // 201 = "Created". .json() sends or reads an object as JSON text. .status(n) sets the number of the answer: 200 = fine, 201 = made, 204 = done, 4xx = your mistake, 5xx = our mistake
    notice: { id: n.id, zoneId: n.zone_id, zoneName: zone.name, createdAt: n.created_at, expiresAt: n.expires_at }, // the notice with JavaScript-style names; zoneName comes from the zone loaded above, so no extra query is needed
  }); // end of res.json: } ends the object, ) ends json(, the semicolon ends the command
} // end of createLeavingNotice: } ends the function createLeavingNotice

/**
 * GET /api/leaving?lat=..&lng=..&radius=.. (public)
 * Without coordinates all active notices are returned. With coordinates only
 * those within "radius" metres (default 1 km), using the haversine formula
 * (earth radius 6 371 000 m), which is accurate enough for a city.
 * Used by: server/routes/leaving.js
 */
export async function listLeavingNotices(req, res) { // called by GET /api/leaving; the map page uses it for the list "Spots being freed now" (MapPage.jsx). No login needed
  const q = validate(req.query, { // req.query = the part of the address after "?"; it always arrives as text, "number" turns it into a number
    lat: { type: 'number', min: -90, max: 90 }, // latitude = north/south, only -90 to 90 exists; null if it is not sent
    lng: { type: 'number', min: -180, max: 180 }, // longitude = east/west, only -180 to 180 exists; null if it is not sent
    radius: { type: 'int', min: 50, max: 10000, default: DEFAULT_RADIUS_METERS }, // between 50 m and 10 km; 1000 if nothing is sent
  }); // end of validate: } ends the object, ) ends validate(, the semicolon ends the command
  const hasPosition = q.lat !== null && q.lng !== null; // one coordinate alone is useless; && means both must be there. !== = is not the same

  const { rows } = await query( // the inner SELECT calculates the distance, the outer one can then filter by it. query(sql, values) sends the command to PostgreSQL (server/db.js)
    `SELECT * FROM ( -- * = all columns of the inner result
       SELECT n.id, n.zone_id, z.name AS zone_name, z.lat, z.lng, n.created_at, n.expires_at, -- z.name AS zone_name gives the column a clear new name
              CASE WHEN $1::FLOAT8 IS NULL THEN NULL ELSE -- CASE WHEN ... THEN ... ELSE ... END is the "if" of SQL; without a position the distance stays empty (NULL)
                2 * 6371000 * asin(sqrt( -- haversine = the formula for a distance on a ball. 6371000 = radius of the earth in metres; asin and sqrt turn the parts below into an angle, times 2 times the radius = metres
                  power(sin(radians(z.lat::FLOAT8 - $1::FLOAT8) / 2), 2) + -- power(sin(difference / 2), 2) = the square of the sine of half the north/south difference; radians() changes degrees into the unit that sin() needs
                  cos(radians($1::FLOAT8)) * cos(radians(z.lat::FLOAT8)) * -- one degree east/west gets shorter the farther north you are; cos() of both latitudes corrects that
                  power(sin(radians(z.lng::FLOAT8 - $2::FLOAT8) / 2), 2))) -- the same calculation for the east/west difference
              END AS distance_m -- the result gets the name distance_m
       FROM leaving_notices n JOIN zones z ON z.id = n.zone_id -- each notice with the zone it belongs to
       WHERE n.expires_at > now() -- the end time is still in the future
     ) t -- PostgreSQL wants a name for an inner SELECT; "t" is enough
     WHERE distance_m IS NULL OR distance_m <= $3 -- without a position everything is shown; with one only what is at most $3 metres away
     ORDER BY created_at DESC`, // newest first
    [hasPosition ? q.lat : null, hasPosition ? q.lng : null, q.radius], // if one coordinate is missing both become null; $3 = the radius. a ? b : c = if a is true take b, otherwise c
  ); // end of query: ) ends query(, the semicolon ends the command

  res.json({ // status 200 with the list
    notices: rows.map((r) => ({ // every database row is changed into the form the browser expects. .map() makes a new list by doing something with every element. (x) => y = a short function: it gets x and gives back y
      id: r.id, // the number of the notice
      zoneId: r.zone_id, // the zone where the spot gets free
      zoneName: r.zone_name, // the name of the zone, ready to show
      lat: r.lat, // north/south position of the zone
      lng: r.lng, // east/west position of the zone
      createdAt: r.created_at, // when it was sent
      expiresAt: r.expires_at, // when it stops being shown (the map page asks again regularly, so it disappears there by itself)
      distanceMeters: r.distance_m === null ? null : Math.round(r.distance_m), // null stays null, everything else is rounded to whole metres, because 153.7218 m helps nobody. Math.round = the nearest whole number. === = is exactly the same
    })), // end of map: } ends the object, ) ends the result of the short function, ) ends rows.map(, the comma says that something follows
  }); // end of res.json: } ends the object, ) ends res.json(, the semicolon ends the command
} // end of listLeavingNotices: } ends the function listLeavingNotices
