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
 *
 * Uses: client/src/components/FormErrors.jsx, client/src/components/StatusBadge.jsx,
 *    client/src/components/admin/AdminDashboard.jsx, client/src/components/admin/AlertsAdmin.jsx,
 *    client/src/components/admin/PayPointsAdmin.jsx,
 *    client/src/components/admin/ProblemMapAdmin.jsx,
 *    client/src/components/admin/RampScheduleAdmin.jsx, client/src/components/mapConfig.js,
 *    client/src/context/AuthContext.jsx, client/src/context/ToastContext.jsx,
 *    client/src/hooks/useFormat.js, client/src/hooks/usePageTitle.js,
 *    client/src/i18n/I18nContext.jsx, client/src/services/api.js
 * Used by: client/src/App.jsx
 */
import { useCallback, useEffect, useRef, useState } from 'react'; // tools of React for components. useCallback = remembers a function, useEffect = does something after drawing, useRef = a box that keeps its content, useState = keeps a value between two drawings. import { a } from file = take the part with the name a out of that file
import { Link } from 'react-router-dom'; // links that do not load the page again. Link = a link that does not reload the page
import { MapContainer, TileLayer, CircleMarker, Marker, Tooltip, useMap, useMapEvents } from 'react-leaflet'; // map parts
import { zones as zonesApi, problemReports, admin } from '../services/api.js'; // the API. "a as b" = use it here under the name b
import { useI18n } from '../i18n/I18nContext.jsx'; // the texts in Bosnian and English
import { useAuth } from '../context/AuthContext.jsx'; // who is logged in, or null for a guest
import { useToast } from '../context/ToastContext.jsx'; // small messages at the bottom of the screen
import useFormat from '../hooks/useFormat.js'; // functions that write times, prices, distances and errors as text (client/src/hooks/useFormat.js). without { } = the main thing ("export default") of that file
import usePageTitle from '../hooks/usePageTitle.js'; // writes the title of the browser tab
import { StatusBadge, TypeTag, AccessTag } from '../components/StatusBadge.jsx'; // badges
import { FieldError, FormErrorSummary, fieldProps } from '../components/FormErrors.jsx'; // messages for mistakes in a form that screen readers can read too
import { ILIDZA_CENTER, ILIDZA_ZOOM, TILE_URL, TILE_ATTRIBUTION, PICK_ICON } from '../components/mapConfig.js'; // the centre, the pictures and the icons of the maps
import RampScheduleAdmin from '../components/admin/RampScheduleAdmin.jsx'; // 2.1: ramp schedule section
import AlertsAdmin from '../components/admin/AlertsAdmin.jsx'; // 2.1: announcements section
import AdminDashboard from '../components/admin/AdminDashboard.jsx'; // 2.2: today at a glance
import PayPointsAdmin from '../components/admin/PayPointsAdmin.jsx'; // 2.2: places to pay
import ProblemMapAdmin from '../components/admin/ProblemMapAdmin.jsx'; // 2.2: where problems happen

const ZONE_TYPES = ['free', 'paid', 'private', 'unknown']; // the select "Type" is made of them. const = a name whose value is set once
const ZONE_ACCESS = ['public', 'customers', 'residents']; // the select "Who may park" is made of them
const PAYMENT_METHODS = ['cash', 'card', 'ticket_machine', 'sms', 'mobile_app']; // the checkboxes are made of them
const PROBLEM_STATUSES = ['open', 'in_progress', 'resolved']; // the selects in the table of problems are made of them
const ZONE_FIELDS = ['name', 'area', 'lat', 'lng', 'type', 'access', 'pricePerHour', 'timeLimitMinutes', 'paymentMethods', 'paymentNote', 'isAccessible', 'accessibleSpots', 'hasRamp']; // the summary of errors looks at exactly these fields

const EMPTY_ZONE = { // what the form shows for a new zone; mostly text, because that is what an <input> works with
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
}; // end of EMPTY_ZONE: } ends the object, the semicolon ends the command

const currentMonth = () => new Date().toISOString().slice(0, 7); // toISOString() begins with "2026-12-..."; slice(0, 7) keeps the first seven characters. new Date() = a moment in time. (x) => y = a short function: it gets x and gives back y

// ---------------------------------------------------------------------------
// Admin map
// ---------------------------------------------------------------------------

/**
 * Clicking the map fills in the coordinates (6 decimals ≈ 10 cm).
 * @param {{onPick: Function}} props called with (lat, lng) as text
 */
function PickOnClick({ onPick }) { // draws nothing, it only listens. ({ a, b }) = the function gets one object and takes these parts out of it
  useMapEvents({ // useMapEvents of react-leaflet connects functions with events of the map
    click: (e) => onPick(e.latlng.lat.toFixed(6), e.latlng.lng.toFixed(6)), // e.latlng is the place of the click; toFixed(6) = six digits after the point, about 10 cm
  }); // end of useMapEvents: } ends the object, ) ends useMapEvents(, the semicolon ends the command
  return null; // null draws nothing. return = the result of the function
} // end of PickOnClick: } ends the function PickOnClick

/**
 * Centre the map on a zone when the admin starts editing it.
 * @param {{target: {lat: number, lng: number}|null}} props where to go
 */
function FlyTo({ target }) { // draws nothing, it only moves the map
  const map = useMap(); // useMap() works only inside a <MapContainer>
  useEffect(() => { // an effect, because it works with the real map. useEffect runs this function after drawing; the list at its end says when to run it again
    if (target) map.setView([target.lat, target.lng], 17); // 17 = close enough to see single buildings. if (condition) = do it only when the condition is true
  }, [target, map]); // editZone below makes a new object each time, so the map also moves if the same zone is chosen twice
  return null; // null draws nothing
} // end of FlyTo: } ends the function FlyTo

// ---------------------------------------------------------------------------
// Zone form
// ---------------------------------------------------------------------------

/**
 * The add / edit zone form.
 * @param {object} props areas (2.4: area names already in use), form, setForm, error, saving, onSubmit, onCancel, titleRef
 */
