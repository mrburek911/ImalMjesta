/**
 * usersController.js - the logged-in user's profile: trust level and own reports.
 */
import { query } from '../db.js'; // database helper
import { publicUser, trustLevel, TRUST_LEVELS } from '../utils/trust.js'; // trust helpers

/** GET /api/users/me/profile (logged-in users) */
export async function myProfile(req, res) { // the profile page loads this
  const [statusReports, problemReports] = await Promise.all([ // two queries at the same time
    query( // 1: the last 20 status reports
      `SELECT sr.id, sr.zone_id, z.name AS zone_name, sr.status, sr.created_at, -- report fields + zone name
              sr.expires_at, sr.expires_at > now() AS is_active -- expiry + "still active?"
       FROM status_reports sr JOIN zones z ON z.id = sr.zone_id -- join the zone
       WHERE sr.user_id = $1 -- only this user
       ORDER BY sr.created_at DESC -- newest first
       LIMIT 20`, // at most 20
      [req.user.id], // $1
    ), // end of query 1
    query( // 2: all own problem reports
      `SELECT p.id, p.zone_id, z.name AS zone_name, p.category, p.status, p.created_at, -- fields
              p.after_photo_path -- 2.2: the admin's "after" photo (or NULL)
       FROM problem_reports p JOIN zones z ON z.id = p.zone_id -- join the zone
       WHERE p.user_id = $1 -- only this user
       ORDER BY p.created_at DESC`, // newest first
      [req.user.id], // $1
    ), // end of query 2
  ]); // end of Promise.all

  const level = trustLevel(req.user.trust_points); // the current level
  const nextLevel = TRUST_LEVELS.find((l) => l.min === level.next) ?? null; // the next level, or null at the top

  res.json({ // send the profile
    user: publicUser(req.user), // safe user data
    trust: { // trust information
      points: req.user.trust_points, // current points
      level: level.key, // level name
      levelMin: level.min, // points where this level starts
      nextLevel: nextLevel?.key ?? null, // next level name, or null
      nextLevelAt: level.next, // points needed for the next level, or null
    }, // end of trust
    statusReports: statusReports.rows.map((r) => ({ // the status reports in API shape
      id: r.id, // number
      zoneId: r.zone_id, // zone
      zoneName: r.zone_name, // zone name
      status: r.status, // status
      createdAt: r.created_at, // time
      expiresAt: r.expires_at, // expiry
      isActive: r.is_active, // still counting?
    })), // end of map
    problemReports: problemReports.rows.map((r) => ({ // the problem reports in API shape
      id: r.id, // number
      zoneId: r.zone_id, // zone
      zoneName: r.zone_name, // zone name
      category: r.category, // category
      status: r.status, // handling status
      createdAt: r.created_at, // time
      afterPhotoUrl: r.after_photo_path ? `/${r.after_photo_path}` : null, // 2.2: photo of the fix (logged-in users only)
    })), // end of map
  }); // end of res.json
} // end of myProfile
