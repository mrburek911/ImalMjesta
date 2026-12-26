/**
 * QuickReport.jsx - 2.2 content of the small popup that opens when a zone
 * marker is clicked (or chosen with Enter / Space): the zone's status, the
 * report buttons (one tap), "Still free? Confirm", and a "Details" button
 * that opens the full side panel. 2.7: + "I parked here". Guests see a login link instead of the
 * report buttons.
 *
 * Focus: the popup heading receives focus when the popup opens; Escape
 * closes the popup (the map page then returns focus to the marker).
 */
import { useEffect, useRef } from 'react'; // React hooks
import { Link, useLocation } from 'react-router-dom'; // links + current address
import { useI18n } from '../i18n/I18nContext.jsx'; // translations
import useFormat from '../hooks/useFormat.js'; // formatting
import { StatusBadge, STATUS_SYMBOLS, AccessTag } from './StatusBadge.jsx'; // status pill + symbols
import ParkButton from './ParkButton.jsx'; // 2.7: "I parked here" / "I'm leaving now"
import useZoneActions from '../hooks/useZoneActions.js'; // 2.7: the "leaving" action
import { ConfirmStatusButton } from './ZoneDetails.jsx'; // "Still free? Confirm"
import { OfflineNote } from './OfflineBanner.jsx'; // 2.4: "Reporting needs an internet connection."
import { useOnline } from '../context/ConnectionContext.jsx'; // 2.4: is there a connection?

const BASE_STATUSES = ['free', 'crowded', 'full']; // statuses every zone can get

/**
 * @param {object} props
 *   zone      the zone
 *   user      the logged-in user, or null
 *   busy      a report is being sent
 *   onReport  called with (zone, status)
 *   onDetails open the side panel
 *   onClose   close the popup
 */
export default function QuickReport({ zone, user, busy, onReport, onDetails, onClose }) { // used by the map page
  const { t } = useI18n(); // translate function
  const { timeAgo, formatPrice } = useFormat(); // formatting
  const location = useLocation(); // the current address
  const online = useOnline(); // 2.4: is the server reachable?
  const { leave, busy: leavingBusy } = useZoneActions(); // 2.7: "I'm leaving now" (the map updates through live updates)
  const headingRef = useRef(null); // the popup heading
  const headingId = `quick-${zone.id}-title`; // unique id (one popup per marker)

  useEffect(() => { // the popup content appears only when the popup opens
    headingRef.current?.focus(); // move focus into the popup
  }, []); // only when it opens

  function handleKeyDown(event) { // keys inside the popup
    if (event.key === 'Escape') { // Escape closes the popup ...
      event.stopPropagation(); // ... but not the side panel as well
      onClose(); // close it
    } // end of the Escape case
  } // end of handleKeyDown

  const statuses = zone.hasRamp ? [...BASE_STATUSES, 'closed'] : BASE_STATUSES; // "Closed" only for zones with a ramp
  const next = encodeURIComponent(location.pathname + location.search); // come back here after login

  return ( // what this component draws
    <div className="quick-report" role="dialog" aria-labelledby={headingId} onKeyDown={handleKeyDown}>{/* a small non-modal dialog, named by its heading */}
      <h2 id={headingId} ref={headingRef} className="quick-report__title" tabIndex={-1}>{/* focusable by code */}
        {zone.name}{/* the zone name */}
      </h2>{/* end of the heading */}
      <p className="quick-report__status">{/* status line */}
        <StatusBadge status={zone.status} current />{' '}{/* e.g. "Free" and a space (2.4: marked as old while offline) */}
        <span className="muted">{formatPrice(zone.pricePerHour)} · {timeAgo(zone.lastUpdated)}</span>{/* price and last report */}
        {zone.access !== 'public' && ' '}{/* 2.5: a space before the tag */}
        <AccessTag access={zone.access} />{/* 2.5: "Customers only" (nothing for public zones) */}
      </p>{/* end of the status line */}
      <ParkButton zone={zone} onLeaving={leave} busy={busy || leavingBusy} />{/* 2.7: "I parked here" / "I'm leaving now" */}
      <OfflineNote />{/* 2.4: why the buttons are switched off (nothing while online) */}
      {user ? ( // logged in: the report buttons
        <>{/* confirm + buttons */}
          <ConfirmStatusButton zone={zone} onReport={onReport} busy={busy} />{/* "Still free? Confirm" */}
          <p className="quick-report__label">{t('panel.reportStatus')}</p>{/* "How is parking here right now?" */}
          <div className="button-row quick-report__buttons">{/* buttons side by side */}
            {statuses.map((status) => ( // one button per status
              <button // a status button
                key={status} // React needs a unique key
                type="button" // not a form submit
                className={`btn btn--small btn--status btn--${status}`} // coloured by status
                disabled={busy || !online} // no double reports (2.4: and not without a connection)
                onClick={() => onReport(zone, status)} // send the report
              >{/* end of the opening tag */}
                <span aria-hidden="true">{STATUS_SYMBOLS[status]} </span>{/* the symbol */}
                {t(`status.${status}`)}{/* the text */}
              </button> // end of the button
            ))}{/* end of the buttons */}
          </div>{/* end of the row */}
        </> // end of the logged-in part
      ) : online && ( // guest: a hint with a login link (2.4: logging in needs a connection)
        <p className="quick-report__login">{/* small text */}
          <Link to={`/login?next=${next}`}>{t('nav.login')}</Link> - {t('panel.loginToReport')}{/* "Log in - Log in to report ..." */}
        </p> // end of the hint
      )}{/* end of the choice */}
      <button type="button" className="btn btn--ghost btn--small quick-report__details" onClick={onDetails}>{/* open the side panel */}
        {t('quick.details')}{/* "All details" */}
      </button>{/* end of the button */}
    </div> // end of the group
  ); // end of return
} // end of QuickReport
