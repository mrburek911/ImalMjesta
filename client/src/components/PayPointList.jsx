/**
 * PayPointList.jsx - 2.2 "Where to pay": the places to pay of one zone
 * (ticket machines, kiosks ...) entered by the admin, each with its
 * distance from the zone and a walking-directions link.
 */
import { useI18n } from '../i18n/I18nContext.jsx'; // translations
import useFormat from '../hooks/useFormat.js'; // distance formatting
import { distanceMeters } from '../utils/geo.js'; // straight-line distance

/**
 * Google Maps walking directions to a point (official "Maps URLs" format).
 * Only the point's coordinates are sent - nothing about the user.
 * @param {{lat: number, lng: number}} point the destination
 * @returns {string} the address
 */
export function walkingDirectionsUrl(point) { // exported for tests
  const params = new URLSearchParams({ api: '1', destination: `${point.lat},${point.lng}`, travelmode: 'walking' }); // the parameters
  return `https://www.google.com/maps/dir/?${params}`; // the full address
} // end of walkingDirectionsUrl

/**
 * @param {{zone: object, points: object[], headingLevel?: string}} props the zone, its places to pay, heading level
 */
export default function PayPointList({ zone, points, headingLevel = 'h3' }) { // used by ZoneDetails
  const { t } = useI18n(); // translate function
  const { formatDistance } = useFormat(); // "120 m"
  if (!points || points.length === 0) return null; // nothing entered: show nothing
  const Heading = headingLevel; // a component name must start with a capital letter

  return ( // what this component draws
    <div className="pay-points">{/* the block */}
      <Heading className="pay-points__title">{/* small heading */}
        <span className="pay-marker pay-marker--inline" aria-hidden="true">KM</span>{' '}{/* the same square as on the map */}
        {t('pay.whereTitle')}{/* "Where to pay" */}
      </Heading>{/* end of the heading */}
      <ul className="plain-list">{/* one item per place */}
        {points.map((p, index) => ( // each place
          <li key={p.id}>{/* the place */}
            <span>{p.note || t('pay.pointDefault', { n: index + 1 })}</span>{/* the admin's note (React escapes it) or "Ticket machine 1" */}
            <span className="muted"> · {t('pay.fromZone', { distance: formatDistance(distanceMeters(zone, p)) })}</span>{/* "· 80 m from the zone" */}
            {' · '}{/* separator */}
            <a href={walkingDirectionsUrl(p)} target="_blank" rel="noopener noreferrer">{/* new tab; the new page cannot control ours */}
              {t('pay.walkThere')}{/* "Walking directions" */}
              <span className="visually-hidden"> {t('navigate.newTab')}</span>{/* "(opens in a new tab)" */}
            </a>{/* end of the link */}
          </li> // end of the place
        ))}{/* end of the places */}
      </ul>{/* end of the list */}
    </div> // end of the block
  ); // end of return
} // end of PayPointList
