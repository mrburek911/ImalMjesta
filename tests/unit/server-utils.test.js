/**
 * server-utils.test.js - unit tests for the server's pure helper functions
 * (no database needed). Run with: npm test
 *
 * Uses: server/utils/csv.js, server/utils/demoAccounts.js, server/utils/forecast.js,
 *    server/utils/geo.js, server/utils/trust.js, server/utils/typical.js, server/utils/validate.js
 * Used by: the command "npm test"
 */
import { test } from 'node:test'; // one test case; belongs to Node, no extra package is needed. import { a } from file = take the part with the name a out of that file
import assert from 'node:assert/strict'; // stops a test with an error if something is not as expected. without { } = the main thing ("export default") of that file
import { readFile } from 'node:fs/promises'; // reads a file; the version with promises can be used with await
import { DEMO_PASSWORD_HASHES } from '../../server/utils/demoAccounts.js'; // 2.6: the list of demo passwords that everybody knows
import { trustDelta, trustLevel } from '../../server/utils/trust.js'; // the rules for trust points and levels
import { validate } from '../../server/utils/validate.js'; // checks everything that comes from the browser
import { csvCell, toCsv } from '../../server/utils/csv.js'; // makes the files for the admin's download
import { usualStatus, buildTypicalDay } from '../../server/utils/typical.js'; // what is usual at a certain hour
import { forecastStatus, FORECAST_MINUTES } from '../../server/utils/forecast.js'; // 2.2: what to expect on arrival
import { distanceMeters } from '../../server/utils/geo.js'; // 2.2: the distance, calculated on the server

test('trustDelta follows the documented rules', () => { // checks how many points a report brings when another driver reports the same zone. (x) => y = a short function: it gets x and gives back y
  assert.equal(trustDelta('free', 'free'), 1); // the second driver confirms the first one: one point more. assert.equal(a, b) = the test fails if a and b are not the same
  assert.equal(trustDelta('free', 'full'), -1); // the second driver says the opposite: one point less
  assert.equal(trustDelta('full', 'free'), -1); // the same the other way round
  assert.equal(trustDelta('crowded', 'full'), 0); // the two are next to each other, and it may have changed: nothing happens
  assert.equal(trustDelta('closed', 'full'), 0); // in both cases nobody can park: nothing happens
  assert.equal(trustDelta('closed', 'free'), -1); // closed and free contradict each other
  assert.equal(trustDelta('crowded', 'closed'), -1); // closed and crowded contradict each other too
  assert.equal(trustDelta('closed', 'closed'), 1); // "closed" is confirmed
}); // end of test: } ends the function, ) ends test(, the semicolon ends the command

test('trustLevel finds the level and the next threshold', () => { // checks the three levels in server/utils/trust.js
  assert.deepEqual(trustLevel(0), { key: 'new', min: 0, next: 10 }); // everybody starts with 0 points; the next level begins at 10. assert.deepEqual compares lists and objects by their content
  assert.deepEqual(trustLevel(10), { key: 'reliable', min: 10, next: 30 }); // with exactly 10 points one is already in the level
  assert.deepEqual(trustLevel(99), { key: 'trusted', min: 30, next: null }); // above the last level there is no next one, so null
}); // end of test: } ends the function, ) ends test(, the semicolon ends the command

test('validate cleans values and reports reasons', () => { // checks server/utils/validate.js, the guard for all input
  const clean = validate({ n: ' 5 ', b: 'true', extra: 'dropped' }, { n: { type: 'int' }, b: { type: 'bool' } }); // the first object is the input, the second one the rules. validate(input, rules) checks the input (server/utils/validate.js). const = a name whose value is set once
  assert.deepEqual(clean, { n: 5, b: true }); // ' 5 ' became the number 5, 'true' became true, and "extra" was thrown away
  assert.throws( // assert.throws expects an error; without an error the test fails
    () => validate({ e: 'not-an-email' }, { e: { type: 'email', required: true }, r: { type: 'string', required: true } }), // () => delays the call, so assert.throws can catch the error
    (err) => err.status === 400 && err.details.e === 'invalid_email' && err.details.r === 'required', // all mistakes are reported together, so the user can correct them in one go. && = and. === = is exactly the same
  ); // end of assert.throws: ) ends assert.throws(, the semicolon ends the command
}); // end of test: } ends the function, ) ends test(, the semicolon ends the command

