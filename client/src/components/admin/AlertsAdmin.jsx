/**
 * AlertsAdmin.jsx - 2.1 admin section "Announcements": publish a message
 * (optionally about one zone) for a period, and delete announcements.
 * Everyone sees current and upcoming ones in the banner on every page.
 */
import { useCallback, useEffect, useState } from 'react'; // React hooks
import { alerts as alertsApi } from '../../services/api.js'; // the alerts API
import { useI18n } from '../../i18n/I18nContext.jsx'; // translations
import { useToast } from '../../context/ToastContext.jsx'; // on-page messages
import useFormat from '../../hooks/useFormat.js'; // formatting
import { FieldError, FormErrorSummary, fieldProps } from '../FormErrors.jsx'; // accessible errors

const FIELDS = ['message', 'zoneId', 'startsAt', 'endsAt']; // the fields of this form (API names)

/**
 * A date as the value of an <input type="datetime-local">, in local time.
 * @param {Date} date the moment
 * @returns {string} e.g. "2026-12-05T14:00"
 */
function toLocalInput(date) { // used for the default start
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000); // shift so toISOString() shows local time
  return local.toISOString().slice(0, 16); // "YYYY-MM-DDTHH:MM"
} // end of toLocalInput

/**
 * The value of a datetime-local input as an ISO date with time zone, which
 * the API requires. Empty or invalid values are sent unchanged, so the API
 * answers with a clear field error.
 * @param {string} value e.g. "2026-12-05T14:00"
 * @returns {string} e.g. "2026-12-05T13:00:00.000Z"
 */
function toIso(value) { // used when sending
  const date = new Date(value); // the browser reads it as local time
  return value && !Number.isNaN(date.getTime()) ? date.toISOString() : value; // ISO, or the original text
} // end of toIso

const emptyForm = () => ({ message: '', zoneId: '', startsAt: toLocalInput(new Date()), endsAt: '' }); // a fresh form (starts now)

/**
 * @param {{zones: object[]}} props all zones (from the admin page)
 */
