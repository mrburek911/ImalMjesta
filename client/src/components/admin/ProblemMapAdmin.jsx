/**
 * ProblemMapAdmin.jsx - 2.2 admin section "Problem map": where problems are
 * reported, e.g. where accessible spots are often blocked. Each zone with problems
 * gets a circle - the bigger, the more reports; red when some are not
 * resolved yet. The same numbers are in a table below the map (for screen
 * readers and colour-blind users).
 */
import { useEffect, useState } from 'react'; // React hooks
import { Link } from 'react-router-dom'; // links inside the app
import { MapContainer, TileLayer, CircleMarker, Tooltip, useMap } from 'react-leaflet'; // map parts
import L from 'leaflet'; // Leaflet itself (for bounds)
import { admin } from '../../services/api.js'; // the admin API
import { useI18n } from '../../i18n/I18nContext.jsx'; // translations
import useFormat from '../../hooks/useFormat.js'; // formatting
import { ILIDZA_CENTER, ILIDZA_ZOOM, TILE_URL, TILE_ATTRIBUTION } from '../mapConfig.js'; // map settings

export const PROBLEM_GROUPS = ['accessible', 'pricing', 'all']; // the category groups (same as the server)
export const PROBLEM_DAYS = [30, 90, 365]; // the time windows (same as the server)

/**
 * Circle radius for a number of problems: grows with the square root, so
 * the AREA grows with the count. Between 8 and 30 pixels.
 * @param {number} total number of problems
 * @returns {number} radius in pixels
 */
function circleRadius(total) { // used below
  return Math.min(30, 8 + 4 * Math.sqrt(Math.max(0, total))); // e.g. 1 -> 12, 9 -> 20, 100 -> 30
} // end of circleRadius

/**
 * Zoom so that every circle is visible whenever the data changes.
 * @param {{zones: object[]}} props the zones with problems
 */
function FitToData({ zones }) { // renders nothing
  const map = useMap(); // the Leaflet map
  useEffect(() => { // when the data changes
    if (zones.length === 0) return; // nothing to fit
    map.fitBounds(L.latLngBounds(zones.map((z) => [z.lat, z.lng])), { padding: [40, 40], maxZoom: 17 }); // zoom to all circles
  }, [zones, map]); // when these change
  return null; // nothing to draw
} // end of FitToData

