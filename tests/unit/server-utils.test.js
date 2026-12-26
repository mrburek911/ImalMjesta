/**
 * server-utils.test.js - unit tests for the server's pure helper functions
 * (no database needed). Run with: npm test
 */
import { test } from 'node:test'; // Node's built-in test runner
import assert from 'node:assert/strict'; // strict comparison helpers
import { readFile } from 'node:fs/promises'; // reads a file as text
import { DEMO_PASSWORD_HASHES } from '../../server/utils/demoAccounts.js'; // 2.6: the public demo passwords
import { trustDelta, trustLevel } from '../../server/utils/trust.js'; // trust rules
import { validate } from '../../server/utils/validate.js'; // input validator
import { csvCell, toCsv } from '../../server/utils/csv.js'; // CSV helpers
import { usualStatus, buildTypicalDay } from '../../server/utils/typical.js'; // typical occupancy
import { forecastStatus, FORECAST_MINUTES } from '../../server/utils/forecast.js'; // 2.2: arrival forecast
import { distanceMeters } from '../../server/utils/geo.js'; // 2.2: server-side distance

test('trustDelta follows the documented rules', () => { // one test case
  assert.equal(trustDelta('free', 'free'), 1); // same status: +1
  assert.equal(trustDelta('free', 'full'), -1); // opposites: -1
  assert.equal(trustDelta('full', 'free'), -1); // opposites the other way round: -1
  assert.equal(trustDelta('crowded', 'full'), 0); // neighbours: 0
  assert.equal(trustDelta('closed', 'full'), 0); // closed vs full: 0
  assert.equal(trustDelta('closed', 'free'), -1); // closed vs free: -1
  assert.equal(trustDelta('crowded', 'closed'), -1); // crowded vs closed: -1
  assert.equal(trustDelta('closed', 'closed'), 1); // closed vs closed: +1
}); // end of test

test('trustLevel finds the level and the next threshold', () => { // one test case
  assert.deepEqual(trustLevel(0), { key: 'new', min: 0, next: 10 }); // start
  assert.deepEqual(trustLevel(10), { key: 'reliable', min: 10, next: 30 }); // exactly at a threshold
  assert.deepEqual(trustLevel(99), { key: 'trusted', min: 30, next: null }); // top level has no next
}); // end of test

test('validate cleans values and reports reasons', () => { // one test case
  const clean = validate({ n: ' 5 ', b: 'true', extra: 'dropped' }, { n: { type: 'int' }, b: { type: 'bool' } }); // valid input + an unknown field
  assert.deepEqual(clean, { n: 5, b: true }); // parsed values, unknown field removed
  assert.throws( // invalid input must throw
    () => validate({ e: 'not-an-email' }, { e: { type: 'email', required: true }, r: { type: 'string', required: true } }), // bad e-mail + missing field
    (err) => err.status === 400 && err.details.e === 'invalid_email' && err.details.r === 'required', // both reasons reported
  ); // end of assert.throws
}); // end of test

test('validate understands the 2.1 time and datetime types', () => { // one test case
  assert.deepEqual(validate({ t: '07:30' }, { t: { type: 'time' } }), { t: '07:30' }); // a normal time
  assert.deepEqual(validate({ t: '24:00' }, { t: { type: 'time', allowMidnightEnd: true } }), { t: '24:00' }); // midnight end allowed here
  assert.throws(() => validate({ t: '24:00' }, { t: { type: 'time' } }), (err) => err.details.t === 'invalid_time'); // but not by default
  assert.throws(() => validate({ t: '7:30' }, { t: { type: 'time' } }), (err) => err.details.t === 'invalid_time'); // one-digit hour is rejected
  const { d } = validate({ d: '2026-12-05T14:00:00.000Z' }, { d: { type: 'datetime' } }); // a valid ISO date-time
  assert.equal(d.toISOString(), '2026-12-05T14:00:00.000Z'); // parsed into a Date
  assert.throws(() => validate({ d: '2026-12-05 14:00' }, { d: { type: 'datetime' } }), (err) => err.details.d === 'invalid_date'); // no time zone: rejected
  assert.throws(() => validate({ d: '2026-13-45T10:00Z' }, { d: { type: 'datetime' } }), (err) => err.details.d === 'invalid_date'); // impossible date: rejected
}); // end of test

