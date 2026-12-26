/**
 * ZoneDetails.jsx - zone information + actions, used by the map panel and
 * the zone page.
 *
 * Purely presentational for reports: it receives data and callbacks, and the
 * page does the API calls (through useZoneActions). 2.1 adds the favourite
 * star, directions, the parking timer, "usually at this hour", the planned
 * closure note and the number of accessible spots. 2.2 adds the walking
 * time to the university, how and where to pay, the arrival forecast,
 * "Notify me when free" and the one-tap "Still free?" confirmation. 2.7: the
 * main button is "I parked here", and the timer appears after parking.
 *
 * Props:
 *   zone, user
 *   onReport(zone, status), onLeaving(zone), busy
 *   payPoints     2.2: places to pay of this zone (default: zone.payPoints)
 *   headingLevel  'h1' | 'h2'
 *   headingId     id for aria-labelledby (the heading can receive focus)
 *   headingRef    ref to the heading, so the page can move focus to it
 *   showLinks     show "Zone details" / "Report a problem" links
 *   idPrefix      keeps element ids unique when two panels could exist
 */
import { Link, useLocation } from 'react-router-dom'; // links + current address
import { useI18n } from '../i18n/I18nContext.jsx'; // translations
import useFormat from '../hooks/useFormat.js'; // formatting
import { StatusBadge, TypeTag, AccessibleTag, STATUS_SYMBOLS, AccessTag } from './StatusBadge.jsx'; // badges
import FavoriteButton from './FavoriteButton.jsx'; // 2.1: star
import NavigateLinks from './NavigateLinks.jsx'; // 2.1: directions
import ParkButton from './ParkButton.jsx'; // 2.7: "I parked here" / "I'm leaving now"
import { useParking } from '../context/ParkingContext.jsx'; // 2.7: where the driver is parked
import TimerControls from './TimerControls.jsx'; // 2.1: parking timer
import TypicalNow from './TypicalNow.jsx'; // 2.1: usual status at this hour
import ArrivalForecast from './ArrivalForecast.jsx'; // 2.2: forecast for the arrival time
import PayPointList from './PayPointList.jsx'; // 2.2: places to pay
import WatchButton from './WatchButton.jsx'; // 2.2: notify me when free
import { walkToIus } from '../utils/walking.js'; // 2.2: walking time to the university (2.4: only near it)
import { OfflineNote } from './OfflineBanner.jsx'; // 2.4: "Reporting needs an internet connection."
import { useOnline } from '../context/ConnectionContext.jsx'; // 2.4: is there a connection?

const BASE_STATUSES = ['free', 'crowded', 'full']; // statuses every zone can get
const CONFIRMABLE = ['free', 'crowded', 'full', 'closed']; // 2.2: statuses that can be confirmed with one tap

/**
 * 2.2: one-tap confirmation of the current status ("Still free?"). Sends
 * the same status again as a normal report (the 5-minute rule still applies).
 * Exported for the quick-report popup on the map.
 * @param {object} props zone, onReport, busy, className
 */
export function ConfirmStatusButton({ zone, onReport, busy, className = '' }) { // used below and by the map popup
  const { t } = useI18n(); // translate function
  const online = useOnline(); // 2.4: is the server reachable?
  if (!CONFIRMABLE.includes(zone.status)) return null; // "unknown" cannot be confirmed
  if (zone.status === 'closed' && !zone.hasRamp) return null; // only ramp zones can be reported closed
  return ( // the button
    <button // the confirm button
      type="button" // not a form submit
      className={`btn btn--small btn--confirm ${className}`.trim()} // outlined button
      disabled={busy || !online} // no double reports (2.4: and not without a connection)
      onClick={() => onReport(zone, zone.status)} // report the same status again
    >{/* end of the opening tag */}
      <span aria-hidden="true">{STATUS_SYMBOLS[zone.status]} </span>{/* the status symbol */}
      {t(`confirm.${zone.status}`)}{/* e.g. "Still free? Confirm" */}
    </button> // end of the button
  ); // end of return
} // end of ConfirmStatusButton

/**
 * The report buttons (or a login hint for guests).
 * @param {object} props zone, user, onReport, onLeaving, busy
 */
