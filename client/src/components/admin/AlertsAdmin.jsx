/**
 * AlertsAdmin.jsx - 2.1 admin section "Announcements": publish a message
 * (optionally about one zone) for a period, and delete announcements.
 * Everyone sees current and upcoming ones in the banner on every page.
 *
 * Uses: client/src/components/FormErrors.jsx, client/src/context/ToastContext.jsx,
 *    client/src/hooks/useFormat.js, client/src/i18n/I18nContext.jsx, client/src/services/api.js
 * Used by: client/src/pages/AdminPage.jsx
 */
import { useCallback, useEffect, useState } from 'react'; // tools of React for components. useCallback = remembers a function, useEffect = does something after drawing, useState = keeps a value between two drawings. import { a } from file = take the part with the name a out of that file
import { alerts as alertsApi } from '../../services/api.js'; // the alerts API. "a as b" = use it here under the name b
import { useI18n } from '../../i18n/I18nContext.jsx'; // the texts in Bosnian and English
import { useToast } from '../../context/ToastContext.jsx'; // small messages at the bottom of the screen
import useFormat from '../../hooks/useFormat.js'; // functions that write times, prices, distances and errors as text (client/src/hooks/useFormat.js). without { } = the main thing ("export default") of that file
import { FieldError, FormErrorSummary, fieldProps } from '../FormErrors.jsx'; // messages for mistakes in a form that screen readers can read too

const FIELDS = ['message', 'zoneId', 'startsAt', 'endsAt']; // the summary of errors looks at exactly these fields. const = a name whose value is set once

/**
 * A date as the value of an <input type="datetime-local">, in local time.
 * @param {Date} date the moment
 * @returns {string} e.g. "2026-12-05T14:00"
 */
function toLocalInput(date) { // only used in this file
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000); // getTimezoneOffset() gives the minutes between local time and world time; 60_000 makes milliseconds of them. toISOString() always writes world time, so we shift it before. new Date() = a moment in time
  return local.toISOString().slice(0, 16); // slice(0, 16) cuts off seconds and "Z". .toISOString() = the moment as text in world time. return = the result of the function
} // end of toLocalInput: } ends the function toLocalInput

/**
 * The value of a datetime-local input as an ISO date with time zone, which
 * the API requires. Empty or invalid values are sent unchanged, so the API
 * answers with a clear field error.
 * @param {string} value e.g. "2026-12-05T14:00"
 * @returns {string} e.g. "2026-12-05T13:00:00.000Z"
 */
function toIso(value) { // only used in this file
  const date = new Date(value); // without a time zone in the text the browser takes the local time
  return value && !Number.isNaN(date.getTime()) ? date.toISOString() : value; // getTime() of an impossible date is NaN ("not a number"); then the text is sent as it is, and the server explains the mistake. a ? b : c = if a is true take b, otherwise c. && = and
} // end of toIso: } ends the function toIso

const emptyForm = () => ({ message: '', zoneId: '', startsAt: toLocalInput(new Date()), endsAt: '' }); // a function and not an object, because "now" must be asked anew each time. (x) => y = a short function: it gets x and gives back y

/**
 * @param {{zones: object[]}} props all zones (from the admin page)
 */
