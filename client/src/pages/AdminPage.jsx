/**
 * AdminPage.jsx - admin / municipality panel (/admin):
 *  1. 2.2: dashboard "Today at a glance" (components/admin/AdminDashboard.jsx)
 *  2. zones: add, edit, delete (click the map to fill in coordinates);
 *     2.1: number of accessible spots; 2.2: how to pay (payment note)
 *  3. 2.2: places to pay (components/admin/PayPointsAdmin.jsx)
 *  4. 2.1: ramp schedule (components/admin/RampScheduleAdmin.jsx)
 *  5. 2.1: announcements (components/admin/AlertsAdmin.jsx)
 *  6. problem reports: change status open / in progress / resolved
 *  7. 2.2: problem map (components/admin/ProblemMapAdmin.jsx)
 *  8. monthly CSV export
 * 2.3: no photos (the photo column and the photo gallery were removed).
 * The server enforces the admin role on every route; hiding this page for
 * other users is only for a friendlier experience.
 */
import { useCallback, useEffect, useRef, useState } from 'react'; // React hooks
import { Link } from 'react-router-dom'; // links inside the app
import { MapContainer, TileLayer, CircleMarker, Marker, Tooltip, useMap, useMapEvents } from 'react-leaflet'; // map parts
import { zones as zonesApi, problemReports, admin } from '../services/api.js'; // the API
import { useI18n } from '../i18n/I18nContext.jsx'; // translations
import { useAuth } from '../context/AuthContext.jsx'; // the user
import { useToast } from '../context/ToastContext.jsx'; // on-page messages
import useFormat from '../hooks/useFormat.js'; // formatting
import usePageTitle from '../hooks/usePageTitle.js'; // tab title
import { StatusBadge, TypeTag, AccessTag } from '../components/StatusBadge.jsx'; // badges
import { FieldError, FormErrorSummary, fieldProps } from '../components/FormErrors.jsx'; // accessible errors
import { ILIDZA_CENTER, ILIDZA_ZOOM, TILE_URL, TILE_ATTRIBUTION, PICK_ICON } from '../components/mapConfig.js'; // map settings
import RampScheduleAdmin from '../components/admin/RampScheduleAdmin.jsx'; // 2.1: ramp schedule section
import AlertsAdmin from '../components/admin/AlertsAdmin.jsx'; // 2.1: announcements section
import AdminDashboard from '../components/admin/AdminDashboard.jsx'; // 2.2: today at a glance
import PayPointsAdmin from '../components/admin/PayPointsAdmin.jsx'; // 2.2: places to pay
import ProblemMapAdmin from '../components/admin/ProblemMapAdmin.jsx'; // 2.2: where problems happen

const ZONE_TYPES = ['free', 'paid', 'private', 'unknown']; // zone types (2.5: + free or paid not known)
const ZONE_ACCESS = ['public', 'customers', 'residents']; // 2.5: who may park there
const PAYMENT_METHODS = ['cash', 'card', 'ticket_machine', 'sms', 'mobile_app']; // payment methods
const PROBLEM_STATUSES = ['open', 'in_progress', 'resolved']; // problem handling states
const ZONE_FIELDS = ['name', 'area', 'lat', 'lng', 'type', 'access', 'pricePerHour', 'timeLimitMinutes', 'paymentMethods', 'paymentNote', 'isAccessible', 'accessibleSpots', 'hasRamp']; // the zone form's fields (API names; 2.2: + paymentNote, 2.4: + area, 2.5: + access)

const EMPTY_ZONE = { // a fresh zone form
  id: null, // null = new zone
  name: '', // name
  area: '', // 2.4: part of Ilidža (empty = not entered)
  lat: '', // latitude (text while typing)
  lng: '', // longitude (text while typing)
  type: 'free', // type
  access: 'public', // 2.5: everybody may park
  pricePerHour: '0', // price (text while typing)
  timeLimitMinutes: '', // empty = no limit
  paymentMethods: [], // none ticked
  paymentNote: '', // 2.2: how to pay (empty = none)
  isAccessible: false, // no accessible spots
  accessibleSpots: '', // 2.1: empty = not known
  hasRamp: false, // no ramp
}; // end of EMPTY_ZONE

const currentMonth = () => new Date().toISOString().slice(0, 7); // "YYYY-MM"

// ---------------------------------------------------------------------------
// Admin map
// ---------------------------------------------------------------------------

/**
 * Clicking the map fills in the coordinates (6 decimals ≈ 10 cm).
 * @param {{onPick: Function}} props called with (lat, lng) as text
 */
