/**
 * PayPointsAdmin.jsx - 2.2 admin section "Places to pay": ticket machines,
 * kiosks ... of a zone. Click the map to pick the position, add an optional
 * note ("next to the entrance"), save. A place must be within 2 km of its
 * zone (the server checks). Empty by default: the admin enters them.
 *
 * Uses: client/src/components/FormErrors.jsx, client/src/components/mapConfig.js,
 *    client/src/context/ToastContext.jsx, client/src/hooks/useFormat.js,
 *    client/src/i18n/I18nContext.jsx, client/src/services/api.js, client/src/utils/geo.js
 * Used by: client/src/pages/AdminPage.jsx
 */
import { useCallback, useEffect, useState } from 'react'; // tools of React for components. useCallback = remembers a function, useEffect = does something after drawing, useState = keeps a value between two drawings. import { a } from file = take the part with the name a out of that file
import { MapContainer, TileLayer, CircleMarker, Marker, Tooltip, useMap, useMapEvents } from 'react-leaflet'; // map parts
import { zones as zonesApi } from '../../services/api.js'; // the zones API. "a as b" = use it here under the name b
import { useI18n } from '../../i18n/I18nContext.jsx'; // the texts in Bosnian and English
import { useToast } from '../../context/ToastContext.jsx'; // small messages at the bottom of the screen
import useFormat from '../../hooks/useFormat.js'; // functions that write times, prices, distances and errors as text (client/src/hooks/useFormat.js). without { } = the main thing ("export default") of that file
import { FieldError, FormErrorSummary, fieldProps } from '../FormErrors.jsx'; // messages for mistakes in a form that screen readers can read too
import { IUS_CENTER, TILE_URL, TILE_ATTRIBUTION, PICK_ICON, PAY_POINT_ICON } from '../mapConfig.js'; // the centre, the pictures and the icons of the maps
import { distanceMeters } from '../../utils/geo.js'; // straight-line distance

const FIELDS = ['lat', 'lng', 'note']; // the summary of errors looks at exactly these fields. const = a name whose value is set once
const EMPTY = { lat: '', lng: '', note: '' }; // text, because that is what an <input> works with

/**
 * Clicking the map fills in the coordinates (6 decimals ≈ 10 cm).
 * @param {{onPick: Function}} props called with (lat, lng) as text
 */
function PickOnClick({ onPick }) { // draws nothing, it only listens. ({ a, b }) = the function gets one object and takes these parts out of it
  useMapEvents({ click: (e) => onPick(e.latlng.lat.toFixed(6), e.latlng.lng.toFixed(6)) }); // e.latlng is the place of the click; toFixed(6) = six digits after the point, about 10 cm. (x) => y = a short function: it gets x and gives back y
  return null; // null draws nothing. return = the result of the function
} // end of PickOnClick: } ends the function PickOnClick

/**
 * Centre the map on the chosen zone.
 * @param {{zone: object|null}} props the zone
 */
function CenterOnZone({ zone }) { // draws nothing, it only moves the map
  const map = useMap(); // the Leaflet map
  const id = zone?.id; // undefined if there is no zone. ?. = stop without an error if the part before it is missing
  useEffect(() => { // an effect, because it works with the real map. useEffect runs this function after drawing; the list at its end says when to run it again
    if (zone) map.setView([zone.lat, zone.lng], 17); // 17 = close enough to see single buildings. if (condition) = do it only when the condition is true
  }, [id, map]); // on purpose not "zone": that object is new after every reload, and the map would jump back
  return null; // null draws nothing
} // end of CenterOnZone: } ends the function CenterOnZone

/**
 * @param {{zones: object[]}} props all zones (from the admin page)
 */
