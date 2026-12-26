/**
 * QuickReport.jsx - 2.2 content of the small popup that opens when a zone
 * marker is clicked (or chosen with Enter / Space): the zone's status, the
 * report buttons (one tap), "Still free? Confirm", and a "Details" button
 * that opens the full side panel. 2.7: + "I parked here". Guests see a login link instead of the
 * report buttons.
 *
 * Focus: the popup heading receives focus when the popup opens; Escape
 * closes the popup (the map page then returns focus to the marker).
 *
 * Uses: client/src/components/OfflineBanner.jsx, client/src/components/ParkButton.jsx,
 *    client/src/components/StatusBadge.jsx, client/src/components/ZoneDetails.jsx,
 *    client/src/context/ConnectionContext.jsx, client/src/hooks/useFormat.js,
 *    client/src/hooks/useZoneActions.js, client/src/i18n/I18nContext.jsx
 * Used by: client/src/components/ZoneLayer.jsx
 */
import { useEffect, useRef } from 'react'; // tools of React for components. useEffect = does something after drawing, useRef = a box that keeps its content. import { a } from file = take the part with the name a out of that file
import { Link, useLocation } from 'react-router-dom'; // links + current address. Link = a link that does not reload the page, useLocation = the present address
import { useI18n } from '../i18n/I18nContext.jsx'; // the texts in Bosnian and English
import useFormat from '../hooks/useFormat.js'; // functions that write times, prices, distances and errors as text (client/src/hooks/useFormat.js). without { } = the main thing ("export default") of that file
import { StatusBadge, STATUS_SYMBOLS, AccessTag } from './StatusBadge.jsx'; // status pill + symbols
import ParkButton from './ParkButton.jsx'; // 2.7: "I parked here" / "I'm leaving now"
import useZoneActions from '../hooks/useZoneActions.js'; // 2.7: the "leaving" action
import { ConfirmStatusButton } from './ZoneDetails.jsx'; // "Still free? Confirm"
import { OfflineNote } from './OfflineBanner.jsx'; // 2.4: "Reporting needs an internet connection."
import { useOnline } from '../context/ConnectionContext.jsx'; // 2.4: is there a connection?

const BASE_STATUSES = ['free', 'crowded', 'full']; // "closed" is added below, only for zones with a ramp. const = a name whose value is set once

/**
 * @param {object} props
 *   zone      the zone
 *   user      the logged-in user, or null
 *   busy      a report is being sent
 *   onReport  called with (zone, status)
 *   onDetails open the side panel
 *   onClose   close the popup
 */