function PickOnClick({ onPick }) { // renders nothing
  useMapEvents({ // listen to map events
    click: (e) => onPick(e.latlng.lat.toFixed(6), e.latlng.lng.toFixed(6)), // a click: send the position
  }); // end of useMapEvents
  return null; // nothing to draw
} // end of PickOnClick

/**
 * Centre the map on a zone when the admin starts editing it.
 * @param {{target: {lat: number, lng: number}|null}} props where to go
 */
function FlyTo({ target }) { // renders nothing
  const map = useMap(); // the Leaflet map
  useEffect(() => { // when the target changes
    if (target) map.setView([target.lat, target.lng], 17); // move and zoom in
  }, [target, map]); // when these change
  return null; // nothing to draw
} // end of FlyTo

// ---------------------------------------------------------------------------
// Zone form
// ---------------------------------------------------------------------------

/**
 * The add / edit zone form.
 * @param {object} props areas (2.4: area names already in use), form, setForm, error, saving, onSubmit, onCancel, titleRef
 */
function ZoneForm({ areas, form, setForm, error, saving, onSubmit, onCancel, titleRef }) { // used by the page
  const { t } = useI18n(); // translate function
  const isFree = form.type === 'free'; // free zones have no price
  const typeUnknown = form.type === 'unknown'; // 2.5: free or paid not known, so no price either

  const update = (e) => { // any field changed
    const { name, value, type, checked } = e.target; // what changed
    setForm((f) => { // new form values
      const next = { ...f, [name]: type === 'checkbox' ? checked : value }; // checkboxes give true/false
      if (name === 'type' && value === 'free') next.pricePerHour = '0'; // free zones cannot have a price: lock it to 0
      if (name === 'type' && value === 'unknown') next.pricePerHour = ''; // 2.5: no price without a type
      if (name === 'type' && value !== 'free' && f.type === 'free') next.pricePerHour = ''; // 2.4: no longer free: the price is not known until someone enters it
      return next; // the new values
    }); // end of setForm
  }; // end of update

  const togglePayment = (method, checked) => // a payment checkbox changed
    setForm((f) => ({ // new form values
      ...f, // keep the rest
      paymentMethods: checked // ticked?
        ? PAYMENT_METHODS.filter((m) => m === method || f.paymentMethods.includes(m)) // add (keeps a fixed order)
        : f.paymentMethods.filter((m) => m !== method), // remove
    })); // end of setForm

  return ( // the form
    <form noValidate onSubmit={onSubmit}>{/* our own accessible messages */}
      <h3 ref={titleRef} tabIndex={-1}>{/* focusable by code */}
        {form.id ? `${t('admin.editZone')}: ${form.name}` : t('admin.addZone')}{/* "Edit zone: X" or "Add zone" */}
      </h3>{/* end of the heading */}
      <FormErrorSummary error={error} fields={ZONE_FIELDS} />{/* the summary at the top */}

      <div className="field">{/* name */}
        <label htmlFor="zone-name">{t('admin.name')}</label>{/* "Name" */}
        <input {...fieldProps('name', error, undefined, 'zone-name')} type="text" maxLength={120} required value={form.name} onChange={update} />{/* the input */}
        <FieldError name="name" error={error} id="zone-name" />{/* its error */}
      </div>{/* end of the field */}

      <div className="field">{/* 2.4: area */}
        <label htmlFor="zone-area">{t('area.formLabel')}</label>{/* "Area of Ilidža (empty = not entered)" */}
        <input {...fieldProps('area', error, 'zone-area-hint', 'zone-area')} type="text" maxLength={80} list="zone-areas" autoComplete="off" value={form.area} onChange={update} />{/* the input, with suggestions */}
        <datalist id="zone-areas">{/* the areas already in use, so names stay the same */}
          {areas.map((area) => <option key={area} value={area} />)}{/* one suggestion per area */}
        </datalist>{/* end of the suggestions */}
        <span id="zone-area-hint" className="hint">{t('area.formHint')}</span>{/* "Drivers can filter by it ..." */}
        <FieldError name="area" error={error} id="zone-area" />{/* its error */}
      </div>{/* end of the field */}

      <div className="grid grid--2">{/* coordinates side by side */}
        <div className="field">{/* latitude */}
          <label htmlFor="zone-lat">{t('admin.lat')}</label>{/* "Latitude" */}
          <input {...fieldProps('lat', error, undefined, 'zone-lat')} type="number" step="0.000001" min="-90" max="90" required value={form.lat} onChange={update} />{/* the input */}
          <FieldError name="lat" error={error} id="zone-lat" />{/* its error */}
        </div>{/* end of the field */}
        <div className="field">{/* longitude */}
          <label htmlFor="zone-lng">{t('admin.lng')}</label>{/* "Longitude" */}
          <input {...fieldProps('lng', error, undefined, 'zone-lng')} type="number" step="0.000001" min="-180" max="180" required value={form.lng} onChange={update} />{/* the input */}
          <FieldError name="lng" error={error} id="zone-lng" />{/* its error */}
        </div>{/* end of the field */}
      </div>{/* end of the row */}

      <div className="grid grid--2">{/* type and price side by side */}
        <div className="field">{/* type */}
          <label htmlFor="zone-type">{t('admin.type')}</label>{/* "Type" */}
          <select {...fieldProps('type', error, undefined, 'zone-type')} required value={form.type} onChange={update}>{/* the select */}
            {ZONE_TYPES.map((type) => ( // one option per type
              <option key={type} value={type}>{/* the key */}
                {t(`zoneType.${type}`)}{/* the name */}
              </option> // end of the option
            ))}{/* end of the options */}
          </select>{/* end of the select */}
          <FieldError name="type" error={error} id="zone-type" />{/* its error */}
        </div>{/* end of the field */}
        <div className="field">{/* price */}
          <label htmlFor="zone-price">{t('admin.pricePerHour')}</label>{/* "Price per hour (KM)" */}
          <input // the input
            {...fieldProps('pricePerHour', error, 'zone-price-hint', 'zone-price')} // id, name, aria attributes (2.4: + hint)
            type="number" // a number
            step="0.05" // 5 fening steps
            min="0" // not negative
            disabled={isFree || typeUnknown} // locked for free zones (2.5: and when the type is not known)
            value={isFree ? '0' : form.pricePerHour} // 0 for free zones
            onChange={update} // store typing
          />{/* end of the input */}
          <span id="zone-price-hint" className="hint">{t('admin.priceHint')}</span>{/* 2.4: "Leave it empty if you do not know the price." */}
          <FieldError name="pricePerHour" error={error} id="zone-price" />{/* its error */}
        </div>{/* end of the field */}
      </div>{/* end of the row */}

      <div className="field">{/* 2.5: who may park */}
        <label htmlFor="zone-access">{t('access.label')}</label>{/* "Who may park" */}
        <select {...fieldProps('access', error, undefined, 'zone-access')} required value={form.access} onChange={update}>{/* the select */}
          {ZONE_ACCESS.map((access) => ( // one option per rule
            <option key={access} value={access}>{t(`access.${access}`)}</option> // e.g. "Customers only"
          ))}{/* end of the options */}
        </select>{/* end of the select */}
        <FieldError name="access" error={error} id="zone-access" />{/* its error */}
      </div>{/* end of the field */}

      <div className="field">{/* time limit */}
        <label htmlFor="zone-limit">{t('admin.timeLimit')}</label>{/* "Time limit (minutes, empty = not entered)" */}
        <input {...fieldProps('timeLimitMinutes', error, undefined, 'zone-limit')} type="number" step="1" min="1" value={form.timeLimitMinutes} onChange={update} />{/* the input */}
        <FieldError name="timeLimitMinutes" error={error} id="zone-limit" />{/* its error */}
      </div>{/* end of the field */}

      <fieldset className="field">{/* payment methods */}
        <legend>{t('admin.paymentMethods')}</legend>{/* "Payment methods" */}
        {PAYMENT_METHODS.map((method) => ( // one checkbox per method
          <label key={method} className="check">{/* clicking the text ticks the box */}
            <input // the checkbox
              type="checkbox" // a checkbox
              name="paymentMethods" // form name
              value={method} // e.g. "cash"
              checked={form.paymentMethods.includes(method)} // ticked when chosen
              onChange={(e) => togglePayment(method, e.target.checked)} // add or remove
            />{' '}{/* a space */}
            <span>{t(`payment.${method}`)}</span>{/* e.g. "Cash" */}
          </label> // end of the checkbox
        ))}{/* end of the checkboxes */}
      </fieldset>{/* end of the payment methods */}

      <div className="field">{/* 2.2: how to pay */}
        <label htmlFor="zone-payment-note">{t('pay.noteLabel')}</label>{/* "How to pay (optional)" */}
        <textarea // the text area
          {...fieldProps('paymentNote', error, 'zone-payment-note-hint', 'zone-payment-note')} // id, name, aria + hint
          rows={2} // two lines high
          maxLength={300} // same limit as the API
          value={form.paymentNote} // current text
          onChange={update} // store typing
        />{/* end of the text area */}
        <span id="zone-payment-note-hint" className="hint">{t('pay.noteHint')}</span>{/* "e.g. 1 KM per hour, cash or card at the machine by the entrance." */}
        <FieldError name="paymentNote" error={error} id="zone-payment-note" />{/* its error */}
      </div>{/* end of the field */}

      <label className="check field">{/* accessible checkbox */}
        <input type="checkbox" name="isAccessible" checked={form.isAccessible} onChange={update} /> <span aria-hidden="true">♿</span>{' '}{/* checkbox + symbol */}
        <span>{t('admin.isAccessible')}</span>{/* "Has accessible spots" */}
      </label>{/* end of the checkbox */}
      <div className="field">{/* 2.1: number of accessible spots */}
        <label htmlFor="zone-accessible-spots">{t('admin.accessibleSpots')}</label>{/* "Number of accessible spots (empty = not known)" */}
        <input // the input
          {...fieldProps('accessibleSpots', error, 'zone-accessible-hint', 'zone-accessible-spots')} // id, name, aria + hint
          type="number" // a number
          step="1" // whole numbers
          min="1" // at least 1
          max="500" // same limit as the API
          disabled={!form.isAccessible} // only for zones with accessible spots
          value={form.isAccessible ? form.accessibleSpots : ''} // empty when not accessible
          onChange={update} // store typing
        />{/* end of the input */}
        <span id="zone-accessible-hint" className="hint">{t('admin.accessibleSpotsHint')}</span>{/* "Only used when ... is ticked." */}
        <FieldError name="accessibleSpots" error={error} id="zone-accessible-spots" />{/* its error */}
      </div>{/* end of the field */}
      <label className="check field">{/* ramp checkbox */}
        <input type="checkbox" name="hasRamp" checked={form.hasRamp} onChange={update} /> <span aria-hidden="true">⊘</span>{' '}{/* checkbox + symbol */}
        <span>{t('admin.hasRamp')}</span>{/* "Has a ramp (can be closed)" */}
      </label>{/* end of the checkbox */}

      <div className="button-row">{/* buttons */}
        <button type="submit" className="btn" disabled={saving}>{/* save */}
          {t('admin.save')}{/* "Save zone" */}
        </button>{/* end of the button */}
        <button type="button" className="btn btn--ghost" onClick={onCancel}>{/* cancel */}
          {t('admin.cancel')}{/* "Cancel" */}
        </button>{/* end of the button */}
      </div>{/* end of the buttons */}
    </form> // end of the form
  ); // end of return
} // end of ZoneForm

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

