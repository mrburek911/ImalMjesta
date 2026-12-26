/**
 * ProblemGalleryAdmin.jsx - 2.2 admin section "Photo gallery": problem
 * reports with their photos side by side - "before" (sent by the driver)
 * and "after" (added by the admin when the problem is fixed). The "after"
 * photo is optional and can only be added to resolved reports (the server
 * checks). Photos are only visible to logged-in users.
 */
import { useCallback, useEffect, useState } from 'react'; // React hooks
import { Link } from 'react-router-dom'; // links inside the app
import { problemReports } from '../../services/api.js'; // the problem reports API
import { useI18n } from '../../i18n/I18nContext.jsx'; // translations
import { useToast } from '../../context/ToastContext.jsx'; // on-page messages
import useFormat from '../../hooks/useFormat.js'; // formatting
import { ProblemStatusTag } from '../StatusBadge.jsx'; // "Open" / "Resolved" tag

const PAGE_SIZE = 12; // cards shown at first, and added by "Show more"
const ACCEPT = 'image/jpeg,image/png,image/webp'; // the same types the server accepts

/**
 * One card: report details, the "before" photo and the "after" photo (or
 * the upload form for resolved reports).
 * @param {{report: object, onUploaded: Function}} props the report; called with the updated report
 */
function GalleryCard({ report, onUploaded }) { // used below
  const { t } = useI18n(); // translate function
  const showToast = useToast(); // show messages
  const { formatDate, errorMessage } = useFormat(); // formatting
  const [file, setFile] = useState(null); // the chosen file
  const [uploading, setUploading] = useState(false); // a request is running
  const [error, setError] = useState(''); // the last upload error (text)
  const inputId = `after-photo-${report.id}`; // unique id for the file input
  const errorId = `${inputId}-error`; // id of the error text
  const category = t(`category.${report.category}`); // e.g. "Accessible spot blocked"

  async function handleUpload(event) { // the upload form was sent
    event.preventDefault(); // no page reload
    if (!file) { // nothing chosen
      setError(t('form.required')); // "This field is required."
      return; // stop
    } // end of the check
    setUploading(true); // disable the button
    setError(''); // clear the old error
    try { // the request may fail
      const result = await problemReports.uploadAfterPhoto(report.id, file); // send it
      onUploaded(result.report); // show the new photo
      setFile(null); // forget the file
      event.target.reset(); // empty the file input
      showToast(t('gallery.uploaded'), 'success'); // confirmation
    } catch (err) { // e.g. too large, not resolved
      setError(errorMessage(err)); // show it next to the field
    } finally { // in both cases
      setUploading(false); // enable the button again
    } // end of try/catch/finally
  } // end of handleUpload

  return ( // what this component draws
    <li className="gallery-card">{/* one report */}
      <p className="gallery-card__head">{/* details */}
        <ProblemStatusTag status={report.status} />{' '}{/* "Resolved" ... and a space */}
        <strong>{category}</strong>{/* the category */}
        <span className="muted">{/* zone + date */}
          {' · '}{/* separator */}
          <Link to={`/zones/${report.zoneId}`}>{report.zoneName}</Link>{/* the zone */}
          {' · '}{formatDate(report.createdAt)}{/* the date */}
        </span>{/* end of zone + date */}
      </p>{/* end of the details */}
      <div className="gallery-card__photos">{/* before and after side by side */}
        <figure>{/* before */}
          {report.photoUrl ? ( // the driver sent a photo
            <a href={report.photoUrl} target="_blank" rel="noopener noreferrer">{/* full size in a new tab */}
              <img src={report.photoUrl} alt={t('gallery.beforeAlt', { category, zone: report.zoneName })} loading="lazy" />{/* the photo */}
            </a> // end of the link
          ) : ( // no photo
            <p className="gallery-card__empty">{t('gallery.noBefore')}</p> // "No photo from the driver"
          )}{/* end of the choice */}
          <figcaption>{t('gallery.before')}</figcaption>{/* "Before" */}
        </figure>{/* end of before */}
        <figure>{/* after */}
          {report.afterPhotoUrl ? ( // the admin added a photo
            <a href={report.afterPhotoUrl} target="_blank" rel="noopener noreferrer">{/* full size in a new tab */}
              <img src={report.afterPhotoUrl} alt={t('gallery.afterAlt', { category, zone: report.zoneName })} loading="lazy" />{/* the photo */}
            </a> // end of the link
          ) : ( // no photo yet
            <p className="gallery-card__empty">{/* placeholder */}
              {report.status === 'resolved' ? t('gallery.noAfter') : t('gallery.afterWhenResolved')}{/* "No after photo yet" / "Can be added when resolved" */}
            </p> // end of the placeholder
          )}{/* end of the choice */}
          <figcaption>{/* caption */}
            {t('gallery.after')}{/* "After" */}
            {report.afterPhotoAt && <span className="muted"> · {formatDate(report.afterPhotoAt)}</span>}{/* when it was added */}
          </figcaption>{/* end of the caption */}
        </figure>{/* end of after */}
      </div>{/* end of the photos */}
      {report.status === 'resolved' && ( // only resolved reports get an "after" photo
        <form className="gallery-card__upload" noValidate onSubmit={handleUpload}>{/* the upload form */}
          <label htmlFor={inputId}>{/* the label */}
            {report.afterPhotoUrl ? t('gallery.replace') : t('gallery.add')}{/* "Replace after photo" / "Add after photo" */}
          </label>{/* end of the label */}
          <input // the file input
            id={inputId} // linked to the label
            type="file" // a file chooser
            accept={ACCEPT} // only images
            aria-invalid={error ? true : undefined} // marked invalid after an error
            aria-describedby={error ? errorId : undefined} // the error is read with the field
            onChange={(e) => { setFile(e.target.files?.[0] ?? null); setError(''); }} // remember the file
          />{/* end of the input */}
          <button type="submit" className="btn btn--small" disabled={uploading}>{/* send */}
            {t('gallery.upload')}{/* "Upload" */}
          </button>{/* end of the button */}
          {error && <p id={errorId} className="form-error" role="alert">{error}</p>}{/* the error */}
        </form> // end of the form
      )}{/* end of the resolved check */}
    </li> // end of the card
  ); // end of return
} // end of GalleryCard

