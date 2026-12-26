/**
 * zonesController.js - zones: public list and details, typical occupancy
 * (2.1), arrival forecast (2.2), and admin create / update / delete.
 *
 * Uses: server/controllers/payPointsController.js, server/controllers/rampSchedulesController.js,
 *    server/db.js, server/utils/forecast.js, server/utils/httpError.js, server/utils/liveEvents.js,
 *    server/utils/trust.js, server/utils/typical.js, server/utils/validate.js,
 *    server/utils/zoneStatus.js
 * Used by: server/controllers/leavingController.js, server/controllers/statusReportsController.js,
 *    server/routes/zones.js
 */
import { query } from '../db.js'; // sends one SQL command to PostgreSQL (server/db.js). import { a } from file = take the part with the name a out of that file
import { validate, idParam } from '../utils/validate.js'; // validate checks the fields of a request, idParam an id in the address
import { badRequest, notFound } from '../utils/httpError.js'; // badRequest = error 400, notFound = error 404
import { buildZoneQuery, toZone } from '../utils/zoneStatus.js'; // buildZoneQuery writes the big SELECT that also calculates the status; toZone turns a row into the object for the browser (server/utils/zoneStatus.js)
import { trustLevel } from '../utils/trust.js'; // turns points into a level name (server/utils/trust.js)
import { buildTypicalDay, TYPICAL_WEEKS, TYPICAL_MIN_REPORTS } from '../utils/typical.js'; // 2.1: builds the 24 hours of a typical day; the two numbers say: look 8 weeks back, and at least 3 reports are needed (server/utils/typical.js)
import { listScheduleForZone } from './rampSchedulesController.js'; // 2.1: the weekly times when the ramp of a zone is down
import { broadcast } from '../utils/liveEvents.js'; // 2.1: tells all open tabs to load the zones again (server/utils/liveEvents.js)
import { listPointsForZone } from './payPointsController.js'; // 2.2: the ticket machines of a zone
import { usualStatus } from '../utils/typical.js'; // 2.2: which status appears most often in the four counts of one hour
import { forecastStatus } from '../utils/forecast.js'; // 2.2: decides the forecast from everything we know (server/utils/forecast.js)

export const ZONE_TYPES = ['free', 'paid', 'private', 'unknown']; // free = costs nothing, paid = costs money, private = belongs to a company, unknown = we do not know (2.5). The same words stand in schema.sql. export = other files may import it. const = a name whose value is set once
export const ZONE_ACCESS = ['public', 'customers', 'residents']; // 2.5: public = everybody, customers = guests of a shop or hotel, residents = people who live there
export const PAYMENT_METHODS = ['cash', 'card', 'sms', 'ticket_machine', 'mobile_app']; // the five possible ways to pay; the browser translates the words

/**
 * GET /api/zones?type=free,paid&accessible=true&maxPrice=2&area=Pejton - all
 * zones with their status. 2.4: + the area filter, and `areas`: every area
 * that has a zone (not filtered), for the area select on the map page.
 * Used by: server/routes/zones.js
 */
export async function listZones(req, res) { // called by GET /api/zones; the map and the list on MapPage.jsx use it. async = a function that may wait with await; it gives back a promise
  const filters = validate(req.query, { // req.query = everything after "?" in the address. validate(input, rules) checks the input (server/utils/validate.js)
    type: { type: 'enumList', values: ZONE_TYPES }, // enumList = several words of the list, separated by commas
    accessible: { type: 'bool', default: false }, // bool = true or false; without the parameter it is false
    maxPrice: { type: 'number', min: 0, max: 1000 }, // 0 to 1000 KM; null when no limit is chosen
    area: { type: 'string', max: 80 }, // 2.4: only zones of this part of Ilidža
  }); // end of validate: } ends the object, ) ends validate(, the semicolon ends the command
  const { text, params } = buildZoneQuery({ // gives back text = the SQL command and params = the values for its placeholders. const { a, b } = x takes the parts a and b out of the object x
    types: filters.type, // null means: do not filter by type
    accessible: filters.accessible, // true = only zones with accessible spots
    maxPrice: filters.maxPrice, // null means: any price
    area: filters.area, // 2.4: null means: every area
  }); // end of buildZoneQuery: } ends the object, ) ends buildZoneQuery(, the semicolon ends the command
  const [zones, areas] = await Promise.all([ // 2.4: both queries start together, and we wait for both. await = wait for the answer before going on. Promise.all waits until all are finished
    query(text, params), // the filtered zones with their status. query(sql, values) sends the command to PostgreSQL (server/db.js)
    query('SELECT DISTINCT area FROM zones WHERE area IS NOT NULL ORDER BY area'), // 2.4: DISTINCT = every name only once; IS NOT NULL leaves out zones without an area
  ]); // end of Promise.all: ] ends the list, ) ends Promise.all(, the semicolon ends the command
  res.json({ zones: zones.rows.map(toZone), areas: areas.rows.map((r) => r.area) }); // rows.map(toZone) changes every row; the second map takes only the name out of each row. .json() sends or reads an object as JSON text. .map() makes a new list by doing something with every element
} // end of listZones: } ends the function listZones

