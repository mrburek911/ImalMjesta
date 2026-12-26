/**
 * ReportPage.jsx - problem report form (/report): zone, category,
 * description. 2.3: no photo, and reports are about the place only (never
 * about other people). Pre-selects the zone from ?zone=ID and the
 * category from ?category=... Only reachable when logged in (wrapped in
 * <RequireAuth> in App.jsx).
 *
 * Uses: client/src/components/FormErrors.jsx, client/src/components/OfflineBanner.jsx,
 *    client/src/context/ConnectionContext.jsx, client/src/context/ToastContext.jsx,
 *    client/src/hooks/useFormat.js, client/src/hooks/usePageTitle.js,
 *    client/src/i18n/I18nContext.jsx, client/src/services/api.js
 * Used by: client/src/App.jsx
 */
import { useCallback, useEffect, useRef, useState } from 'react'; // tools of React for components. useCallback = remembers a function, useEffect = does something after drawing, useRef = a box that keeps its content, useState = keeps a value between two drawings. import { a } from file = take the part with the name a out of that file
import { useSearchParams } from 'react-router-dom'; // the ?query of the address. useSearchParams = what stands behind "?" in the address
import { zones as zonesApi, problemReports } from '../services/api.js'; // the API. "a as b" = use it here under the name b
import { useI18n } from '../i18n/I18nContext.jsx'; // the texts in Bosnian and English
import { useToast } from '../context/ToastContext.jsx'; // small messages at the bottom of the screen
import useFormat from '../hooks/useFormat.js'; // turns errors into sentences. without { } = the main thing ("export default") of that file
import usePageTitle from '../hooks/usePageTitle.js'; // writes the title of the browser tab
import { useOnline, useOnReconnect } from '../context/ConnectionContext.jsx'; // 2.4: online / offline
import { OfflineNote } from '../components/OfflineBanner.jsx'; // 2.4: "Reporting needs an internet connection."
import { FieldError, FormErrorSummary, fieldProps } from '../components/FormErrors.jsx'; // messages for mistakes in a form that screen readers can read too

const FIELDS = ['zoneId', 'category', 'description']; // the summary of errors looks at exactly these fields. const = a name whose value is set once
const CATEGORY_GROUPS = [ // the select shows the categories under three headings
  { label: 'report.accessibleGroup', values: ['accessible_blocked'] }, // one category
  { label: 'report.priceGroup', values: ['broken_meter', 'missing_sign', 'unclear_pricing'] }, // three categories
  { label: 'report.otherGroup', values: ['other'] }, // for everything that fits nowhere else
]; // end of CATEGORY_GROUPS: ] ends the list, the semicolon ends the command
const ALL_CATEGORIES = CATEGORY_GROUPS.flatMap((g) => g.values); // flatMap takes the lists out of the groups and makes one list of them. (x) => y = a short function: it gets x and gives back y

/**
 * The starting values of the form.
 * @param {URLSearchParams} searchParams the address query
 * @returns {{zoneId: string, category: string, description: string}} the values
 */
function emptyForm(searchParams) { // only used in this file
  const category = searchParams.get('category'); // null if the address has no ?category=
  return { // the object for the form. return = the result of the function
    zoneId: /^[1-9]\d*$/.test(searchParams.get('zone') ?? '') ? searchParams.get('zone') : '', // the pattern allows only whole numbers without a zero in front; condition ? this : that. .test() = does the text fit the pattern?. /.../ = a pattern that a text can be compared with
    category: ALL_CATEGORIES.includes(category) ? category : ALL_CATEGORIES[0], // so nobody can bring an invented category in through the address. .includes() = is it in there?
    description: '', // the user writes it
  }; // end of the values: } ends the object, the semicolon ends the command
} // end of emptyForm: } ends the function emptyForm