test('CSV cells are quoted and protected against formulas', () => { // one test case
  assert.equal(csvCell('a"b'), '"a""b"'); // inner quotes are doubled
  assert.equal(csvCell('=1+1'), `"'=1+1"`); // formula start gets an apostrophe
  assert.equal(csvCell(null), '""'); // empty value
  const csv = toCsv([{ x: 1 }], [{ header: 'x', value: (r) => r.x }]); // a one-column file
  assert.equal(csv, '﻿"x"\r\n"1"\r\n'); // BOM, header, row, CRLF endings
}); // end of test

test('usualStatus needs enough reports and prefers the worse status on a tie', () => { // one test case
  assert.equal(usualStatus({ free: 1, crowded: 0, full: 1, closed: 0 }), null); // only 2 reports: not enough
  assert.equal(usualStatus({ free: 5, crowded: 1, full: 2, closed: 0 }), 'free'); // clear majority
  assert.equal(usualStatus({ free: 3, crowded: 0, full: 3, closed: 0 }), 'full'); // tie: the worse status
  assert.equal(usualStatus({ free: 2, crowded: 2, full: 0, closed: 0 }), 'crowded'); // tie: crowded is worse than free
}); // end of test

test('buildTypicalDay always returns 24 hours', () => { // one test case
  const day = buildTypicalDay([{ hour: 8, free: 0, crowded: 1, full: 4, closed: 0 }]); // only hour 8 has data
  assert.equal(day.length, 24); // all hours present
  assert.deepEqual(day[8], { hour: 8, free: 0, crowded: 1, full: 4, closed: 0, total: 5, usual: 'full' }); // hour 8 filled in
  assert.equal(day[9].total, 0); // other hours are empty
  assert.equal(day[9].usual, null); // and have no usual status
}); // end of test

test('2.2 forecastStatus applies its rules in order', () => { // one test case
  assert.deepEqual(forecastStatus({ minutes: 10, current: 'free', typical: 'full', scheduledClosed: true }), { status: 'closed', basis: 'schedule' }); // 1: a planned closure wins
  assert.deepEqual(forecastStatus({ minutes: 10, current: 'free', typical: 'full', scheduledClosed: false }), { status: 'free', basis: 'current' }); // 2: very soon -> now
  assert.deepEqual(forecastStatus({ minutes: 20, current: 'free', typical: 'full', scheduledClosed: false }), { status: 'full', basis: 'typical' }); // 3: later -> the usual
  assert.deepEqual(forecastStatus({ minutes: 30, current: 'crowded', typical: null, scheduledClosed: false }), { status: 'crowded', basis: 'current' }); // 4: no usual -> now (up to 30 min)
  assert.deepEqual(forecastStatus({ minutes: 45, current: 'crowded', typical: null, scheduledClosed: false }), { status: null, basis: 'none' }); // 5: too far ahead, nothing known
  assert.deepEqual(forecastStatus({ minutes: 10, current: 'unknown', typical: null, scheduledClosed: false }), { status: null, basis: 'none' }); // "unknown" is not information
  assert.deepEqual(forecastStatus({ minutes: 10, current: null, typical: 'free', scheduledClosed: false }), { status: 'free', basis: 'typical' }); // an ignored current status falls through
  assert.deepEqual(FORECAST_MINUTES, [10, 20, 30, 45, 60]); // the choices offered in the app
}); // end of test

test('2.2 server distanceMeters matches known distances', () => { // one test case
  const ius = { lat: 43.82155, lng: 18.3091 }; // the university
  assert.equal(Math.round(distanceMeters(ius, ius)), 0); // same point
  const oneKmNorth = { lat: ius.lat + 1 / 111.195, lng: ius.lng }; // about 1 km north
  assert.ok(Math.abs(distanceMeters(ius, oneKmNorth) - 1000) < 2); // within 2 m
}); // end of test

test('2.6 the list of demo password hashes matches db/seed.sql', async () => { // one test case
  const seed = await readFile(new URL('../../db/seed.sql', import.meta.url), 'utf8'); // the demo data
  const inSeed = new Set(seed.match(/\$2b\$\d\d\$[./A-Za-z0-9]{53}/g)); // every bcrypt hash in it
  assert.deepEqual([...inSeed].sort(), [...DEMO_PASSWORD_HASHES].sort()); // the production check knows all of them
}); // end of this test