/**
 * Load one zone with its derived status, or throw 404.
 * @param {number} id zone id
 * @returns {Promise<object>} the zone in API shape
 * Used by: server/controllers/leavingController.js, server/controllers/statusReportsController.js
 */
export async function findZoneOr404(id) { // used here and in statusReportsController.js and leavingController.js, so "does this zone exist?" is written only once
  const { text, params } = buildZoneQuery({ id }); // { id } is short for { id: id }: the same big SELECT, for one zone only
  const { rows } = await query(text, params); // { rows } takes the list of rows out of the answer
  if (!rows[0]) throw notFound('Zone not found.'); // ! = not: there is no first row, so there is no such zone. notFound makes a 404 error, throw stops the function. if (condition) = do it only when the condition is true
  return toZone(rows[0]); // the caller gets the zone with its calculated status. return = the result of the function
} // end of findZoneOr404: } ends the function findZoneOr404

/**
 * GET /api/zones/:id - zone plus its active reports, open problem count and
 * (2.1) ramp schedule. Reporter names are not shown, only their trust level.
 * Used by: server/routes/zones.js
 */
export async function getZone(req, res) { // called by GET /api/zones/5, for ZonePage.jsx
  const id = idParam(req.params.id); // req.params.id is the 5, as text; idParam makes a number of it or answers 400
  const zone = await findZoneOr404(id); // await = wait for the result; if the zone is missing, everything stops here with 404

  const [reports, problems, schedule, payPoints] = await Promise.all([ // all four start at once; the four results land in the four names, in the same order. [a, b] = takes the first and the second element out of a list
    query( // result 1: { rows } with the reports that still count
      `SELECT sr.id, sr.status, sr.created_at, sr.expires_at, u.trust_points -- sr = status_reports, u = users
       FROM status_reports sr JOIN users u ON u.id = sr.user_id -- each report together with the person who sent it
       WHERE sr.zone_id = $1 AND sr.expires_at > now() -- only this zone, only reports whose time has not run out
       ORDER BY sr.created_at DESC`, // newest first
      [id], // $1 = the zone id
    ), // end of query 1: ) ends query(, the comma says that something follows
    query( // result 2: one row with one number
      `SELECT COUNT(*)::INT AS open_problems -- COUNT(*) counts the rows, ::INT makes a normal number of it
       FROM problem_reports WHERE zone_id = $1 AND status <> 'resolved'`, // <> = not equal: open and in_progress are counted
      [id], // $1 = the zone id
    ), // end of query 2: ) ends query(, the comma says that something follows
    listScheduleForZone(id), // result 3: from rampSchedulesController.js
    listPointsForZone(id), // result 4: from payPointsController.js
  ]); // end of Promise.all: ] ends the list, ) ends Promise.all(, the semicolon ends the command

  res.json({ // one answer with everything the page needs, so the phone asks only once
    zone: { // the zone, with four extra fields
      ...zone, // "..." copies all fields of zone into the new object. ... = copy all parts into here
      openProblems: problems.rows[0].open_problems, // rows[0] is the single row with the count
      rampSchedule: schedule, // a list, empty if there is no schedule
      payPoints, // short for payPoints: payPoints
      reports: reports.rows.map((r) => ({ // the reports in the form for the browser. (x) => y = a short function: it gets x and gives back y
        id: r.id, // the number of the report
        status: r.status, // free, crowded, full or closed
        createdAt: r.created_at, // when it was sent
        expiresAt: r.expires_at, // when it stops counting
        reporterTrustLevel: trustLevel(r.trust_points).key, // only "new", "reliable" or "trusted"; the name is never sent, so nobody can see who reported
      })), // end of map: } ends the object, ) ends the result of the short function, ) ends .map(, the comma says that something follows
    }, // end of zone: } ends the object, the comma says that something follows
  }); // end of res.json: } ends the object, ) ends res.json(, the semicolon ends the command
} // end of getZone: } ends the function getZone