export default function ProblemMapAdmin() { // used by AdminPage
  const { t } = useI18n(); // translate function
  const { formatNumber, errorMessage } = useFormat(); // formatting
  const [group, setGroup] = useState('accessible'); // the chosen group (accessible spots first: the main reason for this map)
  const [days, setDays] = useState(90); // the chosen time window
  const [data, setData] = useState(null); // the API answer
  const [error, setError] = useState(null); // a load error

  useEffect(() => { // load when a filter changes
    let cancelled = false; // ignore late answers
    admin // the API
      .problemMap(group, days) // ask the server
      .then((result) => { // success
        if (cancelled) return; // no longer relevant
        setData(result); // show it
        setError(null); // clear an old error
      }) // end of then
      .catch((err) => { // failure
        if (!cancelled) setError(err); // show the error
      }); // end of catch
    return () => { // cleanup
      cancelled = true; // ignore the answer of this request
    }; // end of cleanup
  }, [group, days]); // when these change

  const zones = data?.zones ?? []; // zones with problems
  const summary = (z) => t('problemMap.summary', { zone: z.zoneName, total: z.total, open: z.unresolved }); // "IUS Parking A: 5 reports, 2 not resolved"

  return ( // what this component draws
    <section className="card" aria-labelledby="problem-map-title">{/* a card */}
      <h2 id="problem-map-title">{t('problemMap.title')}</h2>{/* "Problem map" */}
      <p className="muted">{t('problemMap.intro')}</p>{/* explanation */}
      <div className="button-row problem-map__filters">{/* the two filters */}
        <div className="field filters__inline">{/* group */}
          <label htmlFor="problem-map-group">{t('problemMap.group')}</label>{/* "Problems" */}
          <select id="problem-map-group" value={group} onChange={(e) => setGroup(e.target.value)}>{/* the choice */}
            {PROBLEM_GROUPS.map((g) => ( // one option per group
              <option key={g} value={g}>{t(`problemMap.group_${g}`)}</option> // e.g. "Accessible spots"
            ))}{/* end of the options */}
          </select>{/* end of the select */}
        </div>{/* end of the field */}
        <div className="field filters__inline">{/* time window */}
          <label htmlFor="problem-map-days">{t('problemMap.period')}</label>{/* "Period" */}
          <select id="problem-map-days" value={days} onChange={(e) => setDays(Number(e.target.value))}>{/* the choice */}
            {PROBLEM_DAYS.map((d) => ( // one option per window
              <option key={d} value={d}>{t('problemMap.lastDays', { n: d })}</option> // "Last 90 days"
            ))}{/* end of the options */}
          </select>{/* end of the select */}
        </div>{/* end of the field */}
      </div>{/* end of the filters */}
      {error && <p className="form-error" role="alert">{errorMessage(error)}</p>}{/* load error */}
      <div role="region" aria-label={t('problemMap.mapLabel')}>{/* named map region */}
        <MapContainer center={ILIDZA_CENTER} zoom={ILIDZA_ZOOM} className="map map--small">{/* the map (2.4: all of Ilidža) */}
          <TileLayer url={TILE_URL} attribution={TILE_ATTRIBUTION} maxZoom={19} />{/* OpenStreetMap images */}
          <FitToData zones={zones} />{/* zoom to the circles */}
          {zones.map((z) => ( // one circle per zone
            <CircleMarker // the circle
              key={z.zoneId} // React key
              center={[z.lat, z.lng]} // where
              radius={circleRadius(z.total)} // bigger = more problems
              className={`problem-circle${z.unresolved > 0 ? ' problem-circle--open' : ''}`} // red when not all resolved
            >{/* end of the opening tag */}
              <Tooltip>{summary(z)}</Tooltip>{/* the numbers on hover */}
            </CircleMarker> // end of the circle
          ))}{/* end of the circles */}
        </MapContainer>{/* end of the map */}
      </div>{/* end of the region */}
      <p className="hint">{t('problemMap.legend')}</p>{/* "Bigger circle = more reports. Red = ..." */}
      <div className="table-wrap">{/* scrolls sideways on narrow screens */}
        <table>{/* the same numbers as a table */}
          <caption>{t('problemMap.caption', { group: t(`problemMap.group_${group}`), n: days })}</caption>{/* "Accessible spots, last 90 days" */}
          <thead>{/* header */}
            <tr>{/* header row */}
              <th scope="col">{t('admin.zone')}</th>{/* "Zone" */}
              <th scope="col" className="num">{t('problemMap.total')}</th>{/* "Reports" */}
              <th scope="col" className="num">{t('problemMap.unresolved')}</th>{/* "Not resolved" */}
            </tr>{/* end of the header row */}
          </thead>{/* end of the header */}
          <tbody>{/* body */}
            {data && zones.length === 0 && ( // no problems in this window
              <tr>{/* one row */}
                <td colSpan={3} className="muted">{t('problemMap.none')}</td>{/* "No reports in this period." */}
              </tr> // end of the row
            )}{/* end of the empty check */}
            {zones.map((z) => ( // one row per zone
              <tr key={z.zoneId}>{/* the row */}
                <th scope="row">{/* the zone is the row header */}
                  <Link to={`/zones/${z.zoneId}`}>{z.zoneName}</Link>{/* link to the zone */}
                </th>{/* end of the header cell */}
                <td className="num">{formatNumber(z.total)}</td>{/* all reports */}
                <td className="num">{formatNumber(z.unresolved)}</td>{/* not resolved */}
              </tr> // end of the row
            ))}{/* end of the rows */}
          </tbody>{/* end of the body */}
        </table>{/* end of the table */}
      </div>{/* end of the wrapper */}
    </section> // end of the card
  ); // end of return
} // end of ProblemMapAdmin
