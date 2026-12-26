/**
 * NavigateLinks.jsx - 2.1 "Directions" links that open Google Maps or Apple
 * Maps with driving directions to the zone. Only the zone's coordinates are
 * sent to those services - nothing about the user.
 */
import { useI18n } from '../i18n/I18nContext.jsx'; // translations

/**
 * Google Maps directions address (official "Maps URLs" format).
 * @param {{lat: number, lng: number}} zone the destination
 * @returns {string} the address
 */
export function googleMapsUrl(zone) { // exported for tests
  const params = new URLSearchParams({ api: '1', destination: `${zone.lat},${zone.lng}`, travelmode: 'driving' }); // the parameters
  return `https://www.google.com/maps/dir/?${params}`; // the full address
} // end of googleMapsUrl

/**
 * Apple Maps directions address.
 * @param {{lat: number, lng: number}} zone the destination
 * @returns {string} the address
 */
export function appleMapsUrl(zone) { // exported for tests
  const params = new URLSearchParams({ daddr: `${zone.lat},${zone.lng}`, dirflg: 'd' }); // destination + "by car"
  return `https://maps.apple.com/?${params}`; // the full address
} // end of appleMapsUrl

/**
 * @param {{zone: {lat: number, lng: number}}} props the zone
 */
export default function NavigateLinks({ zone }) { // used in the zone details
  const { t } = useI18n(); // translate function
  return ( // what this component draws
    <p className="navigate-links">{/* one line */}
      <span className="navigate-links__label">{t('navigate.title')}:</span>{/* "Directions:" */}
      <a href={googleMapsUrl(zone)} target="_blank" rel="noopener noreferrer">{/* new tab; the new page cannot control ours */}
        {t('navigate.google')}{/* "Google Maps" */}
        <span className="visually-hidden"> {t('navigate.newTab')}</span>{/* "(opens in a new tab)" for screen readers */}
      </a>{/* end of the link */}
      <a href={appleMapsUrl(zone)} target="_blank" rel="noopener noreferrer">{/* new tab */}
        {t('navigate.apple')}{/* "Apple Maps" */}
        <span className="visually-hidden"> {t('navigate.newTab')}</span>{/* hint */}
      </a>{/* end of the link */}
    </p> // end of the line
  ); // end of return
} // end of NavigateLinks