export default function QuickReport({ zone, user, busy, onReport, onDetails, onClose }) { // ZoneLayer.jsx puts it into the popup of a marker. export default = the main thing of this file; it is imported without { }. ({ a, b }) = the function gets one object and takes these parts out of it
  const { t } = useI18n(); // t('name') gives a text in the chosen language (client/src/i18n/I18nContext.jsx). const { a, b } = x takes the parts a and b out of the object x
  const { timeAgo, formatPrice } = useFormat(); // functions that write times, prices, distances and errors as text (client/src/hooks/useFormat.js)
  const location = useLocation(); // location.pathname and location.search = the present address
  const online = useOnline(); // 2.4: true or false (client/src/context/ConnectionContext.jsx)
  const { leave, busy: leavingBusy } = useZoneActions(); // { busy: leavingBusy } takes "busy" under another name, because "busy" already exists here
  const headingRef = useRef(null); // gets the focus when the popup opens. useRef = a box whose content (.current) stays the same between two drawings
  const headingId = `quick-${zone.id}-title`; // the id contains the number of the zone, so it exists only once on the page. `text ${value}` = a text with values put into it

  useEffect(() => { // Leaflet draws the content only when the popup opens, so this effect runs at the right moment. useEffect runs this function after drawing; the list at its end says when to run it again. (x) => y = a short function: it gets x and gives back y
    headingRef.current?.focus(); // the screen reader reads the name of the zone. ?. = stop without an error if the part before it is missing. .focus() puts the keyboard on this element
  }, []); // [] = only once

  function handleKeyDown(event) { // is asked for every key that is pressed inside the popup
    if (event.key === 'Escape') { // only Escape is interesting. === = is exactly the same. if (condition) = do it only when the condition is true
      event.stopPropagation(); // otherwise the listener of MapPage.jsx would close the panel too. stopPropagation() = nobody else gets this event
      onClose(); // closePopup in ZoneLayer.jsx, which gives the focus back to the marker
    } // end of the Escape case: } ends the "if" part
  } // end of handleKeyDown: } ends the function handleKeyDown

  const statuses = zone.hasRamp ? [...BASE_STATUSES, 'closed'] : BASE_STATUSES; // [...list, 'closed'] = a new list with one more element. a ? b : c = if a is true take b, otherwise c. ... = copy all parts into here
  const next = encodeURIComponent(location.pathname + location.search); // encodeURIComponent makes the address safe as a value inside another address

  return ( // everything inside the brackets appears on the screen. return = the result of the function
    <div className="quick-report" role="dialog" aria-labelledby={headingId} onKeyDown={handleKeyDown}>{/* a small non-modal dialog, named by its heading. <div> = a plain box that groups other elements. className = the name(s) under which the CSS files describe the look: .quick-report is in components.css */}
      <h2 id={headingId} ref={headingRef} className="quick-report__title" tabIndex={-1}>{/* focusable by code. <h2> = a heading one level below <h1>. id = a name that exists only once on the page */}
        {zone.name}{/* the zone name. { } inside the tags = here JavaScript begins, and its result is shown */}
      </h2>{/* end of the heading: </...> closes the tag with the same name */}
      <p className="quick-report__status">{/* status line. <p> = a paragraph */}
        <StatusBadge status={zone.status} current />{' '}{/* e.g. "Free" and a space (2.4: marked as old while offline). <StatusBadge> is our own component from StatusBadge.jsx; the names after it are the values it gets */}
        <span className="muted">{formatPrice(zone.pricePerHour)} · {timeAgo(zone.lastUpdated)}</span>{/* price and last report. <span> = a small piece inside a line */}
        {zone.access !== 'public' && ' '}{/* 2.5: a space before the tag. condition && something = draw it only if the condition is true. !== = is not the same */}
        <AccessTag access={zone.access} />{/* 2.5: "Customers only" (nothing for public zones). <AccessTag> is our own component from StatusBadge.jsx; the names after it are the values it gets */}
      </p>{/* end of the status line */}
      <ParkButton zone={zone} onLeaving={leave} busy={busy || leavingBusy} />{/* 2.7: "I parked here" / "I'm leaving now". <ParkButton> is our own component from ParkButton.jsx; the names after it are the values it gets */}
      <OfflineNote />{/* 2.4: why the buttons are switched off (nothing while online). <OfflineNote> is our own component from OfflineBanner.jsx; the names after it are the values it gets */}
      {user ? ( // logged in: the report buttons
        <>{/* confirm + buttons. <> </> = a wrapper that leaves nothing on the page */}
          <ConfirmStatusButton zone={zone} onReport={onReport} busy={busy} />{/* "Still free? Confirm". <ConfirmStatusButton> is our own component from ZoneDetails.jsx; the names after it are the values it gets */}
          <p className="quick-report__label">{t('panel.reportStatus')}</p>{/* "How is parking here right now?". t('name') takes the text from en.js or bs.js */}
          <div className="button-row quick-report__buttons">{/* the buttons stand next to each other and go to a new line if there is no space */}
            {statuses.map((status) => ( // one button per status. .map() makes a new list by doing something with every element
              <button // a status button. <button> = something to press; type="button" keeps it from sending a form
                key={status} // React needs a unique key. key = a different value for each element of a list, so React can tell them apart
                type="button" // without type="button" a button inside a form would send the form
                className={`btn btn--small btn--status btn--${status}`} // the end of the class name is the status, so every status has its own colour
                disabled={busy || !online} // no double reports (2.4: and not without a connection). disabled = grey and not usable while the condition is true. ! = not
                onClick={() => onReport(zone, status)} // send the report. onClick = the function that runs after a click
              >{/* end of the opening tag: > ends the first tag of <button>; what follows stands inside it */}
                <span aria-hidden="true">{STATUS_SYMBOLS[status]} </span>{/* the sign for this status; the word follows, so nobody depends on the sign. aria-hidden = screen readers skip it */}
                {t(`status.${status}`)}{/* the word itself, in the chosen language */}
              </button> // end of the button
            ))}{/* end of the buttons: ) ends the result of the short function, ) ends statuses.map(, } ends the JavaScript part */}
          </div>{/* end of the row */}
        </> // end of the logged-in part
      ) : online && ( // guest: a hint with a login link (2.4: logging in needs a connection). && = and
        <p className="quick-report__login">{/* small text */}
          <Link to={`/login?next=${next}`}>{t('nav.login')}</Link> - {t('panel.loginToReport')}{/* "Log in - Log in to report ...". Link (react-router-dom) = a link that changes the page without loading it again; "to" is the address */}
        </p> // end of the hint
      )}{/* end of the choice: ) ends the group, } ends the JavaScript part */}
      <button type="button" className="btn btn--ghost btn--small quick-report__details" onClick={onDetails}>{/* open the side panel */}
        {t('quick.details')}{/* "All details" */}
      </button>{/* end of the button */}
    </div> // end of the group
  ); // end of return: ) ends what return gives back, the semicolon ends the command
} // end of QuickReport: } ends the function QuickReport
