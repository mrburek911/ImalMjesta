/**
 * PayPointList.jsx - 2.2 "Where to pay": the places to pay of one zone
 * (ticket machines, kiosks ...) entered by the admin, each with its
 * distance from the zone and a walking-directions link.
 *
 * Uses: client/src/hooks/useFormat.js, client/src/i18n/I18nContext.jsx, client/src/utils/geo.js
 * Used by: client/src/components/ZoneDetails.jsx
 */
import { useI18n } from '../i18n/I18nContext.jsx'; // the texts in Bosnian and English. import { a } from file = take the part with the name a out of that file
import useFormat from '../hooks/useFormat.js'; // distance formatting. without { } = the main thing ("export default") of that file
import { distanceMeters } from '../utils/geo.js'; // straight-line distance

/**
 * Google Maps walking directions to a point (official "Maps URLs" format).
 * Only the point's coordinates are sent - nothing about the user.
 * @param {{lat: number, lng: number}} point the destination
 * @returns {string} the address
 * Used by: only this file
 */
export function walkingDirectionsUrl(point) { // only builds the address; nothing is sent before the user clicks. export = other files may import it
  const params = new URLSearchParams({ api: '1', destination: `${point.lat},${point.lng}`, travelmode: 'walking' }); // URLSearchParams writes the values in the form that addresses need. new = make a new object of this kind. `text ${value}` = a text with values put into it
  return `https://www.google.com/maps/dir/?${params}`; // ${params} turns the object into text. return = the result of the function
} // end of walkingDirectionsUrl: } ends the function walkingDirectionsUrl

/**
 * @param {{zone: object, points: object[], headingLevel?: string}} props the zone, its places to pay, heading level
 * Used by: client/src/components/ZoneDetails.jsx
 */
export default function PayPointList({ zone, points, headingLevel = 'h3' }) { // used by ZoneDetails.jsx. export default = the main thing of this file; it is imported without { }. ({ a, b }) = the function gets one object and takes these parts out of it
  const { t } = useI18n(); // t('name') gives a text in the chosen language (client/src/i18n/I18nContext.jsx). const { a, b } = x takes the parts a and b out of the object x. const = a name whose value is set once
  const { formatDistance } = useFormat(); // "120 m"
  if (!points || points.length === 0) return null; // !points covers null and undefined; an empty list is checked separately. || = or. ! = not
  const Heading = headingLevel; // the variable contains 'h2' or 'h3'; <Heading> then becomes that element

  return ( // everything inside the brackets appears on the screen
    <div className="pay-points">{/* the block. <div> = a plain box that groups other elements. className = the name(s) under which the CSS files describe the look: .pay-points is in components.css */}
      <Heading className="pay-points__title">{/* small heading */}
        <span className="pay-marker pay-marker--inline" aria-hidden="true">KM</span>{' '}{/* the same square as on the map. <span> = a small piece inside a line. aria-hidden = screen readers skip it */}
        {t('pay.whereTitle')}{/* "Where to pay". t('name') takes the text from en.js or bs.js. { } inside the tags = here JavaScript begins, and its result is shown */}
      </Heading>{/* end of the heading: </...> closes the tag with the same name */}
      <ul className="plain-list">{/* one item per place. <ul> = a list without numbers */}
        {points.map((p, index) => ( // each place. .map() makes a new list by doing something with every element. (x) => y = a short function: it gets x and gives back y
          <li key={p.id}>{/* the place. <li> = one line of a list. key = a different value for each element of a list, so React can tell them apart */}
            <span>{p.note || t('pay.pointDefault', { n: index + 1 })}</span>{/* p.note || ... = the note, or a name with a number if the note is empty; index begins with 0, so + 1 */}
            <span className="muted"> · {t('pay.fromZone', { distance: formatDistance(distanceMeters(zone, p)) })}</span>{/* distanceMeters (client/src/utils/geo.js) calculates the straight line, formatDistance makes "80 m" of it */}
            {' · '}{/* separator */}
            <a href={walkingDirectionsUrl(p)} target="_blank" rel="noopener noreferrer">{/* target="_blank" = a new tab; noopener = the new page gets no access to ours. <a> = a link; href is the address. rel="noopener noreferrer" = the new page gets no access to ours */}
              {t('pay.walkThere')}{/* "Walking directions" */}
              <span className="visually-hidden"> {t('navigate.newTab')}</span>{/* "(opens in a new tab)" */}
            </a>{/* end of the link */}
          </li> // end of the place
        ))}{/* end of the places: ) ends the result of the short function, ) ends points.map(, } ends the JavaScript part */}
      </ul>{/* end of the list */}
    </div> // end of the block
  ); // end of return: ) ends what return gives back, the semicolon ends the command
} // end of PayPointList: } ends the function PayPointList