export default function AlertsAdmin({ zones }) { // AdminPage.jsx draws it. export default = the main thing of this file; it is imported without { }. ({ a, b }) = the function gets one object and takes these parts out of it
  const { t } = useI18n(); // t('name') gives a text in the chosen language (client/src/i18n/I18nContext.jsx). const { a, b } = x takes the parts a and b out of the object x
  const showToast = useToast(); // showToast(text, type) shows a small message at the bottom of the screen (client/src/context/ToastContext.jsx)
  const { formatDate, errorMessage } = useFormat(); // functions that write times, prices, distances and errors as text (client/src/hooks/useFormat.js)
  const [list, setList] = useState([]); // all announcements. useState keeps a value between two drawings: [the value, the function that changes it]; changing it draws the component again. [a, b] = takes the first and the second element out of a list
  const [form, setForm] = useState(emptyForm); // useState calls emptyForm once
  const [error, setError] = useState(null); // null = no error
  const [saving, setSaving] = useState(false); // true switches the button off

  const load = useCallback(async () => { // called at the start, after publishing and after deleting. useCallback keeps the same function until something in the list at its end changes
    try { // without a connection, for example; then "catch" below takes over. try = if something goes wrong in here, catch takes over
      setList((await alertsApi.all()).alerts); // GET /api/alerts/all: also announcements of the past and the future. await = wait for the answer before going on
    } catch (err) { // err = the error, with a code and a message (client/src/services/api.js)
      showToast(errorMessage(err), 'error'); // the red message at the bottom
    } // end of try/catch: } ends the "catch" part
  }, [showToast, errorMessage]); // the function uses these two values

  useEffect(() => { // an effect, because loading data is not part of drawing. useEffect runs this function after drawing; the list at its end says when to run it again
    load(); // the first request
  }, [load]); // load does not change in practice, so this happens once

  const update = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value })); // one function for all fields: [e.target.name] uses the name of the field as the name of the property. ... = copy all parts into here

  /**
   * "Active now", "Upcoming" or "Ended".
   * @param {object} alert the announcement
   * @returns {string} the translated state
   */
  function stateText(alert) { // used in the table below
    if (alert.isActive) return t('admin.stateActive'); // the server has calculated isActive. t('name') takes the text from en.js or bs.js. if (condition) = do it only when the condition is true
    return new Date(alert.startsAt) > new Date() ? t('admin.stateUpcoming') : t('admin.stateEnded'); // two dates can be compared with >
  } // end of stateText: } ends the function stateText

  async function handleSubmit(event) { // the event "submit" of the form. async = a function that may wait with await; it gives back a promise
    event.preventDefault(); // the browser would otherwise load the page again. preventDefault() stops what the browser would normally do
    setError(null); // a new try begins
    setSaving(true); // so it cannot be sent twice
    try { // without a connection, for example; then "catch" below takes over
      await alertsApi.create({ // POST /api/alerts; the server tells all open pages about it
        message: form.message.trim(), // trim() cuts off spaces at both ends. .trim() cuts off spaces at both ends
        zoneId: form.zoneId ? Number(form.zoneId) : null, // the select gives text; '' means "no zone". Number() makes a number out of text
        startsAt: toIso(form.startsAt), // the function above
        endsAt: toIso(form.endsAt), // the function above
      }); // end of the request: } ends the object, ) ends alertsApi.create(, the semicolon ends the command
      setForm(emptyForm()); // ready for the next announcement
      showToast(t('admin.alertAdded'), 'success'); // the green message at the bottom
      await load(); // so the new one appears in the table
    } catch (err) { // e.g. end before start
      setError(err); // the fields with mistakes become red
    } finally { // finally runs after success and after an error
      setSaving(false); // the button works again
    } // end of try/catch/finally: } ends the "finally" part
  } // end of handleSubmit: } ends the function handleSubmit

  async function handleDelete(alert) { // the red button in a line of the table
    if (!window.confirm(t('admin.confirmDeleteAlert'))) return; // window.confirm shows a question of the browser; "Cancel" gives false. ! = not
    try { // without a connection, for example; then "catch" below takes over
      await alertsApi.remove(alert.id); // DELETE /api/alerts/:id
      showToast(t('admin.alertDeleted'), 'success'); // the green message at the bottom
      await load(); // so it disappears from the table
    } catch (err) { // err = the error, with a code and a message (client/src/services/api.js)
      showToast(errorMessage(err), 'error'); // the red message at the bottom
    } // end of try/catch: } ends the "catch" part
  } // end of handleDelete: } ends the function handleDelete

  return ( // everything inside the brackets appears on the screen
    <section className="card" aria-labelledby="alerts-admin-title">{/* a box with a border and a shadow. <section> = a part of the page with its own heading. className = the name(s) under which the CSS files describe the look: .card is in base.css */}
      <h2 id="alerts-admin-title">{t('admin.alerts')}</h2>{/* "Announcements". <h2> = a heading one level below <h1>. id = a name that exists only once on the page */}
      <p className="muted">{t('admin.alertHint')}</p>{/* a sentence that explains this part. <p> = a paragraph. { } inside the tags = here JavaScript begins, and its result is shown */}
      <form noValidate onSubmit={handleSubmit}>{/* the form. <form> groups fields; its button or the Enter key triggers onSubmit. noValidate = the browser shows no messages of its own; ours are easier to read */}
        <FormErrorSummary error={error} fields={FIELDS} />{/* the box that says what is wrong; nothing if there is no error (FormErrors.jsx). <FormErrorSummary> is our own component from FormErrors.jsx; the names after it are the values it gets */}
        <div className="field">{/* message. <div> = a plain box that groups other elements */}
          <label htmlFor="alert-message">{t('admin.alertMessage')}</label>{/* "Message". <label> = the text of a field; htmlFor names the id of that field */}
          <textarea // the text area. <textarea> = a field with several lines
            {...fieldProps('message', error, undefined, 'alert-message')} // id, name, aria attributes. {...x} hands over all values of an object at once
            minLength={3} // same limits as the API
            maxLength={300} // same limits as the API. maxLength = the most letters one can type
            required // an empty field is a mistake. required = must not be empty
            rows={3} // three lines high
            value={form.message} // the field always shows what is stored in the state
            onChange={update} // every key press is stored. onChange = the function that runs when the value changes
          />{/* end of the text area: /> ends <textarea ...; the / says that nothing stands inside it */}
          <FieldError name="message" error={error} id="alert-message" />{/* the reason under the field, or nothing if the value is right (FormErrors.jsx). <FieldError> is our own component from FormErrors.jsx; the names after it are the values it gets */}
        </div>{/* end of the field: </...> closes the tag with the same name */}
        <div className="field">{/* zone */}
          <label htmlFor="alert-zone">{t('admin.alertZone')}</label>{/* "Zone (optional)" */}
          <select {...fieldProps('zoneId', error, undefined, 'alert-zone')} value={form.zoneId} onChange={update}>{/* the select itself; fieldProps gives it id, name and the marks for a mistake. <select> = a list from which one entry is chosen */}
            <option value="">{t('admin.noZone')}</option>{/* "No specific zone". <option> = one entry; value is what the program gets */}
            {zones.map((z) => ( // one option per zone. .map() makes a new list by doing something with every element. (x) => y = a short function: it gets x and gives back y
              <option key={z.id} value={String(z.id)}>{/* the id as text. String() makes text out of a value. key = a different value for each element of a list, so React can tell them apart */}
                {z.name}{/* the name */}
              </option> // end of the option
            ))}{/* end of the options: ) ends the result of the short function, ) ends zones.map(, } ends the JavaScript part */}
          </select>{/* end of the select */}
          <FieldError name="zoneId" error={error} id="alert-zone" />{/* the reason under the field, or nothing if the value is right (FormErrors.jsx) */}
        </div>{/* end of the field */}
        <div className="grid grid--2">{/* start and end side by side */}
          <div className="field">{/* start */}
            <label htmlFor="alert-start">{t('admin.alertStart')}</label>{/* "Starts" */}
            <input {...fieldProps('startsAt', error, undefined, 'alert-start')} type="datetime-local" required value={form.startsAt} onChange={update} />{/* date + time picker. <input> = a field; "type" says which kind */}
            <FieldError name="startsAt" error={error} id="alert-start" />{/* the reason under the field, or nothing if the value is right (FormErrors.jsx) */}
          </div>{/* end of the field */}
          <div className="field">{/* end */}
            <label htmlFor="alert-end">{t('admin.alertEnd')}</label>{/* "Ends". t('name') takes the text from en.js or bs.js */}
            <input {...fieldProps('endsAt', error, undefined, 'alert-end')} type="datetime-local" required value={form.endsAt} onChange={update} />{/* date + time picker */}
            <FieldError name="endsAt" error={error} id="alert-end" />{/* the reason under the field, or nothing if the value is right (FormErrors.jsx) */}
          </div>{/* end of the field */}
        </div>{/* end of the row */}
        <button type="submit" className="btn" disabled={saving}>{/* send. <button> = something to press; type="button" keeps it from sending a form. disabled = grey and not usable while the condition is true */}
          {t('admin.addAlert')}{/* "Publish announcement" */}
        </button>{/* end of the button */}
      </form>{/* end of the form */}

      <div className="table-wrap">{/* on a narrow screen only the table moves sideways, not the whole page */}
        <table>{/* all announcements. <table> = rows and columns */}
          <caption className="visually-hidden">{t('admin.alerts')}</caption>{/* table name for screen readers. <caption> = the title of the table */}
          <thead>{/* the titles of the columns. <thead> = the rows with the titles */}
            <tr>{/* the row with the titles. <tr> = one row */}
              <th scope="col">{t('admin.alertMessage')}</th>{/* "Message". <th> = a title cell; scope says if it belongs to the column or the row */}
              <th scope="col">{t('admin.zone')}</th>{/* "Zone" */}
              <th scope="col">{t('admin.alertPeriod')}</th>{/* "Period" */}
              <th scope="col">{t('admin.alertState')}</th>{/* "State" */}
              <th scope="col">{t('admin.actions')}</th>{/* "Actions" */}
            </tr>{/* end of the header row */}
          </thead>{/* end of the header */}
          <tbody>{/* the rows with the data. <tbody> = the rows with the data */}
            {list.length === 0 && ( // no announcements. condition && something = draw it only if the condition is true. === = is exactly the same
              <tr>{/* one row for the whole table */}
                <td colSpan={5} className="muted">{/* across all columns. <td> = a normal cell. colSpan = the cell is as wide as that many columns */}
                  {t('admin.noAlerts')}{/* "No announcements." */}
                </td>{/* end of the cell */}
              </tr> // end of the row
            )}{/* end of the empty check: ) ends the group, } ends the JavaScript part */}
            {list.map((a) => ( // one row per announcement
              <tr key={a.id}>{/* the row */}
                <td className="description-cell">{a.message}</td>{/* the text (escaped by React) */}
                <td>{a.zoneName ?? '-'}</td>{/* the zone or "-" */}
                <td>{t('alerts.period', { start: formatDate(a.startsAt, true), end: formatDate(a.endsAt, true) })}</td>{/* "start – end" */}
                <td>{stateText(a)}</td>{/* "Active now" ... */}
                <td>{/* actions */}
                  <button // delete button
                    type="button" // without type="button" a button inside a form would send the form
                    className="btn btn--small btn--danger" // red. className = the name(s) under which the CSS files describe the look: .btn is in base.css and components.css
                    aria-label={t('admin.deleteAlert', { message: a.message.slice(0, 60) })} // names the announcement (shortened). .slice(a, b) takes a part, from position a up to b. aria-label = the name that screen readers say
                    onClick={() => handleDelete(a)} // asks first and then deletes. onClick = the function that runs after a click
                  >{/* end of the opening tag: > ends the first tag of <button>; what follows stands inside it */}
                    {t('admin.delete')}{/* "Delete" */}
                  </button>{/* end of the button */}
                </td>{/* end of the actions */}
              </tr> // end of the row
            ))}{/* end of the rows: ) ends the result of the short function, ) ends list.map(, } ends the JavaScript part */}
          </tbody>{/* end of the body */}
        </table>{/* end of the table */}
      </div>{/* end of the wrapper */}
    </section> // end of the card
  ); // end of return: ) ends what return gives back, the semicolon ends the command
} // end of AlertsAdmin: } ends the function AlertsAdmin
