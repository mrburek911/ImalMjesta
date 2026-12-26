/**
 * Shared map settings for the map page and the admin map.
 */
import L from 'leaflet';
import { STATUS_SYMBOLS } from './StatusBadge.jsx';

// International University of Sarajevo, Hrasnička cesta 15 (OpenStreetMap).
export const IUS_CENTER = [43.82155, 18.3091];

// OpenStreetMap tiles. The server sends a Referer header (see app.js),
// which the OSM tile usage policy requires.
export const TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
export const TILE_ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';

/**
 * Round marker showing the status symbol. Only a fixed symbol goes into this
 * HTML string - never user text - so it cannot carry an XSS payload.
 */
export function zoneIcon(zone) {
  const classes = ['zone-marker', `zone-marker--${STATUS_SYMBOLS[zone.status] ? zone.status : 'unknown'}`];
  if (zone.isAccessible) classes.push('zone-marker--accessible');
  if (zone.leavingCount > 0) classes.push('zone-marker--leaving');
  return L.divIcon({
    className: classes.join(' '),
    html: `<span aria-hidden="true">${STATUS_SYMBOLS[zone.status] ?? '?'}</span>`,
    iconSize: [36, 36],
    iconAnchor: [18, 18],
  });
}

/**
 * Pin for the admin "pick a position" marker. Drawn with CSS instead of
 * Leaflet's default PNG icon, which bundlers do not resolve reliably.
 */
export const PICK_ICON = L.divIcon({ className: 'pick-marker', iconSize: [22, 22], iconAnchor: [11, 22] });
