/**
 * client-utils.test.js - unit tests for the React app's pure helper
 * functions (they contain no React code, so Node can run them directly).
 *
 * Uses: client/src/utils/bestSpot.js, client/src/utils/cluster.js, client/src/utils/format.js,
 *    client/src/utils/geo.js, client/src/utils/offline.js, client/src/utils/safeNext.js,
 *    client/src/utils/search.js, client/src/utils/timerMath.js, client/src/utils/walking.js,
 *    client/src/utils/whenStill.js
 * Used by: the command "npm test"
 */
import { test } from 'node:test'; // one test case; belongs to Node, no extra package is needed. import { a } from file = take the part with the name a out of that file
import assert from 'node:assert/strict'; // stops a test with an error if something is not as expected. without { } = the main thing ("export default") of that file
import { distanceMeters } from '../../client/src/utils/geo.js'; // the distance between two points
import { findBestSpot } from '../../client/src/utils/bestSpot.js'; // the button "Best spot now"
import { createParking, withTimer, isForgotten, durationOptions, defaultDuration, formatCountdown, timerPhase, isValidParking } from '../../client/src/utils/timerMath.js'; // all calculations of "I parked here" and of the timer
import { safeNextPath } from '../../client/src/utils/safeNext.js'; // the check of the address after logging in
import { createFormatters } from '../../client/src/utils/format.js'; // prices, times and distances as text
import { walkingMinutes, walkToIus, MAX_WALK_MINUTES, IUS_ENTRANCE, DETOUR_FACTOR, WALK_METERS_PER_MINUTE } from '../../client/src/utils/walking.js'; // 2.2: how long the walk to IUS takes, with its constants
import { normalizeText, matchesSearch } from '../../client/src/utils/search.js'; // 2.2: searching for a zone by name
import { clusterZones, zoomToSeparate, toPixels, CLUSTER_RADIUS_PX, CLUSTER_MAX_ZOOM } from '../../client/src/utils/cluster.js'; // 2.4: joining markers that would cover each other
import { withoutExpiredStatus, REPORT_LIFETIME_MS } from '../../client/src/utils/offline.js'; // 2.4: what is still true without a connection
import { whenStill } from '../../client/src/utils/whenStill.js'; // 2.4: waits until the map has finished its zoom

const IUS = { lat: 43.82155, lng: 18.3091 }; // the entrance of the university, the same point as in client/src/utils/walking.js. const = a name whose value is set once

test('distanceMeters is about right for known points', () => { // checks the formula in client/src/utils/geo.js with distances we know. (x) => y = a short function: it gets x and gives back y
  assert.equal(Math.round(distanceMeters(IUS, IUS)), 0); // Math.round makes a whole number of it. assert.equal(a, b) = the test fails if a and b are not the same
  const oneKmNorth = { lat: IUS.lat + 1 / 111.195, lng: IUS.lng }; // one degree of latitude is 111.195 km, so 1 / 111.195 of a degree is one kilometre
  assert.ok(Math.abs(distanceMeters(IUS, oneKmNorth) - 1000) < 2); // Math.abs removes a minus sign, so it does not matter in which direction the result is wrong. assert.ok(x) = the test fails if x is not true
}); // end of test: } ends the function, ) ends test(, the semicolon ends the command

test('findBestSpot prefers free, then the nearest', () => { // checks client/src/utils/bestSpot.js
  const zones = [ // invented zones with only the fields that are needed
    { id: 1, lat: IUS.lat + 0.001, lng: IUS.lng, status: 'crowded' }, // about 110 m away, but crowded
    { id: 2, lat: IUS.lat + 0.005, lng: IUS.lng, status: 'free' }, // about 560 m away, but free
    { id: 3, lat: IUS.lat + 0.0001, lng: IUS.lng, status: 'full' }, // about 11 m away, but full, so it cannot be suggested
  ]; // end of zones: ] ends the list, the semicolon ends the command
  assert.equal(findBestSpot(zones, IUS).zone.id, 2); // a free place that is further away is better than a crowded one nearby
  assert.equal(findBestSpot(zones.filter((z) => z.id !== 2), IUS).zone.id, 1); // filter takes zone 2 out; now the crowded one is the best. !== = is not the same
  assert.equal(findBestSpot([{ id: 4, lat: 0, lng: 0, status: 'unknown' }], IUS), null); // we never send anybody to a place about which nothing is known
  const guests = { id: 5, lat: IUS.lat, lng: IUS.lng, status: 'free', access: 'customers' }; // 2.5: free and right there, but only for customers
  assert.equal(findBestSpot([...zones, guests], IUS).zone.id, 2); // 2.5: so zone 2 is still suggested. ... = copy all parts into here
  assert.equal(findBestSpot([{ ...guests, access: 'residents' }], IUS), null); // 2.5: {...guests, access} copies the zone and changes one field; null = no suggestion
}); // end of test: } ends the function, ) ends test(, the semicolon ends the command

