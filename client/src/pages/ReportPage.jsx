/**
 * ReportPage.jsx - problem report form (/report): zone, category,
 * description, optional photo. Pre-selects the zone from ?zone=ID and the
 * category from ?category=... Only reachable when logged in (wrapped in
 * <RequireAuth> in App.jsx).
 */
import { useEffect, useRef, useState } from 'react'; // React hooks
import { useSearchParams } from 'react-router-dom'; // the ?query of the address
import { zones as zonesApi, problemReports } from '../services/api.js'; // the API
import { useI18n } from '../i18n/I18nContext.jsx'; // translations
import { useToast } from '../context/ToastContext.jsx'; // on-page messages
import useFormat from '../hooks/useFormat.js'; // error messages
import usePageTitle from '../hooks/usePageTitle.js'; // tab title
import { FieldError, FormErrorSummary, fieldProps } from '../components/FormErrors.jsx'; // accessible errors

const FIELDS = ['zoneId', 'category', 'description', 'photo']; // the fields of this form (API names)
const CATEGORY_GROUPS = [ // categories grouped in the select
  { label: 'report.accessibleGroup', values: ['accessible_misuse', 'accessible_blocked'] }, // accessible spots
  { label: 'report.priceGroup', values: ['broken_meter', 'missing_sign', 'overcharging', 'unclear_pricing'] }, // prices and signs
  { label: 'report.otherGroup', values: ['other'] }, // everything else
]; // end of CATEGORY_GROUPS
const ALL_CATEGORIES = CATEGORY_GROUPS.flatMap((g) => g.values); // one flat list

// Mirrors the server rules for instant feedback; the server checks again.
const MAX_PHOTO_BYTES = 3 * 1024 * 1024; // 3 MB
const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp']; // allowed image types

/**
 * The starting values of the form.
 * @param {URLSearchParams} searchParams the address query
 * @returns {{zoneId: string, category: string, description: string}} the values
 */
function emptyForm(searchParams) { // used at the start and after sending
  const category = searchParams.get('category'); // ?category=...
  return { // the values
    zoneId: /^[1-9]\d*$/.test(searchParams.get('zone') ?? '') ? searchParams.get('zone') : '', // ?zone=ID if it is a valid id
    category: ALL_CATEGORIES.includes(category) ? category : ALL_CATEGORIES[0], // a known category, or the first
    description: '', // empty text
  }; // end of the values
} // end of emptyForm