export default function PayPointsAdmin({ zones }) { // AdminPage.jsx draws it. export default = the main thing of this file; it is imported without { }
  const { t } = useI18n(); // t('name') gives a text in the chosen language (client/src/i18n/I18nContext.jsx). const { a, b } = x takes the parts a and b out of the object x
  const showToast = useToast(); // showToast(text, type) shows a small message at the bottom of the screen (client/src/context/ToastContext.jsx)
  const { formatDistance, errorMessage } = useFormat(); // functions that write times, prices, distances and errors as text (client/src/hooks/useFormat.js)
  const [zoneId, setZoneId] = useState(''); // text, because the value of a <select> is always text. useState keeps a value between two drawings: [the value, the function that changes it]; changing it draws the component again. [a, b] = takes the first and the second element out of a list
  const [points, setPoints] = useState([]); // the points of the chosen zone
  const [form, setForm] = useState(EMPTY); // what stands in the three fields
  const [error, setError] = useState(null); // null = no error
  const [saving, setSaving] = useState(false); // true switches the button off

  useEffect(() => { // the list of zones arrives a moment later, and a zone can be deleted
    if (zones.length === 0) { // nothing to choose from. === = is exactly the same
      if (zoneId !== '') setZoneId(''); // '' = no choice. !== = is not the same
      return; // leaves the effect
    } // end of the empty case: } ends the "if" part
    if (!zones.some((z) => String(z.id) === zoneId)) setZoneId(String(zones[0].id)); // is the chosen zone still in the list? If not, take the first one. String() makes text out of a value. .some() = does at least one element fit?
  }, [zones, zoneId]); // runs when one of these changes

  const zone = zones.find((z) => String(z.id) === zoneId) ?? null; // the whole object of the chosen zone, for its name and place. ?? = take the value on the right if the left one is missing (null or undefined). .find() gives the first element that fits, or undefined

  const load = useCallback(async () => { // called for a new choice and after deleting. useCallback keeps the same function until something in the list at its end changes
    if (!zoneId) { // '' counts as "no". ! = not
      setPoints([]); // an empty list
      return; // leaves the function
    } // end of the check: } ends the "if" part
    try { // without a connection, for example; then "catch" below takes over. try = if something goes wrong in here, catch takes over
      setPoints((await zonesApi.get(zoneId)).zone.payPoints ?? []); // GET /api/zones/:id contains the points; ?? [] in case the field is missing. await = wait for the answer before going on
    } catch (err) { // err = the error, with a code and a message (client/src/services/api.js)
      showToast(errorMessage(err), 'error'); // the red message at the bottom
    } // end of try/catch: } ends the "catch" part
  }, [zoneId, showToast, errorMessage]); // the function uses these values

  useEffect(() => { // an effect, because loading data is not part of drawing
    load(); // the first request, and one for every new choice
  }, [load]); // load changes when zoneId changes

  const update = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value })); // one function for all fields: [e.target.name] uses the name of the field as the name of the property. ... = copy all parts into here
  const pick = (lat, lng) => setForm((f) => ({ ...f, lat, lng })); // PickOnClick above calls it with two texts
  const pickLat = Number.parseFloat(form.lat); // parseFloat('') gives NaN ("not a number")
  const pickLng = Number.parseFloat(form.lng); // the same for the longitude
  const hasPick = Number.isFinite(pickLat) && Number.isFinite(pickLng); // isFinite is false for NaN, so no pin is drawn before both numbers are there. Number.isFinite = is it a real number?. && = and

  /**
   * Text that names one place (for buttons and the confirmation).
   * @param {object} p the place
   * @param {number} index its position in the list
   * @returns {string} e.g. "Ticket machine 1" or the note
   */
  const pointName = (p, index) => p.note || t('pay.pointDefault', { n: index + 1 }); // || takes the numbered name if the note is empty; index begins with 0, so + 1. t('name') takes the text from en.js or bs.js

  async function handleSubmit(event) { // the event "submit" of the form. async = a function that may wait with await; it gives back a promise
    event.preventDefault(); // the browser would otherwise load the page again. preventDefault() stops what the browser would normally do
    setError(null); // a new try begins
    setSaving(true); // so it cannot be sent twice
    try { // without a connection, for example; then "catch" below takes over
      const result = await zonesApi.addPayPoint(zoneId, { lat: form.lat, lng: form.lng, note: form.note.trim() }); // POST /api/zones/:id/pay-points; the server turns the text into numbers and checks the distance. .trim() cuts off spaces at both ends
      setPoints(result.payPoints); // the answer is the new list of this zone
      setForm(EMPTY); // ready for the next point
      showToast(t('pay.added'), 'success'); // the green message at the bottom
    } catch (err) { // e.g. too far away
      setError(err); // the fields with mistakes become red
    } finally { // finally runs after success and after an error
      setSaving(false); // the button works again
    } // end of try/catch/finally: } ends the "finally" part
  } // end of handleSubmit: } ends the function handleSubmit

  async function handleDelete(p, index) { // the red button in a line of the list
    if (!window.confirm(t('pay.confirmDelete', { name: pointName(p, index) }))) return; // window.confirm shows a question of the browser; "Cancel" gives false
    try { // without a connection, for example; then "catch" below takes over
      await zonesApi.removePayPoint(zoneId, p.id); // DELETE /api/zones/:id/pay-points/:pointId
      showToast(t('pay.deleted'), 'success'); // the green message at the bottom
      await load(); // so it disappears from the list and the map
    } catch (err) { // err = the error, with a code and a message (client/src/services/api.js)
      showToast(errorMessage(err), 'error'); // the red message at the bottom
    } // end of try/catch: } ends the "catch" part
  } // end of handleDelete: } ends the function handleDelete

  return ( // everything inside the brackets appears on the screen
    <section className="card" aria-labelledby="pay-admin-title">{/* a box with a border and a shadow. <section> = a part of the page with its own heading. className = the name(s) under which the CSS files describe the look: .card is in base.css */}
      <h2 id="pay-admin-title">{t('pay.adminTitle')}</h2>{/* "Places to pay". <h2> = a heading one level below <h1>. id = a name that exists only once on the page */}
      <p className="muted">{t('pay.adminHint')}</p>{/* "Ticket machines, kiosks and other places where drivers ...". <p> = a paragraph. { } inside the tags = here JavaScript begins, and its result is shown */}
      {zones.length === 0 ? ( // no zones yet. a ? b : c = if a is true take b, otherwise c. === = is exactly the same
        <p className="notice">{t('map.noZones')}</p> // nothing to attach a place to
      ) : ( // the form, the map and the list
        <div className="grid grid--2">{/* two columns on wide screens, one on phones. <div> = a plain box that groups other elements */}
          <div>{/* form + list */}
            <form noValidate onSubmit={handleSubmit}>{/* the form. <form> groups fields; its button or the Enter key triggers onSubmit. noValidate = the browser shows no messages of its own; ours are easier to read */}
              <FormErrorSummary error={error} fields={FIELDS} />{/* the box that says what is wrong; nothing if there is no error (FormErrors.jsx). <FormErrorSummary> is our own component from FormErrors.jsx; the names after it are the values it gets */}
              <div className="field">{/* zone */}
                <label htmlFor="pay-zone">{t('admin.zone')}</label>{/* "Zone". <label> = the text of a field; htmlFor names the id of that field */}
                <select id="pay-zone" value={zoneId} onChange={(e) => { setZoneId(e.target.value); setError(null); setForm(EMPTY); }}>{/* three things for a new choice: remember it, forget the old error, empty the form. <select> = a list from which one entry is chosen. value = what is shown or chosen now */}
                  {zones.map((z) => ( // one option per zone. .map() makes a new list by doing something with every element. (x) => y = a short function: it gets x and gives back y
                    <option key={z.id} value={String(z.id)}>{/* the id as text. String() makes text out of a value. <option> = one entry; value is what the program gets */}
                      {z.name}{/* the name */}
                    </option> // end of the option: </...> closes the tag with the same name
                  ))}{/* end of the options: ) ends the result of the short function, ) ends zones.map(, } ends the JavaScript part */}
                </select>{/* end of the select */}
              </div>{/* end of the field */}
              <div className="grid grid--2">{/* coordinates side by side */}
                <div className="field">{/* latitude */}
                  <label htmlFor="pay-lat">{t('admin.lat')}</label>{/* "Latitude" */}
                  <input {...fieldProps('lat', error, 'pay-pick-hint', 'pay-lat')} type="number" step="0.000001" min="-90" max="90" required value={form.lat} onChange={update} />{/* the field itself; fieldProps gives it id, name and the marks for a mistake. <input> = a field; "type" says which kind. {...x} hands over all values of an object at once */}
                  <FieldError name="lat" error={error} id="pay-lat" />{/* the reason under the field, or nothing if the value is right (FormErrors.jsx). <FieldError> is our own component from FormErrors.jsx; the names after it are the values it gets */}
                </div>{/* end of the field */}
                <div className="field">{/* longitude */}
                  <label htmlFor="pay-lng">{t('admin.lng')}</label>{/* "Longitude" */}
                  <input {...fieldProps('lng', error, 'pay-pick-hint', 'pay-lng')} type="number" step="0.000001" min="-180" max="180" required value={form.lng} onChange={update} />{/* the field itself; fieldProps gives it id, name and the marks for a mistake. step = the size of one step. min and max = the smallest and the biggest value allowed */}
                  <FieldError name="lng" error={error} id="pay-lng" />{/* the reason under the field, or nothing if the value is right (FormErrors.jsx) */}
                </div>{/* end of the field */}
              </div>{/* end of the row */}
              <p id="pay-pick-hint" className="hint">{t('pay.pickHint')}</p>{/* "Click the map ... within 2 km of the zone." */}
              <div className="field">{/* note */}
                <label htmlFor="pay-note">{t('pay.note')}</label>{/* "Note (optional)" */}
                <input {...fieldProps('note', error, undefined, 'pay-note')} type="text" maxLength={120} value={form.note} onChange={update} placeholder={t('pay.notePlaceholder')} />{/* the field itself; fieldProps gives it id, name and the marks for a mistake. maxLength = the most letters one can type. onChange = the function that runs when the value changes */}
                <FieldError name="note" error={error} id="pay-note" />{/* the reason under the field, or nothing if the value is right (FormErrors.jsx) */}
              </div>{/* end of the field */}
              <button type="submit" className="btn" disabled={saving || !zoneId}>{/* save. || = or. <button> = something to press; type="submit" sends the form */}
                {t('pay.add')}{/* "Add place to pay" */}
              </button>{/* end of the button */}
            </form>{/* end of the form */}

            <h3>{t('pay.listTitle', { zone: zone?.name ?? '' })}</h3>{/* "Places to pay: IUS Parking A". t('name') takes the text from en.js or bs.js. <h3> = a heading one level below <h2> */}
            <ul className="plain-list schedule-list">{/* the places (same look as the ramp schedule list). <ul> = a list without numbers */}
              {points.length === 0 && <li className="muted">{t('pay.none')}</li>}{/* "No places to pay entered yet.". <li> = one line of a list */}
              {points.map((p, index) => ( // each place
                <li key={p.id} className="schedule-list__item">{/* text + delete button. key = a different value for each element of a list, so React can tell them apart */}
                  <span>{/* the name of the place and its distance. <span> = a small piece inside a line */}
                    {pointName(p, index)}{/* note or "Ticket machine 1" */}
                    {zone && <span className="muted"> · {formatDistance(distanceMeters(zone, p))}</span>}{/* distance from the zone */}
                  </span>{/* end of the text */}
                  <button // delete button
                    type="button" // without type="button" a button inside a form would send the form
                    className="btn btn--small btn--danger" // small red button
                    aria-label={t('pay.delete', { name: pointName(p, index) })} // "Delete place to pay: ...". aria-label = the name that screen readers say
                    onClick={() => handleDelete(p, index)} // asks first and then deletes. onClick = the function that runs after a click
                  >{/* end of the opening tag: > ends the first tag of <button>; what follows stands inside it */}
                    {t('admin.delete')}{/* "Delete" */}
                  </button>{/* end of the button */}
                </li> // end of the place
              ))}{/* end of the places: ) ends the result of the short function, ) ends points.map(, } ends the JavaScript part */}
            </ul>{/* end of the list */}
          </div>{/* end of the left column */}
          <div role="region" aria-label={t('pay.mapRegion')}>{/* named map region. role = tells screen readers what this is */}
            <MapContainer center={IUS_CENTER} zoom={17} className="map map--small">{/* the map (CenterOnZone moves it to the chosen zone). MapContainer (react-leaflet) = the map itself. center = [latitude, longitude] of the middle */}
              <TileLayer url={TILE_URL} attribution={TILE_ATTRIBUTION} maxZoom={19} />{/* the pictures of the map come from OpenStreetMap; {z}/{x}/{y} is filled in by Leaflet. TileLayer = the pictures of the map */}
              <PickOnClick onPick={pick} />{/* click to pick. <PickOnClick> is written further up in this file */}
              <CenterOnZone zone={zone} />{/* follow the chosen zone. <CenterOnZone> is written further up in this file */}
              {zone && ( // the zone itself
                <CircleMarker center={[zone.lat, zone.lng]} radius={8} className="admin-zone-dot">{/* small dot. CircleMarker = a circle whose size is given in pixels. className = the name(s) under which the CSS files describe the look: .admin-zone-dot is in components.css */}
                  <Tooltip>{zone.name}</Tooltip>{/* name on hover. Tooltip = a small text next to the mouse */}
                </CircleMarker> // end of the dot
              )}{/* end of the zone check: ) ends the group, } ends the JavaScript part */}
              {points.map((p, index) => ( // existing places
                <Marker key={p.id} position={[p.lat, p.lng]} icon={PAY_POINT_ICON} keyboard={false}>{/* the square. Marker (react-leaflet) = a sign on the map. position = [latitude, longitude] */}
                  <Tooltip>{pointName(p, index)}</Tooltip>{/* note on hover */}
                </Marker> // end of the marker
              ))}{/* end of the places: ) ends the result of the short function, ) ends points.map(, } ends the JavaScript part */}
              {hasPick && <Marker position={[pickLat, pickLng]} icon={PICK_ICON} keyboard={false} />}{/* the picked position. icon = how it looks */}
            </MapContainer>{/* end of the map */}
          </div>{/* end of the map region */}
        </div> // end of the columns
      )}{/* end of the zones check: ) ends the group, } ends the JavaScript part */}
    </section> // end of the card
  ); // end of return: ) ends what return gives back, the semicolon ends the command
} // end of PayPointsAdmin: } ends the function PayPointsAdmin