test('validate understands the 2.1 time and datetime types', () => { // checks the rules for times and dates
  assert.deepEqual(validate({ t: '07:30' }, { t: { type: 'time' } }), { t: '07:30' }); // hours and minutes with two digits
  assert.deepEqual(validate({ t: '24:00' }, { t: { type: 'time', allowMidnightEnd: true } }), { t: '24:00' }); // "until 24:00" is allowed only where the rule says so
  assert.throws(() => validate({ t: '24:00' }, { t: { type: 'time' } }), (err) => err.details.t === 'invalid_time'); // without that rule 24:00 is not a time
  assert.throws(() => validate({ t: '7:30' }, { t: { type: 'time' } }), (err) => err.details.t === 'invalid_time'); // it must be written 07:30
  const { d } = validate({ d: '2026-12-05T14:00:00.000Z' }, { d: { type: 'datetime' } }); // the Z at the end means world time (UTC). const { a, b } = x takes the parts a and b out of the object x
  assert.equal(d.toISOString(), '2026-12-05T14:00:00.000Z'); // the text has become a Date object with the same moment. .toISOString() = the moment as text in world time
  assert.throws(() => validate({ d: '2026-12-05 14:00' }, { d: { type: 'datetime' } }), (err) => err.details.d === 'invalid_date'); // without a time zone nobody knows which moment is meant
  assert.throws(() => validate({ d: '2026-13-45T10:00Z' }, { d: { type: 'datetime' } }), (err) => err.details.d === 'invalid_date'); // there is no 13th month and no 45th day
}); // end of test: } ends the function, ) ends test(, the semicolon ends the command

test('CSV cells are quoted and protected against formulas', () => { // checks server/utils/csv.js; the files are opened in Excel or LibreOffice
  assert.equal(csvCell('a"b'), '"a""b"'); // inside a CSV file a quotation mark is written twice
  assert.equal(csvCell('=1+1'), `"'=1+1"`); // Excel would calculate a text that begins with "="; the ' in front makes it harmless
  assert.equal(csvCell(null), '""'); // null = nothing is known, so the cell stays empty
  const csv = toCsv([{ x: 1 }], [{ header: 'x', value: (r) => r.x }]); // one row and one column; "value" says how to get the value of the cell
  assert.equal(csv, '﻿"x"\r\n"1"\r\n'); // the invisible mark at the beginning tells Excel that the file is UTF-8; \r\n = end of a line
}); // end of test: } ends the function, ) ends test(, the semicolon ends the command

test('usualStatus needs enough reports and prefers the worse status on a tie', () => { // checks server/utils/typical.js: from which reports do we say "usually full"?
  assert.equal(usualStatus({ free: 1, crowded: 0, full: 1, closed: 0 }), null); // two reports are not enough to claim anything
  assert.equal(usualStatus({ free: 5, crowded: 1, full: 2, closed: 0 }), 'free'); // most of them say free
  assert.equal(usualStatus({ free: 3, crowded: 0, full: 3, closed: 0 }), 'full'); // 3 against 3: better to warn than to promise
  assert.equal(usualStatus({ free: 2, crowded: 2, full: 0, closed: 0 }), 'crowded'); // the same rule with crowded and free
}); // end of test: } ends the function, ) ends test(, the semicolon ends the command