function ReportActions({ zone, user, onReport, onLeaving, busy }) { // used below
  const { t } = useI18n(); // translate function
  const { parking } = useParking(); // 2.7: where the driver is parked
  const location = useLocation(); // the current address
  const online = useOnline(); // 2.4: is the server reachable?

  if (!user && !online) return <OfflineNote />; // 2.4: logging in needs a connection too
  if (!user) { // guests cannot report
    const next = encodeURIComponent(location.pathname + location.search); // come back here after login
    return ( // a hint with a login link
      <p className="notice">{/* grey box */}
        <Link to={`/login?next=${next}`}>{t('nav.login')}</Link> - {t('panel.loginToReport')}{/* "Log in - Log in to report ..." */}
      </p> // end of the hint
    ); // end of return
  } // end of the guest case

  const statuses = zone.hasRamp ? [...BASE_STATUSES, 'closed'] : BASE_STATUSES; // "Closed" only for zones with a ramp (the API checks too)

  return ( // the buttons
    <div className="zone-actions">{/* group of actions */}
      <OfflineNote />{/* 2.4: why the buttons are switched off (nothing while online) */}
      <ConfirmStatusButton zone={zone} onReport={onReport} busy={busy} />{/* 2.2: "Still free? Confirm" */}
      <fieldset className="status-buttons">{/* related buttons with a common legend */}
        <legend>{t('panel.reportStatus')}</legend>{/* "How is parking here right now?" */}
        <div className="button-row">{/* buttons side by side */}
          {statuses.map((status) => ( // one button per status
            <button // a status button
              key={status} // React needs a unique key
              type="button" // not a form submit
              className={`btn btn--status btn--${status}`} // coloured by status
              disabled={busy || !online} // no double reports (2.4: and not without a connection)
              onClick={() => onReport(zone, status)} // send the report
            >{/* end of the opening tag */}
              <span aria-hidden="true">{STATUS_SYMBOLS[status]} </span>{/* the symbol */}
              {t(`status.${status}`)}{/* the text */}
            </button> // end of the button
          ))}{/* end of the buttons */}
        </div>{/* end of the row */}
      </fieldset>{/* end of the group */}
      {parking?.zoneId !== zone.id && ( // 2.7: for drivers who did not press "I parked here" (otherwise the main button says it)
        <button type="button" className="btn btn--secondary" disabled={busy || !online} onClick={() => onLeaving(zone)}>{/* "I'm leaving now" */}
          <span aria-hidden="true">🚗 </span>{/* car symbol */}
          {t('leaving.button')}{/* the text */}
        </button> // end of the button
      )}{/* end of the parking check */}
    </div> // end of the actions
  ); // end of return
} // end of ReportActions

