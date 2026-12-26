/**
 * ParkingDialog.jsx - 2.7 the short question after "I parked here" and after
 * "I'm leaving now": how full is it? One tap sends a normal status report.
 * After parking, the parking timer can be started here too.
 *
 * Nothing is sent by itself: closing the dialog sends no report. Messages are
 * shown inside the dialog, because the rest of the page is blocked while it
 * is open. It is a native <dialog>: Escape closes it, focus stays inside.
 *
 * Uses: client/src/components/OfflineBanner.jsx, client/src/components/StatusBadge.jsx,
 *    client/src/components/TimerControls.jsx, client/src/context/AuthContext.jsx,
 *    client/src/context/ConnectionContext.jsx, client/src/context/ParkingContext.jsx,
 *    client/src/context/ToastContext.jsx, client/src/hooks/useFormat.js,
 *    client/src/i18n/I18nContext.jsx, client/src/services/api.js
 * Used by: client/src/components/Layout.jsx
 */
import { useEffect, useRef, useState } from 'react'; // tools of React for components. useEffect = does something after drawing, useRef = a box that keeps its content, useState = keeps a value between two drawings. import { a } from file = take the part with the name a out of that file
import { Link, useLocation } from 'react-router-dom'; // links + current address. Link = a link that does not reload the page, useLocation = the present address
import { statusReports } from '../services/api.js'; // the API call
import { useI18n } from '../i18n/I18nContext.jsx'; // the texts in Bosnian and English
import { useAuth } from '../context/AuthContext.jsx'; // who is logged in
import { useOnline } from '../context/ConnectionContext.jsx'; // is there a connection?
import { useParking } from '../context/ParkingContext.jsx'; // the question to show
import { useToast } from '../context/ToastContext.jsx'; // small messages at the bottom of the screen
import useFormat from '../hooks/useFormat.js'; // turns errors into sentences. without { } = the main thing ("export default") of that file
import { STATUS_SYMBOLS } from './StatusBadge.jsx'; // ✓ ◐ ✕
import { OfflineNote } from './OfflineBanner.jsx'; // "Reporting needs an internet connection."
import TimerControls from './TimerControls.jsx'; // the parking timer

const CHOICES = ['free', 'crowded', 'full']; // "closed" is missing on purpose: nobody can park behind a closed ramp. const = a name whose value is set once

/**
 * "How full is it?" with three buttons, or a hint for guests.
 * @param {{zone: {id: number}, legend: string, onSent: Function, onClose: Function}} props the zone, the question, what to do afterwards
 */
function StatusQuestion({ zone, legend, onSent, onClose }) { // a component of its own, so it starts fresh for every question. ({ a, b }) = the function gets one object and takes these parts out of it
  const { t } = useI18n(); // t('name') gives a text in the chosen language (client/src/i18n/I18nContext.jsx). const { a, b } = x takes the parts a and b out of the object x
  const { user } = useAuth(); // user = the person who is logged in, or null for a guest (client/src/context/AuthContext.jsx)
  const { errorMessage } = useFormat(); // translate API errors
  const online = useOnline(); // true or false (client/src/context/ConnectionContext.jsx)
  const location = useLocation(); // location.pathname and location.search = the present address
  const [busy, setBusy] = useState(false); // true switches the buttons off. useState keeps a value between two drawings: [the value, the function that changes it]; changing it draws the component again. [a, b] = takes the first and the second element out of a list
  const [error, setError] = useState(''); // '' = no error

  if (!online) return <OfflineNote />; // no report without a connection. <OfflineNote> is our own component from OfflineBanner.jsx; the names after it are the values it gets. ! = not
  if (!user) { // guests cannot report. if (condition) = do it only when the condition is true
    const next = encodeURIComponent(location.pathname + location.search); // encodeURIComponent makes the address safe as a value inside another address
    return ( // a hint with a login link. return = the result of the function
      <p className="notice">{/* a box with a grey background. <p> = a paragraph. className = the name(s) under which the CSS files describe the look: .notice is in components.css */}
        <Link to={`/login?next=${next}`} onClick={onClose}>{t('nav.login')}</Link> - {t('panel.loginToReport')}{/* "Log in - Log in to report ...". Link (react-router-dom) = a link that changes the page without loading it again; "to" is the address. t('name') takes the text from en.js or bs.js */}
      </p> // end of the hint: </...> closes the tag with the same name
    ); // end of return: ) ends what return gives back, the semicolon ends the command
  } // end of the guest case: } ends the "if" part

  async function send(status) { // called by the three buttons. async = a function that may wait with await; it gives back a promise
    setBusy(true); // a second tap would send a second report
    setError(''); // a new try begins
    try { // without a connection, for example; then "catch" below takes over. try = if something goes wrong in here, catch takes over
      await statusReports.create(zone.id, status); // POST /api/status-reports; the server tells all open maps about it. await = wait for the answer before going on
    } catch (err) { // e.g. "You already reported this zone"
      setError(errorMessage(err)); // stays in the window, because the page behind it is blocked
      setBusy(false); // the user may try another button
      return; // leaves the function, so onSent() is not reached
    } // end of try/catch: } ends the "catch" part
    onSent(); // handleSent of the component below
  } // end of send: } ends the function send

  return ( // the question
    <>{/* buttons + error. <> </> = a wrapper that leaves nothing on the page */}
      <fieldset className="status-buttons">{/* related buttons with a common legend. <fieldset> = fields that belong together */}
        <legend>{legend}</legend>{/* "How full is it?". <legend> = the title of a <fieldset>. { } inside the tags = here JavaScript begins, and its result is shown */}
        <div className="button-row">{/* the buttons stand next to each other and go to a new line if there is no space. <div> = a plain box that groups other elements */}
          {CHOICES.map((status) => ( // map draws one button for every word in CHOICES. .map() makes a new list by doing something with every element. (x) => y = a short function: it gets x and gives back y
            <button key={status} type="button" className={`btn btn--status btn--${status}`} disabled={busy} onClick={() => send(status)}>{/* the end of the class name is the status, so every status has its own colour. <button> = something to press; type="button" keeps it from sending a form. key = a different value for each element of a list, so React can tell them apart */}
              <span aria-hidden="true">{STATUS_SYMBOLS[status]} </span>{/* the sign for this status; the word follows, so nobody depends on the sign. <span> = a small piece inside a line. aria-hidden = screen readers skip it */}
              {t(`status.${status}`)}{/* the word itself, in the chosen language. `text ${value}` = a text with values put into it */}
            </button> // end of the button
          ))}{/* end of the buttons: ) ends the result of the short function, ) ends CHOICES.map(, } ends the JavaScript part */}
        </div>{/* end of the row */}
      </fieldset>{/* end of the group */}
      <div role="alert">{error && <p className="field-error">{error}</p>}</div>{/* read out when it appears. condition && something = draw it only if the condition is true. role = tells screen readers what this is */}
    </> // end of the question
  ); // end of return: ) ends what return gives back, the semicolon ends the command
} // end of StatusQuestion: } ends the function StatusQuestion