/**
 * @param {{version: number}} props changes when the problem table changed something (reload)
 */
export default function ProblemGalleryAdmin({ version }) { // used by AdminPage
  const { t } = useI18n(); // translate function
  const showToast = useToast(); // show messages
  const { errorMessage } = useFormat(); // error messages
  const [reports, setReports] = useState([]); // all problem reports
  const [limit, setLimit] = useState(PAGE_SIZE); // how many cards are shown

  const load = useCallback(async () => { // load all reports
    try { // the request may fail
      setReports((await problemReports.list()).reports); // unresolved first, then newest first (the server's order)
    } catch (err) { // failed
      showToast(errorMessage(err), 'error'); // explain
    } // end of try/catch
  }, [showToast, errorMessage]); // never changes in practice

  useEffect(() => { // load at the start and whenever the table changed something
    load(); // load
  }, [load, version]); // when these change

  const items = reports.filter((r) => r.photoUrl || r.afterPhotoUrl || r.status === 'resolved'); // reports with a photo, or that can get an "after" photo
  const shown = items.slice(0, limit); // the visible part

  const replaceReport = (updated) => setReports((list) => list.map((r) => (r.id === updated.id ? { ...r, ...updated } : r))); // put an updated report into the list

  return ( // what this component draws
    <section className="card" aria-labelledby="gallery-title">{/* a card */}
      <h2 id="gallery-title">{t('gallery.title')}</h2>{/* "Photo gallery (before / after)" */}
      <p className="muted">{t('gallery.intro')}</p>{/* explanation */}
      {items.length === 0 ? ( // nothing to show
        <p className="muted">{t('gallery.empty')}</p> // "No photos yet."
      ) : ( // the cards
        <>{/* list + button */}
          <ul className="gallery">{/* the cards */}
            {shown.map((r) => <GalleryCard key={r.id} report={r} onUploaded={replaceReport} />)}{/* one card per report */}
          </ul>{/* end of the list */}
          <p className="muted">{t('gallery.count', { shown: shown.length, total: items.length })}</p>{/* "Showing 12 of 30" */}
          {shown.length < items.length && ( // more to show
            <button type="button" className="btn btn--secondary" onClick={() => setLimit((n) => n + PAGE_SIZE)}>{/* show more */}
              {t('gallery.more')}{/* "Show more" */}
            </button> // end of the button
          )}{/* end of the more check */}
        </> // end of list + button
      )}{/* end of the choice */}
    </section> // end of the card
  ); // end of return
} // end of ProblemGalleryAdmin