function ZoneForm({ areas, form, setForm, error, saving, onSubmit, onCancel, titleRef }) { // a component of its own, so the page below stays readable; the values belong to the page
  const { t } = useI18n(); // t('name') gives a text in the chosen language (client/src/i18n/I18nContext.jsx). const { a, b } = x takes the parts a and b out of the object x
  const isFree = form.type === 'free'; // true or false; the field "price" is locked then. === = is exactly the same
  const typeUnknown = form.type === 'unknown'; // true or false; the field "price" is locked then

  const update = (e) => { // one function for all fields of the form
    const { name, value, type, checked } = e.target; // takes four properties of the changed field at once
    setForm((f) => { // the function gets the old values and gives back the new ones
      const next = { ...f, [name]: type === 'checkbox' ? checked : value }; // [name] uses the name of the field as the name of the property. a ? b : c = if a is true take b, otherwise c. ... = copy all parts into here
      if (name === 'type' && value === 'free') next.pricePerHour = '0'; // a free zone costs nothing by definition. && = and
      if (name === 'type' && value === 'unknown') next.pricePerHour = ''; // '' = not known
      if (name === 'type' && value !== 'free' && f.type === 'free') next.pricePerHour = ''; // from "free" to something else: the old 0 would be wrong now. !== = is not the same
      return next; // setForm stores it
    }); // end of setForm: } ends the function, ) ends setForm(, the semicolon ends the command
  }; // end of update: } ends the function, the semicolon ends the command

  const togglePayment = (method, checked) => // method is a word such as 'cash'; checked = is the box ticked now?
    setForm((f) => ({ // the function gets the old values and gives back the new ones
      ...f, // "..." copies all other fields
      paymentMethods: checked // condition ? this : that
        ? PAYMENT_METHODS.filter((m) => m === method || f.paymentMethods.includes(m)) // goes through PAYMENT_METHODS, so the order never changes. .filter() keeps only the elements for which the condition is true. || = or
        : f.paymentMethods.filter((m) => m !== method), // everything except this method
    })); // end of setForm: } ends the object, ) ends the result of the short function, ) ends setForm(, the semicolon ends the command

  return ( // the form
    <form noValidate onSubmit={onSubmit}>{/* our own accessible messages. <form> groups fields; its button or the Enter key triggers onSubmit. noValidate = the browser shows no messages of its own; ours are easier to read */}
      <h3 ref={titleRef} tabIndex={-1}>{/* focusable by code. <h3> = a heading one level below <h2>. ref = connects the element with a box made by useRef */}
        {form.id ? `${t('admin.editZone')}: ${form.name}` : t('admin.addZone')}{/* "Edit zone: X" or "Add zone". t('name') takes the text from en.js or bs.js. `text ${value}` = a text with values put into it */}
      </h3>{/* end of the heading: </...> closes the tag with the same name */}
      <FormErrorSummary error={error} fields={ZONE_FIELDS} />{/* the box that says what is wrong; nothing if there is no error (FormErrors.jsx). <FormErrorSummary> is our own component from FormErrors.jsx; the names after it are the values it gets. { } inside the tags = here JavaScript begins, and its result is shown */}

      <div className="field">{/* name. <div> = a plain box that groups other elements. className = the name(s) under which the CSS files describe the look: .field is in base.css */}
        <label htmlFor="zone-name">{t('admin.name')}</label>{/* "Name". <label> = the text of a field; htmlFor names the id of that field */}
        <input {...fieldProps('name', error, undefined, 'zone-name')} type="text" maxLength={120} required value={form.name} onChange={update} />{/* the field itself; fieldProps gives it id, name and the marks for a mistake. <input> = a field; "type" says which kind. {...x} hands over all values of an object at once */}
        <FieldError name="name" error={error} id="zone-name" />{/* the reason under the field, or nothing if the value is right (FormErrors.jsx). <FieldError> is our own component from FormErrors.jsx; the names after it are the values it gets. id = a name that exists only once on the page */}
      </div>{/* end of the field */}

      <div className="field">{/* 2.4: area */}
        <label htmlFor="zone-area">{t('area.formLabel')}</label>{/* "Area of Ilidža (empty = not entered)" */}
        <input {...fieldProps('area', error, 'zone-area-hint', 'zone-area')} type="text" maxLength={80} list="zone-areas" autoComplete="off" value={form.area} onChange={update} />{/* the input, with suggestions. maxLength = the most letters one can type. autoComplete = tells the browser what it may fill in */}
        <datalist id="zone-areas">{/* the areas already in use, so names stay the same. <datalist> = suggestions for a field */}
          {areas.map((area) => <option key={area} value={area} />)}{/* one suggestion per area. .map() makes a new list by doing something with every element. <option> = one entry; value is what the program gets */}
        </datalist>{/* end of the suggestions */}
        <span id="zone-area-hint" className="hint">{t('area.formHint')}</span>{/* "Drivers can filter by it ...". <span> = a small piece inside a line */}
        <FieldError name="area" error={error} id="zone-area" />{/* the reason under the field, or nothing if the value is right (FormErrors.jsx) */}
      </div>{/* end of the field */}

      <div className="grid grid--2">{/* coordinates side by side */}
        <div className="field">{/* latitude */}
          <label htmlFor="zone-lat">{t('admin.lat')}</label>{/* "Latitude" */}
          <input {...fieldProps('lat', error, undefined, 'zone-lat')} type="number" step="0.000001" min="-90" max="90" required value={form.lat} onChange={update} />{/* the field itself; fieldProps gives it id, name and the marks for a mistake. step = the size of one step. min and max = the smallest and the biggest value allowed */}
          <FieldError name="lat" error={error} id="zone-lat" />{/* the reason under the field, or nothing if the value is right (FormErrors.jsx) */}
        </div>{/* end of the field */}
        <div className="field">{/* longitude */}
          <label htmlFor="zone-lng">{t('admin.lng')}</label>{/* "Longitude" */}
          <input {...fieldProps('lng', error, undefined, 'zone-lng')} type="number" step="0.000001" min="-180" max="180" required value={form.lng} onChange={update} />{/* the field itself; fieldProps gives it id, name and the marks for a mistake. required = must not be empty. value = what is shown or chosen now */}
          <FieldError name="lng" error={error} id="zone-lng" />{/* the reason under the field, or nothing if the value is right (FormErrors.jsx) */}
        </div>{/* end of the field */}
      </div>{/* end of the row */}

      <div className="grid grid--2">{/* type and price side by side */}
        <div className="field">{/* type */}
          <label htmlFor="zone-type">{t('admin.type')}</label>{/* "Type" */}
          <select {...fieldProps('type', error, undefined, 'zone-type')} required value={form.type} onChange={update}>{/* the select itself; fieldProps gives it id, name and the marks for a mistake. <select> = a list from which one entry is chosen. onChange = the function that runs when the value changes */}
            {ZONE_TYPES.map((type) => ( // one option per type. (x) => y = a short function: it gets x and gives back y
              <option key={type} value={type}>{/* the key. key = a different value for each element of a list, so React can tell them apart */}
                {t(`zoneType.${type}`)}{/* the name */}
              </option> // end of the option
            ))}{/* end of the options: ) ends the result of the short function, ) ends ZONE_TYPES.map(, } ends the JavaScript part */}
          </select>{/* end of the select */}
          <FieldError name="type" error={error} id="zone-type" />{/* the reason under the field, or nothing if the value is right (FormErrors.jsx) */}
        </div>{/* end of the field */}
        <div className="field">{/* price */}
          <label htmlFor="zone-price">{t('admin.pricePerHour')}</label>{/* "Price per hour (KM)" */}
          <input // the field itself; fieldProps gives it id, name and the marks for a mistake
            {...fieldProps('pricePerHour', error, 'zone-price-hint', 'zone-price')} // id, name, aria attributes (2.4: + hint)
            type="number" // a number
            step="0.05" // 5 fening steps
            min="0" // not negative
            disabled={isFree || typeUnknown} // locked for free zones (2.5: and when the type is not known). || = or. disabled = grey and not usable while the condition is true
            value={isFree ? '0' : form.pricePerHour} // 0 for free zones. a ? b : c = if a is true take b, otherwise c
            onChange={update} // every key press is stored
          />{/* end of the input: /> ends <input ...; the / says that nothing stands inside it */}
          <span id="zone-price-hint" className="hint">{t('admin.priceHint')}</span>{/* 2.4: "Leave it empty if you do not know the price." */}
          <FieldError name="pricePerHour" error={error} id="zone-price" />{/* the reason under the field, or nothing if the value is right (FormErrors.jsx) */}
        </div>{/* end of the field */}
      </div>{/* end of the row */}

      <div className="field">{/* 2.5: who may park */}
        <label htmlFor="zone-access">{t('access.label')}</label>{/* "Who may park" */}
        <select {...fieldProps('access', error, undefined, 'zone-access')} required value={form.access} onChange={update}>{/* the select itself; fieldProps gives it id, name and the marks for a mistake */}
          {ZONE_ACCESS.map((access) => ( // one option per rule
            <option key={access} value={access}>{t(`access.${access}`)}</option> // e.g. "Customers only"
          ))}{/* end of the options: ) ends the result of the short function, ) ends ZONE_ACCESS.map(, } ends the JavaScript part */}
        </select>{/* end of the select */}
        <FieldError name="access" error={error} id="zone-access" />{/* the reason under the field, or nothing if the value is right (FormErrors.jsx) */}
      </div>{/* end of the field */}

      <div className="field">{/* time limit */}
        <label htmlFor="zone-limit">{t('admin.timeLimit')}</label>{/* "Time limit (minutes, empty = not entered)". t('name') takes the text from en.js or bs.js */}
        <input {...fieldProps('timeLimitMinutes', error, undefined, 'zone-limit')} type="number" step="1" min="1" value={form.timeLimitMinutes} onChange={update} />{/* the field itself; fieldProps gives it id, name and the marks for a mistake */}
        <FieldError name="timeLimitMinutes" error={error} id="zone-limit" />{/* the reason under the field, or nothing if the value is right (FormErrors.jsx) */}
      </div>{/* end of the field */}

      <fieldset className="field">{/* payment methods. <fieldset> = fields that belong together. className = the name(s) under which the CSS files describe the look: .field is in base.css */}
        <legend>{t('admin.paymentMethods')}</legend>{/* "Payment methods". <legend> = the title of a <fieldset> */}
        {PAYMENT_METHODS.map((method) => ( // one checkbox per method
          <label key={method} className="check">{/* clicking the text ticks the box. <label> = the text of a field; htmlFor names the id of that field */}
            <input // the checkbox. <input> = a field; "type" says which kind
              type="checkbox" // a checkbox
              name="paymentMethods" // the name of this value in the form
              value={method} // e.g. "cash"
              checked={form.paymentMethods.includes(method)} // ticked when chosen. .includes() = is it in there?. checked = is the box ticked?
              onChange={(e) => togglePayment(method, e.target.checked)} // add or remove
            />{' '}{/* a space: /> ends <input ...; the / says that nothing stands inside it, } ends the JavaScript part, {' '} = a real space */}
            <span>{t(`payment.${method}`)}</span>{/* e.g. "Cash". <span> = a small piece inside a line. `text ${value}` = a text with values put into it */}
          </label> // end of the checkbox
        ))}{/* end of the checkboxes: ) ends the result of the short function, ) ends PAYMENT_METHODS.map(, } ends the JavaScript part */}
      </fieldset>{/* end of the payment methods */}

      <div className="field">{/* 2.2: how to pay. <div> = a plain box that groups other elements */}
        <label htmlFor="zone-payment-note">{t('pay.noteLabel')}</label>{/* "How to pay (optional)". htmlFor = the id of the field this label belongs to */}
        <textarea // the text area. <textarea> = a field with several lines
          {...fieldProps('paymentNote', error, 'zone-payment-note-hint', 'zone-payment-note')} // id, name, aria + hint. {...x} hands over all values of an object at once
          rows={2} // two lines high
          maxLength={300} // same limit as the API. maxLength = the most letters one can type
          value={form.paymentNote} // current text. value = what is shown or chosen now
          onChange={update} // every key press is stored
        />{/* end of the text area: /> ends <textarea ...; the / says that nothing stands inside it */}
        <span id="zone-payment-note-hint" className="hint">{t('pay.noteHint')}</span>{/* "e.g. 1 KM per hour, cash or card at the machine by the entrance.". id = a name that exists only once on the page */}
        <FieldError name="paymentNote" error={error} id="zone-payment-note" />{/* the reason under the field, or nothing if the value is right (FormErrors.jsx). <FieldError> is our own component from FormErrors.jsx; the names after it are the values it gets */}
      </div>{/* end of the field */}

      <label className="check field">{/* accessible checkbox */}
        <input type="checkbox" name="isAccessible" checked={form.isAccessible} onChange={update} /> <span aria-hidden="true">♿</span>{' '}{/* checkbox + symbol. onChange = the function that runs when the value changes. aria-hidden = screen readers skip it */}
        <span>{t('admin.isAccessible')}</span>{/* "Has accessible spots" */}
      </label>{/* end of the checkbox */}
      <div className="field">{/* 2.1: number of accessible spots */}
        <label htmlFor="zone-accessible-spots">{t('admin.accessibleSpots')}</label>{/* "Number of accessible spots (empty = not known)" */}
        <input // the field itself; fieldProps gives it id, name and the marks for a mistake
          {...fieldProps('accessibleSpots', error, 'zone-accessible-hint', 'zone-accessible-spots')} // id, name, aria + hint
          type="number" // a number
          step="1" // whole numbers. step = the size of one step
          min="1" // at least 1. min and max = the smallest and the biggest value allowed
          max="500" // same limit as the API
          disabled={!form.isAccessible} // only for zones with accessible spots. ! = not
          value={form.isAccessible ? form.accessibleSpots : ''} // empty when not accessible
          onChange={update} // every key press is stored
        />{/* end of the input: /> ends <input ...; the / says that nothing stands inside it */}
        <span id="zone-accessible-hint" className="hint">{t('admin.accessibleSpotsHint')}</span>{/* "Only used when ... is ticked." */}
        <FieldError name="accessibleSpots" error={error} id="zone-accessible-spots" />{/* the reason under the field, or nothing if the value is right (FormErrors.jsx) */}
      </div>{/* end of the field */}
      <label className="check field">{/* ramp checkbox */}
        <input type="checkbox" name="hasRamp" checked={form.hasRamp} onChange={update} /> <span aria-hidden="true">⊘</span>{' '}{/* checkbox + symbol */}
        <span>{t('admin.hasRamp')}</span>{/* "Has a ramp (can be closed)" */}
      </label>{/* end of the checkbox */}

      <div className="button-row">{/* buttons */}
        <button type="submit" className="btn" disabled={saving}>{/* save. <button> = something to press; type="button" keeps it from sending a form. disabled = grey and not usable while the condition is true */}
          {t('admin.save')}{/* "Save zone" */}
        </button>{/* end of the button */}
        <button type="button" className="btn btn--ghost" onClick={onCancel}>{/* cancel. onClick = the function that runs after a click */}
          {t('admin.cancel')}{/* "Cancel" */}
        </button>{/* end of the button */}
      </div>{/* end of the buttons */}
    </form> // end of the form
  ); // end of return: ) ends what return gives back, the semicolon ends the command
} // end of ZoneForm: } ends the function ZoneForm

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

