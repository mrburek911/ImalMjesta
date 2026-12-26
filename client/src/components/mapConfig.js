/**
 * mapConfig.js - shared map settings for the map page and the admin map.
 */
import L from 'leaflet'; // the Leaflet map library
import { STATUS_SYMBOLS } from './StatusBadge.jsx'; // status symbols

// International University of Sarajevo, Hrasnička cesta 15 (OpenStreetMap).
export const IUS_CENTER = [43.82155, 18.3091]; // [latitude, longitude]

// OpenStreetMap tiles. The server sends a Referer header (see app.js),
// which the OSM tile usage policy requires.
export const TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'; // the map images
export const TILE_ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'; // required credit

/**
 * Round marker showing the status symbol. Only a fixed symbol goes into this
 * HTML string - never user text - so it cannot carry an XSS payload.
 * @param {object} zone the zone
 * @param {boolean} [isFavorite] 2.1: draw a small star on favourites
 * @returns {L.DivIcon} the marker icon
 */
export function zoneIcon(zone, isFavorite = false) { // used by the map page
  const classes = ['zone-marker', `zone-marker--${STATUS_SYMBOLS[zone.status] ? zone.status : 'unknown'}`]; // base + status colour
  if (zone.isAccessible) classes.push('zone-marker--accessible'); // blue ring
  if (zone.leavingCount > 0) classes.push('zone-marker--leaving'); // pulsing ring
  if (isFavorite) classes.push('zone-marker--favorite'); // 2.1: star (drawn by CSS)
  return L.divIcon({ // an icon made of HTML instead of an image
    className: classes.join(' '), // the CSS classes
    html: `<span aria-hidden="true">${STATUS_SYMBOLS[zone.status] ?? '?'}</span>`, // only a fixed symbol
    iconSize: [36, 36], // width, height in pixels
    iconAnchor: [18, 18], // the centre is on the position
  }); // end of divIcon
} // end of zoneIcon

/**
 * Pin for the admin "pick a position" marker. Drawn with CSS instead of
 * Leaflet's default PNG icon, which bundlers do not resolve reliably.
 */
export const PICK_ICON = L.divIcon({ className: 'pick-marker', iconSize: [22, 22], iconAnchor: [11, 22] }); // the tip is on the position
