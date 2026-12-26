/**
 * NavigateLinks.jsx - 2.1 "Directions" links that open Google Maps or Apple
 * Maps with driving directions to the zone. Only the zone's coordinates are
 * sent to those services - nothing about the user.
 *
 * Uses: client/src/i18n/I18nContext.jsx
 * Used by: client/src/components/ZoneDetails.jsx
 */
import { useI18n } from '../i18n/I18nContext.jsx'; // the texts in Bosnian and English. import { a } from file = take the part with the name a out of that file

/**
 * Google Maps directions address (official "Maps URLs" format).
 * @param {{lat: number, lng: number}} zone the destination
 * @returns {string} the address
 * Used by: only this file
 */
export function googleMapsUrl(zone) { // only builds the address; nothing is sent before the user clicks. export = other files may import it
  const params = new URLSearchParams({ api: '1', destination: `${zone.lat},${zone.lng}`, travelmode: 'driving' }); // URLSearchParams writes the values in the form that addresses need ("," becomes "%2C"). new = make a new object of this kind. `text ${value}` = a text with values put into it
  return `https://www.google.com/maps/dir/?${params}`; // ${params} turns the object into "api=1&destination=...". return = the result of the function
} // end of googleMapsUrl: } ends the function googleMapsUrl

/**
 * Apple Maps directions address.
 * @param {{lat: number, lng: number}} zone the destination
 * @returns {string} the address
 * Used by: only this file
 */
export function appleMapsUrl(zone) { // only builds the address; nothing is sent before the user clicks
  const params = new URLSearchParams({ daddr: `${zone.lat},${zone.lng}`, dirflg: 'd' }); // daddr = destination address, dirflg "d" = by car: names chosen by Apple. const = a name whose value is set once
  return `https://maps.apple.com/?${params}`; // ${params} turns the object into "daddr=...&dirflg=d"
} // end of appleMapsUrl: } ends the function appleMapsUrl

/**
 * @param {{zone: {lat: number, lng: number}}} props the zone
 * Used by: client/src/components/ZoneDetails.jsx
 */
export default function NavigateLinks({ zone }) { // used by ZoneDetails.jsx. export default = the main thing of this file; it is imported without { }. ({ a, b }) = the function gets one object and takes these parts out of it
  const { t } = useI18n(); // t('name') gives a text in the chosen language (client/src/i18n/I18nContext.jsx). const { a, b } = x takes the parts a and b out of the object x
  return ( // everything inside the brackets appears on the screen
    <p className="navigate-links">{/* one line. <p> = a paragraph. className = the name(s) under which the CSS files describe the look: .navigate-links is in components.css */}
      <span className="navigate-links__label">{t('navigate.title')}:</span>{/* "Directions:". t('name') takes the text from en.js or bs.js. <span> = a small piece inside a line */}
      <a href={googleMapsUrl(zone)} target="_blank" rel="noopener noreferrer">{/* new tab; the new page cannot control ours. <a> = a link; href is the address. target="_blank" = opens in a new tab */}
        {t('navigate.google')}{/* "Google Maps". { } inside the tags = here JavaScript begins, and its result is shown */}
        <span className="visually-hidden"> {t('navigate.newTab')}</span>{/* "(opens in a new tab)" for screen readers */}
      </a>{/* end of the link: </...> closes the tag with the same name */}
      <a href={appleMapsUrl(zone)} target="_blank" rel="noopener noreferrer">{/* new tab. rel="noopener noreferrer" = the new page gets no access to ours */}
        {t('navigate.apple')}{/* "Apple Maps" */}
        <span className="visually-hidden"> {t('navigate.newTab')}</span>{/* hint */}
      </a>{/* end of the link */}
    </p> // end of the line
  ); // end of return: ) ends what return gives back, the semicolon ends the command
} // end of NavigateLinks: } ends the function NavigateLinks
