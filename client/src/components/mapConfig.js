/**
 * mapConfig.js - shared map settings for the map page and the admin map.
 *
 * Uses: client/src/components/StatusBadge.jsx, client/src/utils/walking.js
 * Used by: client/src/components/ZoneLayer.jsx, client/src/components/admin/PayPointsAdmin.jsx,
 *    client/src/components/admin/ProblemMapAdmin.jsx, client/src/pages/AdminPage.jsx,
 *    client/src/pages/MapPage.jsx
 */
import L from 'leaflet'; // the Leaflet map library. without { } = the main thing ("export default") of that file
import { STATUS_SYMBOLS } from './StatusBadge.jsx'; // status symbols. import { a } from file = take the part with the name a out of that file
import { IUS_ENTRANCE } from '../utils/walking.js'; // 2.2: the university entrance (one place for the coordinates)

// International University of Sarajevo, Hrasnička cesta 15 (OpenStreetMap).
export const IUS_CENTER = [IUS_ENTRANCE.lat, IUS_ENTRANCE.lng]; // the two numbers as a list, because Leaflet wants them in this form. export = other files may import it. const = a name whose value is set once. Used by PayPointsAdmin.jsx, MapPage.jsx

// 2.4: where maps start: the whole of Ilidža (the middle of all seeded zones).
export const ILIDZA_CENTER = [43.8276, 18.3026]; // the middle between all 36 zones. Used by ProblemMapAdmin.jsx, AdminPage.jsx, MapPage.jsx
export const ILIDZA_ZOOM = 13; // 0 = the whole world, 19 = single houses. Used by ProblemMapAdmin.jsx, AdminPage.jsx, MapPage.jsx

// OpenStreetMap tiles. The browser sends a Referer header (server/app.js allows it),
// which the OSM tile usage policy requires.
export const TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'; // Leaflet replaces {z} with the zoom and {x}, {y} with the place of the square picture. Used by PayPointsAdmin.jsx, ProblemMapAdmin.jsx, AdminPage.jsx, MapPage.jsx
export const TILE_ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'; // the licence of OpenStreetMap asks for this link; it stands in the corner of the map. Used by PayPointsAdmin.jsx, ProblemMapAdmin.jsx, AdminPage.jsx, MapPage.jsx

/**
 * Parking sign: a P with a status dot. Only fixed words go into this
 * HTML string - never user text - so it cannot carry an XSS payload.
 * @param {object} zone the zone
 * @param {boolean} [isFavorite] 2.1: draw a small star on favourites
 * @param {boolean} [isOld] 2.4: no connection, so the status may be out of date
 * @returns {L.DivIcon} the marker icon
 * Used by: client/src/components/ZoneLayer.jsx
 */
export function zoneIcon(zone, isFavorite = false, isOld = false) { // used by ZoneLayer.jsx, which draws all markers
  const classes = ['zone-marker', `zone-marker--${STATUS_SYMBOLS[zone.status] ? zone.status : 'unknown'}`]; // a list with two CSS classes; a status that we do not know becomes "unknown". a ? b : c = if a is true take b, otherwise c. `text ${value}` = a text with values put into it
  if (zone.isAccessible) classes.push('zone-marker--accessible'); // push adds one more class: a blue ring in components.css. .push() adds something at the end of the list. if (condition) = do it only when the condition is true
  if (zone.leavingCount > 0) classes.push('zone-marker--leaving'); // a dashed ring that pulses (components.css)
  if (isFavorite) classes.push('zone-marker--favorite'); // a small star in the corner (components.css)
  if (isOld) classes.push('zone-marker--old'); // paler colours and a dashed edge (components.css)
  return L.divIcon({ // a "divIcon" of Leaflet is a <div>, so CSS can style it; a picture could not change its colours. return = the result of the function
    className: classes.join(' '), // join(' ') makes one text of the list, with spaces in between. .join() makes one text of a list
    html: `<span aria-hidden=\"true\">P</span><span class=\"zone-marker__dot zone-marker__dot--${STATUS_SYMBOLS[zone.status] ? zone.status : 'unknown'}\" aria-hidden=\"true\"></span>`, // Final: the letter P, and a dot whose colour shows the status; only fixed words go into this HTML
    iconSize: [36, 36], // big enough for a finger together with its ring
    iconAnchor: [18, 18], // half of the size: the middle of the circle lies on the place
  }); // end of divIcon: } ends the object, ) ends L.divIcon(, the semicolon ends the command
} // end of zoneIcon: } ends the function zoneIcon

/**
 * 2.4: dark circle with a number for zones that would cover each other. Only
 * a number goes into the HTML.
 * @param {number} count how many zones it stands for
 * @returns {L.DivIcon} the marker icon
 * Used by: client/src/components/ZoneLayer.jsx
 */
export function clusterIcon(count) { // used by ZoneLayer.jsx
  return L.divIcon({ // an HTML icon
    className: 'cluster-marker', // the look is in components.css
    html: `<span aria-hidden="true">${Number(count)}</span>`, // Number() makes sure that really only a number gets into the HTML
    iconSize: [44, 44], // 44 pixels are the recommended size for a finger
    iconAnchor: [22, 22], // half of the size: the middle lies on the place
  }); // end of divIcon: } ends the object, ) ends L.divIcon(, the semicolon ends the command
} // end of clusterIcon: } ends the function clusterIcon

/**
 * Pin for the admin "pick a position" marker. Drawn with CSS instead of
 * Leaflet's default PNG icon, which bundlers do not resolve reliably.
 * Used by: client/src/components/admin/PayPointsAdmin.jsx, client/src/pages/AdminPage.jsx
 */
export const PICK_ICON = L.divIcon({ className: 'pick-marker', iconSize: [22, 22], iconAnchor: [11, 22] }); // used by AdminPage.jsx and PayPointsAdmin.jsx; [11, 22] = the middle of the lower edge, where the tip of the pin is

/**
 * 2.2: square "KM" marker for a place to pay (ticket machine, kiosk ...).
 * Only fixed text goes into the HTML - never the admin's note.
 * Used by: client/src/components/ZoneLayer.jsx, client/src/components/admin/PayPointsAdmin.jsx
 */
export const PAY_POINT_ICON = L.divIcon({ // used by ZoneLayer.jsx and PayPointsAdmin.jsx; always the same, so it is made only once
  className: 'pay-marker', // the look is in components.css
  html: '<span aria-hidden="true">KM</span>', // KM = the Bosnian currency, convertible mark
  iconSize: [28, 22], // wider than high, so it looks different from a zone
  iconAnchor: [14, 11], // half of the size: the middle lies on the place
}); // end of divIcon: } ends the object, ) ends L.divIcon(, the semicolon ends the command