export default function ReportPage() { // the route "/report"
  const { t } = useI18n(); // translate function
  const showToast = useToast(); // show messages
  const { errorMessage } = useFormat(); // translate errors
  const [searchParams] = useSearchParams(); // the address query
  const [zoneOptions, setZoneOptions] = useState([]); // zones for the select
  const [form, setForm] = useState(() => emptyForm(searchParams)); // the typed values
  const [error, setError] = useState(null); // the last error
  const [submitting, setSubmitting] = useState(false); // a request is running
  const [sent, setSent] = useState(false); // the report was sent
  const photoRef = useRef(null); // the file input
  const successRef = useRef(null); // the success box
  const zoneSelectRef = useRef(null); // the zone select
  usePageTitle(t('report.title')); // tab title

  useEffect(() => { // load the zones for the select
    zonesApi // the API
      .list() // all zones
      .then((result) => setZoneOptions(result.zones)) // fill the select
      .catch((err) => showToast(errorMessage(err), 'error')); // explain a failure
  }, [showToast, errorMessage]); // once (these never change)

  useEffect(() => { // after sending ...
    if (sent) successRef.current?.focus(); // ... focus the success message
  }, [sent]); // when sent changes

  const update = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value })); // store a value under the field's name

  /**
   * Browser-side photo check.
   * @param {File|null} file the chosen file
   * @returns {object|null} an error object or null
   */
  function checkPhoto(file) { // used before sending
    if (!file) return null; // no photo is fine
    if (!PHOTO_TYPES.includes(file.type)) return { code: 'INVALID_FILE_TYPE' }; // wrong type
    if (file.size > MAX_PHOTO_BYTES) return { code: 'FILE_TOO_LARGE' }; // too big
    return null; // OK
  } // end of checkPhoto

  async function handleSubmit(event) { // the form was sent
    event.preventDefault(); // no page reload
    setError(null); // clear the old error
    const photo = photoRef.current?.files?.[0]; // the chosen file (if any)
    const photoFile = photo && photo.size > 0 ? photo : null; // ignore empty files
    const photoError = checkPhoto(photoFile); // check it
    if (photoError) { // not allowed
      setError(photoError); // show the error
      return; // do not send
    } // end of the photo check

    setSubmitting(true); // disable the button
    try { // the request may fail
      await problemReports.create({ ...form, photo: photoFile }); // send it
      setForm({ ...emptyForm(new URLSearchParams()), zoneId: '' }); // clear the form
      if (photoRef.current) photoRef.current.value = ''; // clear the file input
      setSent(true); // show the success message
    } catch (err) { // failed
      setError(err); // show the error
    } finally { // in both cases
      setSubmitting(false); // enable the button again
    } // end of try/catch/finally
  } // end of handleSubmit

  function sendAnother() { // "Send another report"
    setSent(false); // show the form again
    requestAnimationFrame(() => zoneSelectRef.current?.focus()); // wait until the form is drawn, then focus it
  } // end of sendAnother

  return ( // what the page draws
    <div className="container container--narrow">{/* narrow page */}
      <div className="page-intro">{/* heading + intro */}
        <h1>{t('report.title')}</h1>{/* "Report a problem" */}
        <p>{t('report.intro')}</p>{/* explanation */}
      </div>{/* end of the intro */}

      {sent ? ( // sent: success message
        <div ref={successRef} className="form-success" role="status" tabIndex={-1}>{/* announced and focusable */}
          <p>{t('report.success')}</p>{/* "Thank you ..." */}
          <button type="button" className="btn btn--secondary" onClick={sendAnother}>{/* back to the form */}
            {t('report.another')}{/* "Send another report" */}
          </button>{/* end of the button */}
        </div> // end of the success box
      ) : ( // the form
        <form className="card" noValidate onSubmit={handleSubmit}>{/* our own accessible messages */}
          <FormErrorSummary error={error} fields={FIELDS} />{/* the summary at the top */}

          <div className="field">{/* zone */}
            <label htmlFor="zoneId">{t('report.zone')}</label>{/* "Zone" */}
            <select ref={zoneSelectRef} {...fieldProps('zoneId', error)} required value={form.zoneId} onChange={update}>{/* the select */}
              <option value="">{t('report.chooseZone')}</option>{/* "Choose a zone" */}
              {zoneOptions.map((zone) => ( // one option per zone
                <option key={zone.id} value={String(zone.id)}>{/* the id as text */}
                  {zone.isAccessible ? `♿ ${zone.name}` : zone.name}{/* name (with ♿ for accessible zones) */}
                </option> // end of the option
              ))}{/* end of the options */}
            </select>{/* end of the select */}
            <FieldError name="zoneId" error={error} />{/* its error */}
          </div>{/* end of the field */}

          <div className="field">{/* category */}
            <label htmlFor="category">{t('report.category')}</label>{/* "Category" */}
            <select {...fieldProps('category', error)} required value={form.category} onChange={update}>{/* the select */}
              {CATEGORY_GROUPS.map((group) => ( // one group per category group
                <optgroup key={group.label} label={t(group.label)}>{/* group heading */}
                  {group.values.map((value) => ( // one option per category
                    <option key={value} value={value}>{/* the key */}
                      {t(`category.${value}`)}{/* the name */}
                    </option> // end of the option
                  ))}{/* end of the options */}
                </optgroup> // end of the group
              ))}{/* end of the groups */}
            </select>{/* end of the select */}
            <FieldError name="category" error={error} />{/* its error */}
          </div>{/* end of the field */}

          <div className="field">{/* description */}
            <label htmlFor="description">{t('report.description')}</label>{/* "Description" */}
            <textarea // the text area
              {...fieldProps('description', error, 'description-hint')} // id, name, aria attributes + hint
              minLength={5} // same limits as the API
              maxLength={1000} // same limits as the API
              required // must not be empty
              value={form.description} // current value
              onChange={update} // store typing
            />{/* end of the text area */}
            <span id="description-hint" className="hint">{/* the hint */}
              {t('report.descriptionHint')}{/* what to write */}
            </span>{/* end of the hint */}
            <FieldError name="description" error={error} />{/* its error */}
          </div>{/* end of the field */}

          <div className="field">{/* photo */}
            <label htmlFor="photo">{t('report.photo')}</label>{/* "Photo (optional)" */}
            <input // the file input
              ref={photoRef} // read the file when sending
              {...fieldProps('photo', error, 'photo-hint')} // id, name, aria attributes + hint
              type="file" // file picker
              accept="image/jpeg,image/png,image/webp" // only these image types
            />{/* end of the input */}
            <span id="photo-hint" className="hint">{/* the hint */}
              {t('report.photoHint')}{/* types and size */}
            </span>{/* end of the hint */}
          </div>{/* end of the field */}

          <button type="submit" className="btn btn--block" disabled={submitting}>{/* send */}
            {t('report.submit')}{/* "Send report" */}
          </button>{/* end of the button */}
        </form> // end of the form
      )}{/* end of the choice */}
    </div> // end of the page
  ); // end of return
} // end of ReportPage
