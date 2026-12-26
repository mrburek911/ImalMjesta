/**
 * mapConfig.js - shared map settings for the map page and the admin map.
 */
import L from 'leaflet'; // the Leaflet map library
import { STATUS_SYMBOLS } from './StatusBadge.jsx'; // status symbols
import { IUS_ENTRANCE } from '../utils/walking.js'; // 2.2: the university entrance (one place for the coordinates)

// International University of Sarajevo, Hrasnička cesta 15 (OpenStreetMap).
export const IUS_CENTER = [IUS_ENTRANCE.lat, IUS_ENTRANCE.lng]; // [latitude, longitude]

// 2.4: where maps start: the whole of Ilidža (the middle of all seeded zones).
export const ILIDZA_CENTER = [43.8276, 18.3026]; // [latitude, longitude]
export const ILIDZA_ZOOM = 13; // Ilidža fits on a phone screen

// OpenStreetMap tiles. The server sends a Referer header (see app.js),
// which the OSM tile usage policy requires.
export const TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'; // the map images
export const TILE_ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'; // required credit

/**
 * Round marker showing the status symbol. Only a fixed symbol goes into this
 * HTML string - never user text - so it cannot carry an XSS payload.
 * @param {object} zone the zone
 * @param {boolean} [isFavorite] 2.1: draw a small star on favourites
 * @param {boolean} [isOld] 2.4: no connection, so the status may be out of date
 * @returns {L.DivIcon} the marker icon
 */
export function zoneIcon(zone, isFavorite = false, isOld = false) { // used by the map page
  const classes = ['zone-marker', `zone-marker--${STATUS_SYMBOLS[zone.status] ? zone.status : 'unknown'}`]; // base + status colour
  if (zone.isAccessible) classes.push('zone-marker--accessible'); // blue ring
  if (zone.leavingCount > 0) classes.push('zone-marker--leaving'); // pulsing ring
  if (isFavorite) classes.push('zone-marker--favorite'); // 2.1: star (drawn by CSS)
  if (isOld) classes.push('zone-marker--old'); // 2.4: faded with a dashed edge
  return L.divIcon({ // an icon made of HTML instead of an image
    className: classes.join(' '), // the CSS classes
    html: `<span aria-hidden="true">${STATUS_SYMBOLS[zone.status] ?? '?'}</span>`, // only a fixed symbol
    iconSize: [36, 36], // width, height in pixels
    iconAnchor: [18, 18], // the centre is on the position
  }); // end of divIcon
} // end of zoneIcon

/**
 * 2.4: dark circle with a number for zones that would cover each other. Only
 * a number goes into the HTML.
 * @param {number} count how many zones it stands for
 * @returns {L.DivIcon} the marker icon
 */
export function clusterIcon(count) { // used by the map page
  return L.divIcon({ // an HTML icon
    className: 'cluster-marker', // styled in components.css
    html: `<span aria-hidden="true">${Number(count)}</span>`, // only a number
    iconSize: [44, 44], // width, height in pixels (a full touch target)
    iconAnchor: [22, 22], // the centre is on the position
  }); // end of divIcon
} // end of clusterIcon

/**
 * Pin for the admin "pick a position" marker. Drawn with CSS instead of
 * Leaflet's default PNG icon, which bundlers do not resolve reliably.
 */
export const PICK_ICON = L.divIcon({ className: 'pick-marker', iconSize: [22, 22], iconAnchor: [11, 22] }); // the tip is on the position

/**
 * 2.2: square "KM" marker for a place to pay (ticket machine, kiosk ...).
 * Only fixed text goes into the HTML - never the admin's note.
 */
export const PAY_POINT_ICON = L.divIcon({ // an HTML icon
  className: 'pay-marker', // styled in components.css
  html: '<span aria-hidden="true">KM</span>', // fixed text only
  iconSize: [28, 22], // width, height in pixels
  iconAnchor: [14, 11], // the centre is on the position
}); // end of divIcon
