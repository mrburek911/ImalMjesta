/**
 * RampScheduleAdmin.jsx - 2.1 admin section "Ramp schedule": weekly times
 * when a zone's ramp is down. Only zones with "Has a ramp" can be chosen.
 * Times are Sarajevo time, written as HH:MM; the end may be 24:00 (midnight).
 *
 * Uses: client/src/components/FormErrors.jsx, client/src/context/ToastContext.jsx,
 *    client/src/hooks/useFormat.js, client/src/i18n/I18nContext.jsx, client/src/services/api.js
 * Used by: client/src/pages/AdminPage.jsx
 */
import { useCallback, useEffect, useMemo, useState } from 'react'; // tools of React for components. useCallback = remembers a function, useEffect = does something after drawing, useMemo = remembers a calculated result, useState = keeps a value between two drawings. import { a } from file = take the part with the name a out of that file
import { zones as zonesApi } from '../../services/api.js'; // the zones API. "a as b" = use it here under the name b
import { useI18n } from '../../i18n/I18nContext.jsx'; // the texts in Bosnian and English
import { useToast } from '../../context/ToastContext.jsx'; // small messages at the bottom of the screen
import useFormat from '../../hooks/useFormat.js'; // functions that write times, prices, distances and errors as text (client/src/hooks/useFormat.js). without { } = the main thing ("export default") of that file
import { FieldError, FormErrorSummary, fieldProps } from '../FormErrors.jsx'; // messages for mistakes in a form that screen readers can read too

const WEEKDAYS = [1, 2, 3, 4, 5, 6, 7]; // the same numbers as in the database: 1 = Monday, 7 = Sunday. const = a name whose value is set once
const FIELDS = ['weekday', 'startsAt', 'endsAt', 'note']; // the summary of errors looks at exactly these fields
const EMPTY_ENTRY = { weekday: '1', startsAt: '', endsAt: '', note: '' }; // text, because that is what form fields work with

/**
 * @param {{zones: object[]}} props all zones (from the admin page)
 */
