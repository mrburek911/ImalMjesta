/**
 * RampScheduleAdmin.jsx - 2.1 admin section "Ramp schedule": weekly times
 * when a zone's ramp is down. Only zones with "Has a ramp" can be chosen.
 * Times are Sarajevo time, written as HH:MM; the end may be 24:00 (midnight).
 */
import { useCallback, useEffect, useMemo, useState } from 'react'; // React hooks
import { zones as zonesApi } from '../../services/api.js'; // the zones API
import { useI18n } from '../../i18n/I18nContext.jsx'; // translations
import { useToast } from '../../context/ToastContext.jsx'; // on-page messages
import useFormat from '../../hooks/useFormat.js'; // formatting
import { FieldError, FormErrorSummary, fieldProps } from '../FormErrors.jsx'; // accessible errors

const WEEKDAYS = [1, 2, 3, 4, 5, 6, 7]; // ISO weekdays, 1 = Monday
const FIELDS = ['weekday', 'startsAt', 'endsAt', 'note']; // the fields of this form (API names)
const EMPTY_ENTRY = { weekday: '1', startsAt: '', endsAt: '', note: '' }; // a fresh form

/**
 * @param {{zones: object[]}} props all zones (from the admin page)
 */
export default function RampScheduleAdmin({ zones }) { // used by AdminPage
  const { t } = useI18n(); // translate function
  const showToast = useToast(); // show messages
  const { formatWeekday, errorMessage } = useFormat(); // formatting
  const rampZones = useMemo(() => zones.filter((z) => z.hasRamp), [zones]); // only zones with a ramp (recalculated when the zones change)
  const [zoneId, setZoneId] = useState(''); // the chosen zone (as text, for the select)
  const [schedule, setSchedule] = useState([]); // its entries
  const [form, setForm] = useState(EMPTY_ENTRY); // the typed values
  const [error, setError] = useState(null); // the last form error
  const [saving, setSaving] = useState(false); // a request is running

  useEffect(() => { // keep the chosen zone valid when the zone list changes
    if (rampZones.length === 0) { // no ramp zones at all
      if (zoneId !== '') setZoneId(''); // clear the choice
      return; // stop
    } // end of the empty case
    if (!rampZones.some((z) => String(z.id) === zoneId)) setZoneId(String(rampZones[0].id)); // choose the first one
  }, [rampZones, zoneId]); // when these change

  const load = useCallback(async () => { // load the chosen zone's entries
    if (!zoneId) { // nothing chosen
      setSchedule([]); // empty list
      return; // stop
    } // end of the check
    try { // the request may fail
      setSchedule((await zonesApi.get(zoneId)).zone.rampSchedule ?? []); // the entries
    } catch (err) { // failed
      showToast(errorMessage(err), 'error'); // explain
    } // end of try/catch
  }, [zoneId, showToast, errorMessage]); // rebuilt when the zone changes

  useEffect(() => { // load when the zone changes
    load(); // load
  }, [load]); // when load changes

  const update = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value })); // store a value under the field's name
  const entryText = (entry) => t('schedule.entry', { day: formatWeekday(entry.weekday), start: entry.startsAt, end: entry.endsAt }); // "Sunday, 14:00–18:00"

  async function handleSubmit(event) { // "Add closure"
    event.preventDefault(); // no page reload
    setError(null); // clear the old error
    setSaving(true); // disable the button
    try { // the request may fail
      const result = await zonesApi.addRampEntry(zoneId, { // send the entry
        weekday: Number(form.weekday), // 1 ... 7
        startsAt: form.startsAt.trim(), // "HH:MM"
        endsAt: form.endsAt.trim(), // "HH:MM" or "24:00"
        note: form.note.trim(), // optional (empty = none)
      }); // end of the request
      setSchedule(result.schedule); // the updated list
      setForm((f) => ({ ...EMPTY_ENTRY, weekday: f.weekday })); // clear the form (keep the day for the next entry)
      showToast(t('admin.entryAdded'), 'success'); // confirmation
    } catch (err) { // e.g. invalid time
      setError(err); // show it in the form
    } finally { // in both cases
      setSaving(false); // enable the button again
    } // end of try/catch/finally
  } // end of handleSubmit

  async function handleDelete(entry) { // a delete button
    if (!window.confirm(t('admin.confirmDeleteEntry', { entry: entryText(entry) }))) return; // ask first
    try { // the request may fail
      await zonesApi.removeRampEntry(zoneId, entry.id); // delete it
      showToast(t('admin.entryDeleted'), 'success'); // confirmation
      await load(); // reload the list
    } catch (err) { // failed
      showToast(errorMessage(err), 'error'); // explain
    } // end of try/catch
  } // end of handleDelete

  return ( // what this component draws
    <section className="card" aria-labelledby="ramp-title">{/* a card */}
      <h2 id="ramp-title">{t('admin.rampSchedule')}</h2>{/* "Ramp schedule" */}
      <p className="muted">{t('admin.scheduleHint')}</p>{/* explanation */}
      {rampZones.length === 0 ? ( // no zone has a ramp
        <p className="notice">{t('admin.noRampZones')}</p> // tell the admin what to do
      ) : ( // the form and the list
        <div className="grid grid--2">{/* two columns */}
          <form noValidate onSubmit={handleSubmit}>{/* the form */}
            <FormErrorSummary error={error} fields={FIELDS} />{/* the summary at the top */}
            <div className="field">{/* zone */}
              <label htmlFor="ramp-zone">{t('admin.rampZone')}</label>{/* "Zone with a ramp" */}
              <select id="ramp-zone" value={zoneId} onChange={(e) => { setZoneId(e.target.value); setError(null); }}>{/* choose the zone */}
                {rampZones.map((z) => ( // one option per ramp zone
                  <option key={z.id} value={String(z.id)}>{/* the id as text */}
                    {z.name}{/* the name */}
                  </option> // end of the option
                ))}{/* end of the options */}
              </select>{/* end of the select */}
            </div>{/* end of the field */}
            <div className="field">{/* weekday */}
              <label htmlFor="ramp-weekday">{t('admin.weekday')}</label>{/* "Day" */}
              <select {...fieldProps('weekday', error, undefined, 'ramp-weekday')} value={form.weekday} onChange={update}>{/* the day */}
                {WEEKDAYS.map((d) => ( // one option per day
                  <option key={d} value={String(d)}>{/* 1 ... 7 */}
                    {formatWeekday(d)}{/* "Monday" */}
                  </option> // end of the option
                ))}{/* end of the options */}
              </select>{/* end of the select */}
              <FieldError name="weekday" error={error} id="ramp-weekday" />{/* its error */}
            </div>{/* end of the field */}
            <div className="grid grid--2">{/* start and end side by side */}
              <div className="field">{/* start */}
                <label htmlFor="ramp-start">{t('admin.startsAt')}</label>{/* "From" */}
                <input // the input
                  {...fieldProps('startsAt', error, 'ramp-time-hint', 'ramp-start')} // id, name, aria + hint
                  type="text" // text, because "24:00" is not allowed in time inputs
                  inputMode="numeric" // number keyboard on phones
                  placeholder="14:00" // example
                  maxLength={5} // "HH:MM"
                  required // must not be empty
                  value={form.startsAt} // current value
                  onChange={update} // store typing
                />{/* end of the input */}
                <FieldError name="startsAt" error={error} id="ramp-start" />{/* its error */}
              </div>{/* end of the field */}
              <div className="field">{/* end */}
                <label htmlFor="ramp-end">{t('admin.endsAt')}</label>{/* "Until (24:00 = midnight)" */}
                <input // the input
                  {...fieldProps('endsAt', error, 'ramp-time-hint', 'ramp-end')} // id, name, aria + hint
                  type="text" // text, so "24:00" can be typed
                  inputMode="numeric" // number keyboard on phones
                  placeholder="18:00" // example
                  maxLength={5} // "HH:MM"
                  required // must not be empty
                  value={form.endsAt} // current value
                  onChange={update} // store typing
                />{/* end of the input */}
                <FieldError name="endsAt" error={error} id="ramp-end" />{/* its error */}
              </div>{/* end of the field */}
            </div>{/* end of the row */}
            <p id="ramp-time-hint" className="hint">{t('admin.overnightHint')}</p>{/* how to enter a closure over midnight */}
            <div className="field">{/* note */}
              <label htmlFor="ramp-note">{t('admin.note')}</label>{/* "Note (optional)" */}
              <input {...fieldProps('note', error, undefined, 'ramp-note')} type="text" maxLength={120} value={form.note} onChange={update} />{/* the input */}
              <FieldError name="note" error={error} id="ramp-note" />{/* its error */}
            </div>{/* end of the field */}
            <button type="submit" className="btn" disabled={saving || !zoneId}>{/* send */}
              {t('admin.addEntry')}{/* "Add closure" */}
            </button>{/* end of the button */}
          </form>{/* end of the form */}

          <div>{/* the list */}
            <ul className="plain-list schedule-list">{/* the entries */}
              {schedule.length === 0 && <li className="muted">{t('admin.noEntries')}</li>}{/* empty list */}
              {schedule.map((entry) => ( // one item per entry
                <li key={entry.id} className="schedule-list__item">{/* the entry */}
                  <span>{/* text */}
                    {entryText(entry)}{/* "Sunday, 14:00–18:00" */}
                    {entry.note && <span className="muted"> · {entry.note}</span>}{/* the note */}
                  </span>{/* end of the text */}
                  <button // delete button
                    type="button" // not a form submit
                    className="btn btn--small btn--danger" // red
                    aria-label={t('admin.deleteEntry', { entry: entryText(entry) })} // "Delete closure Sunday, 14:00–18:00"
                    onClick={() => handleDelete(entry)} // delete after confirmation
                  >{/* end of the opening tag */}
                    {t('admin.delete')}{/* "Delete" */}
                  </button>{/* end of the button */}
                </li> // end of the entry
              ))}{/* end of the entries */}
            </ul>{/* end of the list */}
          </div>{/* end of the list column */}
        </div> // end of the two columns
      )}{/* end of the choice */}
    </section> // end of the card
  ); // end of return
} // end of RampScheduleAdmin
