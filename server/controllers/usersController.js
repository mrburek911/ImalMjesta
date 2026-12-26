/**
 * usersController.js - the logged-in user's profile: trust level and own reports.
 *
 * Uses: server/db.js, server/utils/trust.js
 * Used by: server/routes/users.js
 */
import { query } from '../db.js'; // sends one SQL command to PostgreSQL (server/db.js). import { a } from file = take the part with the name a out of that file
import { publicUser, trustLevel, TRUST_LEVELS } from '../utils/trust.js'; // publicUser = the user without secret fields, trustLevel = points to level, TRUST_LEVELS = the list of all levels (server/utils/trust.js)

/**
 * GET /api/users/me/profile (logged-in users)
 * Used by: server/routes/users.js
 */
export async function myProfile(req, res) { // called by GET /api/users/me/profile, for ProfilePage.jsx. "me" = the logged-in person; there is no way to ask for another user's profile. async = a function that may wait with await; it gives back a promise. export = other files may import it
  const [statusReports, problemReports] = await Promise.all([ // Promise.all starts both queries together and waits until both are ready: faster than one after the other. The two results land in the two names on the left. await = wait for the answer before going on
    query( // query number 1
      `SELECT sr.id, sr.zone_id, z.name AS zone_name, sr.status, sr.created_at, -- sr = short name for status_reports, z = short name for zones
              sr.expires_at, sr.expires_at > now() AS is_active -- expires_at > now() gives true or false; the page marks active reports with it
       FROM status_reports sr JOIN zones z ON z.id = sr.zone_id -- adds the zone, to show its name
       WHERE sr.user_id = $1 -- only rows of the logged-in user
       ORDER BY sr.created_at DESC -- newest first
       LIMIT 20`, // the profile page only needs the latest ones, and a short answer is a fast one
      [req.user.id], // $1 = the logged-in user
    ), // end of query 1: ) ends query(, the comma says that something follows
    query( // query number 2, independent of the first
      `SELECT p.id, p.zone_id, z.name AS zone_name, p.category, p.status, p.created_at -- no description here, the profile page does not show it
       FROM problem_reports p JOIN zones z ON z.id = p.zone_id -- adds the zone's name
       WHERE p.user_id = $1 -- only rows of the logged-in user
       ORDER BY p.created_at DESC`, // newest first
      [req.user.id], // $1 = the logged-in user
    ), // end of query 2: ) ends query(, the comma says that something follows
  ]); // end of Promise.all: ] ends the list, ) ends Promise.all(, the semicolon ends the command

  const level = trustLevel(req.user.trust_points); // for example 12 points gives the object of the level that starts at or below 12. const = a name whose value is set once
  const nextLevel = TRUST_LEVELS.find((l) => l.min === level.next) ?? null; // find() returns the first level whose starting points are equal to the "next" value of the current one; at the highest level nothing is found and ?? null makes it null. .find() gives the first element that fits, or undefined

  res.json({ // everything the profile page needs in one answer. .json() sends or reads an object as JSON text
    user: publicUser(req.user), // name, e-mail, role, points; no password hash
    trust: { // the data for the section "Trust level" of the profile page
      points: req.user.trust_points, // the points the user has now
      level: level.key, // the key of the level; the browser translates it
      levelMin: level.min, // where the present level begins (not shown at the moment, but useful for anybody who uses the API)
      nextLevel: nextLevel?.key ?? null, // ?.key gives undefined instead of an error if nextLevel is null, and ?? null turns that into null. ?. = stop without an error if the part before it is missing
      nextLevelAt: level.next, // the full length of the progress bar on the profile page, and used for "18 more points to ..."
    }, // end of trust: } ends the object, the comma says that something follows
    statusReports: statusReports.rows.map((r) => ({ // every row is changed to JavaScript-style names. .map() makes a new list by doing something with every element. (x) => y = a short function: it gets x and gives back y
      id: r.id, // the number of the report
      zoneId: r.zone_id, // used for the link to the zone's page
      zoneName: r.zone_name, // the name shown in the list
      status: r.status, // free, crowded, full or closed
      createdAt: r.created_at, // when it was sent
      expiresAt: r.expires_at, // when it stops counting
      isActive: r.is_active, // true while it still influences the zone's status
    })), // end of map: } ends the object, ) ends the result of the short function, ) ends .map(, the comma says that something follows
    problemReports: problemReports.rows.map((r) => ({ // the same for the problem reports
      id: r.id, // the number of the report
      zoneId: r.zone_id, // used for the link to the zone's page
      zoneName: r.zone_name, // the name shown in the list
      category: r.category, // which kind of problem
      status: r.status, // open, in progress or resolved: so the user sees that something happens
      createdAt: r.created_at, // when it was sent
    })), // end of map: } ends the object, ) ends the result of the short function, ) ends .map(, the comma says that something follows
  }); // end of res.json: } ends the object, ) ends res.json(, the semicolon ends the command
} // end of myProfile: } ends the function myProfile
