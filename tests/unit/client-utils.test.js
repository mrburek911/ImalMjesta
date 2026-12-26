/**
 * client-utils.test.js - unit tests for the React app's pure helper
 * functions (they contain no React code, so Node can run them directly).
 */
import { test } from 'node:test'; // Node's built-in test runner
import assert from 'node:assert/strict'; // strict comparison helpers
import { distanceMeters } from '../../client/src/utils/geo.js'; // distance
import { findBestSpot } from '../../client/src/utils/bestSpot.js'; // best spot now
import { createParking, withTimer, isForgotten, durationOptions, defaultDuration, formatCountdown, timerPhase, isValidParking } from '../../client/src/utils/timerMath.js'; // timer maths
import { safeNextPath } from '../../client/src/utils/safeNext.js'; // login redirect check
import { createFormatters } from '../../client/src/utils/format.js'; // formatters
import { walkingMinutes, walkToIus, MAX_WALK_MINUTES, IUS_ENTRANCE, DETOUR_FACTOR, WALK_METERS_PER_MINUTE } from '../../client/src/utils/walking.js'; // 2.2: walking time
import { normalizeText, matchesSearch } from '../../client/src/utils/search.js'; // 2.2: zone search
import { clusterZones, zoomToSeparate, toPixels, CLUSTER_RADIUS_PX, CLUSTER_MAX_ZOOM } from '../../client/src/utils/cluster.js'; // 2.4: grouping of markers
import { withoutExpiredStatus, REPORT_LIFETIME_MS } from '../../client/src/utils/offline.js'; // 2.4: statuses without a connection
import { whenStill } from '../../client/src/utils/whenStill.js'; // 2.4: wait for a running zoom animation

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
  const guests = { id: 5, lat: IUS.lat, lng: IUS.lng, status: 'free', access: 'customers' }; // 2.5: nearest and free, but only for customers
  assert.equal(findBestSpot([...zones, guests], IUS).zone.id, 2); // 2.5: never suggested
  assert.equal(findBestSpot([{ ...guests, access: 'residents' }], IUS), null); // 2.5: nor a place for residents
}); // end of test

test('timer helpers calculate durations, phases and countdowns', () => { // one test case
  assert.deepEqual(durationOptions(null), [15, 30, 60, 90, 120, 180, 240]); // standard list
  assert.deepEqual(durationOptions(45), [15, 30, 45, 60, 90, 120, 180, 240]); // a zone limit is added in order
  assert.equal(defaultDuration(45), 45); // the zone limit is pre-selected
  assert.equal(defaultDuration(null), 60); // otherwise 60 minutes
  const timer = withTimer(createParking({ id: 1, name: 'A' }, 0), 30, 0); // 30-minute timer starting at time 0
  assert.equal(timer.endsAt, 30 * 60_000); // ends after 30 minutes
  assert.ok(isValidParking(timer)); // it is valid
  assert.equal(timerPhase(timer, 0), 'running'); // at the start
  assert.equal(timerPhase(timer, 21 * 60_000), 'warning'); // 9 minutes left
  assert.equal(timerPhase(timer, 30 * 60_000), 'ended'); // time is up
  assert.equal(formatCountdown(65 * 60_000 + 9_000), '1:05:09'); // with hours
  assert.equal(formatCountdown(42 * 60_000 + 10_000), '42:10'); // without hours
  assert.equal(formatCountdown(-5000), '0:00'); // never negative
  assert.equal(isValidParking({ zoneId: 'x' }), false); // damaged data is rejected
}); // end of test