export default function ReportPage() { // App.jsx shows it at the address /report, inside <RequireAuth>. export default = the main thing of this file; it is imported without { }
  const { t } = useI18n(); // t('name') gives a text in the chosen language (client/src/i18n/I18nContext.jsx). const { a, b } = x takes the parts a and b out of the object x
  const showToast = useToast(); // showToast(text, type) shows a small message at the bottom of the screen (client/src/context/ToastContext.jsx)
  const { errorMessage } = useFormat(); // errorMessage(err) turns an error into a sentence (client/src/hooks/useFormat.js)
  const [searchParams] = useSearchParams(); // what stands behind the "?" in the address. [a, b] = takes the first and the second element out of a list
  const [zoneOptions, setZoneOptions] = useState([]); // filled by loadZones below. useState keeps a value between two drawings: [the value, the function that changes it]; changing it draws the component again
  const [form, setForm] = useState(() => emptyForm(searchParams)); // () => ... = calculated only once, at the start
  const [error, setError] = useState(null); // null = no error
  const [submitting, setSubmitting] = useState(false); // true switches the button off
  const [sent, setSent] = useState(false); // true shows the thank-you box instead of the form
  const successRef = useRef(null); // gets the focus after sending. useRef = a box whose content (.current) stays the same between two drawings
  const zoneSelectRef = useRef(null); // gets the focus for the next report
  const online = useOnline(); // 2.4: true or false (client/src/context/ConnectionContext.jsx)
  usePageTitle(t('report.title')); // usePageTitle writes it into the tab of the browser. t('name') takes the text from en.js or bs.js

  const loadZones = useCallback(() => { // called at the start and when the connection is back. useCallback keeps the same function until something in the list at its end changes
    zonesApi // the object "zones" of client/src/services/api.js, here under the name zonesApi
      .list() // GET /api/zones without filters
      .then((result) => setZoneOptions(result.zones)) // one <option> for each zone below. .then() runs when the answer is there
      .catch((err) => showToast(errorMessage(err), 'error')); // the red message at the bottom. .catch() runs if something went wrong
  }, [showToast, errorMessage]); // the function uses these two values
  useEffect(() => { // an effect, because loading data is not part of drawing. useEffect runs this function after drawing; the list at its end says when to run it again
    loadZones(); // the first request
  }, [loadZones]); // loadZones does not change in practice, so this happens once
  useOnReconnect(loadZones); // from ConnectionContext.jsx

  useEffect(() => { // an effect, because the box has to be drawn first
    if (sent) successRef.current?.focus(); // the screen reader reads the thank-you text. ?. = stop without an error if the part before it is missing. .focus() puts the keyboard on this element
  }, [sent]); // runs when "sent" changes

  const update = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value })); // one function for all fields: [e.target.name] uses the name of the field as the name of the property. ... = copy all parts into here

  async function handleSubmit(event) { // the event "submit": the button was clicked or Enter was pressed. async = a function that may wait with await; it gives back a promise
    event.preventDefault(); // the browser would otherwise load the page again. preventDefault() stops what the browser would normally do
    setError(null); // a new try begins
    setSubmitting(true); // so it cannot be sent twice
    try { // without a connection, for example; then "catch" below takes over. try = if something goes wrong in here, catch takes over
      await problemReports.create(form); // POST /api/problem-reports with zoneId, category and description. await = wait for the answer before going on
      setForm({ ...emptyForm(new URLSearchParams()), zoneId: '' }); // an empty URLSearchParams = without the wishes of the address. new = make a new object of this kind
      setSent(true); // the box takes the place of the form
    } catch (err) { // err = the error, with a code and a message (client/src/services/api.js)
      setError(err); // FormErrorSummary and FieldError below show it
    } finally { // finally runs after success and after an error
      setSubmitting(false); // the button works again
    } // end of try/catch/finally: } ends the "finally" part
  } // end of handleSubmit: } ends the function handleSubmit

  function sendAnother() { // the button in the thank-you box
    setSent(false); // the form takes the place of the box
    requestAnimationFrame(() => zoneSelectRef.current?.focus()); // requestAnimationFrame waits until the browser draws the next picture; only then does the select exist
  } // end of sendAnother: } ends the function sendAnother

  return ( // everything inside the brackets appears on the screen
    <div className="container container--narrow">{/* a narrow page, because there is only a form or a short text. <div> = a plain box that groups other elements. className = the name(s) under which the CSS files describe the look: .container is in base.css */}
      <div className="page-intro">{/* heading + intro */}
        <h1>{t('report.title')}</h1>{/* "Report a problem". <h1> = the most important heading; every page has exactly one. { } inside the tags = here JavaScript begins, and its result is shown */}
        <p>{t('report.intro')}</p>{/* a sentence that explains this part. <p> = a paragraph */}
      </div>{/* end of the intro: </...> closes the tag with the same name */}

      {sent ? ( // sent: success message
        <div ref={successRef} className="form-success" role="status" tabIndex={-1}>{/* announced and focusable. ref = connects the element with a box made by useRef. role = tells screen readers what this is */}
          <p>{t('report.success')}</p>{/* "Thank you ..." */}
          <button type="button" className="btn btn--secondary" onClick={sendAnother}>{/* back to the form. <button> = something to press; type="button" keeps it from sending a form. onClick = the function that runs after a click */}
            {t('report.another')}{/* "Send another report" */}
          </button>{/* end of the button */}
        </div> // end of the success box
      ) : ( // the form
        <form className="card" noValidate onSubmit={handleSubmit}>{/* our own accessible messages. <form> groups fields; its button or the Enter key triggers onSubmit. noValidate = the browser shows no messages of its own; ours are easier to read */}
          <FormErrorSummary error={error} fields={FIELDS} />{/* the box that says what is wrong; nothing if there is no error (FormErrors.jsx). <FormErrorSummary> is our own component from FormErrors.jsx; the names after it are the values it gets */}

          <div className="field">{/* zone */}
            <label htmlFor="zoneId">{t('report.zone')}</label>{/* "Zone". <label> = the text of a field; htmlFor names the id of that field */}
            <select ref={zoneSelectRef} {...fieldProps('zoneId', error)} required value={form.zoneId} onChange={update}>{/* the select itself; fieldProps gives it id, name and the marks for a mistake. <select> = a list from which one entry is chosen. {...x} hands over all values of an object at once */}
              <option value="">{t('report.chooseZone')}</option>{/* "Choose a zone". <option> = one entry; value is what the program gets */}
              {zoneOptions.map((zone) => ( // one option per zone. .map() makes a new list by doing something with every element. (x) => y = a short function: it gets x and gives back y
                <option key={zone.id} value={String(zone.id)}>{/* the id as text. String() makes text out of a value. key = a different value for each element of a list, so React can tell them apart */}
                  {zone.isAccessible ? `♿ ${zone.name}` : zone.name}{/* name (with ♿ for accessible zones). a ? b : c = if a is true take b, otherwise c. `text ${value}` = a text with values put into it */}
                </option> // end of the option
              ))}{/* end of the options: ) ends the result of the short function, ) ends zoneOptions.map(, } ends the JavaScript part */}
            </select>{/* end of the select */}
            <FieldError name="zoneId" error={error} />{/* the reason under the field, or nothing if the value is right (FormErrors.jsx). <FieldError> is our own component from FormErrors.jsx; the names after it are the values it gets */}
          </div>{/* end of the field */}

          <div className="field">{/* category */}
            <label htmlFor="category">{t('report.category')}</label>{/* "Category". t('name') takes the text from en.js or bs.js */}
            <select {...fieldProps('category', error)} required value={form.category} onChange={update}>{/* the select itself; fieldProps gives it id, name and the marks for a mistake. required = must not be empty. onChange = the function that runs when the value changes */}
              {CATEGORY_GROUPS.map((group) => ( // one group per category group
                <optgroup key={group.label} label={t(group.label)}>{/* group heading. <optgroup> = a heading inside a select */}
                  {group.values.map((value) => ( // one option per category
                    <option key={value} value={value}>{/* the key */}
                      {t(`category.${value}`)}{/* the name */}
                    </option> // end of the option
                  ))}{/* end of the options: ) ends the result of the short function, ) ends .map(, } ends the JavaScript part */}
                </optgroup> // end of the group
              ))}{/* end of the groups: ) ends the result of the short function, ) ends CATEGORY_GROUPS.map(, } ends the JavaScript part */}
            </select>{/* end of the select */}
            <FieldError name="category" error={error} />{/* the reason under the field, or nothing if the value is right (FormErrors.jsx) */}
          </div>{/* end of the field */}

          <div className="field">{/* description */}
            <label htmlFor="description">{t('report.description')}</label>{/* "Description" */}
            <textarea // the text area. <textarea> = a field with several lines
              {...fieldProps('description', error, 'description-hint')} // fieldProps gives id, name and the marks for a mistake; the hint is read together with the field
              minLength={5} // the server has the same rule (server/controllers/problemReportsController.js)
              maxLength={1000} // the browser accepts no more letters than this. maxLength = the most letters one can type
              required // tells screen readers that it must not be empty
              value={form.description} // the field always shows what is stored in "form"
              onChange={update} // every key press goes into "form"
            />{/* end of the text area: /> ends <textarea ...; the / says that nothing stands inside it */}
            <span id="description-hint" className="hint">{/* the hint. <span> = a small piece inside a line. id = a name that exists only once on the page */}
              {t('report.descriptionHint')}{/* what to write */}
            </span>{/* end of the hint */}
            <FieldError name="description" error={error} />{/* the reason under the field, or nothing if the value is right (FormErrors.jsx) */}
          </div>{/* end of the field */}

          <OfflineNote />{/* 2.4: why the button is switched off (nothing while online). <OfflineNote> is our own component from OfflineBanner.jsx; the names after it are the values it gets */}
          <button type="submit" className="btn btn--block" disabled={submitting || !online}>{/* send. || = or. disabled = grey and not usable while the condition is true */}
            {t('report.submit')}{/* "Send report" */}
          </button>{/* end of the button */}
        </form> // end of the form
      )}{/* end of the choice: ) ends the group, } ends the JavaScript part */}
    </div> // end of the page
  ); // end of return: ) ends what return gives back, the semicolon ends the command
} // end of ReportPage: } ends the function ReportPage