/**
 * 2.1: GET /api/zones/:id/typical?day=1..7 - what the zone is usually like
 * at every hour of one weekday, based on the last 8 weeks of reports.
 * Without "day" the current weekday (Sarajevo time) is used.
 * Used by: server/routes/zones.js
 */
export async function typicalOccupancy(req, res) { // called by GET /api/zones/5/typical, for TypicalNow.jsx (one line) and the table on ZonePage.jsx. async = a function that may wait with await; it gives back a promise. export = other files may import it
  const id = idParam(req.params.id); // the 5 from the address
  const q = validate(req.query, { day: { type: 'int', min: 1, max: 7 } }); // q.day is null if no day is asked for. validate(input, rules) checks the input (server/utils/validate.js)
  const zone = await findZoneOr404(id); // only needed for the 404 and for zone.id

  const now = await query( // the server may run in another time zone, so the database is asked for the local time of Sarajevo. await = wait for the answer before going on. query(sql, values) sends the command to PostgreSQL (server/db.js)
    `SELECT EXTRACT(ISODOW FROM now() AT TIME ZONE 'Europe/Sarajevo')::INT AS day, -- EXTRACT takes one part out of a time; ISODOW = the day of the week from 1 (Monday) to 7 (Sunday); AT TIME ZONE changes to the local time, with summer time
            EXTRACT(HOUR   FROM now() AT TIME ZONE 'Europe/Sarajevo')::INT AS hour`, // HOUR = the hour from 0 to 23
  ); // end of query: ) ends query(, the semicolon ends the command
  const day = q.day ?? now.rows[0].day; // ?? = if q.day is null, take today

  const { rows } = await query( // all past reports of this zone on this weekday, sorted into hours. const { a, b } = x takes the parts a and b out of the object x
    `SELECT EXTRACT(HOUR FROM sr.created_at AT TIME ZONE 'Europe/Sarajevo')::INT AS hour, -- the hour in which the report was sent, in local time
            COUNT(*) FILTER (WHERE sr.status = 'free')::INT    AS free, -- FILTER (WHERE ...) counts only the rows for which the condition is true
            COUNT(*) FILTER (WHERE sr.status = 'crowded')::INT AS crowded, -- the same for "crowded"
            COUNT(*) FILTER (WHERE sr.status = 'full')::INT    AS full, -- the same for "full"
            COUNT(*) FILTER (WHERE sr.status = 'closed')::INT  AS closed -- the same for "closed"
     FROM status_reports sr -- also the old ones that no longer count for the present status
     WHERE sr.zone_id = $1 -- $1 = the zone
       AND sr.created_at > now() - make_interval(weeks => $2) -- now minus 8 weeks: older reports are ignored, because habits change
       AND EXTRACT(ISODOW FROM sr.created_at AT TIME ZONE 'Europe/Sarajevo') = $3 -- only the weekday we want; $3 is 1 to 7
     GROUP BY 1`, // GROUP BY puts all rows with the same hour together and counts them as one; "1" means the first selected column
    [id, TYPICAL_WEEKS, day], // $1 = zone, $2 = 8, $3 = the weekday
  ); // end of query: ) ends query(, the semicolon ends the command

  res.json({ // status 200 with this object. .json() sends or reads an object as JSON text
    zoneId: zone.id, // which zone this is about
    day, // the weekday that was analysed
    today: now.rows[0].day, // the page writes "(today)" behind this day
    currentHour: now.rows[0].hour, // the page marks this row of the table
    weeks: TYPICAL_WEEKS, // shown in the explanation under the chart
    minReports: TYPICAL_MIN_REPORTS, // shown there too: hours with fewer reports are not in the table
    hours: buildTypicalDay(rows), // adds the hours without any report, so there are always exactly 24 (server/utils/typical.js)
  }); // end of res.json: } ends the object, ) ends res.json(, the semicolon ends the command
} // end of typicalOccupancy: } ends the function typicalOccupancy

