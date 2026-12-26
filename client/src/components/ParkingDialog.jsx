/**
 * ParkingDialog.jsx - 2.7 the short question after "I parked here" and after
 * "I'm leaving now": how full is it? One tap sends a normal status report.
 * After parking, the parking timer can be started here too.
 *
 * Nothing is sent by itself: closing the dialog sends no report. Messages are
 * shown inside the dialog, because the rest of the page is blocked while it
 * is open. It is a native <dialog>: Escape closes it, focus stays inside.
 */
import { useEffect, useRef, useState } from 'react'; // React hooks
import { Link, useLocation } from 'react-router-dom'; // links + current address
import { statusReports } from '../services/api.js'; // the API call
import { useI18n } from '../i18n/I18nContext.jsx'; // translations
import { useAuth } from '../context/AuthContext.jsx'; // the logged-in user
import { useOnline } from '../context/ConnectionContext.jsx'; // is there a connection?
import { useParking } from '../context/ParkingContext.jsx'; // the question to show
import { useToast } from '../context/ToastContext.jsx'; // on-page messages
import useFormat from '../hooks/useFormat.js'; // error messages
import { STATUS_SYMBOLS } from './StatusBadge.jsx'; // ✓ ◐ ✕
import { OfflineNote } from './OfflineBanner.jsx'; // "Reporting needs an internet connection."
import TimerControls from './TimerControls.jsx'; // the parking timer

const CHOICES = ['free', 'crowded', 'full']; // what a driver standing there can see

/**
 * "How full is it?" with three buttons, or a hint for guests.
 * @param {{zone: {id: number}, legend: string, onSent: Function, onClose: Function}} props the zone, the question, what to do afterwards
 */
function StatusQuestion({ zone, legend, onSent, onClose }) { // used below
  const { t } = useI18n(); // translate function
  const { user } = useAuth(); // the logged-in user, or null
  const { errorMessage } = useFormat(); // translate API errors
  const online = useOnline(); // is the server reachable?
  const location = useLocation(); // the current address
  const [busy, setBusy] = useState(false); // is a request running?
  const [error, setError] = useState(''); // why the report was not accepted

  if (!online) return <OfflineNote />; // no report without a connection
  if (!user) { // guests cannot report
    const next = encodeURIComponent(location.pathname + location.search); // come back here after login
    return ( // a hint with a login link
      <p className="notice">{/* grey box */}
        <Link to={`/login?next=${next}`} onClick={onClose}>{t('nav.login')}</Link> - {t('panel.loginToReport')}{/* "Log in - Log in to report ..." */}
      </p> // end of the hint
    ); // end of return
  } // end of the guest case

  async function send(status) { // a status was chosen
    setBusy(true); // disable the buttons
    setError(''); // forget an earlier error
    try { // the request may fail
      await statusReports.create(zone.id, status); // send it (open maps update by themselves, through live updates)
    } catch (err) { // e.g. "You already reported this zone"
      setError(errorMessage(err)); // explain inside the dialog
      setBusy(false); // enable the buttons again
      return; // not sent
    } // end of try/catch
    onSent(); // success
  } // end of send

  return ( // the question
    <>{/* buttons + error */}
      <fieldset className="status-buttons">{/* related buttons with a common legend */}
        <legend>{legend}</legend>{/* "How full is it?" */}
        <div className="button-row">{/* buttons side by side */}
          {CHOICES.map((status) => ( // one button per status
            <button key={status} type="button" className={`btn btn--status btn--${status}`} disabled={busy} onClick={() => send(status)}>{/* coloured by status */}
              <span aria-hidden="true">{STATUS_SYMBOLS[status]} </span>{/* the symbol */}
              {t(`status.${status}`)}{/* the text */}
            </button> // end of the button
          ))}{/* end of the buttons */}
        </div>{/* end of the row */}
      </fieldset>{/* end of the group */}
      <div role="alert">{error && <p className="field-error">{error}</p>}</div>{/* read out when it appears */}
    </> // end of the question
  ); // end of return
} // end of StatusQuestion

export default function ParkingDialog() { // shown by Layout on every page
  const { t } = useI18n(); // translate function
  const showToast = useToast(); // show messages
  const { question, closeQuestion } = useParking(); // { kind, zone } or null
  const dialogRef = useRef(null); // the <dialog> element
  const doneRef = useRef(null); // the last button
  const [sent, setSent] = useState(false); // was the report sent?

  useEffect(() => { // when a question appears
    if (!question) return; // nothing to ask
    if (!dialogRef.current.open) dialogRef.current.showModal(); // modal: the rest of the page is inert
  }, [question]); // whenever it changes

  function handleClose() { // closed with the button, Escape or after sending
    closeQuestion(); // forget the question
    setSent(false); // ready for the next one
    setTimeout(() => { // after the browser has returned the focus
      if (document.activeElement === document.body) document.getElementById('main')?.focus(); // the pressed button is gone: go to the content
    }); // end of setTimeout
  } // end of handleClose

  function handleSent() { // the report was accepted
    if (question.kind === 'leaving') { // nothing else to do here
      dialogRef.current.close(); // close the dialog ...
      showToast(t('panel.reportSent'), 'success'); // ... and say thank you on the page
      return; // done
    } // end of the leaving case
    setSent(true); // parked: the timer can still be started
    doneRef.current?.focus(); // the pressed button disappears, so move the focus
  } // end of handleSent

  const parked = question?.kind === 'parked'; // after "I parked here"
  return ( // what this component draws
    <dialog ref={dialogRef} className="dialog parking-dialog" aria-labelledby="parking-dialog-title" onClose={handleClose}>{/* hidden until showModal() */}
      {question && ( // only while there is a question
        <>{/* the content */}
          <h2 id="parking-dialog-title">{parked ? t('timer.running', { zone: question.zone.name }) : t('parking.thanks')}</h2>{/* "Parked: X" / "Thank you!" */}
          <p className="muted">{t(parked ? 'parking.saved' : 'leaving.sent')}</p>{/* what has just happened */}
          <div role="status">{sent && <p className="parking-dialog__sent">✓ {t('panel.reportSent')}</p>}</div>{/* read out when it appears */}
          {!sent && <StatusQuestion zone={question.zone} legend={t(parked ? 'parking.howFull' : 'parking.howFullNow')} onSent={handleSent} onClose={() => dialogRef.current.close()} />}{/* the question */}
          {parked && <TimerControls zone={question.zone} idPrefix="dialog" />}{/* optional timer */}
          <button ref={doneRef} type="button" className="btn btn--secondary" onClick={() => dialogRef.current.close()}>{/* closes without sending */}
            {t(parked ? 'parking.done' : 'parking.skip')}{/* "Done" / "Skip" */}
          </button>{/* end of the button */}
        </> // end of the content
      )}{/* end of the check */}
    </dialog> // end of the dialog
  ); // end of return
} // end of ParkingDialog