export default function AdminPage() { // the route "/admin"
  const { t } = useI18n(); // translate function
  const { user } = useAuth(); // the user
  const showToast = useToast(); // show messages
  const { formatPrice, formatDate, errorMessage } = useFormat(); // formatting
  usePageTitle(t('admin.title')); // tab title

  const [zones, setZones] = useState([]); // all zones
  const [areas, setAreas] = useState([]); // 2.4: area names already in use
  const [problems, setProblems] = useState([]); // problem reports
  const [problemFilter, setProblemFilter] = useState(''); // '' = all statuses
  const [form, setForm] = useState(EMPTY_ZONE); // the zone form
  const [formError, setFormError] = useState(null); // the zone form's error
  const [saving, setSaving] = useState(false); // saving a zone
  const [flyTarget, setFlyTarget] = useState(null); // where the map should move
  const [exportMonth, setExportMonth] = useState(currentMonth); // the CSV month
  const [exporting, setExporting] = useState(false); // a download is running
  const [updatingId, setUpdatingId] = useState(null); // problem whose status is being changed
  const formTitleRef = useRef(null); // the zone form heading
  const exportMonthRef = useRef(null); // the month input

  const isAdmin = user?.role === 'admin'; // only admins may use the page

  const loadZones = useCallback(async () => { // load all zones
    const result = await zonesApi.list(); // ask the server
    setZones(result.zones); // store them
    setAreas(result.areas); // 2.4: suggestions for the area field
  }, []); // never changes

  const loadProblems = useCallback(async () => { // load problem reports
    setProblems((await problemReports.list(problemFilter || undefined)).reports); // with the status filter
  }, [problemFilter]); // rebuilt when the filter changes

  useEffect(() => { // load the zones once per admin session
    if (isAdmin) loadZones().catch((err) => showToast(errorMessage(err), 'error')); // explain a failure
  }, [isAdmin, loadZones]); // deliberately limited: showToast/errorMessage never change in practice

  useEffect(() => { // load the problems, again when the filter changes
    if (isAdmin) loadProblems().catch((err) => showToast(errorMessage(err), 'error')); // explain a failure
  }, [isAdmin, loadProblems]); // deliberately limited: as above

  if (!isAdmin) { // not an admin
    return ( // a message
      <div className="container">{/* page width */}
        <h1>{t('admin.title')}</h1>{/* "Admin panel" */}
        <p className="form-error">{t('admin.forbidden')}</p>{/* "This page is only for ..." */}
      </div> // end of the page
    ); // end of return
  } // end of the role check

  // ----- zones -------------------------------------------------------------
  function resetForm() { // back to an empty form
    setForm(EMPTY_ZONE); // empty values
    setFormError(null); // no error
  } // end of resetForm

  function editZone(zone) { // an "Edit" button
    setFormError(null); // no error
    setForm({ // fill the form with the zone's values (as text for the inputs)
      id: zone.id, // which zone
      name: zone.name, // name
      area: zone.area ?? '', // 2.4: area or empty
      lat: String(zone.lat), // latitude
      lng: String(zone.lng), // longitude
      type: zone.type, // type
      access: zone.access, // 2.5: who may park
      pricePerHour: zone.pricePerHour === null ? '' : String(zone.pricePerHour), // price (2.4: empty = not known)
      timeLimitMinutes: zone.timeLimitMinutes ? String(zone.timeLimitMinutes) : '', // limit or empty
      paymentMethods: zone.paymentMethods, // methods
      paymentNote: zone.paymentNote ?? '', // 2.2: how to pay, or empty
      isAccessible: zone.isAccessible, // accessible?
      accessibleSpots: zone.accessibleSpots ? String(zone.accessibleSpots) : '', // 2.1: number or empty
      hasRamp: zone.hasRamp, // ramp?
    }); // end of setForm
    setFlyTarget({ lat: zone.lat, lng: zone.lng }); // move the map to the zone
    formTitleRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }); // scroll to the form
    formTitleRef.current?.focus({ preventScroll: true }); // focus its heading
  } // end of editZone

  /**
   * The JSON shape the API expects.
   * @returns {object} the zone data
   */
  function zonePayload() { // used when saving
    return { // the data
      name: form.name, // name
      area: form.area.trim() || null, // 2.4: area, or null when empty
      lat: form.lat, // latitude (the API converts text to a number)
      lng: form.lng, // longitude
      type: form.type, // type
      access: form.access, // 2.5: who may park
      pricePerHour: form.type === 'free' ? 0 : form.type === 'unknown' || form.pricePerHour === '' ? null : form.pricePerHour, // 0 for free zones (2.4: null = not known)
      timeLimitMinutes: form.timeLimitMinutes || null, // empty = no limit
      paymentMethods: form.paymentMethods, // methods
      paymentNote: form.paymentNote.trim() || null, // 2.2: how to pay, or null when empty
      isAccessible: form.isAccessible, // accessible?
      accessibleSpots: form.isAccessible && form.accessibleSpots ? form.accessibleSpots : null, // 2.1: number, or null when unknown / not accessible
      hasRamp: form.hasRamp, // ramp?
    }; // end of the data
  } // end of zonePayload

  async function saveZone(event) { // the zone form was sent
    event.preventDefault(); // no page reload
    setFormError(null); // clear the old error
    setSaving(true); // disable the button
    try { // the request may fail
      if (form.id) await zonesApi.update(form.id, zonePayload()); // change an existing zone
      else await zonesApi.create(zonePayload()); // or create a new one
      showToast(t('admin.saved'), 'success'); // confirmation
      resetForm(); // empty form
      await loadZones(); // reload the table
    } catch (err) { // e.g. invalid values
      setFormError(err); // show them in the form
    } finally { // in both cases
      setSaving(false); // enable the button again
    } // end of try/catch/finally
  } // end of saveZone

  async function deleteZone(zone) { // a "Delete" button
    if (!window.confirm(t('admin.confirmDelete', { name: zone.name }))) return; // ask first
    try { // the request may fail
      await zonesApi.remove(zone.id); // delete it
      showToast(t('admin.deleted'), 'success'); // confirmation
      if (form.id === zone.id) resetForm(); // it was being edited: clear the form
      await Promise.all([loadZones(), loadProblems()]); // its problems were deleted too
    } catch (err) { // failed
      showToast(errorMessage(err), 'error'); // explain
    } // end of try/catch
  } // end of deleteZone

  // ----- problem reports ---------------------------------------------------
  async function changeProblemStatus(report, status) { // a status select changed
    setUpdatingId(report.id); // disable that select
    try { // the request may fail
      await problemReports.updateStatus(report.id, status); // save it
      showToast(t('admin.statusUpdated'), 'success'); // confirmation
      if (problemFilter) await loadProblems(); // it may no longer match the filter
      else setProblems((list) => list.map((p) => (p.id === report.id ? { ...p, status } : p))); // update it in place
    } catch (err) { // failed
      showToast(errorMessage(err), 'error'); // explain
    } finally { // in both cases
      setUpdatingId(null); // enable the select again
    } // end of try/catch/finally
  } // end of changeProblemStatus

  // ----- CSV export --------------------------------------------------------
  async function downloadCsv(type) { // a download button
    if (!exportMonth) { // no month chosen
      exportMonthRef.current?.focus(); // point to the field
      return; // stop
    } // end of the check
    setExporting(true); // disable the buttons
    try { // the request may fail
      const { blob, filename } = await admin.exportCsv(type, exportMonth); // the file
      const url = URL.createObjectURL(blob); // a temporary address for it
      const link = document.createElement('a'); // an invisible link
      link.href = url; // pointing to the file
      link.download = filename; // download instead of open
      document.body.append(link); // must be in the page for some browsers
      link.click(); // start the download
      link.remove(); // remove the link
      URL.revokeObjectURL(url); // free the memory
    } catch (err) { // failed
      showToast(errorMessage(err), 'error'); // explain
    } finally { // in both cases
      setExporting(false); // enable the buttons again
    } // end of try/catch/finally
  } // end of downloadCsv

  const pickPosition = (lat, lng) => setForm((f) => ({ ...f, lat, lng })); // a map click fills in the coordinates
  const pickLat = Number.parseFloat(form.lat); // latitude as a number
  const pickLng = Number.parseFloat(form.lng); // longitude as a number
  const hasPick = Number.isFinite(pickLat) && Number.isFinite(pickLng); // both valid: show the pin

  return ( // what the page draws
    <div className="container">{/* page width */}
      <h1>{t('admin.title')}</h1>{/* "Admin panel" */}

      <AdminDashboard />{/* 2.2: today at a glance */}

      <section className="card" aria-labelledby="zones-title">{/* zones: form + map + table */}
        <h2 id="zones-title">{t('admin.zones')}</h2>{/* "Zones" */}
        <div className="grid grid--2">{/* form and map side by side */}
          <ZoneForm // the form
            areas={areas} // 2.4: suggestions
            form={form} // values
            setForm={setForm} // setter
            error={formError} // error
            saving={saving} // busy
            onSubmit={saveZone} // save
            onCancel={resetForm} // cancel
            titleRef={formTitleRef} // heading ref
          />{/* end of the form */}
          <div>{/* map column */}
            <p className="hint">{t('admin.pickOnMap')}</p>{/* "Tip: click on the map ..." */}
            <div role="region" aria-label={t('map.mapLabel')}>{/* named map region */}
              <MapContainer center={ILIDZA_CENTER} zoom={ILIDZA_ZOOM} className="map map--small">{/* the map (2.4: all of Ilidža) */}
                <TileLayer url={TILE_URL} attribution={TILE_ATTRIBUTION} maxZoom={19} />{/* OpenStreetMap images */}
                <PickOnClick onPick={pickPosition} />{/* click to pick */}
                <FlyTo target={flyTarget} />{/* follow the edited zone */}
                {zones.map((z) => ( // a dot per existing zone
                  <CircleMarker key={z.id} center={[z.lat, z.lng]} radius={6} className="admin-zone-dot">{/* small dot */}
                    <Tooltip>{z.name}</Tooltip>{/* name on hover */}
                  </CircleMarker> // end of the dot
                ))}{/* end of the dots */}
                {hasPick && <Marker position={[pickLat, pickLng]} icon={PICK_ICON} keyboard={false} />}{/* the picked position */}
              </MapContainer>{/* end of the map */}
            </div>{/* end of the region */}
          </div>{/* end of the map column */}
        </div>{/* end of the row */}

        <div className="table-wrap">{/* scrolls sideways on narrow screens */}
          <table>{/* all zones */}
            <caption className="visually-hidden">{t('admin.zones')}</caption>{/* table name for screen readers */}
            <thead>{/* header */}
              <tr>{/* header row */}
                <th scope="col">{t('admin.name')}</th>{/* "Name" */}
                <th scope="col">{t('area.label')}</th>{/* 2.4: "Area" */}
                <th scope="col">{t('admin.type')}</th>{/* "Type" */}
                <th scope="col" className="num">{/* right-aligned */}
                  {t('panel.price')}{/* "Price" */}
                </th>{/* end of the cell */}
                <th scope="col">{t('panel.status')}</th>{/* "Current status" */}
                <th scope="col">{t('admin.actions')}</th>{/* "Actions" */}
              </tr>{/* end of the header row */}
            </thead>{/* end of the header */}
            <tbody>{/* body */}
              {zones.map((z) => ( // one row per zone
                <tr key={z.id}>{/* the row */}
                  <th scope="row">{/* the name is the row header */}
                    {z.isAccessible && <span aria-hidden="true">♿ </span>}{/* accessible symbol */}
                    {z.hasRamp && <span aria-hidden="true">⊘ </span>}{/* ramp symbol */}
                    {z.name}{/* the name */}
                  </th>{/* end of the header cell */}
                  <td>{z.area ?? t('panel.notEntered')}</td>{/* 2.4: area or "Not entered yet" */}
                  <td>{/* type */}
                    <TypeTag type={z.type} />{z.access !== 'public' && ' '}{/* "Paid" ... (2.5: and a space) */}
                    <AccessTag access={z.access} />{/* 2.5: "Customers only" (nothing for public zones) */}
                  </td>{/* end of the cell */}
                  <td className="num">{formatPrice(z.pricePerHour)}</td>{/* price */}
                  <td>{/* status */}
                    <StatusBadge status={z.status} current />{/* "Free" ... */}
                  </td>{/* end of the cell */}
                  <td>{/* actions */}
                    <div className="cell-actions">{/* buttons side by side */}
                      <button // edit button
                        type="button" // not a form submit
                        className="btn btn--small btn--secondary" // small grey button
                        aria-label={`${t('admin.edit')}: ${z.name}`} // "Edit: IUS"
                        onClick={() => editZone(z)} // fill the form
                      >{/* end of the opening tag */}
                        {t('admin.edit')}{/* "Edit" */}
                      </button>{/* end of the button */}
                      <button // delete button
                        type="button" // not a form submit
                        className="btn btn--small btn--danger" // small red button
                        aria-label={`${t('admin.delete')}: ${z.name}`} // "Delete: IUS"
                        onClick={() => deleteZone(z)} // delete after confirmation
                      >{/* end of the opening tag */}
                        {t('admin.delete')}{/* "Delete" */}
                      </button>{/* end of the button */}
                    </div>{/* end of the buttons */}
                  </td>{/* end of the actions */}
                </tr> // end of the row
              ))}{/* end of the rows */}
            </tbody>{/* end of the body */}
          </table>{/* end of the table */}
        </div>{/* end of the wrapper */}
      </section>{/* end of the zones card */}

      <PayPointsAdmin zones={zones} />{/* 2.2: places to pay */}
      <RampScheduleAdmin zones={zones} />{/* 2.1: ramp schedule */}
      <AlertsAdmin zones={zones} />{/* 2.1: announcements */}

      <section className="card" aria-labelledby="problems-title">{/* problem reports */}
        <h2 id="problems-title">{t('admin.problems')}</h2>{/* "Problem reports" */}
        <div className="field filters__inline">{/* status filter */}
          <label htmlFor="problem-filter">{t('admin.filterStatus')}</label>{/* "Show" */}
          <select id="problem-filter" value={problemFilter} onChange={(e) => setProblemFilter(e.target.value)}>{/* the filter */}
            <option value="">{t('admin.all')}</option>{/* "All" */}
            {PROBLEM_STATUSES.map((s) => ( // one option per status
              <option key={s} value={s}>{/* the key */}
                {t(`problemStatus.${s}`)}{/* the name */}
              </option> // end of the option
            ))}{/* end of the options */}
          </select>{/* end of the select */}
        </div>{/* end of the filter */}
        <div className="table-wrap">{/* scrolls sideways on narrow screens */}
          <table id="problems-table">{/* the reports */}
            <caption className="visually-hidden">{t('admin.problems')}</caption>{/* table name for screen readers */}
            <thead>{/* header */}
              <tr>{/* header row */}
                <th scope="col">{t('admin.date')}</th>{/* "Date" */}
                <th scope="col">{t('admin.zone')}</th>{/* "Zone" */}
                <th scope="col">{t('admin.category')}</th>{/* "Category" */}
                <th scope="col">{t('admin.description')}</th>{/* "Description" */}
                <th scope="col">{t('admin.reporter')}</th>{/* "Reporter" */}
                <th scope="col">{t('admin.status')}</th>{/* "Status" */}
              </tr>{/* end of the header row */}
            </thead>{/* end of the header */}
            <tbody>{/* body */}
              {problems.length === 0 && ( // no reports
                <tr>{/* one row */}
                  <td colSpan={6} className="muted">{/* across all columns */}
                    {t('admin.noProblems')}{/* "No problem reports." */}
                  </td>{/* end of the cell */}
                </tr> // end of the row
              )}{/* end of the empty check */}
              {problems.map((p) => ( // one row per report
                <tr key={p.id}>{/* the row */}
                  <td>{formatDate(p.createdAt, true)}</td>{/* date and time */}
                  <td>{/* zone */}
                    <Link to={`/zones/${p.zoneId}`}>{p.zoneName}</Link>{/* link to the zone */}
                  </td>{/* end of the cell */}
                  <td>{t(`category.${p.category}`)}</td>{/* category */}
                  <td className="description-cell">{p.description}</td>{/* React escapes text, so descriptions cannot inject HTML */}
                  <td>{/* reporter */}
                    {p.reporterName}{/* name */}
                    <br />{/* new line */}
                    <span className="muted">{p.reporterEmail}</span>{/* e-mail */}
                  </td>{/* end of the cell */}
                  <td>{/* status */}
                    <label htmlFor={`problem-status-${p.id}`} className="visually-hidden">{/* each select has its own hidden label */}
                      {`${t('admin.status')}: ${p.zoneName}`}{/* e.g. "Status: IUS Parking A" */}
                    </label>{/* end of the label */}
                    <select // the status select
                      id={`problem-status-${p.id}`} // linked to the label
                      value={p.status} // current status
                      disabled={updatingId === p.id} // while saving
                      onChange={(e) => changeProblemStatus(p, e.target.value)} // save the new status
                    >{/* end of the opening tag */}
                      {PROBLEM_STATUSES.map((s) => ( // one option per status
                        <option key={s} value={s}>{/* the key */}
                          {t(`problemStatus.${s}`)}{/* the name */}
                        </option> // end of the option
                      ))}{/* end of the options */}
                    </select>{/* end of the select */}
                  </td>{/* end of the cell */}
                </tr> // end of the row
              ))}{/* end of the rows */}
            </tbody>{/* end of the body */}
          </table>{/* end of the table */}
        </div>{/* end of the wrapper */}
      </section>{/* end of the problems card */}

      <ProblemMapAdmin />{/* 2.2: where problems happen */}

      <section className="card" aria-labelledby="export-title">{/* monthly CSV export */}
        <h2 id="export-title">{t('admin.export')}</h2>{/* "Monthly municipality report" */}
        <p className="muted">{t('admin.exportDesc')}</p>{/* explanation */}
        <div className="field filters__inline">{/* month */}
          <label htmlFor="export-month">{t('admin.month')}</label>{/* "Month" */}
          <input // the month input
            ref={exportMonthRef} // focus it when empty
            id="export-month" // linked to the label
            type="month" // month picker
            required // must not be empty
            value={exportMonth} // current value
            onChange={(e) => setExportMonth(e.target.value)} // store it
          />{/* end of the input */}
        </div>{/* end of the field */}
        <div className="button-row">{/* buttons */}
          <button type="button" className="btn" disabled={exporting} onClick={() => downloadCsv('problems')}>{/* problems CSV */}
            {t('admin.exportProblems')}{/* "Download problem reports (CSV)" */}
          </button>{/* end of the button */}
          <button type="button" className="btn btn--secondary" disabled={exporting} onClick={() => downloadCsv('zones')}>{/* zones CSV */}
            {t('admin.exportZones')}{/* "Download zone statistics (CSV)" */}
          </button>{/* end of the button */}
        </div>{/* end of the buttons */}
      </section>{/* end of the export card */}
    </div> // end of the page
  ); // end of return
} // end of AdminPage
