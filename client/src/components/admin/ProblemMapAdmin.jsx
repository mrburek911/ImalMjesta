/**
 * ProblemMapAdmin.jsx - 2.2 admin section "Problem map": where problems are
 * reported, e.g. where accessible spots are often blocked. Each zone with problems
 * gets a circle - the bigger, the more reports; red when some are not
 * resolved yet. The same numbers are in a table below the map (for screen
 * readers and colour-blind users).
 *
 * Uses: client/src/components/mapConfig.js, client/src/hooks/useFormat.js,
 *    client/src/i18n/I18nContext.jsx, client/src/services/api.js
 * Used by: client/src/pages/AdminPage.jsx
 */
import { useEffect, useState } from 'react'; // tools of React for components. useEffect = does something after drawing, useState = keeps a value between two drawings. import { a } from file = take the part with the name a out of that file
import { Link } from 'react-router-dom'; // links that do not load the page again. Link = a link that does not reload the page
import { MapContainer, TileLayer, CircleMarker, Tooltip, useMap } from 'react-leaflet'; // map parts. MapContainer = the map, TileLayer = the pictures of the map, CircleMarker = a circle on the map, Tooltip = a small text at the mouse, useMap = the map object of Leaflet
import L from 'leaflet'; // Leaflet itself (for bounds). without { } = the main thing ("export default") of that file
import { admin } from '../../services/api.js'; // the admin API
import { useI18n } from '../../i18n/I18nContext.jsx'; // the texts in Bosnian and English
import useFormat from '../../hooks/useFormat.js'; // functions that write times, prices, distances and errors as text (client/src/hooks/useFormat.js)
import { ILIDZA_CENTER, ILIDZA_ZOOM, TILE_URL, TILE_ATTRIBUTION } from '../mapConfig.js'; // the centre, the pictures and the icons of the maps

export const PROBLEM_GROUPS = ['accessible', 'pricing', 'all']; // the server knows the same three words (server/controllers/dashboardController.js). export = other files may import it. const = a name whose value is set once
export const PROBLEM_DAYS = [30, 90, 365]; // days; the server accepts only these three numbers

/**
 * Circle radius for a number of problems: grows with the square root, so
 * the AREA grows with the count. Between 8 and 30 pixels.
 * @param {number} total number of problems
 * @returns {number} radius in pixels
 */
function circleRadius(total) { // only used in this file
  return Math.min(30, 8 + 4 * Math.sqrt(Math.max(0, total))); // Math.sqrt = square root; Math.max keeps it from becoming negative, Math.min stops at 30 pixels. 1 -> 12, 9 -> 20, 100 -> 30. return = the result of the function
} // end of circleRadius: } ends the function circleRadius

/**
 * Zoom so that every circle is visible whenever the data changes.
 * @param {{zones: object[]}} props the zones with problems
 */
function FitToData({ zones }) { // draws nothing, it only moves the map. ({ a, b }) = the function gets one object and takes these parts out of it
  const map = useMap(); // the Leaflet map
  useEffect(() => { // an effect, because it works with the real map. useEffect runs this function after drawing; the list at its end says when to run it again. (x) => y = a short function: it gets x and gives back y
    if (zones.length === 0) return; // without zones there is no rectangle. === = is exactly the same. if (condition) = do it only when the condition is true
    map.fitBounds(L.latLngBounds(zones.map((z) => [z.lat, z.lng])), { padding: [40, 40], maxZoom: 17 }); // the smallest rectangle around all zones, with 40 pixels of space, but not closer than zoom 17. .map() makes a new list by doing something with every element
  }, [zones, map]); // only when other zones arrive
  return null; // null draws nothing
} // end of FitToData: } ends the function FitToData