test('timer helpers calculate durations, phases and countdowns', () => { // checks client/src/utils/timerMath.js; no real time passes, all times are just numbers
  assert.deepEqual(durationOptions(null), [15, 30, 60, 90, 120, 180, 240]); // null = the zone has no time limit. assert.deepEqual compares lists and objects by their content
  assert.deepEqual(durationOptions(45), [15, 30, 45, 60, 90, 120, 180, 240]); // 45 is put at the right place between 30 and 60
  assert.equal(defaultDuration(45), 45); // the limit of the zone is the best first choice
  assert.equal(defaultDuration(null), 60); // without a limit: one hour
  const timer = withTimer(createParking({ id: 1, name: 'A' }, 0), 30, 0); // parked at the time 0, with a timer of 30 minutes
  assert.equal(timer.endsAt, 30 * 60_000); // 60_000 milliseconds are one minute
  assert.ok(isValidParking(timer)); // the saved data makes sense
  assert.equal(timerPhase(timer, 0), 'running'); // at the beginning
  assert.equal(timerPhase(timer, 21 * 60_000), 'warning'); // after 21 minutes only 9 are left, and the reminder comes at 10
  assert.equal(timerPhase(timer, 30 * 60_000), 'ended'); // exactly at the end
  assert.equal(formatCountdown(65 * 60_000 + 9_000), '1:05:09'); // 65 minutes and 9 seconds
  assert.equal(formatCountdown(42 * 60_000 + 10_000), '42:10'); // below one hour no hours are shown
  assert.equal(formatCountdown(-5000), '0:00'); // after the end the clock stays at zero
  assert.equal(isValidParking({ zoneId: 'x' }), false); // 'x' is not the number of a zone, so the browser's data must be damaged
}); // end of test: } ends the function, ) ends test(, the semicolon ends the command

test('2.7 a parking spot works without a timer and is forgotten after a day', () => { // checks the new rules of 2.7
  const HOUR = 60 * 60_000; // 60 minutes of 60_000 milliseconds
  const parking = createParking({ id: 4, name: 'B' }, 1000); // parked at the time 1000, without a timer
  assert.equal(parking.endsAt, null); // null = no end
  assert.ok(isValidParking(JSON.parse(JSON.stringify(parking)))); // saving makes text of it and reading makes an object again; nothing may get lost. JSON.parse makes an object out of text. JSON.stringify makes text out of an object
  assert.equal(timerPhase(parking, 1000 + 5 * HOUR), 'none'); // without a timer there can be no reminder
  assert.equal(isForgotten(parking, 1000 + 24 * HOUR), false); // after exactly 24 hours it is still there
  assert.equal(isForgotten(parking, 1001 + 24 * HOUR), true); // one millisecond later it is not
  const timed = withTimer(parking, 240, 1000 + 20 * HOUR); // a timer of 240 minutes, set 20 hours after parking
  assert.equal(timed.startedAt, 1000); // the moment of parking stays the same
  assert.equal(isForgotten(timed, 1000 + 40 * HOUR), false); // now 24 hours are counted from the end of the timer
  assert.equal(isValidParking({ ...parking, endsAt: 500 }), false); // nobody can stop before they have started
}); // end of test: } ends the function, ) ends test(, the semicolon ends the command

test('safeNextPath only allows paths on this site', () => { // attack: a link to our login page that leads to a foreign page afterwards. Checks client/src/utils/safeNext.js
  assert.equal(safeNextPath('?next=%2Freport%3Fzone%3D2'), '/report?zone=2'); // %2F is "/", %3F is "?" and %3D is "=" in an address
  assert.equal(safeNextPath('?next=%2F%2Fevil.example'), '/'); // //evil.example would lead to another website
  assert.equal(safeNextPath('?next=https%3A%2F%2Fevil.example'), '/'); // https://evil.example is a whole foreign address
  assert.equal(safeNextPath('?next=%2F%5Cevil.example'), '/'); // %5C is a backslash; browsers treat it like "/"
  assert.equal(safeNextPath(''), '/'); // without a wish the user goes to the map
}); // end of test: } ends the function, ) ends test(, the semicolon ends the command