export default function ParkingDialog() { // Layout.jsx draws it once for all pages. export default = the main thing of this file; it is imported without { }
  const { t } = useI18n(); // t('name') gives a text in the chosen language (client/src/i18n/I18nContext.jsx)
  const showToast = useToast(); // showToast(text, type) shows a small message at the bottom of the screen (client/src/context/ToastContext.jsx)
  const { question, closeQuestion } = useParking(); // from ParkingContext.jsx; kind is 'parked' or 'leaving'
  const dialogRef = useRef(null); // needed for showModal() and close(). useRef = a box whose content (.current) stays the same between two drawings
  const doneRef = useRef(null); // gets the focus after sending
  const [sent, setSent] = useState(false); // true shows the thank-you line instead of the buttons

  useEffect(() => { // an effect, because the window has to exist before it can be opened. useEffect runs this function after drawing; the list at its end says when to run it again
    if (!question) return; // null: nobody has parked or left just now
    if (!dialogRef.current.open) dialogRef.current.showModal(); // showModal opens the window and blocks the page behind it; an open window must not be opened again
  }, [question]); // runs when "question" changes

  function handleClose() { // the browser's event "close" calls it, no matter how the window was closed
    closeQuestion(); // question becomes null in ParkingContext.jsx
    setSent(false); // so the next question begins with the buttons
    setTimeout(() => { // setTimeout without a time = right after everything that is happening now
      if (document.activeElement === document.body) document.getElementById('main')?.focus(); // document.body has the focus = nobody has it; then the content gets it, so the keyboard does not start at the top again. ?. = stop without an error if the part before it is missing. === = is exactly the same
    }); // end of setTimeout: } ends the function, ) ends setTimeout(, the semicolon ends the command
  } // end of handleClose: } ends the function handleClose

  function handleSent() { // onSent of the question above
    if (question.kind === 'leaving') { // the driver has left; there is no timer to set
      dialogRef.current.close(); // this also calls handleClose
      showToast(t('panel.reportSent'), 'success'); // the page is free again, so a normal message can be seen
      return; // leaves the function
    } // end of the leaving case: } ends the "if" part
    setSent(true); // the buttons disappear, the thank-you line appears
    doneRef.current?.focus(); // the last button is always there
  } // end of handleSent: } ends the function handleSent

  const parked = question?.kind === 'parked'; // decides which texts are shown
  return ( // everything inside the brackets appears on the screen
    <dialog ref={dialogRef} className="dialog parking-dialog" aria-labelledby="parking-dialog-title" onClose={handleClose}>{/* hidden until showModal(). <dialog> = the browser's own window. ref = connects the element with a box made by useRef */}
      {question && ( // only while there is a question
        <>{/* the content */}
          <h2 id="parking-dialog-title">{parked ? t('timer.running', { zone: question.zone.name }) : t('parking.thanks')}</h2>{/* "Parked: X" / "Thank you!". a ? b : c = if a is true take b, otherwise c. t('name') takes the text from en.js or bs.js */}
          <p className="muted">{t(parked ? 'parking.saved' : 'leaving.sent')}</p>{/* what has just happened. <p> = a paragraph. className = the name(s) under which the CSS files describe the look: .muted is in base.css */}
          <div role="status">{sent && <p className="parking-dialog__sent">✓ {t('panel.reportSent')}</p>}</div>{/* read out when it appears */}
          {!sent && <StatusQuestion zone={question.zone} legend={t(parked ? 'parking.howFull' : 'parking.howFullNow')} onSent={handleSent} onClose={() => dialogRef.current.close()} />}{/* the question. <StatusQuestion> is written further up in this file. ! = not */}
          {parked && <TimerControls zone={question.zone} idPrefix="dialog" />}{/* optional timer. <TimerControls> is our own component from TimerControls.jsx; the names after it are the values it gets */}
          <button ref={doneRef} type="button" className="btn btn--secondary" onClick={() => dialogRef.current.close()}>{/* closes without sending. onClick = the function that runs after a click */}
            {t(parked ? 'parking.done' : 'parking.skip')}{/* "Done" / "Skip" */}
          </button>{/* end of the button */}
        </> // end of the content
      )}{/* end of the check: ) ends the group, } ends the JavaScript part */}
    </dialog> // end of the dialog
  ); // end of return: ) ends what return gives back, the semicolon ends the command
} // end of ParkingDialog: } ends the function ParkingDialog
