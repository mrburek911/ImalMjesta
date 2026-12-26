/**
 * client-utils.test.js - unit tests for the React app's pure helper
 * functions (they contain no React code, so Node can run them directly).
 */
import { test } from 'node:test'; // Node's built-in test runner
import assert from 'node:assert/strict'; // strict comparison helpers
import { distanceMeters } from '../../client/src/utils/geo.js'; // distance
import { findBestSpot } from '../../client/src/utils/bestSpot.js'; // best spot now
import { createTimer, durationOptions, defaultDuration, formatCountdown, timerPhase, isValidTimer } from '../../client/src/utils/timerMath.js'; // timer maths
import { safeNextPath } from '../../client/src/utils/safeNext.js'; // login redirect check
import { createFormatters } from '../../client/src/utils/format.js'; // formatters
import { walkingMinutes, IUS_ENTRANCE, DETOUR_FACTOR, WALK_METERS_PER_MINUTE } from '../../client/src/utils/walking.js'; // 2.2: walking time
import { normalizeText, matchesSearch } from '../../client/src/utils/search.js'; // 2.2: zone search

const IUS = { lat: 43.82155, lng: 18.3091 }; // the university (same point as the map centre)

test('distanceMeters is about right for known points', () => { // one test case
  assert.equal(Math.round(distanceMeters(IUS, IUS)), 0); // same point: 0 m
  const oneKmNorth = { lat: IUS.lat + 1 / 111.195, lng: IUS.lng }; // 1/111.195 degree of latitude is about 1 km
  assert.ok(Math.abs(distanceMeters(IUS, oneKmNorth) - 1000) < 2); // within 2 m of 1000 m
}); // end of test

test('findBestSpot prefers free, then the nearest', () => { // one test case
  const zones = [ // three test zones
    { id: 1, lat: IUS.lat + 0.001, lng: IUS.lng, status: 'crowded' }, // near but crowded
    { id: 2, lat: IUS.lat + 0.005, lng: IUS.lng, status: 'free' }, // far but free
    { id: 3, lat: IUS.lat + 0.0001, lng: IUS.lng, status: 'full' }, // nearest but full (not a candidate)
  ]; // end of zones
  assert.equal(findBestSpot(zones, IUS).zone.id, 2); // free beats crowded even if further away
  assert.equal(findBestSpot(zones.filter((z) => z.id !== 2), IUS).zone.id, 1); // without a free zone, the crowded one wins
  assert.equal(findBestSpot([{ id: 4, lat: 0, lng: 0, status: 'unknown' }], IUS), null); // unknown is never suggested
}); // end of test

test('timer helpers calculate durations, phases and countdowns', () => { // one test case
  assert.deepEqual(durationOptions(null), [15, 30, 60, 90, 120, 180, 240]); // standard list
  assert.deepEqual(durationOptions(45), [15, 30, 45, 60, 90, 120, 180, 240]); // a zone limit is added in order
  assert.equal(defaultDuration(45), 45); // the zone limit is pre-selected
  assert.equal(defaultDuration(null), 60); // otherwise 60 minutes
  const timer = createTimer({ id: 1, name: 'A' }, 30, 0); // 30-minute timer starting at time 0
  assert.equal(timer.endsAt, 30 * 60_000); // ends after 30 minutes
  assert.ok(isValidTimer(timer)); // it is a valid timer
  assert.equal(timerPhase(timer, 0), 'running'); // at the start
  assert.equal(timerPhase(timer, 21 * 60_000), 'warning'); // 9 minutes left
  assert.equal(timerPhase(timer, 30 * 60_000), 'ended'); // time is up
  assert.equal(formatCountdown(65 * 60_000 + 9_000), '1:05:09'); // with hours
  assert.equal(formatCountdown(42 * 60_000 + 10_000), '42:10'); // without hours
  assert.equal(formatCountdown(-5000), '0:00'); // never negative
  assert.equal(isValidTimer({ zoneId: 'x' }), false); // damaged data is rejected
}); // end of test

test('safeNextPath only allows paths on this site', () => { // one test case
  assert.equal(safeNextPath('?next=%2Freport%3Fzone%3D2'), '/report?zone=2'); // normal path
  assert.equal(safeNextPath('?next=%2F%2Fevil.example'), '/'); // protocol-relative URL is rejected
  assert.equal(safeNextPath('?next=https%3A%2F%2Fevil.example'), '/'); // absolute URL is rejected
  assert.equal(safeNextPath('?next=%2F%5Cevil.example'), '/'); // backslash trick is rejected
  assert.equal(safeNextPath(''), '/'); // nothing given
}); // end of test

test('formatters produce the expected text', () => { // one test case
  const t = (key, vars = {}) => `${key}${JSON.stringify(vars)}`; // fake translate function that shows key + variables
  const f = createFormatters(t, 'en'); // English formatters
  assert.equal(f.formatHour(8), '08:00'); // hours have two digits
  assert.equal(f.formatWeekday(1), 'Monday'); // ISO day 1 is Monday
  assert.equal(f.formatWeekday(7), 'Sunday'); // ISO day 7 is Sunday
  assert.equal(f.formatDistance(347), 'distance.meters{"n":"350"}'); // rounded to 10 m
  assert.equal(f.formatDistance(1234), 'distance.km{"n":"1.2"}'); // kilometres with one decimal
  assert.equal(f.formatDuration(90), 'time.limitHours{"n":1} time.limitMinutes{"n":30}'); // hours + minutes
  assert.equal(f.formatPrice(0), 'price.free{}'); // free
}); // end of test

test('2.2 walkingMinutes: distance x 1.3 at 5 km/h, rounded up, at least 1', () => { // one test case
  assert.deepEqual(IUS_ENTRANCE, IUS); // the same point as the map centre
  assert.equal(walkingMinutes(IUS), 1); // standing at the entrance: still "1 min", never 0
  const oneKmNorth = { lat: IUS.lat + 1 / 111.195, lng: IUS.lng }; // about 1 km away
  assert.equal(walkingMinutes(oneKmNorth), Math.ceil((distanceMeters(oneKmNorth, IUS) * DETOUR_FACTOR) / WALK_METERS_PER_MINUTE)); // the formula
  assert.equal(walkingMinutes(oneKmNorth), 16); // 1 km x 1.3 = 1300 m at 83.3 m/min = 15.6 -> 16
}); // end of test

test('2.2 search ignores case and Bosnian diacritics', () => { // one test case
  assert.equal(normalizeText('  Čengić   Vila '), 'cengic vila'); // lower case, no marks, single spaces
  assert.equal(normalizeText('Đ đ Ž ž Š š Ć ć'), 'd d z z s s c c'); // đ is replaced separately
  assert.ok(matchesSearch('Stadion FK Igman parking', 'igman')); // one word
  assert.ok(matchesSearch('Parking Močvara 1', 'mocvara 1')); // without the háček
  assert.ok(matchesSearch('IUS Parking A', 'parking ius')); // words in any order
  assert.ok(!matchesSearch('IUS Parking A', 'ius c')); // every word must match
  assert.ok(matchesSearch('Anything', '   ')); // empty search matches everything
}); // end of test