test('formatters produce the expected text', () => { // checks client/src/utils/format.js
  const t = (key, vars = {}) => `${key}${JSON.stringify(vars)}`; // instead of real texts it gives back the key and the values, so we can see what was asked for. `text ${value}` = a text with values put into it
  const f = createFormatters(t, 'en'); // 'en' = English names of the days
  assert.equal(f.formatHour(8), '08:00'); // two digits: 08 and not 8
  assert.equal(f.formatWeekday(1), 'Monday'); // 1 = Monday
  assert.equal(f.formatWeekday(7), 'Sunday'); // 7 = Sunday
  assert.equal(f.formatDistance(347), 'distance.meters{"n":"350"}'); // metres are rounded to tens
  assert.equal(f.formatDistance(1234), 'distance.km{"n":"1.2"}'); // from 1000 m on, kilometres with one digit after the point
  assert.equal(f.formatDuration(90), 'time.limitHours{"n":1} time.limitMinutes{"n":30}'); // 90 minutes are 1 hour and 30 minutes
  assert.equal(f.formatPrice(0), 'price.free{}'); // 0 KM is shown as the word "free"
}); // end of test: } ends the function, ) ends test(, the semicolon ends the command

test('2.2 walkingMinutes: distance x 1.3 at 5 km/h, rounded up, at least 1', () => { // checks client/src/utils/walking.js. (x) => y = a short function: it gets x and gives back y
  assert.deepEqual(IUS_ENTRANCE, IUS); // both constants must be the same point
  assert.equal(walkingMinutes(IUS), 1); // 0 minutes would look strange, so it is at least 1. assert.equal(a, b) = the test fails if a and b are not the same
  const oneKmNorth = { lat: IUS.lat + 1 / 111.195, lng: IUS.lng }; // one kilometre further north
  assert.equal(walkingMinutes(oneKmNorth), Math.ceil((distanceMeters(oneKmNorth, IUS) * DETOUR_FACTOR) / WALK_METERS_PER_MINUTE)); // Math.ceil rounds up; the detour is needed because nobody can walk through houses
  assert.equal(walkingMinutes(oneKmNorth), 16); // 1000 m x 1.3 = 1300 m; 1300 / 83.3 = 15.6; rounded up 16
}); // end of test: } ends the function, ) ends test(, the semicolon ends the command

test('2.2 search ignores case and Bosnian diacritics', () => { // checks client/src/utils/search.js: people type without č, ž and spaces in the right places
  assert.equal(normalizeText('  Čengić   Vila '), 'cengic vila'); // lower-case letters, no marks and only one space between two words
  assert.equal(normalizeText('Đ đ Ž ž Š š Ć ć'), 'd d z z s s c c'); // đ is a letter of its own and not "d with a mark", so it has its own rule
  assert.ok(matchesSearch('Stadion FK Igman parking', 'igman')); // one word of the name. assert.ok(x) = the test fails if x is not true
  assert.ok(matchesSearch('Parking Močvara 1', 'mocvara 1')); // written without the mark on the č
  assert.ok(matchesSearch('IUS Parking A', 'parking ius')); // the order of the words does not matter
  assert.ok(!matchesSearch('IUS Parking A', 'ius c')); // one word fits and the other does not. ! = not
  assert.ok(matchesSearch('Anything', '   ')); // nothing typed = show everything
}); // end of test: } ends the function, ) ends test(, the semicolon ends the command

test('2.4 walkToIus: only for zones near the university', () => { // checks that no walking time is shown where nobody would walk
  assert.equal(walkToIus(IUS_ENTRANCE), 1); // at the entrance itself
  assert.equal(walkToIus({ lat: 43.820699, lng: 18.267547 }), null); // more than 15 minutes away: null = show nothing
  const metersAtLimit = (MAX_WALK_MINUTES * WALK_METERS_PER_MINUTE) / DETOUR_FACTOR; // the walking formula turned around: which distance takes exactly 15 minutes?
  const north = (meters) => ({ lat: IUS_ENTRANCE.lat + meters / 111195, lng: IUS_ENTRANCE.lng }); // 111195 metres are one degree of latitude
  assert.equal(walkToIus(north(metersAtLimit - 5)), MAX_WALK_MINUTES); // 5 metres before the limit
  assert.equal(walkToIus(north(metersAtLimit + 5)), null); // 5 metres after it
}); // end of test: } ends the function, ) ends test(, the semicolon ends the command