export default function AdminPage() { // App.jsx shows it at the address /admin, inside <RequireAuth>. export default = the main thing of this file; it is imported without { }
  const { t } = useI18n(); // t('name') gives a text in the chosen language (client/src/i18n/I18nContext.jsx). const { a, b } = x takes the parts a and b out of the object x
  const { user } = useAuth(); // the logged-in user, from AuthContext.jsx
  const showToast = useToast(); // showToast(text, type) shows a small message at the bottom of the screen (client/src/context/ToastContext.jsx)
  const { formatPrice, formatDate, errorMessage } = useFormat(); // functions that write times, prices, distances and errors as text (client/src/hooks/useFormat.js)
  usePageTitle(t('admin.title')); // usePageTitle writes it into the tab of the browser. t('name') takes the text from en.js or bs.js

  const [zones, setZones] = useState([]); // empty until the first answer has arrived. useState keeps a value between two drawings: [the value, the function that changes it]; changing it draws the component again. [a, b] = takes the first and the second element out of a list
  const [areas, setAreas] = useState([]); // the field "Area" suggests them
  const [problems, setProblems] = useState([]); // empty until the first answer has arrived
  const [problemFilter, setProblemFilter] = useState(''); // the select "Show" above the table
  const [form, setForm] = useState(EMPTY_ZONE); // what stands in the form
  const [formError, setFormError] = useState(null); // null = no error
  const [saving, setSaving] = useState(false); // true switches the button off
  const [flyTarget, setFlyTarget] = useState(null); // FlyTo above moves the map there
  const [exportMonth, setExportMonth] = useState(currentMonth); // useState calls currentMonth once; the text looks like "2026-12"
  const [exporting, setExporting] = useState(false); // true switches both buttons off
  const [updatingId, setUpdatingId] = useState(null); // null = none; otherwise the number of the report. const = a name whose value is set once
  const formTitleRef = useRef(null); // gets the focus when a zone is edited. useRef = a box whose content (.current) stays the same between two drawings
  const exportMonthRef = useRef(null); // gets the focus if no month was chosen

  const isAdmin = user?.role === 'admin'; // ?. in case nobody is logged in; the server checks it again for every request. === = is exactly the same

  const loadZones = useCallback(async () => { // called at the start and after every change. useCallback keeps the same function until something in the list at its end changes. (x) => y = a short function: it gets x and gives back y
    const result = await zonesApi.list(); // GET /api/zones without filters. await = wait for the answer before going on
    setZones(result.zones); // the table, the map and the three sections below get them
    setAreas(result.areas); // the server sends the list together with the zones
  }, []); // [] = always the same function

  const loadProblems = useCallback(async () => { // called at the start, for another filter and after deleting a zone
    setProblems((await problemReports.list(problemFilter || undefined)).reports); // GET /api/problem-reports?status=...; '' || undefined leaves "status" out
  }, [problemFilter]); // the function uses this value

  useEffect(() => { // an effect, because loading data is not part of drawing. useEffect runs this function after drawing; the list at its end says when to run it again
    if (isAdmin) loadZones().catch((err) => showToast(errorMessage(err), 'error')); // only an admin may load; .catch shows the red message at the bottom
  }, [isAdmin, loadZones]); // on purpose only these two: the functions for messages do not change

  useEffect(() => { // an effect, because loading data is not part of drawing
    if (isAdmin) loadProblems().catch((err) => showToast(errorMessage(err), 'error')); // the same as above
  }, [isAdmin, loadProblems]); // loadProblems changes together with the filter

  if (!isAdmin) { // ! = not: a driver has opened the address by hand
    return ( // a message
      <div className="container">{/* keeps the page from becoming too wide on big screens. <div> = a plain box that groups other elements. className = the name(s) under which the CSS files describe the look: .container is in base.css */}
        <h1>{t('admin.title')}</h1>{/* "Admin panel". <h1> = the most important heading; every page has exactly one */}
        <p className="form-error">{t('admin.forbidden')}</p>{/* "This page is only for ...". <p> = a paragraph */}
      </div> // end of the page
    ); // end of return: ) ends what return gives back, the semicolon ends the command
  } // end of the role check: } ends the "if" part

  // ----- zones -------------------------------------------------------------
  function resetForm() { // used by "Cancel" and after saving
    setForm(EMPTY_ZONE); // the constant from above
    setFormError(null); // the red marks disappear
  } // end of resetForm: } ends the function resetForm

  function editZone(zone) { // called by the button in the table
    setFormError(null); // marks of an earlier mistake disappear
    setForm({ // String() and '' because the fields work with text
      id: zone.id, // a number means "change", null means "new"
      name: zone.name, // the text of the field
      area: zone.area ?? '', // ?? '' = an empty field if nothing is known
      lat: String(zone.lat), // number -> text. String() makes text out of a value
      lng: String(zone.lng), // number -> text
      type: zone.type, // the word, e.g. 'paid'
      access: zone.access, // the word, e.g. 'customers'
      pricePerHour: zone.pricePerHour === null ? '' : String(zone.pricePerHour), // an empty field and not 0, because 0 means free. a ? b : c = if a is true take b, otherwise c
      timeLimitMinutes: zone.timeLimitMinutes ? String(zone.timeLimitMinutes) : '', // an empty field if there is no limit
      paymentMethods: zone.paymentMethods, // a list of words
      paymentNote: zone.paymentNote ?? '', // ?? '' = an empty field if there is no note
      isAccessible: zone.isAccessible, // true or false
      accessibleSpots: zone.accessibleSpots ? String(zone.accessibleSpots) : '', // an empty field if the number is not known
      hasRamp: zone.hasRamp, // true or false
    }); // end of setForm: } ends the object, ) ends setForm(, the semicolon ends the command
    setFlyTarget({ lat: zone.lat, lng: zone.lng }); // a new object, so FlyTo notices it in every case
    formTitleRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }); // the form is above the table, so the page has to move
    formTitleRef.current?.focus({ preventScroll: true }); // preventScroll, because the line above is already scrolling. .focus() puts the keyboard on this element
  } // end of editZone: } ends the function editZone

  /**
   * The JSON shape the API expects.
   * @returns {object} the zone data
   */
  function zonePayload() { // only used by saveZone below
    return { // an object with the names that the server knows (server/controllers/zonesController.js). return = the result of the function
      name: form.name, // the server cuts off spaces
      area: form.area.trim() || null, // trim() cuts off spaces; an empty text becomes null. .trim() cuts off spaces at both ends
      lat: form.lat, // the server turns the text into a number and checks it
      lng: form.lng, // the server turns the text into a number and checks it
      type: form.type, // one of ZONE_TYPES
      access: form.access, // one of ZONE_ACCESS
      pricePerHour: form.type === 'free' ? 0 : form.type === 'unknown' || form.pricePerHour === '' ? null : form.pricePerHour, // two questions in one line: free -> 0; not known or empty -> null; otherwise the typed price. === = is exactly the same
      timeLimitMinutes: form.timeLimitMinutes || null, // '' || null = null
      paymentMethods: form.paymentMethods, // a list of words
      paymentNote: form.paymentNote.trim() || null, // an empty text becomes null
      isAccessible: form.isAccessible, // true or false
      accessibleSpots: form.isAccessible && form.accessibleSpots ? form.accessibleSpots : null, // only if the box is ticked AND a number was typed. && = and
      hasRamp: form.hasRamp, // true or false
    }; // end of the data: } ends the object, the semicolon ends the command
  } // end of zonePayload: } ends the function zonePayload

  async function saveZone(event) { // the event "submit": the button was clicked or Enter was pressed. async = a function that may wait with await; it gives back a promise
    event.preventDefault(); // the browser would otherwise load the page again. preventDefault() stops what the browser would normally do
    setFormError(null); // a new try begins
    setSaving(true); // so it cannot be sent twice
    try { // without a connection, for example; then "catch" below takes over. try = if something goes wrong in here, catch takes over
      if (form.id) await zonesApi.update(form.id, zonePayload()); // PUT /api/zones/:id. await = wait for the answer before going on. if (condition) = do it only when the condition is true
      else await zonesApi.create(zonePayload()); // POST /api/zones
      showToast(t('admin.saved'), 'success'); // the green message at the bottom. t('name') takes the text from en.js or bs.js
      resetForm(); // ready for the next zone
      await loadZones(); // the table and the map show the change
    } catch (err) { // e.g. invalid values
      setFormError(err); // the fields with mistakes become red
    } finally { // finally runs after success and after an error
      setSaving(false); // the button works again
    } // end of try/catch/finally: } ends the "finally" part
  } // end of saveZone: } ends the function saveZone

  async function deleteZone(zone) { // the red button in a line of the table
    if (!window.confirm(t('admin.confirmDelete', { name: zone.name }))) return; // window.confirm shows a question of the browser; "Cancel" gives false. ! = not
    try { // without a connection, for example; then "catch" below takes over
      await zonesApi.remove(zone.id); // DELETE /api/zones/:id
      showToast(t('admin.deleted'), 'success'); // the green message at the bottom
      if (form.id === zone.id) resetForm(); // one cannot save a zone that no longer exists
      await Promise.all([loadZones(), loadProblems()]); // Promise.all loads both together; the database has deleted the reports of the zone as well
    } catch (err) { // err = the error, with a code and a message (client/src/services/api.js)
      showToast(errorMessage(err), 'error'); // the red message at the bottom
    } // end of try/catch: } ends the "catch" part
  } // end of deleteZone: } ends the function deleteZone

  // ----- problem reports ---------------------------------------------------
  async function changeProblemStatus(report, status) { // called by the select in a line of the table
    setUpdatingId(report.id); // only this one select becomes grey
    try { // without a connection, for example; then "catch" below takes over
      await problemReports.updateStatus(report.id, status); // PATCH /api/problem-reports/:id
      showToast(t('admin.statusUpdated'), 'success'); // the green message at the bottom
      if (problemFilter) await loadProblems(); // a solved report must leave the list "Open"
      else setProblems((list) => list.map((p) => (p.id === report.id ? { ...p, status } : p))); // map copies the list and changes only this one report; { ...p, status } = copy with a new status. a ? b : c = if a is true take b, otherwise c. .map() makes a new list by doing something with every element
    } catch (err) { // err = the error, with a code and a message (client/src/services/api.js)
      showToast(errorMessage(err), 'error'); // the red message at the bottom
    } finally { // finally runs after success and after an error
      setUpdatingId(null); // the select works again
    } // end of try/catch/finally: } ends the "finally" part
  } // end of changeProblemStatus: } ends the function changeProblemStatus

  // ----- CSV export --------------------------------------------------------
  async function downloadCsv(type) { // type is 'problems' or 'zones'
    if (!exportMonth) { // the field for the month is empty
      exportMonthRef.current?.focus(); // so the admin sees what is missing. ?. = stop without an error if the part before it is missing. .focus() puts the keyboard on this element
      return; // leaves the function
    } // end of the check: } ends the "if" part
    setExporting(true); // so the file is not loaded twice
    try { // without a connection, for example; then "catch" below takes over
      const { blob, filename } = await admin.exportCsv(type, exportMonth); // GET /api/admin/export; blob = the content of the file, filename = its name from the server. const { a, b } = x takes the parts a and b out of the object x
      const url = URL.createObjectURL(blob); // looks like "blob:http://..." and works only in this tab
      const link = document.createElement('a'); // a browser saves a file only through a link, so we make one
      link.href = url; // the temporary address
      link.download = filename; // the attribute "download" says: save it under this name
      document.body.append(link); // some browsers ignore links that are not in the page
      link.click(); // as if the admin had clicked it
      link.remove(); // it has done its job
      URL.revokeObjectURL(url); // the temporary address is not needed any more
    } catch (err) { // err = the error, with a code and a message (client/src/services/api.js)
      showToast(errorMessage(err), 'error'); // the red message at the bottom
    } finally { // finally runs after success and after an error
      setExporting(false); // the buttons work again
    } // end of try/catch/finally: } ends the "finally" part
  } // end of downloadCsv: } ends the function downloadCsv

  const pickPosition = (lat, lng) => setForm((f) => ({ ...f, lat, lng })); // PickOnClick above calls it with two texts. ... = copy all parts into here. (x) => y = a short function: it gets x and gives back y
  const pickLat = Number.parseFloat(form.lat); // parseFloat('') gives NaN ("not a number")
  const pickLng = Number.parseFloat(form.lng); // the same for the longitude
  const hasPick = Number.isFinite(pickLat) && Number.isFinite(pickLng); // isFinite is false for NaN, so no pin is drawn before both numbers are there. Number.isFinite = is it a real number?. && = and

  return ( // everything inside the brackets appears on the screen
    <div className="container">{/* keeps the page from becoming too wide on big screens. <div> = a plain box that groups other elements. className = the name(s) under which the CSS files describe the look: .container is in base.css */}
      <h1>{t('admin.title')}</h1>{/* "Admin panel". <h1> = the most important heading; every page has exactly one. { } inside the tags = here JavaScript begins, and its result is shown */}

      <AdminDashboard />{/* 2.2: today at a glance. <AdminDashboard> is our own component from AdminDashboard.jsx; the names after it are the values it gets */}

      <section className="card" aria-labelledby="zones-title">{/* zones: form + map + table. <section> = a part of the page with its own heading. aria-labelledby = the id of the text that gives this part its name */}
        <h2 id="zones-title">{t('admin.zones')}</h2>{/* "Zones". t('name') takes the text from en.js or bs.js. <h2> = a heading one level below <h1> */}
        <div className="grid grid--2">{/* form and map side by side */}
          <ZoneForm // the form. <ZoneForm> is written further up in this file
            areas={areas} // 2.4: suggestions
            form={form} // values
            setForm={setForm} // setter
            error={formError} // what went wrong
            saving={saving} // busy
            onSubmit={saveZone} // save. onSubmit = the function that runs when the form is sent
            onCancel={resetForm} // cancel
            titleRef={formTitleRef} // heading ref
          />{/* end of the form: /> ends <ZoneForm ...; the / says that nothing stands inside it */}
          <div>{/* map column */}
            <p className="hint">{t('admin.pickOnMap')}</p>{/* "Tip: click on the map ...". <p> = a paragraph */}
            <div role="region" aria-label={t('map.mapLabel')}>{/* named map region. role = tells screen readers what this is. aria-label = the name that screen readers say */}
              <MapContainer center={ILIDZA_CENTER} zoom={ILIDZA_ZOOM} className="map map--small">{/* the map (2.4: all of Ilidža). MapContainer (react-leaflet) = the map itself. center = [latitude, longitude] of the middle */}
                <TileLayer url={TILE_URL} attribution={TILE_ATTRIBUTION} maxZoom={19} />{/* the pictures of the map come from OpenStreetMap; {z}/{x}/{y} is filled in by Leaflet. TileLayer = the pictures of the map */}
                <PickOnClick onPick={pickPosition} />{/* click to pick. <PickOnClick> is written further up in this file */}
                <FlyTo target={flyTarget} />{/* follow the edited zone. <FlyTo> is written further up in this file. target = the place to move to: an object with lat and lng, or null */}
                {zones.map((z) => ( // a dot per existing zone
                  <CircleMarker key={z.id} center={[z.lat, z.lng]} radius={6} className="admin-zone-dot">{/* small dot. CircleMarker = a circle whose size is given in pixels. key = a different value for each element of a list, so React can tell them apart */}
                    <Tooltip>{z.name}</Tooltip>{/* name on hover. Tooltip = a small text next to the mouse */}
                  </CircleMarker> // end of the dot
                ))}{/* end of the dots: ) ends the result of the short function, ) ends zones.map(, } ends the JavaScript part */}
                {hasPick && <Marker position={[pickLat, pickLng]} icon={PICK_ICON} keyboard={false} />}{/* the picked position. condition && something = draw it only if the condition is true. Marker (react-leaflet) = a sign on the map */}
              </MapContainer>{/* end of the map */}
            </div>{/* end of the region */}
          </div>{/* end of the map column */}
        </div>{/* end of the row */}

        <div className="table-wrap">{/* on a narrow screen only the table moves sideways, not the whole page */}
          <table>{/* all zones. <table> = rows and columns */}
            <caption className="visually-hidden">{t('admin.zones')}</caption>{/* table name for screen readers. <caption> = the title of the table */}
            <thead>{/* the titles of the columns. <thead> = the rows with the titles */}
              <tr>{/* the row with the titles. <tr> = one row */}
                <th scope="col">{t('admin.name')}</th>{/* "Name". <th> = a title cell; scope says if it belongs to the column or the row */}
                <th scope="col">{t('area.label')}</th>{/* 2.4: "Area" */}
                <th scope="col">{t('admin.type')}</th>{/* "Type" */}
                <th scope="col" className="num">{/* right-aligned */}
                  {t('panel.price')}{/* "Price" */}
                </th>{/* end of the cell */}
                <th scope="col">{t('panel.status')}</th>{/* "Current status" */}
                <th scope="col">{t('admin.actions')}</th>{/* "Actions" */}
              </tr>{/* end of the header row */}
            </thead>{/* end of the header */}
            <tbody>{/* the rows with the data. <tbody> = the rows with the data */}
              {zones.map((z) => ( // one row per zone. .map() makes a new list by doing something with every element
                <tr key={z.id}>{/* the row */}
                  <th scope="row">{/* the name is the row header */}
                    {z.isAccessible && <span aria-hidden="true">♿ </span>}{/* accessible symbol. <span> = a small piece inside a line. aria-hidden = screen readers skip it */}
                    {z.hasRamp && <span aria-hidden="true">⊘ </span>}{/* ramp symbol */}
                    {z.name}{/* the name */}
                  </th>{/* end of the header cell */}
                  <td>{z.area ?? t('panel.notEntered')}</td>{/* 2.4: area or "Not entered yet". <td> = a normal cell */}
                  <td>{/* type */}
                    <TypeTag type={z.type} />{z.access !== 'public' && ' '}{/* "Paid" ... (2.5: and a space). <TypeTag> is our own component from StatusBadge.jsx; the names after it are the values it gets. !== = is not the same */}
                    <AccessTag access={z.access} />{/* 2.5: "Customers only" (nothing for public zones). <AccessTag> is our own component from StatusBadge.jsx; the names after it are the values it gets */}
                  </td>{/* end of the cell */}
                  <td className="num">{formatPrice(z.pricePerHour)}</td>{/* price */}
                  <td>{/* status */}
                    <StatusBadge status={z.status} current />{/* "Free" ... <StatusBadge> is our own component from StatusBadge.jsx; the names after it are the values it gets */}
                  </td>{/* end of the cell */}
                  <td>{/* actions */}
                    <div className="cell-actions">{/* the buttons stand next to each other and go to a new line if there is no space */}
                      <button // edit button. <button> = something to press; type="button" keeps it from sending a form
                        type="button" // without type="button" a button inside a form would send the form
                        className="btn btn--small btn--secondary" // small grey button. className = the name(s) under which the CSS files describe the look: .btn is in base.css and components.css
                        aria-label={`${t('admin.edit')}: ${z.name}`} // "Edit: IUS". `text ${value}` = a text with values put into it
                        onClick={() => editZone(z)} // fill the form. onClick = the function that runs after a click. (x) => y = a short function: it gets x and gives back y
                      >{/* end of the opening tag: > ends the first tag of <button>; what follows stands inside it */}
                        {t('admin.edit')}{/* "Edit". t('name') takes the text from en.js or bs.js */}
                      </button>{/* end of the button */}
                      <button // delete button
                        type="button" // without type="button" a button inside a form would send the form
                        className="btn btn--small btn--danger" // small red button
                        aria-label={`${t('admin.delete')}: ${z.name}`} // "Delete: IUS"
                        onClick={() => deleteZone(z)} // asks first and then deletes
                      >{/* end of the opening tag: > ends the first tag of <button>; what follows stands inside it */}
                        {t('admin.delete')}{/* "Delete" */}
                      </button>{/* end of the button */}
                    </div>{/* end of the buttons */}
                  </td>{/* end of the actions */}
                </tr> // end of the row
              ))}{/* end of the rows: ) ends the result of the short function, ) ends zones.map(, } ends the JavaScript part */}
            </tbody>{/* end of the body */}
          </table>{/* end of the table */}
        </div>{/* end of the wrapper */}
      </section>{/* end of the zones card */}

      <PayPointsAdmin zones={zones} />{/* 2.2: places to pay. <PayPointsAdmin> is our own component from PayPointsAdmin.jsx; the names after it are the values it gets */}
      <RampScheduleAdmin zones={zones} />{/* 2.1: ramp schedule. <RampScheduleAdmin> is our own component from RampScheduleAdmin.jsx; the names after it are the values it gets */}
      <AlertsAdmin zones={zones} />{/* 2.1: announcements. <AlertsAdmin> is our own component from AlertsAdmin.jsx; the names after it are the values it gets */}

      <section className="card" aria-labelledby="problems-title">{/* problem reports. <section> = a part of the page with its own heading. aria-labelledby = the id of the text that gives this part its name */}
        <h2 id="problems-title">{t('admin.problems')}</h2>{/* "Problem reports". <h2> = a heading one level below <h1>. id = a name that exists only once on the page */}
        <div className="field filters__inline">{/* status filter. <div> = a plain box that groups other elements */}
          <label htmlFor="problem-filter">{t('admin.filterStatus')}</label>{/* "Show". <label> = the text of a field; htmlFor names the id of that field */}
          <select id="problem-filter" value={problemFilter} onChange={(e) => setProblemFilter(e.target.value)}>{/* the filter. <select> = a list from which one entry is chosen. value = what is shown or chosen now */}
            <option value="">{t('admin.all')}</option>{/* "All". <option> = one entry; value is what the program gets */}
            {PROBLEM_STATUSES.map((s) => ( // one option per status
              <option key={s} value={s}>{/* the key. key = a different value for each element of a list, so React can tell them apart */}
                {t(`problemStatus.${s}`)}{/* the name */}
              </option> // end of the option
            ))}{/* end of the options: ) ends the result of the short function, ) ends PROBLEM_STATUSES.map(, } ends the JavaScript part */}
          </select>{/* end of the select */}
        </div>{/* end of the filter */}
        <div className="table-wrap">{/* on a narrow screen only the table moves sideways, not the whole page */}
          <table id="problems-table">{/* the reports. <table> = rows and columns */}
            <caption className="visually-hidden">{t('admin.problems')}</caption>{/* table name for screen readers. <caption> = the title of the table */}
            <thead>{/* the titles of the columns. <thead> = the rows with the titles */}
              <tr>{/* the row with the titles. <tr> = one row */}
                <th scope="col">{t('admin.date')}</th>{/* "Date". <th> = a title cell; scope says if it belongs to the column or the row */}
                <th scope="col">{t('admin.zone')}</th>{/* "Zone" */}
                <th scope="col">{t('admin.category')}</th>{/* "Category" */}
                <th scope="col">{t('admin.description')}</th>{/* "Description" */}
                <th scope="col">{t('admin.reporter')}</th>{/* "Reporter" */}
                <th scope="col">{t('admin.status')}</th>{/* "Status" */}
              </tr>{/* end of the header row */}
            </thead>{/* end of the header */}
            <tbody>{/* the rows with the data. <tbody> = the rows with the data */}
              {problems.length === 0 && ( // no reports. condition && something = draw it only if the condition is true. === = is exactly the same
                <tr>{/* one row for the whole table */}
                  <td colSpan={6} className="muted">{/* across all columns. colSpan = the cell is as wide as that many columns */}
                    {t('admin.noProblems')}{/* "No problem reports." */}
                  </td>{/* end of the cell */}
                </tr> // end of the row
              )}{/* end of the empty check: ) ends the group, } ends the JavaScript part */}
              {problems.map((p) => ( // one row per report. .map() makes a new list by doing something with every element
                <tr key={p.id}>{/* the row */}
                  <td>{formatDate(p.createdAt, true)}</td>{/* date and time. <td> = a normal cell */}
                  <td>{/* zone */}
                    <Link to={`/zones/${p.zoneId}`}>{p.zoneName}</Link>{/* link to the zone. Link (react-router-dom) = a link that changes the page without loading it again; "to" is the address */}
                  </td>{/* end of the cell */}
                  <td>{t(`category.${p.category}`)}</td>{/* category */}
                  <td className="description-cell">{p.description}</td>{/* React escapes text, so descriptions cannot inject HTML */}
                  <td>{/* reporter */}
                    {p.reporterName}{/* name */}
                    <br />{/* new line. <br /> = go to the next line */}
                    <span className="muted">{p.reporterEmail}</span>{/* e-mail. <span> = a small piece inside a line. className = the name(s) under which the CSS files describe the look: .muted is in base.css */}
                  </td>{/* end of the cell */}
                  <td>{/* status */}
                    <label htmlFor={`problem-status-${p.id}`} className="visually-hidden">{/* each select has its own hidden label. `text ${value}` = a text with values put into it */}
                      {`${t('admin.status')}: ${p.zoneName}`}{/* e.g. "Status: IUS Parking A". t('name') takes the text from en.js or bs.js */}
                    </label>{/* end of the label */}
                    <select // the status select
                      id={`problem-status-${p.id}`} // linked to the label
                      value={p.status} // current status
                      disabled={updatingId === p.id} // while saving. disabled = grey and not usable while the condition is true
                      onChange={(e) => changeProblemStatus(p, e.target.value)} // save the new status. onChange = the function that runs when the value changes. (x) => y = a short function: it gets x and gives back y
                    >{/* end of the opening tag: > ends the first tag of <select>; what follows stands inside it */}
                      {PROBLEM_STATUSES.map((s) => ( // one option per status
                        <option key={s} value={s}>{/* the key */}
                          {t(`problemStatus.${s}`)}{/* the name */}
                        </option> // end of the option
                      ))}{/* end of the options: ) ends the result of the short function, ) ends PROBLEM_STATUSES.map(, } ends the JavaScript part */}
                    </select>{/* end of the select */}
                  </td>{/* end of the cell */}
                </tr> // end of the row
              ))}{/* end of the rows: ) ends the result of the short function, ) ends problems.map(, } ends the JavaScript part */}
            </tbody>{/* end of the body */}
          </table>{/* end of the table */}
        </div>{/* end of the wrapper */}
      </section>{/* end of the problems card */}

      <ProblemMapAdmin />{/* 2.2: where problems happen. <ProblemMapAdmin> is our own component from ProblemMapAdmin.jsx; the names after it are the values it gets */}

      <section className="card" aria-labelledby="export-title">{/* monthly CSV export. <section> = a part of the page with its own heading. aria-labelledby = the id of the text that gives this part its name */}
        <h2 id="export-title">{t('admin.export')}</h2>{/* "Monthly municipality report". <h2> = a heading one level below <h1>. id = a name that exists only once on the page */}
        <p className="muted">{t('admin.exportDesc')}</p>{/* a sentence that explains this part. <p> = a paragraph */}
        <div className="field filters__inline">{/* month. <div> = a plain box that groups other elements */}
          <label htmlFor="export-month">{t('admin.month')}</label>{/* "Month". <label> = the text of a field; htmlFor names the id of that field */}
          <input // the month input. <input> = a field; "type" says which kind
            ref={exportMonthRef} // focus it when empty. ref = connects the element with a box made by useRef
            id="export-month" // connects it with its <label>
            type="month" // the browser shows a choice of months
            required // tells screen readers that it must not be empty. required = must not be empty
            value={exportMonth} // the field always shows what is stored. value = what is shown or chosen now
            onChange={(e) => setExportMonth(e.target.value)} // the chosen month as text, e.g. "2026-12"
          />{/* end of the input: /> ends <input ...; the / says that nothing stands inside it */}
        </div>{/* end of the field */}
        <div className="button-row">{/* buttons */}
          <button type="button" className="btn" disabled={exporting} onClick={() => downloadCsv('problems')}>{/* problems CSV. <button> = something to press; type="button" keeps it from sending a form. onClick = the function that runs after a click */}
            {t('admin.exportProblems')}{/* "Download problem reports (CSV)" */}
          </button>{/* end of the button */}
          <button type="button" className="btn btn--secondary" disabled={exporting} onClick={() => downloadCsv('zones')}>{/* zones CSV */}
            {t('admin.exportZones')}{/* "Download zone statistics (CSV)" */}
          </button>{/* end of the button */}
        </div>{/* end of the buttons */}
      </section>{/* end of the export card */}
    </div> // end of the page
  ); // end of return: ) ends what return gives back, the semicolon ends the command
} // end of AdminPage: } ends the function AdminPage