/**
 * 2.2: GET /api/zones/:id/forecast?minutes=20 - what the zone will probably
 * be like when the driver arrives (see utils/forecast.js for the rules).
 * Used by: server/routes/zones.js
 */
export async function forecast(req, res) { // called by GET /api/zones/5/forecast?minutes=20, for ArrivalForecast.jsx
  const id = idParam(req.params.id); // the 5 from the address
  const q = validate(req.query, { minutes: { type: 'int', min: 5, max: 120, default: 20 } }); // 5 to 120 minutes ahead, 20 if nothing is sent
  const zone = await findZoneOr404(id); // the zone with its present status; 404 if it does not exist

  const arrival = await query( // the database calculates the arrival, because it knows the time zone
    `SELECT EXTRACT(ISODOW FROM a)::INT AS day, -- the weekday of the arrival; "a" is the arrival time made below
            EXTRACT(HOUR FROM a)::INT   AS hour, -- the hour of the arrival
            to_char(a, 'HH24:MI:SS')    AS clock -- the time as text, to compare it with the ramp schedule
     FROM (SELECT (now() + make_interval(mins => $1)) AT TIME ZONE 'Europe/Sarajevo' AS a) arrival_time`, // now + the minutes, as local time, with the name "a". Close to midnight the arrival is on the next day; that is handled correctly this way
    [q.minutes], // $1 = the minutes
  ); // end of query: ) ends query(, the semicolon ends the command
  const { day, hour, clock } = arrival.rows[0]; // takes the three values out of the single row into three variables

  const [counts, schedule] = await Promise.all([ // both questions are independent, so they run at the same time. Promise.all waits until all are finished. [a, b] = takes the first and the second element out of a list
    query( // counts result: what was usual at that hour?
      `SELECT COUNT(*) FILTER (WHERE status = 'free')::INT    AS free, -- counts only the rows with status "free"
              COUNT(*) FILTER (WHERE status = 'crowded')::INT AS crowded, -- only "crowded"
              COUNT(*) FILTER (WHERE status = 'full')::INT    AS full, -- only "full"
              COUNT(*) FILTER (WHERE status = 'closed')::INT  AS closed -- only "closed"
       FROM status_reports -- all reports, also old ones
       WHERE zone_id = $1 -- $1 = the zone
         AND created_at > now() - make_interval(weeks => $2) -- $2 = 8 weeks back
         AND EXTRACT(ISODOW FROM created_at AT TIME ZONE 'Europe/Sarajevo') = $3 -- $3 = the weekday of the arrival
         AND EXTRACT(HOUR FROM created_at AT TIME ZONE 'Europe/Sarajevo') = $4`, // $4 = the hour of the arrival. No GROUP BY: we get exactly one row, even without reports (then all counts are 0)
      [id, TYPICAL_WEEKS, day, hour], // $1 = zone, $2 = 8, $3 = weekday, $4 = hour
    ), // end of query 1: ) ends query(, the comma says that something follows
    query( // schedule result: will the ramp be down at that moment?
      `SELECT to_char(ends_at, 'HH24:MI') AS until -- to_char makes the text 'HH:MM' of a time
       FROM ramp_schedules -- the table with the weekly closures
       WHERE zone_id = $1 AND weekday = $2 -- $1 = zone, $2 = weekday
         AND $3::TIME >= starts_at AND $3::TIME < ends_at -- the start belongs to the period (>=), the end does not (<): a closure until 18:00 is over at 18:00
       ORDER BY ends_at DESC LIMIT 1`, // if two periods overlap, the one that ends last counts; LIMIT 1 = only one row
      [id, day, clock], // $1 = zone, $2 = weekday, $3 = the time as text
    ), // end of query 2: ) ends query(, the comma says that something follows
  ]); // end of Promise.all: ] ends the list, ) ends Promise.all(, the semicolon ends the command

  const c = counts.rows[0]; // c = short name for the row with the four counts
  const typical = usualStatus(c); // the most common status, or null if there are fewer than 3 reports
  const scheduledClosed = zone.hasRamp && schedule.rowCount > 0; // true only if the zone has a ramp AND a closure was found. && = and
  const current = zone.scheduledClosure ? null : zone.status; // if the zone is closed by the schedule at this moment, that tells us nothing about later, so null is used; the arrival itself is covered by scheduledClosed. a ? b : c = if a is true take b, otherwise c
  const result = forecastStatus({ minutes: q.minutes, current, typical, scheduledClosed }); // the rules stand in one small function without a database, so they can be tested alone (tests/unit/server-utils.test.js)

  res.json({ // status 200 with the forecast
    zoneId: zone.id, // which zone
    minutes: q.minutes, // how far ahead
    arrivalDay: day, // weekday of the arrival, 1 = Monday
    arrivalHour: hour, // hour of the arrival, shown as "usual at 14:00"
    current: zone.status, // the status at this moment
    typical, // the usual status at that hour, or null
    typicalReports: c.free + c.crowded + c.full + c.closed, // all four counts together = the number of reports it is based on. It is shown, so the driver can judge how reliable it is
    weeks: TYPICAL_WEEKS, // 8, for the explanation on the page
    scheduledUntil: scheduledClosed ? schedule.rows[0].until : null, // for example "18:00": closed until then; null if nothing is planned
    status: result.status, // the forecast itself, or null if we know too little
    basis: result.basis, // the reason (schedule, current, typical or none); the page shows a matching sentence
  }); // end of res.json: } ends the object, ) ends res.json(, the semicolon ends the command
} // end of forecast: } ends the function forecast