test('2.4 clusterZones: groups zones that are too close and loses none', () => { // checks client/src/utils/cluster.js, which makes one numbered circle of several markers
  const zones = [ // two neighbours and one zone far away
    { id: 1, lat: 43.8300, lng: 18.3000 }, // the first neighbour
    { id: 2, lat: 43.8309, lng: 18.3000 }, // 0.0009 degrees further north: about 100 m
    { id: 3, lat: 43.8500, lng: 18.3500 }, // several kilometres away
  ]; // end of zones: ] ends the list, the semicolon ends the command
  const far = clusterZones(zones, 13); // zoom 13 shows all of Ilidža
  assert.deepEqual(far.map((g) => g.zones.map((z) => z.id)), [[1, 2], [3]]); // the neighbours share a circle, the third zone is alone. assert.deepEqual compares lists and objects by their content. .map() makes a new list by doing something with every element
  assert.equal(far[0].key, '1-2'); // the key is made of the numbers, so React recognises the same circle again
  assert.ok(Math.abs(far[0].lat - 43.83045) < 1e-9); // 1e-9 = 0.000000001: computers calculate decimals with tiny errors, so we compare with a tolerance. Math.abs = without the minus sign
  assert.equal(clusterZones(zones, 17).length, 3); // zoom 17 is close enough to show all three
  assert.deepEqual(clusterZones([], 13), []); // an empty list must not cause an error
  const same = [{ id: 1, lat: 43.83, lng: 18.3 }, { id: 2, lat: 43.83, lng: 18.3 }]; // two zones at the same position
  assert.equal(clusterZones(same, CLUSTER_MAX_ZOOM - 1).length, 1); // one step below the limit they are joined ...
  assert.equal(clusterZones(same, CLUSTER_MAX_ZOOM).length, 2); // ... and at the limit they are not, otherwise they could never be opened
  const many = Array.from({ length: 60 }, (_, i) => ({ id: i + 1, lat: 43.81 + (i % 8) * 0.004, lng: 18.27 + Math.floor(i / 8) * 0.006 })); // % is the rest of a division and Math.floor rounds down: together they make rows and columns of a grid. Array.from makes a list
  for (let zoom = 10; zoom <= 19; zoom += 1) { // from far away to very close. for (start; condition; step) = repeat as long as the condition is true. let = a name whose value may change later
    const groups = clusterZones(many, zoom); // the same calculation as on the map
    assert.equal(groups.flatMap((g) => g.zones).length, 60); // flatMap puts all zones of all groups into one list: none is lost, none appears twice
    if (zoom >= CLUSTER_MAX_ZOOM) continue; // "continue" jumps to the next round of the loop. >= = bigger or equal. if (condition) = do it only when the condition is true
    groups.forEach((a, i) => groups.slice(i + 1).forEach((b) => { // slice(i + 1) takes only the groups behind this one, so every pair is checked once. .forEach() does something with every element
      const [p, q] = [toPixels(a, zoom), toPixels(b, zoom)]; // the position on the screen in pixels. [a, b] = takes the first and the second element out of a list
      assert.ok(Math.hypot(p.x - q.x, p.y - q.y) > CLUSTER_RADIUS_PX - 1); // Math.hypot is the length of the diagonal, so this is the distance between the two circles
    })); // end of the pairs: } ends the function, ) ends forEach(, ) ends groups.forEach(, the semicolon ends the command
  } // end of the loop: } ends the loop
}); // end of test: } ends the function, ) ends test(, the semicolon ends the command