test('2.7 a parking spot works without a timer and is forgotten after a day', () => { // one test case
  const HOUR = 60 * 60_000; // one hour in milliseconds
  const parking = createParking({ id: 4, name: 'B' }, 1000); // parked, no timer
  assert.equal(parking.endsAt, null); // no end
  assert.ok(isValidParking(JSON.parse(JSON.stringify(parking)))); // survives being saved and read
  assert.equal(timerPhase(parking, 1000 + 5 * HOUR), 'none'); // never "time is up"
  assert.equal(isForgotten(parking, 1000 + 24 * HOUR), false); // exactly one day: still there
  assert.equal(isForgotten(parking, 1001 + 24 * HOUR), true); // longer: forgotten
  const timed = withTimer(parking, 240, 1000 + 20 * HOUR); // a timer started late
  assert.equal(timed.startedAt, 1000); // still parked since the beginning
  assert.equal(isForgotten(timed, 1000 + 40 * HOUR), false); // counted from the end of the timer
  assert.equal(isValidParking({ ...parking, endsAt: 500 }), false); // an end before the start is damaged data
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

test('2.4 walkToIus: only for zones near the university', () => { // one test case
  assert.equal(walkToIus(IUS_ENTRANCE), 1); // at the entrance
  assert.equal(walkToIus({ lat: 43.820699, lng: 18.267547 }), null); // Vrelo Bosne is too far to walk
  const metersAtLimit = (MAX_WALK_MINUTES * WALK_METERS_PER_MINUTE) / DETOUR_FACTOR; // straight-line distance of exactly 15 minutes
  const north = (meters) => ({ lat: IUS_ENTRANCE.lat + meters / 111195, lng: IUS_ENTRANCE.lng }); // a point north of the entrance
  assert.equal(walkToIus(north(metersAtLimit - 5)), MAX_WALK_MINUTES); // just inside the limit
  assert.equal(walkToIus(north(metersAtLimit + 5)), null); // just outside
}); // end of test

test('2.4 clusterZones: groups zones that are too close and loses none', () => { // one test case
  const zones = [ // a pair 100 m apart, and one far away
    { id: 1, lat: 43.8300, lng: 18.3000 }, // first of the pair
    { id: 2, lat: 43.8309, lng: 18.3000 }, // second of the pair
    { id: 3, lat: 43.8500, lng: 18.3500 }, // far away
  ]; // end of zones
  const far = clusterZones(zones, 13); // zoomed out
  assert.deepEqual(far.map((g) => g.zones.map((z) => z.id)), [[1, 2], [3]]); // the pair is one group
  assert.equal(far[0].key, '1-2'); // a stable key
  assert.ok(Math.abs(far[0].lat - 43.83045) < 1e-9); // in the middle of the pair
  assert.equal(clusterZones(zones, 17).length, 3); // zoomed in: everyone alone
  assert.deepEqual(clusterZones([], 13), []); // no zones, no groups
  const same = [{ id: 1, lat: 43.83, lng: 18.3 }, { id: 2, lat: 43.83, lng: 18.3 }]; // two zones in the same place
  assert.equal(clusterZones(same, CLUSTER_MAX_ZOOM - 1).length, 1); // grouped ...
  assert.equal(clusterZones(same, CLUSTER_MAX_ZOOM).length, 2); // ... but never at the highest levels
  const many = Array.from({ length: 60 }, (_, i) => ({ id: i + 1, lat: 43.81 + (i % 8) * 0.004, lng: 18.27 + Math.floor(i / 8) * 0.006 })); // sixty zones in a grid
  for (let zoom = 10; zoom <= 19; zoom += 1) { // every zoom level
    const groups = clusterZones(many, zoom); // group them
    assert.equal(groups.flatMap((g) => g.zones).length, 60); // every zone exactly once
    if (zoom >= CLUSTER_MAX_ZOOM) continue; // not grouped there
    groups.forEach((a, i) => groups.slice(i + 1).forEach((b) => { // every pair of groups
      const [p, q] = [toPixels(a, zoom), toPixels(b, zoom)]; // their positions
      assert.ok(Math.hypot(p.x - q.x, p.y - q.y) > CLUSTER_RADIUS_PX - 1); // never covering each other (1 px tolerance for rounding)
    })); // end of the pairs
  } // end of the loop
}); // end of test

test('2.4 zoomToSeparate: zooms in only as far as needed', () => { // one test case
  const zones = [{ id: 1, lat: 43.83, lng: 18.3 }, { id: 2, lat: 43.8309, lng: 18.3 }, { id: 3, lat: 43.85, lng: 18.35 }]; // the same three places
  assert.equal(zoomToSeparate(zones, 3, 13), 13); // already alone: stay
  const zoom = zoomToSeparate(zones, 1, 13); // in a group at 13
  assert.ok(zoom > 13 && zoom <= CLUSTER_MAX_ZOOM); // closer
  assert.ok(clusterZones(zones, zoom).some((g) => g.key === '1')); // alone there
  assert.ok(!clusterZones(zones, zoom - 1).some((g) => g.key === '1')); // but not one step before
  assert.equal(zoomToSeparate(zones, 1, 19), 19); // never zooms out
}); // end of test

test('2.4 withoutExpiredStatus: 30 minutes without a connection means unknown', () => { // one test case
  const zone = { id: 1, status: 'free', activeReports: 2, leavingCount: 1, scheduledClosure: null }; // the last known data
  const loadedAt = new Date(1_000_000); // when it was loaded
  const soon = 1_000_000 + REPORT_LIFETIME_MS - 1; // a moment before the reports expire
  const later = 1_000_000 + REPORT_LIFETIME_MS; // when all have expired
  assert.equal(withoutExpiredStatus(zone, false, loadedAt, soon), zone); // still the last known status
  assert.equal(withoutExpiredStatus(zone, false, loadedAt, later).status, 'unknown'); // nothing counts any more
  assert.equal(withoutExpiredStatus(zone, true, loadedAt, later), zone); // online: the server decides
}); // end of test

test('2.4 formatters: an unknown price is never shown as free', () => { // one test case
  const f = createFormatters((key) => key, 'en'); // a translate function that returns the key
  assert.equal(f.formatPrice(null), 'price.unknown'); // not known
  assert.equal(f.formatPrice(undefined), 'price.unknown'); // missing
  assert.equal(f.formatPrice(0), 'price.free'); // free
  assert.equal(f.formatPrice(1), 'price.perHour'); // a real price
  assert.equal(f.formatPayment([], 'paid'), 'panel.notEntered'); // paid, but nobody entered how
  assert.equal(f.formatPayment([], 'free'), 'payment.none'); // nothing to pay
}); // end of test

test('2.4 whenStill: moves now, or after the zoom animation; only the last move counts', () => { // a tap during the first zoom must not get lost
  const handlers = new Set(); // functions waiting for "zoomend"
  const map = { _animatingZoom: false, on: (_, f) => handlers.add(f), off: (_, f) => handlers.delete(f) }; // a stand-in for the Leaflet map
  const done = []; // which moves were done
  whenStill(map, () => done.push('a')); // no animation is running
  assert.deepEqual(done, ['a']); // done at once
  map._animatingZoom = true; // an animation starts
  whenStill(map, () => done.push('b')); // has to wait
  whenStill(map, () => done.push('c')); // replaces "b"
  assert.deepEqual(done, ['a']); // nothing happened yet
  map._animatingZoom = false; // the animation has ended
  [...handlers].forEach((f) => f()); // Leaflet announces it
  assert.deepEqual(done, ['a', 'c']); // only the last one
  assert.equal(handlers.size, 0); // nothing is left behind
  map._animatingZoom = true; // another animation
  const cancel = whenStill(map, () => done.push('d')); // waits again
  cancel(); // e.g. the panel was closed
  assert.equal(handlers.size, 0); // it no longer waits
  assert.deepEqual(done, ['a', 'c']); // and was never done
}); // end of the test