export default function ProblemMapAdmin() { // AdminPage.jsx draws it. export default = the main thing of this file; it is imported without { }. Used by AdminPage.jsx
  const { t } = useI18n(); // t('name') gives a text in the chosen language (client/src/i18n/I18nContext.jsx). const { a, b } = x takes the parts a and b out of the object x
  const { formatNumber, errorMessage } = useFormat(); // functions that write times, prices, distances and errors as text (client/src/hooks/useFormat.js)
  const [group, setGroup] = useState('accessible'); // the main reason for this map: accessible spots that are blocked. useState keeps a value between two drawings: [the value, the function that changes it]; changing it draws the component again
  const [days, setDays] = useState(90); // the chosen time window. [a, b] = takes the first and the second element out of a list
  const [data, setData] = useState(null); // the API answer
  const [error, setError] = useState(null); // a load error

  useEffect(() => { // an effect, because loading data is not part of drawing
    let cancelled = false; // every run of the effect has its own "cancelled". let = a name whose value may change later
    admin // the object "admin" of client/src/services/api.js
      .problemMap(group, days) // GET /api/admin/problem-map?group=...&days=...
      .then((result) => { // .then runs when the answer has arrived. .then() runs when the answer is there
        if (cancelled) return; // the admin has chosen something else in the meantime
        setData(result); // React draws the circles and the table
        setError(null); // an old error disappears
      }) // end of then: } ends the function, ) ends then(
      .catch((err) => { // .catch runs if the request has failed
        if (!cancelled) setError(err); // only if this request still matters. ! = not
      }); // end of catch: } ends the function, ) ends catch(, the semicolon ends the command
    return () => { // React calls this function before the next run and when the component disappears
      cancelled = true; // the answer of the old request is ignored
    }; // end of cleanup: } ends the function, the semicolon ends the command
  }, [group, days]); // a new choice leads to a new request

  const zones = data?.zones ?? []; // ?. and ?? = an empty list before the first answer
  const summary = (z) => t('problemMap.summary', { zone: z.zoneName, total: z.total, open: z.unresolved }); // one sentence with three gaps. t('name') takes the text from en.js or bs.js

  return ( // everything inside the brackets appears on the screen
    <section className="card" aria-labelledby="problem-map-title">{/* a box with a border and a shadow. <section> = a part of the page with its own heading. className = the name(s) under which the CSS files describe the look: .card is in base.css */}
      <h2 id="problem-map-title">{t('problemMap.title')}</h2>{/* "Problem map". <h2> = a heading one level below <h1>. id = a name that exists only once on the page */}
      <p className="muted">{t('problemMap.intro')}</p>{/* a sentence that explains this part. <p> = a paragraph. { } inside the tags = here JavaScript begins, and its result is shown */}
      <div className="button-row problem-map__filters">{/* the two filters. <div> = a plain box that groups other elements */}
        <div className="field filters__inline">{/* group */}
          <label htmlFor="problem-map-group">{t('problemMap.group')}</label>{/* "Problems". <label> = the text of a field; htmlFor names the id of that field */}
          <select id="problem-map-group" value={group} onChange={(e) => setGroup(e.target.value)}>{/* the choice. <select> = a list from which one entry is chosen. value = what is shown or chosen now */}
            {PROBLEM_GROUPS.map((g) => ( // one option per group
              <option key={g} value={g}>{t(`problemMap.group_${g}`)}</option> // e.g. "Accessible spots". <option> = one entry; value is what the program gets. key = a different value for each element of a list, so React can tell them apart
            ))}{/* end of the options: ) ends the result of the short function, ) ends PROBLEM_GROUPS.map(, } ends the JavaScript part */}
          </select>{/* end of the select: </...> closes the tag with the same name */}
        </div>{/* end of the field */}
        <div className="field filters__inline">{/* time window */}
          <label htmlFor="problem-map-days">{t('problemMap.period')}</label>{/* "Period" */}
          <select id="problem-map-days" value={days} onChange={(e) => setDays(Number(e.target.value))}>{/* the choice. Number() makes a number out of text. onChange = the function that runs when the value changes */}
            {PROBLEM_DAYS.map((d) => ( // one option per window
              <option key={d} value={d}>{t('problemMap.lastDays', { n: d })}</option> // "Last 90 days"
            ))}{/* end of the options: ) ends the result of the short function, ) ends PROBLEM_DAYS.map(, } ends the JavaScript part */}
          </select>{/* end of the select */}
        </div>{/* end of the field */}
      </div>{/* end of the filters */}
      {error && <p className="form-error" role="alert">{errorMessage(error)}</p>}{/* load error. condition && something = draw it only if the condition is true. role = tells screen readers what this is */}
      <div role="region" aria-label={t('problemMap.mapLabel')}>{/* named map region. aria-label = the name that screen readers say */}
        <MapContainer center={ILIDZA_CENTER} zoom={ILIDZA_ZOOM} className="map map--small">{/* the map (2.4: all of Ilidža). MapContainer (react-leaflet) = the map itself. center = [latitude, longitude] of the middle */}
          <TileLayer url={TILE_URL} attribution={TILE_ATTRIBUTION} maxZoom={19} />{/* the pictures of the map come from OpenStreetMap; {z}/{x}/{y} is filled in by Leaflet. TileLayer = the pictures of the map */}
          <FitToData zones={zones} />{/* zoom to the circles. <FitToData> is written further up in this file */}
          {zones.map((z) => ( // one circle per zone
            <CircleMarker // the circle. CircleMarker = a circle whose size is given in pixels
              key={z.zoneId} // React key
              center={[z.lat, z.lng]} // where
              radius={circleRadius(z.total)} // bigger = more problems
              className={`problem-circle${z.unresolved > 0 ? ' problem-circle--open' : ''}`} // a second class is added if something is not solved yet (components.css colours it red). a ? b : c = if a is true take b, otherwise c. `text ${value}` = a text with values put into it
            >{/* end of the opening tag: > ends the first tag of <CircleMarker>; what follows stands inside it */}
              <Tooltip>{summary(z)}</Tooltip>{/* the numbers on hover. Tooltip = a small text next to the mouse */}
            </CircleMarker> // end of the circle
          ))}{/* end of the circles: ) ends the result of the short function, ) ends zones.map(, } ends the JavaScript part */}
        </MapContainer>{/* end of the map */}
      </div>{/* end of the region */}
      <p className="hint">{t('problemMap.legend')}</p>{/* "Bigger circle = more reports. Red = ..." */}
      <div className="table-wrap">{/* on a narrow screen only the table moves sideways, not the whole page */}
        <table>{/* the same numbers as a table. <table> = rows and columns */}
          <caption>{t('problemMap.caption', { group: t(`problemMap.group_${group}`), n: days })}</caption>{/* "Accessible spots, last 90 days". <caption> = the title of the table */}
          <thead>{/* the titles of the columns. <thead> = the rows with the titles */}
            <tr>{/* the row with the titles. <tr> = one row */}
              <th scope="col">{t('admin.zone')}</th>{/* "Zone". <th> = a title cell; scope says if it belongs to the column or the row */}
              <th scope="col" className="num">{t('problemMap.total')}</th>{/* "Reports" */}
              <th scope="col" className="num">{t('problemMap.unresolved')}</th>{/* "Not resolved" */}
            </tr>{/* end of the header row */}
          </thead>{/* end of the header */}
          <tbody>{/* the rows with the data. <tbody> = the rows with the data */}
            {data && zones.length === 0 && ( // no problems in this window. && = and. === = is exactly the same
              <tr>{/* one row for the whole table */}
                <td colSpan={3} className="muted">{t('problemMap.none')}</td>{/* "No reports in this period.". <td> = a normal cell. colSpan = the cell is as wide as that many columns */}
              </tr> // end of the row
            )}{/* end of the empty check: ) ends the group, } ends the JavaScript part */}
            {zones.map((z) => ( // one row per zone. .map() makes a new list by doing something with every element. (x) => y = a short function: it gets x and gives back y
              <tr key={z.zoneId}>{/* the row */}
                <th scope="row">{/* the zone is the row header */}
                  <Link to={`/zones/${z.zoneId}`}>{z.zoneName}</Link>{/* link to the zone. Link (react-router-dom) = a link that changes the page without loading it again; "to" is the address */}
                </th>{/* end of the header cell */}
                <td className="num">{formatNumber(z.total)}</td>{/* all reports */}
                <td className="num">{formatNumber(z.unresolved)}</td>{/* not resolved */}
              </tr> // end of the row
            ))}{/* end of the rows: ) ends the result of the short function, ) ends zones.map(, } ends the JavaScript part */}
          </tbody>{/* end of the body */}
        </table>{/* end of the table */}
      </div>{/* end of the wrapper */}
    </section> // end of the card
  ); // end of return: ) ends what return gives back, the semicolon ends the command
} // end of ProblemMapAdmin: } ends the function ProblemMapAdmin