export default function AlertsAdmin({ zones }) { // used by AdminPage
  const { t } = useI18n(); // translate function
  const showToast = useToast(); // show messages
  const { formatDate, errorMessage } = useFormat(); // formatting
  const [list, setList] = useState([]); // all announcements
  const [form, setForm] = useState(emptyForm); // the typed values
  const [error, setError] = useState(null); // the last form error
  const [saving, setSaving] = useState(false); // a request is running

  const load = useCallback(async () => { // load all announcements
    try { // the request may fail
      setList((await alertsApi.all()).alerts); // show them
    } catch (err) { // failed
      showToast(errorMessage(err), 'error'); // explain
    } // end of try/catch
  }, [showToast, errorMessage]); // never changes in practice

  useEffect(() => { // load once
    load(); // load
  }, [load]); // when load changes

  const update = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value })); // store a value under the field's name

  /**
   * "Active now", "Upcoming" or "Ended".
   * @param {object} alert the announcement
   * @returns {string} the translated state
   */
  function stateText(alert) { // used in the table
    if (alert.isActive) return t('admin.stateActive'); // running now
    return new Date(alert.startsAt) > new Date() ? t('admin.stateUpcoming') : t('admin.stateEnded'); // later or over
  } // end of stateText

  async function handleSubmit(event) { // "Publish announcement"
    event.preventDefault(); // no page reload
    setError(null); // clear the old error
    setSaving(true); // disable the button
    try { // the request may fail
      await alertsApi.create({ // send it
        message: form.message.trim(), // the text
        zoneId: form.zoneId ? Number(form.zoneId) : null, // a zone or none
        startsAt: toIso(form.startsAt), // ISO with time zone
        endsAt: toIso(form.endsAt), // ISO with time zone
      }); // end of the request
      setForm(emptyForm()); // clear the form
      showToast(t('admin.alertAdded'), 'success'); // confirmation
      await load(); // reload the table
    } catch (err) { // e.g. end before start
      setError(err); // show it in the form
    } finally { // in both cases
      setSaving(false); // enable the button again
    } // end of try/catch/finally
  } // end of handleSubmit

  async function handleDelete(alert) { // a delete button
    if (!window.confirm(t('admin.confirmDeleteAlert'))) return; // ask first
    try { // the request may fail
      await alertsApi.remove(alert.id); // delete it
      showToast(t('admin.alertDeleted'), 'success'); // confirmation
      await load(); // reload the table
    } catch (err) { // failed
      showToast(errorMessage(err), 'error'); // explain
    } // end of try/catch
  } // end of handleDelete

  return ( // what this component draws
    <section className="card" aria-labelledby="alerts-admin-title">{/* a card */}
      <h2 id="alerts-admin-title">{t('admin.alerts')}</h2>{/* "Announcements" */}
      <p className="muted">{t('admin.alertHint')}</p>{/* explanation */}
      <form noValidate onSubmit={handleSubmit}>{/* the form */}
        <FormErrorSummary error={error} fields={FIELDS} />{/* the summary at the top */}
        <div className="field">{/* message */}
          <label htmlFor="alert-message">{t('admin.alertMessage')}</label>{/* "Message" */}
          <textarea // the text area
            {...fieldProps('message', error, undefined, 'alert-message')} // id, name, aria attributes
            minLength={3} // same limits as the API
            maxLength={300} // same limits as the API
            required // must not be empty
            rows={3} // three lines high
            value={form.message} // current value
            onChange={update} // store typing
          />{/* end of the text area */}
          <FieldError name="message" error={error} id="alert-message" />{/* its error */}
        </div>{/* end of the field */}
        <div className="field">{/* zone */}
          <label htmlFor="alert-zone">{t('admin.alertZone')}</label>{/* "Zone (optional)" */}
          <select {...fieldProps('zoneId', error, undefined, 'alert-zone')} value={form.zoneId} onChange={update}>{/* the select */}
            <option value="">{t('admin.noZone')}</option>{/* "No specific zone" */}
            {zones.map((z) => ( // one option per zone
              <option key={z.id} value={String(z.id)}>{/* the id as text */}
                {z.name}{/* the name */}
              </option> // end of the option
            ))}{/* end of the options */}
          </select>{/* end of the select */}
          <FieldError name="zoneId" error={error} id="alert-zone" />{/* its error */}
        </div>{/* end of the field */}
        <div className="grid grid--2">{/* start and end side by side */}
          <div className="field">{/* start */}
            <label htmlFor="alert-start">{t('admin.alertStart')}</label>{/* "Starts" */}
            <input {...fieldProps('startsAt', error, undefined, 'alert-start')} type="datetime-local" required value={form.startsAt} onChange={update} />{/* date + time picker */}
            <FieldError name="startsAt" error={error} id="alert-start" />{/* its error */}
          </div>{/* end of the field */}
          <div className="field">{/* end */}
            <label htmlFor="alert-end">{t('admin.alertEnd')}</label>{/* "Ends" */}
            <input {...fieldProps('endsAt', error, undefined, 'alert-end')} type="datetime-local" required value={form.endsAt} onChange={update} />{/* date + time picker */}
            <FieldError name="endsAt" error={error} id="alert-end" />{/* its error */}
          </div>{/* end of the field */}
        </div>{/* end of the row */}
        <button type="submit" className="btn" disabled={saving}>{/* send */}
          {t('admin.addAlert')}{/* "Publish announcement" */}
        </button>{/* end of the button */}
      </form>{/* end of the form */}

      <div className="table-wrap">{/* scrolls sideways on narrow screens */}
        <table>{/* all announcements */}
          <caption className="visually-hidden">{t('admin.alerts')}</caption>{/* table name for screen readers */}
          <thead>{/* header */}
            <tr>{/* header row */}
              <th scope="col">{t('admin.alertMessage')}</th>{/* "Message" */}
              <th scope="col">{t('admin.zone')}</th>{/* "Zone" */}
              <th scope="col">{t('admin.alertPeriod')}</th>{/* "Period" */}
              <th scope="col">{t('admin.alertState')}</th>{/* "State" */}
              <th scope="col">{t('admin.actions')}</th>{/* "Actions" */}
            </tr>{/* end of the header row */}
          </thead>{/* end of the header */}
          <tbody>{/* body */}
            {list.length === 0 && ( // no announcements
              <tr>{/* one row */}
                <td colSpan={5} className="muted">{/* across all columns */}
                  {t('admin.noAlerts')}{/* "No announcements." */}
                </td>{/* end of the cell */}
              </tr> // end of the row
            )}{/* end of the empty check */}
            {list.map((a) => ( // one row per announcement
              <tr key={a.id}>{/* the row */}
                <td className="description-cell">{a.message}</td>{/* the text (escaped by React) */}
                <td>{a.zoneName ?? '-'}</td>{/* the zone or "-" */}
                <td>{t('alerts.period', { start: formatDate(a.startsAt, true), end: formatDate(a.endsAt, true) })}</td>{/* "start – end" */}
                <td>{stateText(a)}</td>{/* "Active now" ... */}
                <td>{/* actions */}
                  <button // delete button
                    type="button" // not a form submit
                    className="btn btn--small btn--danger" // red
                    aria-label={t('admin.deleteAlert', { message: a.message.slice(0, 60) })} // names the announcement (shortened)
                    onClick={() => handleDelete(a)} // delete after confirmation
                  >{/* end of the opening tag */}
                    {t('admin.delete')}{/* "Delete" */}
                  </button>{/* end of the button */}
                </td>{/* end of the actions */}
              </tr> // end of the row
            ))}{/* end of the rows */}
          </tbody>{/* end of the body */}
        </table>{/* end of the table */}
      </div>{/* end of the wrapper */}
    </section> // end of the card
  ); // end of return
} // end of AlertsAdmin
