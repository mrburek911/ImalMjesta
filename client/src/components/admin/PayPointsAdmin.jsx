/**
 * PayPointsAdmin.jsx - 2.2 admin section "Places to pay": ticket machines,
 * kiosks ... of a zone. Click the map to pick the position, add an optional
 * note ("next to the entrance"), save. A place must be within 2 km of its
 * zone (the server checks). Empty by default: the admin enters them.
 */
import { useCallback, useEffect, useState } from 'react'; // React hooks
import { MapContainer, TileLayer, CircleMarker, Marker, Tooltip, useMap, useMapEvents } from 'react-leaflet'; // map parts
import { zones as zonesApi } from '../../services/api.js'; // the zones API
import { useI18n } from '../../i18n/I18nContext.jsx'; // translations
import { useToast } from '../../context/ToastContext.jsx'; // on-page messages
import useFormat from '../../hooks/useFormat.js'; // formatting
import { FieldError, FormErrorSummary, fieldProps } from '../FormErrors.jsx'; // accessible errors
import { IUS_CENTER, TILE_URL, TILE_ATTRIBUTION, PICK_ICON, PAY_POINT_ICON } from '../mapConfig.js'; // map settings
import { distanceMeters } from '../../utils/geo.js'; // straight-line distance

const FIELDS = ['lat', 'lng', 'note']; // the fields of this form (API names)
const EMPTY = { lat: '', lng: '', note: '' }; // a fresh form

/**
 * Clicking the map fills in the coordinates (6 decimals ≈ 10 cm).
 * @param {{onPick: Function}} props called with (lat, lng) as text
 */
function PickOnClick({ onPick }) { // renders nothing
  useMapEvents({ click: (e) => onPick(e.latlng.lat.toFixed(6), e.latlng.lng.toFixed(6)) }); // a click: send the position
  return null; // nothing to draw
} // end of PickOnClick

/**
 * Centre the map on the chosen zone.
 * @param {{zone: object|null}} props the zone
 */
function CenterOnZone({ zone }) { // renders nothing
  const map = useMap(); // the Leaflet map
  const id = zone?.id; // the zone id
  useEffect(() => { // when another zone is chosen
    if (zone) map.setView([zone.lat, zone.lng], 17); // move and zoom in
  }, [id, map]); // deliberately limited: only when another zone is chosen
  return null; // nothing to draw
} // end of CenterOnZone

/**
 * @param {{zones: object[]}} props all zones (from the admin page)
 */