export default function ZoneDetails({ // the main component
  zone, // the zone object from the API
  user, // the logged-in user, or null
  onReport, // called with (zone, status)
  onLeaving, // called with (zone)
  busy = false, // a request is running
  headingLevel = 'h2', // h1 on the zone page, h2 in the panel
  headingId, // the heading's id
  headingRef, // ref to the heading
  showLinks = true, // show links to other pages
  idPrefix = 'zone', // 2.1: unique id prefix
  payPoints, // 2.2: places to pay (optional)
}) { // end of the props
  const { t } = useI18n(); // translate function
  const { timeAgo, formatPrice, formatTimeLimit, formatPayment } = useFormat(); // formatting
  const Heading = headingLevel; // a component name must start with a capital letter
  const SubHeading = headingLevel === 'h1' ? 'h2' : 'h3'; // 2.2: one level below the zone heading
  const points = payPoints ?? zone.payPoints ?? []; // 2.2: the places to pay we know about
  const walkMin = walkToIus(zone); // 2.2: estimated walk to the university (2.4: null when it is far away)

  return ( // what this component draws
    <div className="zone-details">{/* the whole block */}
      <div className="zone-details__head">{/* heading + star side by side */}
        <Heading id={headingId} ref={headingRef} className="zone-details__title" tabIndex={-1}>{/* focusable by code */}
          {zone.name}{/* the zone name */}
        </Heading>{/* end of the heading */}
        <FavoriteButton zone={zone} />{/* 2.1: ☆ / ★ */}
      </div>{/* end of the head */}

      <p className="tags">{/* type and accessibility tags */}
        <TypeTag type={zone.type} />{/* "Paid" ... */}
        <AccessTag access={zone.access} />{/* 2.5: "Customers only" (nothing for public zones) */}
        {zone.isAccessible && <AccessibleTag />}{/* "Has accessible spots" */}
      </p>{/* end of the tags */}

      {zone.scheduledClosure && ( // 2.1: a planned closure applies now
        <p className="schedule-note" role="note">{/* highlighted box */}
          <span aria-hidden="true">⊘ </span>{/* closed symbol */}
          {t('schedule.closedNow', { time: zone.scheduledClosure.until })}{/* "Closed by schedule until 18:00." */}
          {zone.scheduledClosure.note && ` ${zone.scheduledClosure.note}`}{/* the reason, if any */}
        </p> // end of the note
      )}{/* end of the closure check */}

      {zone.hasRamp && ( // the zone has a ramp
        <p className="ramp-note">{/* explanation */}
          <span aria-hidden="true">⊘ </span>{/* closed symbol */}
          {t('panel.ramp')}{/* "This parking has a ramp ..." */}
        </p> // end of the note
      )}{/* end of the ramp check */}

      {zone.leavingCount > 0 && ( // someone is leaving
        <p className="leaving-note">{/* highlighted line */}
          <span aria-hidden="true">🚗 </span>{/* car symbol */}
          {t('leaving.badge', { n: zone.leavingCount })}{/* "2 leaving" */}
        </p> // end of the line
      )}{/* end of the leaving check */}

      <dl className="info-list">{/* label/value pairs */}
        <dt>{t('panel.status')}</dt>{/* "Current status" */}
        <dd>{/* value */}
          <StatusBadge status={zone.status} current />{/* e.g. "Free" (2.4: marked as old while offline) */}
        </dd>{/* end of the value */}
        {zone.area && ( // 2.4: the part of Ilidža
          <>{/* two elements without a wrapper */}
            <dt>{t('area.label')}</dt>{/* "Area" */}
            <dd>{zone.area}</dd>{/* e.g. "Pejton" */}
          </> // end of the pair
        )}{/* end of the area check */}
        <dt>{t('panel.price')}</dt>{/* "Price" */}
        <dd>{formatPrice(zone.pricePerHour)}</dd>{/* "1,00 KM / h" */}
        <dt>{t('panel.timeLimit')}</dt>{/* "Time limit" */}
        <dd>{formatTimeLimit(zone.timeLimitMinutes)}</dd>{/* "2 h" or "No limit entered" */}
        <dt>{t('panel.payment')}</dt>{/* "Payment" */}
        <dd>{formatPayment(zone.paymentMethods, zone.type)}</dd>{/* "Cash, Card" (2.4: or "Not entered yet") */}
        {zone.paymentNote && ( // 2.2: the admin explained how to pay
          <>{/* two elements without a wrapper */}
            <dt>{t('pay.howTitle')}</dt>{/* "How to pay" */}
            <dd className="pay-note">{zone.paymentNote}</dd>{/* the admin's text (React escapes it) */}
          </> // end of the pair
        )}{/* end of the note check */}
        {walkMin !== null && ( // 2.4: only for zones near IUS
          <>{/* two elements without a wrapper */}
            <dt>{t('walk.label')}</dt>{/* 2.2: "Walk to IUS" */}
            <dd>{/* the estimate */}
              {t('walk.minutes', { n: walkMin })}{/* "about 4 min" */}
              <span className="visually-hidden"> {t('walk.estimate')}</span>{/* "(estimate)" for screen readers; the hint below explains it */}
            </dd>{/* end of the value */}
          </> // end of the pair
        )}{/* end of the distance check */}
        {zone.isAccessible && ( // 2.1: only for zones with accessible spots
          <>{/* two elements without a wrapper (a <dl> may only contain dt/dd) */}
            <dt>{t('panel.accessibleSpots')}</dt>{/* "Accessible spots" */}
            <dd>{zone.accessibleSpots ?? t('panel.notEntered')}</dd>{/* the number, or "Not entered yet" */}
          </> // end of the pair
        )}{/* end of the accessible check */}
        <dt>{t('panel.reports')}</dt>{/* "Active reports" */}
        <dd>{zone.activeReports}</dd>{/* the count */}
        <dt>{t('panel.lastUpdated')}</dt>{/* "Last updated" */}
        <dd>{timeAgo(zone.lastUpdated)}</dd>{/* "5 min ago" */}
        {zone.openProblems !== undefined && ( // only the zone page has this number
          <>{/* two elements without a wrapper */}
            <dt>{t('panel.openProblems')}</dt>{/* "Open problems" */}
            <dd>{zone.openProblems}</dd>{/* the count */}
          </> // end of the pair
        )}{/* end of the problems check */}
      </dl>{/* end of the list */}
      {walkMin !== null && <p className="hint">{t('walk.hint')}</p>}{/* 2.2: how the walking time is estimated */}

      <PayPointList zone={zone} points={points} headingLevel={SubHeading} />{/* 2.2: where to pay (nothing if none entered) */}

      <TypicalNow zoneId={zone.id} />{/* 2.1: "Usually at 08:00 on Mondays: Crowded" */}
      <ArrivalForecast zoneId={zone.id} zoneStatus={zone.status} idPrefix={idPrefix} />{/* 2.2: "In 20 minutes it will probably be: Crowded" */}
      <NavigateLinks zone={zone} />{/* 2.1: Google Maps / Apple Maps */}

      <ParkButton zone={zone} onLeaving={onLeaving} busy={busy} />{/* 2.7: "I parked here" / "I'm leaving now" (no account needed) */}
      <TimerControls zone={zone} idPrefix={idPrefix} />{/* 2.1: parking timer (2.7: only while parked here) */}

      <ReportActions zone={zone} user={user} onReport={onReport} onLeaving={onLeaving} busy={busy} />{/* report buttons */}

      <WatchButton zone={zone} idPrefix={idPrefix} />{/* 2.2: notify me when free (no account needed) */}

      {showLinks && ( // links to other pages
        <p className="zone-links">{/* two links */}
          <Link to={`/zones/${zone.id}`}>{t('panel.details')}</Link>{/* "Zone details" */}
          <Link to={`/report?zone=${zone.id}`}>{t('panel.reportProblem')}</Link>{/* "Report a problem here" */}
        </p> // end of the links
      )}{/* end of the links check */}
    </div> // end of the block
  ); // end of return
} // end of ZoneDetails