/**
 * Shared validation for create and update (PUT replaces the whole zone).
 * @param {object} body the request body
 * @returns {object} clean zone data
 */
function validateZoneInput(body) { // a private helper: creating and changing a zone have the same rules, so they are written only once
  const data = validate(body, { // body = the JSON from the form in AdminPage.jsx. validate(input, rules) checks the input (server/utils/validate.js)
    name: { type: 'string', required: true, min: 2, max: 120 }, // 2 to 120 characters, must be there
    area: { type: 'string', min: 2, max: 80 }, // 2.4: may be empty
    lat: { type: 'number', required: true, min: -90, max: 90 }, // north/south, must be there
    lng: { type: 'number', required: true, min: -180, max: 180 }, // east/west, must be there
    type: { type: 'enum', required: true, values: ZONE_TYPES }, // free, paid, private or unknown
    access: { type: 'enum', values: ZONE_ACCESS, default: 'public' }, // 2.5: if nothing is sent, everybody may park there
    pricePerHour: { type: 'number', min: 0, max: 1000 }, // 2.4: may be empty: then the price is not known and becomes null (that is not the same as 0!)
    timeLimitMinutes: { type: 'int', min: 1, max: 10080 }, // 10080 minutes = 7 days x 24 hours x 60 minutes; empty = you may stay as long as you want
    paymentMethods: { type: 'enumList', values: PAYMENT_METHODS, default: [] }, // a list, for example ["card", "sms"]; [] = an empty list
    isAccessible: { type: 'bool', default: false }, // does it have spots for people with a disability?
    accessibleSpots: { type: 'int', min: 1, max: 500 }, // 2.1: how many of them; may be empty
    hasRamp: { type: 'bool', default: false }, // can a ramp close it?
    paymentNote: { type: 'string', max: 300 }, // 2.2: a sentence about how to pay
  }); // end of validate: } ends the object, ) ends validate(, the semicolon ends the command
  if (data.type === 'free' && data.pricePerHour > 0) { // the database refuses this as well (schema.sql), but only this check can tell the admin which field is wrong. === = is exactly the same
    throw badRequest('A free zone cannot have a price.', { pricePerHour: 'free_zone_has_price' }); // 400 with the reason for the field pricePerHour. throw = stop here and report an error
  } // end of the price rule: } ends the "if" part
  if (data.type === 'unknown' && data.pricePerHour !== null) { // 2.5: "unknown" together with a price would contradict itself. !== = is not the same
    throw badRequest('A zone with a price cannot have the type "unknown".', { pricePerHour: 'unknown_zone_has_price' }); // 400 with another reason
  } // end of the second price rule: } ends the "if" part
  if (data.type === 'free') data.pricePerHour = 0; // 2.4: nothing sent means null = "not known", but for a free zone we do know it: 0
  if (!data.isAccessible) data.accessibleSpots = null; // 2.1: a number of accessible spots without accessible spots would be nonsense, so it is removed. ! = not
  return data; // the caller gets an object in which everything is checked
} // end of validateZoneInput: } ends the function validateZoneInput