export default function PayPointsAdmin({ zones }) { // used by AdminPage
  const { t } = useI18n(); // translate function
  const showToast = useToast(); // show messages
  const { formatDistance, errorMessage } = useFormat(); // formatting
  const [zoneId, setZoneId] = useState(''); // the chosen zone (as text, for the select)
  const [points, setPoints] = useState([]); // its places to pay
  const [form, setForm] = useState(EMPTY); // the typed values
  const [error, setError] = useState(null); // the last form error
  const [saving, setSaving] = useState(false); // a request is running

  useEffect(() => { // keep the chosen zone valid when the zone list changes
    if (zones.length === 0) { // no zones at all
      if (zoneId !== '') setZoneId(''); // clear the choice
      return; // stop
    } // end of the empty case
    if (!zones.some((z) => String(z.id) === zoneId)) setZoneId(String(zones[0].id)); // choose the first one
  }, [zones, zoneId]); // when these change

  const zone = zones.find((z) => String(z.id) === zoneId) ?? null; // the chosen zone object

  const load = useCallback(async () => { // load the chosen zone's places to pay
    if (!zoneId) { // nothing chosen
      setPoints([]); // empty list
      return; // stop
    } // end of the check
    try { // the request may fail
      setPoints((await zonesApi.get(zoneId)).zone.payPoints ?? []); // the places
    } catch (err) { // failed
      showToast(errorMessage(err), 'error'); // explain
    } // end of try/catch
  }, [zoneId, showToast, errorMessage]); // rebuilt when the zone changes

  useEffect(() => { // load when the zone changes
    load(); // load
  }, [load]); // when load changes

  const update = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value })); // store a value under the field's name
  const pick = (lat, lng) => setForm((f) => ({ ...f, lat, lng })); // a map click fills in the coordinates
  const pickLat = Number.parseFloat(form.lat); // latitude as a number
  const pickLng = Number.parseFloat(form.lng); // longitude as a number
  const hasPick = Number.isFinite(pickLat) && Number.isFinite(pickLng); // both valid: show the pin

  /**
   * Text that names one place (for buttons and the confirmation).
   * @param {object} p the place
   * @param {number} index its position in the list
   * @returns {string} e.g. "Ticket machine 1" or the note
   */
  const pointName = (p, index) => p.note || t('pay.pointDefault', { n: index + 1 }); // the note or a numbered name

  async function handleSubmit(event) { // "Add place to pay"
    event.preventDefault(); // no page reload
    setError(null); // clear the old error
    setSaving(true); // disable the button
    try { // the request may fail
      const result = await zonesApi.addPayPoint(zoneId, { lat: form.lat, lng: form.lng, note: form.note.trim() }); // send it (the API converts the text to numbers)
      setPoints(result.payPoints); // the updated list
      setForm(EMPTY); // clear the form
      showToast(t('pay.added'), 'success'); // confirmation
    } catch (err) { // e.g. too far away
      setError(err); // show it in the form
    } finally { // in both cases
      setSaving(false); // enable the button again
    } // end of try/catch/finally
  } // end of handleSubmit

  async function handleDelete(p, index) { // a delete button
    if (!window.confirm(t('pay.confirmDelete', { name: pointName(p, index) }))) return; // ask first
    try { // the request may fail
      await zonesApi.removePayPoint(zoneId, p.id); // delete it
      showToast(t('pay.deleted'), 'success'); // confirmation
      await load(); // reload the list
    } catch (err) { // failed
      showToast(errorMessage(err), 'error'); // explain
    } // end of try/catch
  } // end of handleDelete

  return ( // what this component draws
    <section className="card" aria-labelledby="pay-admin-title">{/* a card */}
      <h2 id="pay-admin-title">{t('pay.adminTitle')}</h2>{/* "Places to pay" */}
      <p className="muted">{t('pay.adminHint')}</p>{/* explanation */}
      {zones.length === 0 ? ( // no zones yet
        <p className="notice">{t('map.noZones')}</p> // nothing to attach a place to
      ) : ( // the form, the map and the list
        <div className="grid grid--2">{/* two columns */}
          <div>{/* form + list */}
            <form noValidate onSubmit={handleSubmit}>{/* the form */}
              <FormErrorSummary error={error} fields={FIELDS} />{/* the summary at the top */}
              <div className="field">{/* zone */}
                <label htmlFor="pay-zone">{t('admin.zone')}</label>{/* "Zone" */}
                <select id="pay-zone" value={zoneId} onChange={(e) => { setZoneId(e.target.value); setError(null); setForm(EMPTY); }}>{/* choose the zone */}
                  {zones.map((z) => ( // one option per zone
                    <option key={z.id} value={String(z.id)}>{/* the id as text */}
                      {z.name}{/* the name */}
                    </option> // end of the option
                  ))}{/* end of the options */}
                </select>{/* end of the select */}
              </div>{/* end of the field */}
              <div className="grid grid--2">{/* coordinates side by side */}
                <div className="field">{/* latitude */}
                  <label htmlFor="pay-lat">{t('admin.lat')}</label>{/* "Latitude" */}
                  <input {...fieldProps('lat', error, 'pay-pick-hint', 'pay-lat')} type="number" step="0.000001" min="-90" max="90" required value={form.lat} onChange={update} />{/* the input */}
                  <FieldError name="lat" error={error} id="pay-lat" />{/* its error */}
                </div>{/* end of the field */}
                <div className="field">{/* longitude */}
                  <label htmlFor="pay-lng">{t('admin.lng')}</label>{/* "Longitude" */}
                  <input {...fieldProps('lng', error, 'pay-pick-hint', 'pay-lng')} type="number" step="0.000001" min="-180" max="180" required value={form.lng} onChange={update} />{/* the input */}
                  <FieldError name="lng" error={error} id="pay-lng" />{/* its error */}
                </div>{/* end of the field */}
              </div>{/* end of the row */}
              <p id="pay-pick-hint" className="hint">{t('pay.pickHint')}</p>{/* "Click the map ... within 2 km of the zone." */}
              <div className="field">{/* note */}
                <label htmlFor="pay-note">{t('pay.note')}</label>{/* "Note (optional)" */}
                <input {...fieldProps('note', error, undefined, 'pay-note')} type="text" maxLength={120} value={form.note} onChange={update} placeholder={t('pay.notePlaceholder')} />{/* the input */}
                <FieldError name="note" error={error} id="pay-note" />{/* its error */}
              </div>{/* end of the field */}
              <button type="submit" className="btn" disabled={saving || !zoneId}>{/* save */}
                {t('pay.add')}{/* "Add place to pay" */}
              </button>{/* end of the button */}
            </form>{/* end of the form */}

            <h3>{t('pay.listTitle', { zone: zone?.name ?? '' })}</h3>{/* "Places to pay: IUS Parking A" */}
            <ul className="plain-list schedule-list">{/* the places (same look as the ramp schedule list) */}
              {points.length === 0 && <li className="muted">{t('pay.none')}</li>}{/* "No places to pay entered yet." */}
              {points.map((p, index) => ( // each place
                <li key={p.id} className="schedule-list__item">{/* text + delete button */}
                  <span>{/* the text */}
                    {pointName(p, index)}{/* note or "Ticket machine 1" */}
                    {zone && <span className="muted"> · {formatDistance(distanceMeters(zone, p))}</span>}{/* distance from the zone */}
                  </span>{/* end of the text */}
                  <button // delete button
                    type="button" // not a form submit
                    className="btn btn--small btn--danger" // small red button
                    aria-label={t('pay.delete', { name: pointName(p, index) })} // "Delete place to pay: ..."
                    onClick={() => handleDelete(p, index)} // delete after confirmation
                  >{/* end of the opening tag */}
                    {t('admin.delete')}{/* "Delete" */}
                  </button>{/* end of the button */}
                </li> // end of the place
              ))}{/* end of the places */}
            </ul>{/* end of the list */}
          </div>{/* end of the left column */}
          <div role="region" aria-label={t('pay.mapRegion')}>{/* named map region */}
            <MapContainer center={IUS_CENTER} zoom={17} className="map map--small">{/* the map (CenterOnZone moves it to the chosen zone) */}
              <TileLayer url={TILE_URL} attribution={TILE_ATTRIBUTION} maxZoom={19} />{/* OpenStreetMap images */}
              <PickOnClick onPick={pick} />{/* click to pick */}
              <CenterOnZone zone={zone} />{/* follow the chosen zone */}
              {zone && ( // the zone itself
                <CircleMarker center={[zone.lat, zone.lng]} radius={8} className="admin-zone-dot">{/* small dot */}
                  <Tooltip>{zone.name}</Tooltip>{/* name on hover */}
                </CircleMarker> // end of the dot
              )}{/* end of the zone check */}
              {points.map((p, index) => ( // existing places
                <Marker key={p.id} position={[p.lat, p.lng]} icon={PAY_POINT_ICON} keyboard={false}>{/* the square */}
                  <Tooltip>{pointName(p, index)}</Tooltip>{/* note on hover */}
                </Marker> // end of the marker
              ))}{/* end of the places */}
              {hasPick && <Marker position={[pickLat, pickLng]} icon={PICK_ICON} keyboard={false} />}{/* the picked position */}
            </MapContainer>{/* end of the map */}
          </div>{/* end of the map region */}
        </div> // end of the columns
      )}{/* end of the zones check */}
    </section> // end of the card
  ); // end of return
} // end of PayPointsAdmin