test('buildTypicalDay always returns 24 hours', () => { // checks that the bars on the page always have 24 places
  const day = buildTypicalDay([{ hour: 8, free: 0, crowded: 1, full: 4, closed: 0 }]); // the database gives back only hours for which there are reports
  assert.equal(day.length, 24); // the missing hours were filled in
  assert.deepEqual(day[8], { hour: 8, free: 0, crowded: 1, full: 4, closed: 0, total: 5, usual: 'full' }); // the total and the usual status were added
  assert.equal(day[9].total, 0); // no reports at 9 o'clock
  assert.equal(day[9].usual, null); // so nothing is claimed
}); // end of test: } ends the function, ) ends test(, the semicolon ends the command

test('2.2 forecastStatus applies its rules in order', () => { // checks the five rules in server/utils/forecast.js
  assert.deepEqual(forecastStatus({ minutes: 10, current: 'free', typical: 'full', scheduledClosed: true }), { status: 'closed', basis: 'schedule' }); // the ramp will be down: this beats everything
  assert.deepEqual(forecastStatus({ minutes: 10, current: 'free', typical: 'full', scheduledClosed: false }), { status: 'free', basis: 'current' }); // 10 minutes: what is true now will probably still be true
  assert.deepEqual(forecastStatus({ minutes: 20, current: 'free', typical: 'full', scheduledClosed: false }), { status: 'full', basis: 'typical' }); // 20 minutes: the usual status says more than the present one
  assert.deepEqual(forecastStatus({ minutes: 30, current: 'crowded', typical: null, scheduledClosed: false }), { status: 'crowded', basis: 'current' }); // no history, but at most 30 minutes: we use the present status
  assert.deepEqual(forecastStatus({ minutes: 45, current: 'crowded', typical: null, scheduledClosed: false }), { status: null, basis: 'none' }); // 45 minutes and no history: we honestly say that we do not know
  assert.deepEqual(forecastStatus({ minutes: 10, current: 'unknown', typical: null, scheduledClosed: false }), { status: null, basis: 'none' }); // "not known" is no information that could be passed on
  assert.deepEqual(forecastStatus({ minutes: 10, current: null, typical: 'free', scheduledClosed: false }), { status: 'free', basis: 'typical' }); // null = the present status may not be used, so the usual one is taken
  assert.deepEqual(FORECAST_MINUTES, [10, 20, 30, 45, 60]); // the same choices as in the select on the page (client/src/components/ArrivalForecast.jsx)
}); // end of test: } ends the function, ) ends test(, the semicolon ends the command

test('2.2 server distanceMeters matches known distances', () => { // the server has its own copy of the formula, because client code is not loaded there. (x) => y = a short function: it gets x and gives back y
  const ius = { lat: 43.82155, lng: 18.3091 }; // the entrance of the university
  assert.equal(Math.round(distanceMeters(ius, ius)), 0); // a point is 0 metres away from itself. Math.round = the nearest whole number. assert.equal(a, b) = the test fails if a and b are not the same
  const oneKmNorth = { lat: ius.lat + 1 / 111.195, lng: ius.lng }; // one degree of latitude is 111.195 km
  assert.ok(Math.abs(distanceMeters(ius, oneKmNorth) - 1000) < 2); // a tolerance of 2 metres. Math.abs = without the minus sign. assert.ok(x) = the test fails if x is not true
}); // end of test: } ends the function, ) ends test(, the semicolon ends the command

test('2.6 the list of demo password hashes matches db/seed.sql', async () => { // if somebody changes the demo passwords, the list of forbidden passwords must be changed too
  const seed = await readFile(new URL('../../db/seed.sql', import.meta.url), 'utf8'); // the whole file as one text. await = wait for the answer before going on. new = make a new object of this kind
  const inSeed = new Set(seed.match(/\$2b\$\d\d\$[./A-Za-z0-9]{53}/g)); // the pattern describes how a bcrypt hash looks: $2b$, two digits, $ and 53 characters; g = find all. new Set() = a list in which every value exists only once. .match() looks for the pattern in the text
  assert.deepEqual([...inSeed].sort(), [...DEMO_PASSWORD_HASHES].sort()); // sorted, because only the content counts and not the order. .sort() puts a list in order. ... = copy all parts into here
}); // end of this test: } ends the function, ) ends test(, the semicolon ends the command