export default function RampScheduleAdmin({ zones }) { // AdminPage.jsx draws it. export default = the main thing of this file; it is imported without { }. ({ a, b }) = the function gets one object and takes these parts out of it
  const { t } = useI18n(); // t('name') gives a text in the chosen language (client/src/i18n/I18nContext.jsx). const { a, b } = x takes the parts a and b out of the object x
  const showToast = useToast(); // showToast(text, type) shows a small message at the bottom of the screen (client/src/context/ToastContext.jsx)
  const { formatWeekday, errorMessage } = useFormat(); // functions that write times, prices, distances and errors as text (client/src/hooks/useFormat.js)
  const rampZones = useMemo(() => zones.filter((z) => z.hasRamp), [zones]); // filter keeps the zones with a ramp; useMemo does it again only for a new list. (x) => y = a short function: it gets x and gives back y
  const [zoneId, setZoneId] = useState(''); // text, because the value of a <select> is always text. useState keeps a value between two drawings: [the value, the function that changes it]; changing it draws the component again. [a, b] = takes the first and the second element out of a list
  const [schedule, setSchedule] = useState([]); // the times of the chosen zone
  const [form, setForm] = useState(EMPTY_ENTRY); // what stands in the four fields
  const [error, setError] = useState(null); // null = no error
  const [saving, setSaving] = useState(false); // true switches the button off

  useEffect(() => { // the list of zones arrives a moment later, and a zone can lose its ramp. useEffect runs this function after drawing; the list at its end says when to run it again
    if (rampZones.length === 0) { // nothing to choose from. === = is exactly the same. if (condition) = do it only when the condition is true
      if (zoneId !== '') setZoneId(''); // '' = no choice. !== = is not the same
      return; // leaves the effect. return = leave the function here
    } // end of the empty case: } ends the "if" part
    if (!rampZones.some((z) => String(z.id) === zoneId)) setZoneId(String(rampZones[0].id)); // is the chosen zone still in the list? If not, take the first one. String() makes text out of a value. .some() = does at least one element fit?
  }, [rampZones, zoneId]); // runs when one of these changes

  const load = useCallback(async () => { // called for a new choice and after deleting. useCallback keeps the same function until something in the list at its end changes
    if (!zoneId) { // '' counts as "no". ! = not
      setSchedule([]); // an empty list
      return; // leaves the function
    } // end of the check: } ends the "if" part
    try { // without a connection, for example; then "catch" below takes over. try = if something goes wrong in here, catch takes over
      setSchedule((await zonesApi.get(zoneId)).zone.rampSchedule ?? []); // GET /api/zones/:id contains the times; ?? [] in case the field is missing. await = wait for the answer before going on
    } catch (err) { // err = the error, with a code and a message (client/src/services/api.js)
      showToast(errorMessage(err), 'error'); // the red message at the bottom
    } // end of try/catch: } ends the "catch" part
  }, [zoneId, showToast, errorMessage]); // the function uses these values

  useEffect(() => { // an effect, because loading data is not part of drawing
    load(); // the first request, and one for every new choice
  }, [load]); // load changes when zoneId changes

  const update = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value })); // one function for all fields: [e.target.name] uses the name of the field as the name of the property. ... = copy all parts into here
  const entryText = (entry) => t('schedule.entry', { day: formatWeekday(entry.weekday), start: entry.startsAt, end: entry.endsAt }); // one sentence for the list, the question and the button. t('name') takes the text from en.js or bs.js

  async function handleSubmit(event) { // the event "submit" of the form. async = a function that may wait with await; it gives back a promise
    event.preventDefault(); // the browser would otherwise load the page again. preventDefault() stops what the browser would normally do
    setError(null); // a new try begins
    setSaving(true); // so it cannot be sent twice
    try { // without a connection, for example; then "catch" below takes over
      const result = await zonesApi.addRampEntry(zoneId, { // POST /api/zones/:id/ramp-schedule
        weekday: Number(form.weekday), // the select gives text, the server wants a number. Number() makes a number out of text
        startsAt: form.startsAt.trim(), // trim() cuts off spaces at both ends. .trim() cuts off spaces at both ends
        endsAt: form.endsAt.trim(), // 24:00 = midnight at the end of the day
        note: form.note.trim(), // '' is allowed
      }); // end of the request: } ends the object, ) ends zonesApi.addRampEntry(, the semicolon ends the command
      setSchedule(result.schedule); // the answer is the new list of this zone
      setForm((f) => ({ ...EMPTY_ENTRY, weekday: f.weekday })); // several times on the same day are common, so the day stays
      showToast(t('admin.entryAdded'), 'success'); // the green message at the bottom
    } catch (err) { // e.g. invalid time
      setError(err); // the fields with mistakes become red
    } finally { // finally runs after success and after an error
      setSaving(false); // the button works again
    } // end of try/catch/finally: } ends the "finally" part
  } // end of handleSubmit: } ends the function handleSubmit

  async function handleDelete(entry) { // the red button in a line of the list
    if (!window.confirm(t('admin.confirmDeleteEntry', { entry: entryText(entry) }))) return; // window.confirm shows a question of the browser; "Cancel" gives false
    try { // without a connection, for example; then "catch" below takes over
      await zonesApi.removeRampEntry(zoneId, entry.id); // DELETE /api/zones/:id/ramp-schedule/:entryId
      showToast(t('admin.entryDeleted'), 'success'); // the green message at the bottom
      await load(); // so it disappears from the list
    } catch (err) { // err = the error, with a code and a message (client/src/services/api.js)
      showToast(errorMessage(err), 'error'); // the red message at the bottom
    } // end of try/catch: } ends the "catch" part
  } // end of handleDelete: } ends the function handleDelete

  return ( // everything inside the brackets appears on the screen
    <section className="card" aria-labelledby="ramp-title">{/* a box with a border and a shadow. <section> = a part of the page with its own heading. className = the name(s) under which the CSS files describe the look: .card is in base.css */}
      <h2 id="ramp-title">{t('admin.rampSchedule')}</h2>{/* "Ramp schedule". <h2> = a heading one level below <h1>. id = a name that exists only once on the page */}
      <p className="muted">{t('admin.scheduleHint')}</p>{/* a sentence that explains this part. <p> = a paragraph. { } inside the tags = here JavaScript begins, and its result is shown */}
      {rampZones.length === 0 ? ( // no zone has a ramp. a ? b : c = if a is true take b, otherwise c
        <p className="notice">{t('admin.noRampZones')}</p> // tell the admin what to do
      ) : ( // the form and the list
        <div className="grid grid--2">{/* two columns on wide screens, one on phones. <div> = a plain box that groups other elements */}
          <form noValidate onSubmit={handleSubmit}>{/* the form. <form> groups fields; its button or the Enter key triggers onSubmit. noValidate = the browser shows no messages of its own; ours are easier to read */}
            <FormErrorSummary error={error} fields={FIELDS} />{/* the box that says what is wrong; nothing if there is no error (FormErrors.jsx). <FormErrorSummary> is our own component from FormErrors.jsx; the names after it are the values it gets */}
            <div className="field">{/* zone */}
              <label htmlFor="ramp-zone">{t('admin.rampZone')}</label>{/* "Zone with a ramp". <label> = the text of a field; htmlFor names the id of that field */}
              <select id="ramp-zone" value={zoneId} onChange={(e) => { setZoneId(e.target.value); setError(null); }}>{/* a new choice: remember it and forget the old error. <select> = a list from which one entry is chosen. value = what is shown or chosen now */}
                {rampZones.map((z) => ( // one option per ramp zone. .map() makes a new list by doing something with every element. (x) => y = a short function: it gets x and gives back y
                  <option key={z.id} value={String(z.id)}>{/* the id as text. <option> = one entry; value is what the program gets. key = a different value for each element of a list, so React can tell them apart */}
                    {z.name}{/* the name */}
                  </option> // end of the option: </...> closes the tag with the same name
                ))}{/* end of the options: ) ends the result of the short function, ) ends rampZones.map(, } ends the JavaScript part */}
              </select>{/* end of the select */}
            </div>{/* end of the field */}
            <div className="field">{/* weekday */}
              <label htmlFor="ramp-weekday">{t('admin.weekday')}</label>{/* "Day" */}
              <select {...fieldProps('weekday', error, undefined, 'ramp-weekday')} value={form.weekday} onChange={update}>{/* the day. {...x} hands over all values of an object at once. onChange = the function that runs when the value changes */}
                {WEEKDAYS.map((d) => ( // one option per day
                  <option key={d} value={String(d)}>{/* 1 ... 7. String() makes text out of a value */}
                    {formatWeekday(d)}{/* "Monday" */}
                  </option> // end of the option
                ))}{/* end of the options: ) ends the result of the short function, ) ends WEEKDAYS.map(, } ends the JavaScript part */}
              </select>{/* end of the select */}
              <FieldError name="weekday" error={error} id="ramp-weekday" />{/* the reason under the field, or nothing if the value is right (FormErrors.jsx). <FieldError> is our own component from FormErrors.jsx; the names after it are the values it gets */}
            </div>{/* end of the field */}
            <div className="grid grid--2">{/* start and end side by side */}
              <div className="field">{/* start */}
                <label htmlFor="ramp-start">{t('admin.startsAt')}</label>{/* "From" */}
                <input // the field itself; fieldProps gives it id, name and the marks for a mistake. <input> = a field; "type" says which kind
                  {...fieldProps('startsAt', error, 'ramp-time-hint', 'ramp-start')} // id, name, aria + hint
                  type="text" // text, because "24:00" is not allowed in time inputs
                  inputMode="numeric" // number keyboard on phones
                  placeholder="14:00" // example. placeholder = grey example text in an empty field
                  maxLength={5} // "HH:MM". maxLength = the most letters one can type
                  required // an empty field is a mistake. required = must not be empty
                  value={form.startsAt} // the field always shows what is stored in the state
                  onChange={update} // every key press is stored
                />{/* end of the input: /> ends <input ...; the / says that nothing stands inside it */}
                <FieldError name="startsAt" error={error} id="ramp-start" />{/* the reason under the field, or nothing if the value is right (FormErrors.jsx) */}
              </div>{/* end of the field */}
              <div className="field">{/* end */}
                <label htmlFor="ramp-end">{t('admin.endsAt')}</label>{/* "Until (24:00 = midnight)". t('name') takes the text from en.js or bs.js */}
                <input // the field itself; fieldProps gives it id, name and the marks for a mistake
                  {...fieldProps('endsAt', error, 'ramp-time-hint', 'ramp-end')} // id, name, aria + hint
                  type="text" // text, so "24:00" can be typed
                  inputMode="numeric" // number keyboard on phones
                  placeholder="18:00" // example
                  maxLength={5} // "HH:MM"
                  required // an empty field is a mistake
                  value={form.endsAt} // the field always shows what is stored in the state
                  onChange={update} // every key press is stored
                />{/* end of the input: /> ends <input ...; the / says that nothing stands inside it */}
                <FieldError name="endsAt" error={error} id="ramp-end" />{/* the reason under the field, or nothing if the value is right (FormErrors.jsx) */}
              </div>{/* end of the field */}
            </div>{/* end of the row */}
            <p id="ramp-time-hint" className="hint">{t('admin.overnightHint')}</p>{/* how to enter a closure over midnight */}
            <div className="field">{/* note */}
              <label htmlFor="ramp-note">{t('admin.note')}</label>{/* "Note (optional)" */}
              <input {...fieldProps('note', error, undefined, 'ramp-note')} type="text" maxLength={120} value={form.note} onChange={update} />{/* the field itself; fieldProps gives it id, name and the marks for a mistake */}
              <FieldError name="note" error={error} id="ramp-note" />{/* the reason under the field, or nothing if the value is right (FormErrors.jsx) */}
            </div>{/* end of the field */}
            <button type="submit" className="btn" disabled={saving || !zoneId}>{/* send. || = or. <button> = something to press; type="button" keeps it from sending a form */}
              {t('admin.addEntry')}{/* "Add closure" */}
            </button>{/* end of the button */}
          </form>{/* end of the form */}

          <div>{/* the list */}
            <ul className="plain-list schedule-list">{/* the entries. <ul> = a list without numbers. className = the name(s) under which the CSS files describe the look: .plain-list is in components.css */}
              {schedule.length === 0 && <li className="muted">{t('admin.noEntries')}</li>}{/* a sentence instead of an empty list. <li> = one line of a list. === = is exactly the same */}
              {schedule.map((entry) => ( // one item per entry
                <li key={entry.id} className="schedule-list__item">{/* the entry */}
                  <span>{/* text. <span> = a small piece inside a line */}
                    {entryText(entry)}{/* "Sunday, 14:00–18:00" */}
                    {entry.note && <span className="muted"> · {entry.note}</span>}{/* the note */}
                  </span>{/* end of the text */}
                  <button // delete button
                    type="button" // without type="button" a button inside a form would send the form
                    className="btn btn--small btn--danger" // red
                    aria-label={t('admin.deleteEntry', { entry: entryText(entry) })} // "Delete closure Sunday, 14:00–18:00". aria-label = the name that screen readers say
                    onClick={() => handleDelete(entry)} // asks first and then deletes. onClick = the function that runs after a click. (x) => y = a short function: it gets x and gives back y
                  >{/* end of the opening tag: > ends the first tag of <button>; what follows stands inside it */}
                    {t('admin.delete')}{/* "Delete" */}
                  </button>{/* end of the button */}
                </li> // end of the entry
              ))}{/* end of the entries: ) ends the result of the short function, ) ends schedule.map(, } ends the JavaScript part */}
            </ul>{/* end of the list */}
          </div>{/* end of the list column */}
        </div> // end of the two columns
      )}{/* end of the choice: ) ends the group, } ends the JavaScript part */}
    </section> // end of the card
  ); // end of return: ) ends what return gives back, the semicolon ends the command
} // end of RampScheduleAdmin: } ends the function RampScheduleAdmin