/**
 * The values for the INSERT/UPDATE placeholders, in a fixed order.
 * @param {object} d clean zone data
 * @returns {Array} values $1 ... $13
 */
function zoneParams(d) { // a private helper: INSERT and UPDATE use the same 13 values, so the order is written only once
  return [d.name, d.lat, d.lng, d.type, d.pricePerHour, d.timeLimitMinutes, d.paymentMethods, d.isAccessible, d.accessibleSpots, d.hasRamp, d.paymentNote, d.area, d.access]; // the position decides: d.name is $1, d.lat is $2 ... d.access is $13. A new field must be added here AND in both SQL commands below
} // end of zoneParams: } ends the function zoneParams

/**
 * POST /api/zones (admin) - create a zone.
 * Used by: server/routes/zones.js
 */
export async function createZone(req, res) { // called by POST /api/zones from the admin page; the route has already checked the role. async = a function that may wait with await; it gives back a promise. export = other files may import it
  const data = validateZoneInput(req.body); // stops with 400 if something is wrong
  const { rows } = await query( // save it. await = wait for the answer before going on. query(sql, values) sends the command to PostgreSQL (server/db.js)
    `INSERT INTO zones (name, lat, lng, type, price_per_hour, time_limit_minutes, payment_methods, is_accessible, accessible_spots, has_ramp, payment_note, area, access) -- the 13 columns, in the same order as zoneParams above
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13) RETURNING id`, // one placeholder for each; only the new number is given back
    zoneParams(data), // the 13 values
  ); // end of query: ) ends query(, the semicolon ends the command
  broadcast('zones', { zoneId: rows[0].id }); // 2.1: all open maps load the zones again and show the new marker
  res.status(201).json({ zone: await findZoneOr404(rows[0].id) }); // 201, with the zone read again, because the status has to be calculated. .json() sends or reads an object as JSON text
} // end of createZone: } ends the function createZone

/**
 * PUT /api/zones/:id (admin) - replace a zone's data.
 * Used by: server/routes/zones.js
 */
export async function updateZone(req, res) { // called by PUT /api/zones/5; PUT = replace the whole thing
  const id = idParam(req.params.id); // the 5 from the address
  const data = validateZoneInput(req.body); // the same checks as for a new zone
  const { rowCount } = await query( // rowCount = how many rows were changed: 1 or 0. const { a, b } = x takes the parts a and b out of the object x
    `UPDATE zones SET name = $1, lat = $2, lng = $3, type = $4, price_per_hour = $5, -- SET column = new value; the numbers fit the order in zoneParams
            time_limit_minutes = $6, payment_methods = $7, is_accessible = $8, accessible_spots = $9, has_ramp = $10, -- continues with $6 to $10
            payment_note = $11, area = $12, access = $13 -- and with $11 to $13
     WHERE id = $14`, // very important: without WHERE every zone would be overwritten!
    [...zoneParams(data), id], // "..." puts the 13 values into the new list; the id follows as number 14. ... = copy all parts into here
  ); // end of query: ) ends query(, the semicolon ends the command
  if (rowCount === 0) throw notFound('Zone not found.'); // 0 rows: no zone has this number, 404
  broadcast('zones', { zoneId: id }); // 2.1: open maps load the zones again
  res.json({ zone: await findZoneOr404(id) }); // the changed zone, read again with its status
} // end of updateZone: } ends the function updateZone

/**
 * DELETE /api/zones/:id (admin) - its reports are removed by ON DELETE CASCADE.
 * Used by: server/routes/zones.js
 */
export async function deleteZone(req, res) { // called by DELETE /api/zones/5
  const id = idParam(req.params.id); // the 5 from the address. const = a name whose value is set once
  const { rowCount } = await query('DELETE FROM zones WHERE id = $1', [id]); // its reports, notices, schedule, pay points and announcements are deleted automatically (ON DELETE CASCADE in schema.sql)
  if (rowCount === 0) throw notFound('Zone not found.'); // 0 rows: it did not exist, 404
  broadcast('zones', { zoneId: id }); // 2.1: the marker disappears from open maps
  broadcast('alerts', { zoneId: id }); // announcements about this zone are gone as well, so the banner has to load again
  res.status(204).end(); // 204 = done, without content
} // end of deleteZone: } ends the function deleteZone
