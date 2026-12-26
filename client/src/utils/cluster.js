/**
 * cluster.js - 2.4 grouping of zones whose markers would cover each other
 * (pure functions, no React and no Leaflet, so Node can unit-test them).
 *
 * How it works: every zone starts as its own group. The two closest groups
 * are joined as long as they are nearer than CLUSTER_RADIUS_PX pixels on the
 * screen. The more the user zooms in, the more pixels lie between two zones,
 * so the groups split up by themselves. From CLUSTER_MAX_ZOOM on, nothing is
 * grouped, so every zone can always be reached on the map.
 *
 * Uses: no other file of the project
 * Used by: client/src/components/ZoneLayer.jsx, client/src/pages/MapPage.jsx,
 *    tests/unit/client-utils.test.js
 */

export const CLUSTER_RADIUS_PX = 46; // the smallest distance in pixels at which two markers do not cover each other (a marker is 36 to 44 wide). export = other files may import it. const = a name whose value is set once. Used by client-utils.test.js
export const CLUSTER_MAX_ZOOM = 18; // this close, everybody can see all markers, so grouping stops. Used by ZoneLayer.jsx, client-utils.test.js
const TILE_SIZE = 256; // at zoom 0 the whole world fits into one picture of 256 x 256 pixels; every zoom level doubles that

/**
 * Position of a point on the world map in pixels (Web Mercator, the same
 * projection that Leaflet and OpenStreetMap use).
 * @param {{lat: number, lng: number}} point a position
 * @param {number} zoom the map's zoom level
 * @returns {{x: number, y: number}} pixels from the top left corner of the world
 * Used by: tests/unit/client-utils.test.js
 */
export function toPixels(point, zoom) { // changes latitude/longitude into a place on the screen, because "too close" depends on the zoom
  const size = TILE_SIZE * 2 ** zoom; // 2 ** zoom = 2 to the power of zoom: at zoom 13 the world is 256 x 8192 pixels wide
  const sin = Math.sin((point.lat * Math.PI) / 180); // x Math.PI / 180 changes degrees to radians, the unit that Math.sin needs
  return { // the two numbers are pixels from the top left corner of the world map. return = the result of the function
    x: ((point.lng + 180) / 360) * size, // longitude goes from -180 to 180; + 180 and / 360 make a number from 0 to 1 of it
    y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * size, // the Mercator formula: maps stretch the north and the south, and this line does the same stretching
  }; // end of the position: } ends the object, the semicolon ends the command
} // end of toPixels: } ends the function toPixels

/**
 * Put zones into groups for one zoom level.
 * @param {Array<{id: number, lat: number, lng: number}>} zones the zones shown on the map
 * @param {number} zoom the map's zoom level
 * @returns {Array<{key: string, lat: number, lng: number, zones: object[]}>} groups; a group with one zone is a normal marker
 * Used by: client/src/components/ZoneLayer.jsx, tests/unit/client-utils.test.js
 */
export function clusterZones(zones, zoom) { // zones = what the map shows; the result is a list of groups for ZoneLayer.jsx
  const groups = zones.map((zone) => ({ ...toPixels(zone, zoom), zones: [zone] })); // every zone starts as a group with one member; "..." copies x and y into the object. .map() makes a new list by doing something with every element. ... = copy all parts into here
  while (zoom < CLUSTER_MAX_ZOOM) { // "while" repeats the block as long as the condition is true; "break" below leaves it
    let best = null; // null = no pair found yet; "let" because it changes. let = a name whose value may change later
    for (let i = 0; i < groups.length; i += 1) { // i counts 0, 1, 2 ...; += 1 means "one more". for (start; condition; step) = repeat as long as the condition is true. += adds to the value
      for (let j = i + 1; j < groups.length; j += 1) { // j starts behind i, so every pair is compared only once
        const distance = Math.hypot(groups[i].x - groups[j].x, groups[i].y - groups[j].y); // Math.hypot = the length of the straight line between two points (Pythagoras)
        if (distance < CLUSTER_RADIUS_PX && (!best || distance < best.distance)) best = { i, j, distance }; // closer than allowed AND closer than the best pair so far; { i, j, distance } remembers it. && = and. || = or
      } // end of the inner loop: } ends the loop
    } // end of the outer loop: } ends the loop
    if (!best) break; // no pair was too close, so we are finished. ! = not. if (condition) = do it only when the condition is true
    const [a, b] = [groups[best.i], groups[best.j]]; // two short names for the two groups. [a, b] = takes the first and the second element out of a list
    const total = a.zones.length + b.zones.length; // needed for the average below
    groups[best.i] = { // [best.i] = the place in the list that is replaced
      x: (a.x * a.zones.length + b.x * b.zones.length) / total, // a weighted average: a group with 3 zones pulls the middle three times as strongly as a single zone
      y: (a.y * a.zones.length + b.y * b.zones.length) / total, // the same for the other direction
      zones: [...a.zones, ...b.zones], // [...a, ...b] = a new list with everything from both
    }; // end of the joined group: } ends the object, the semicolon ends the command
    groups.splice(best.j, 1); // splice(place, 1) removes one element; the two groups are now one
  } // end of the loop: } ends the loop
  return groups.map(({ zones: members }) => ({ // { zones: members } takes "zones" out of the object under the new name "members". ({ a, b }) = the function gets one object and takes these parts out of it. (x) => y = a short function: it gets x and gives back y
    key: members.map((z) => z.id).sort((p, q) => p - q).join('-'), // the ids, sorted by size and joined with "-"; the same group always gets the same name, so React does not draw it again. .join() makes one text of a list. .sort() puts a list in order
    lat: members.reduce((sum, z) => sum + z.lat, 0) / members.length, // reduce adds up all latitudes, starting from 0; divided by the number = the average
    lng: members.reduce((sum, z) => sum + z.lng, 0) / members.length, // the same for the longitude
    zones: members, // needed for the text of the circle and for zooming in
  })); // end of map: } ends the object, ) ends the result of the short function, ) ends groups.map(, the semicolon ends the command
} // end of clusterZones: } ends the function clusterZones

/**
 * The smallest zoom level at which one zone is not in a group.
 * @param {object[]} zones the zones shown on the map
 * @param {number} id the zone that must stand alone
 * @param {number} fromZoom the current zoom level (never zooms out)
 * @returns {number} a zoom level between fromZoom and CLUSTER_MAX_ZOOM (or fromZoom when it is already higher)
 * Used by: client/src/pages/MapPage.jsx, tests/unit/client-utils.test.js
 */
export function zoomToSeparate(zones, id, fromZoom) { // answers: how far must we zoom in until this zone has its own marker?
  for (let zoom = fromZoom; zoom < CLUSTER_MAX_ZOOM; zoom += 1) { // zoom level by zoom level, starting with the present one
    if (clusterZones(zones, zoom).some((g) => g.zones.length === 1 && g.zones[0].id === id)) return zoom; // some() = is there at least one such group? A group of one with our zone in it; "return" ends the search at once. .some() = does at least one element fit?. === = is exactly the same
  } // end of the loop: } ends the loop
  return Math.max(fromZoom, CLUSTER_MAX_ZOOM); // Math.max takes the bigger number, so the map never zooms out
} // end of zoomToSeparate: } ends the function zoomToSeparate