test('2.4 zoomToSeparate: zooms in only as far as needed', () => { // checks how far the map has to zoom in until one zone stands alone
  const zones = [{ id: 1, lat: 43.83, lng: 18.3 }, { id: 2, lat: 43.8309, lng: 18.3 }, { id: 3, lat: 43.85, lng: 18.35 }]; // the same three places as above
  assert.equal(zoomToSeparate(zones, 3, 13), 13); // zone 3 is alone at zoom 13 already
  const zoom = zoomToSeparate(zones, 1, 13); // zone 1 shares a circle there
  assert.ok(zoom > 13 && zoom <= CLUSTER_MAX_ZOOM); // closer than before, but not beyond the limit. && = and. <= = smaller or equal
  assert.ok(clusterZones(zones, zoom).some((g) => g.key === '1')); // at this zoom there is a group with zone 1 only. .some() = does at least one element fit?. === = is exactly the same
  assert.ok(!clusterZones(zones, zoom - 1).some((g) => g.key === '1')); // one step earlier it was not alone yet, so the result is the smallest possible
  assert.equal(zoomToSeparate(zones, 1, 19), 19); // the user is already closer, so nothing changes
}); // end of test: } ends the function, ) ends test(, the semicolon ends the command

test('2.4 withoutExpiredStatus: 30 minutes without a connection means unknown', () => { // checks client/src/utils/offline.js: an old status must not be shown as if it were true now
  const zone = { id: 1, status: 'free', activeReports: 2, leavingCount: 1, scheduledClosure: null }; // what the app knew last
  const loadedAt = new Date(1_000_000); // when it was loaded; an invented time. new Date() = a moment in time
  const soon = 1_000_000 + REPORT_LIFETIME_MS - 1; // one millisecond before the 30 minutes are over
  const later = 1_000_000 + REPORT_LIFETIME_MS; // exactly after 30 minutes
  assert.equal(withoutExpiredStatus(zone, false, loadedAt, soon), zone); // false = no connection; the same object comes back, nothing was changed
  assert.equal(withoutExpiredStatus(zone, false, loadedAt, later).status, 'unknown'); // every report is too old now
  assert.equal(withoutExpiredStatus(zone, true, loadedAt, later), zone); // true = there is a connection, so the server decides about the age
}); // end of test: } ends the function, ) ends test(, the semicolon ends the command

test('2.4 formatters: an unknown price is never shown as free', () => { // "not known" and "free" are different things, also in the texts. (x) => y = a short function: it gets x and gives back y
  const f = createFormatters((key) => key, 'en'); // the translate function gives back the key, which is enough here
  assert.equal(f.formatPrice(null), 'price.unknown'); // null = the price is not known. assert.equal(a, b) = the test fails if a and b are not the same
  assert.equal(f.formatPrice(undefined), 'price.unknown'); // undefined = the field is missing
  assert.equal(f.formatPrice(0), 'price.free'); // 0 = costs nothing
  assert.equal(f.formatPrice(1), 'price.perHour'); // a real price
  assert.equal(f.formatPayment([], 'paid'), 'panel.notEntered'); // one has to pay, but nobody has entered how
  assert.equal(f.formatPayment([], 'free'), 'payment.none'); // a free zone needs no way to pay
}); // end of test: } ends the function, ) ends test(, the semicolon ends the command

test('2.4 whenStill: moves now, or after the zoom animation; only the last move counts', () => { // checks client/src/utils/whenStill.js: a tap during the zoom animation must not get lost
  const handlers = new Set(); // the functions that wait for the message "zoomend". new Set() = a list in which every value exists only once
  const map = { _animatingZoom: false, on: (_, f) => handlers.add(f), off: (_, f) => handlers.delete(f) }; // a very small stand-in for the Leaflet map: on() adds a function, off() takes it away
  const done = []; // a list that shows which moves have happened
  whenStill(map, () => done.push('a')); // the map stands still. .push() adds something at the end of the list
  assert.deepEqual(done, ['a']); // so it moves at once
  map._animatingZoom = true; // now the map is in the middle of a zoom
  whenStill(map, () => done.push('b')); // this one has to wait
  whenStill(map, () => done.push('c')); // this one takes the place of "b": only the last wish counts
  assert.deepEqual(done, ['a']); // still only the first one
  map._animatingZoom = false; // the zoom is finished
  [...handlers].forEach((f) => f()); // the real map calls all waiting functions at this moment. ... = copy all parts into here
  assert.deepEqual(done, ['a', 'c']); // "b" never happened
  assert.equal(handlers.size, 0); // no function was forgotten in the list
  map._animatingZoom = true; // the next zoom
  const cancel = whenStill(map, () => done.push('d')); // whenStill gives back a function with which one can take the wish back
  cancel(); // for example because the user has closed the panel
  assert.equal(handlers.size, 0); // the list is empty again
  assert.deepEqual(done, ['a', 'c']); // "d" is not in the list
}); // end of the test: } ends the function, ) ends test(, the semicolon ends the command
