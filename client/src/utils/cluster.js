/**
 * cluster.js - 2.4 grouping of zones whose markers would cover each other
 * (pure functions, no React and no Leaflet, so Node can unit-test them).
 *
 * How it works: every zone starts as its own group. The two closest groups
 * are joined as long as they are nearer than CLUSTER_RADIUS_PX pixels on the
 * screen. The more the user zooms in, the more pixels lie between two zones,
 * so the groups split up by themselves. From CLUSTER_MAX_ZOOM on, nothing is
 * grouped, so every zone can always be reached on the map.
 */

export const CLUSTER_RADIUS_PX = 46; // markers closer than this would touch (a marker is 36-44 px wide)
export const CLUSTER_MAX_ZOOM = 18; // from this zoom level on every zone has its own marker
const TILE_SIZE = 256; // the world is 256 pixels wide at zoom 0 (the web map standard)

/**
 * Position of a point on the world map in pixels (Web Mercator, the same
 * projection that Leaflet and OpenStreetMap use).
 * @param {{lat: number, lng: number}} point a position
 * @param {number} zoom the map's zoom level
 * @returns {{x: number, y: number}} pixels from the top left corner of the world
 */
export function toPixels(point, zoom) { // used by clusterZones (and the tests)
  const size = TILE_SIZE * 2 ** zoom; // width of the whole world at this zoom
  const sin = Math.sin((point.lat * Math.PI) / 180); // sine of the latitude
  return { // the pixel position
    x: ((point.lng + 180) / 360) * size, // longitude: evenly spread
    y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * size, // latitude: stretched towards the poles
  }; // end of the position
} // end of toPixels

/**
 * Put zones into groups for one zoom level.
 * @param {Array<{id: number, lat: number, lng: number}>} zones the zones shown on the map
 * @param {number} zoom the map's zoom level
 * @returns {Array<{key: string, lat: number, lng: number, zones: object[]}>} groups; a group with one zone is a normal marker
 */
export function clusterZones(zones, zoom) { // used by the map
  const groups = zones.map((zone) => ({ ...toPixels(zone, zoom), zones: [zone] })); // every zone alone at first
  while (zoom < CLUSTER_MAX_ZOOM) { // join until nothing is too close (never when zoomed in far enough)
    let best = null; // the closest pair found in this round
    for (let i = 0; i < groups.length; i += 1) { // every group ...
      for (let j = i + 1; j < groups.length; j += 1) { // ... with every later group
        const distance = Math.hypot(groups[i].x - groups[j].x, groups[i].y - groups[j].y); // pixels between them
        if (distance < CLUSTER_RADIUS_PX && (!best || distance < best.distance)) best = { i, j, distance }; // the closest so far
      } // end of the inner loop
    } // end of the outer loop
    if (!best) break; // no two groups are too close: finished
    const [a, b] = [groups[best.i], groups[best.j]]; // the two groups to join
    const total = a.zones.length + b.zones.length; // zones in the new group
    groups[best.i] = { // the joined group takes the first one's place
      x: (a.x * a.zones.length + b.x * b.zones.length) / total, // the middle of all its zones
      y: (a.y * a.zones.length + b.y * b.zones.length) / total, // the middle of all its zones
      zones: [...a.zones, ...b.zones], // all zones of both groups
    }; // end of the joined group
    groups.splice(best.j, 1); // the second group is gone
  } // end of the loop
  return groups.map(({ zones: members }) => ({ // the shape the map needs
    key: members.map((z) => z.id).sort((p, q) => p - q).join('-'), // e.g. "3-7-12": stays the same while the group does
    lat: members.reduce((sum, z) => sum + z.lat, 0) / members.length, // average latitude
    lng: members.reduce((sum, z) => sum + z.lng, 0) / members.length, // average longitude
    zones: members, // the zones in the group
  })); // end of map
} // end of clusterZones

/**
 * The smallest zoom level at which one zone is not in a group.
 * @param {object[]} zones the zones shown on the map
 * @param {number} id the zone that must stand alone
 * @param {number} fromZoom the current zoom level (never zooms out)
 * @returns {number} a zoom level between fromZoom and CLUSTER_MAX_ZOOM (or fromZoom when it is already higher)
 */
export function zoomToSeparate(zones, id, fromZoom) { // used when a zone is chosen in the list
  for (let zoom = fromZoom; zoom < CLUSTER_MAX_ZOOM; zoom += 1) { // try one level after the other
    if (clusterZones(zones, zoom).some((g) => g.zones.length === 1 && g.zones[0].id === id)) return zoom; // it stands alone here
  } // end of the loop
  return Math.max(fromZoom, CLUSTER_MAX_ZOOM); // at this level nothing is grouped
} // end of zoomToSeparate
