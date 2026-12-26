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
 *
 * Uses: client/src/components/ArrivalForecast.jsx, client/src/components/FavoriteButton.jsx,
 *    client/src/components/NavigateLinks.jsx, client/src/components/OfflineBanner.jsx,
 *    client/src/components/ParkButton.jsx, client/src/components/PayPointList.jsx,
 *    client/src/components/StatusBadge.jsx, client/src/components/TimerControls.jsx,
 *    client/src/components/TypicalNow.jsx, client/src/components/WatchButton.jsx,
 *    client/src/context/ConnectionContext.jsx, client/src/context/ParkingContext.jsx,
 *    client/src/hooks/useFormat.js, client/src/i18n/I18nContext.jsx, client/src/utils/walking.js
 * Used by: client/src/components/QuickReport.jsx, client/src/pages/MapPage.jsx,
 *    client/src/pages/ZonePage.jsx
 */
import { Link, useLocation } from 'react-router-dom'; // links + current address. Link = a link that does not reload the page, useLocation = the present address. import { a } from file = take the part with the name a out of that file
import { useI18n } from '../i18n/I18nContext.jsx'; // the texts in Bosnian and English
import useFormat from '../hooks/useFormat.js'; // functions that write times, prices, distances and errors as text (client/src/hooks/useFormat.js). without { } = the main thing ("export default") of that file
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

const BASE_STATUSES = ['free', 'crowded', 'full']; // "closed" is added below, only for zones with a ramp. const = a name whose value is set once
const CONFIRMABLE = ['free', 'crowded', 'full', 'closed']; // "unknown" is missing, because nobody can confirm "we do not know"

/**
 * 2.2: one-tap confirmation of the current status ("Still free?"). Sends
 * the same status again as a normal report (the 5-minute rule still applies).
 * Exported for the quick-report popup on the map.
 * @param {object} props zone, onReport, busy, className
 * Used by: client/src/components/QuickReport.jsx
 */
export function ConfirmStatusButton({ zone, onReport, busy, className = '' }) { // used below and by QuickReport.jsx. export = other files may import it. ({ a, b }) = the function gets one object and takes these parts out of it
  const { t } = useI18n(); // t('name') gives a text in the chosen language (client/src/i18n/I18nContext.jsx). const { a, b } = x takes the parts a and b out of the object x
  const online = useOnline(); // 2.4: true or false (client/src/context/ConnectionContext.jsx)
  if (!CONFIRMABLE.includes(zone.status)) return null; // null draws nothing. .includes() = is it in there?. ! = not
  if (zone.status === 'closed' && !zone.hasRamp) return null; // the server would refuse it as well. && = and. === = is exactly the same
  return ( // the button. return = the result of the function
    <button // the confirm button. <button> = something to press; type="button" keeps it from sending a form
      type="button" // without type="button" a button inside a form would send the form
      className={`btn btn--small btn--confirm ${className}`.trim()} // outlined button. .trim() cuts off spaces at both ends. className = the name(s) under which the CSS files describe the look: .btn is in base.css and components.css
      disabled={busy || !online} // no double reports (2.4: and not without a connection). || = or. disabled = grey and not usable while the condition is true
      onClick={() => onReport(zone, zone.status)} // onReport comes from the page; it is the same way that the big buttons use. onClick = the function that runs after a click. (x) => y = a short function: it gets x and gives back y
    >{/* end of the opening tag: > ends the first tag of <button>; what follows stands inside it */}
      <span aria-hidden="true">{STATUS_SYMBOLS[zone.status]} </span>{/* the status symbol. <span> = a small piece inside a line. aria-hidden = screen readers skip it */}
      {t(`confirm.${zone.status}`)}{/* e.g. "Still free? Confirm". t('name') takes the text from en.js or bs.js. `text ${value}` = a text with values put into it */}
    </button> // end of the button: </...> closes the tag with the same name
  ); // end of return: ) ends what return gives back, the semicolon ends the command
} // end of ConfirmStatusButton: } ends the function ConfirmStatusButton

/**
 * The report buttons (or a login hint for guests).
 * @param {object} props zone, user, onReport, onLeaving, busy
 */
function ReportActions({ zone, user, onReport, onLeaving, busy }) { // only used in this file
  const { t } = useI18n(); // t('name') gives a text in the chosen language (client/src/i18n/I18nContext.jsx)
  const { parking } = useParking(); // 2.7: where the driver is parked
  const location = useLocation(); // location.pathname and location.search = the present address
  const online = useOnline(); // without a connection the buttons are grey

  if (!user && !online) return <OfflineNote />; // && = both: not logged in and no connection. <OfflineNote> is our own component from OfflineBanner.jsx; the names after it are the values it gets. if (condition) = do it only when the condition is true
  if (!user) { // guests cannot report
    const next = encodeURIComponent(location.pathname + location.search); // encodeURIComponent makes the address safe as a value inside another address
    return ( // a hint with a login link
      <p className="notice">{/* a box with a grey background. <p> = a paragraph */}
        <Link to={`/login?next=${next}`}>{t('nav.login')}</Link> - {t('panel.loginToReport')}{/* "Log in - Log in to report ...". Link (react-router-dom) = a link that changes the page without loading it again; "to" is the address. { } inside the tags = here JavaScript begins, and its result is shown */}
      </p> // end of the hint
    ); // end of return: ) ends what return gives back, the semicolon ends the command
  } // end of the guest case: } ends the "if" part

  const statuses = zone.hasRamp ? [...BASE_STATUSES, 'closed'] : BASE_STATUSES; // [...list, 'closed'] = a new list with one more element. a ? b : c = if a is true take b, otherwise c. ... = copy all parts into here

  return ( // the buttons
    <div className="zone-actions">{/* group of actions. <div> = a plain box that groups other elements */}
      <OfflineNote />{/* 2.4: why the buttons are switched off (nothing while online) */}
      <ConfirmStatusButton zone={zone} onReport={onReport} busy={busy} />{/* 2.2: "Still free? Confirm". <ConfirmStatusButton> is written further up in this file */}
      <fieldset className="status-buttons">{/* related buttons with a common legend. <fieldset> = fields that belong together */}
        <legend>{t('panel.reportStatus')}</legend>{/* "How is parking here right now?". <legend> = the title of a <fieldset> */}
        <div className="button-row">{/* the buttons stand next to each other and go to a new line if there is no space */}
          {statuses.map((status) => ( // one button per status. .map() makes a new list by doing something with every element
            <button // a status button
              key={status} // React needs a unique key. key = a different value for each element of a list, so React can tell them apart
              type="button" // without type="button" a button inside a form would send the form
              className={`btn btn--status btn--${status}`} // the end of the class name is the status, so every status has its own colour
              disabled={busy || !online} // no double reports (2.4: and not without a connection)
              onClick={() => onReport(zone, status)} // send the report
            >{/* end of the opening tag: > ends the first tag of <button>; what follows stands inside it */}
              <span aria-hidden="true">{STATUS_SYMBOLS[status]} </span>{/* the sign for this status; the word follows, so nobody depends on the sign */}
              {t(`status.${status}`)}{/* the word itself, in the chosen language */}
            </button> // end of the button
          ))}{/* end of the buttons: ) ends the result of the short function, ) ends statuses.map(, } ends the JavaScript part */}
        </div>{/* end of the row */}
      </fieldset>{/* end of the group */}
      {parking?.zoneId !== zone.id && ( // ?. because parking is null if nobody has parked. !== = is not the same
        <button type="button" className="btn btn--secondary" disabled={busy || !online} onClick={() => onLeaving(zone)}>{/* "I'm leaving now" */}
          <span aria-hidden="true">🚗 </span>{/* car symbol */}
          {t('leaving.button')}{/* the word itself, in the chosen language */}
        </button> // end of the button
      )}{/* end of the parking check: ) ends the group, } ends the JavaScript part */}
    </div> // end of the actions
  ); // end of return: ) ends what return gives back, the semicolon ends the command
} // end of ReportActions: } ends the function ReportActions

export default function ZoneDetails({ // used by MapPage.jsx (panel) and ZonePage.jsx (page). export default = the main thing of this file; it is imported without { }. ({ a, b }) = the function gets one object and takes these parts out of it
  zone, // the zone object from the API
  user, // user = the person who is logged in, or null for a guest (client/src/context/AuthContext.jsx)
  onReport, // called with (zone, status)
  onLeaving, // called with (zone)
  busy = false, // true while something is being sent; the buttons are grey then
  headingLevel = 'h2', // h1 on the zone page, h2 in the panel
  headingId, // the heading's id
  headingRef, // ref to the heading
  showLinks = true, // show links to other pages
  idPrefix = 'zone', // 2.1: unique id prefix
  payPoints, // 2.2: places to pay (optional)
}) { // end of the props
  const { t } = useI18n(); // t('name') gives a text in the chosen language (client/src/i18n/I18nContext.jsx). const { a, b } = x takes the parts a and b out of the object x
  const { timeAgo, formatPrice, formatTimeLimit, formatPayment } = useFormat(); // functions that write times, prices, distances and errors as text (client/src/hooks/useFormat.js)
  const Heading = headingLevel; // the variable contains 'h1' or 'h2'; <Heading> then becomes that element
  const SubHeading = headingLevel === 'h1' ? 'h2' : 'h3'; // headings should go down step by step, without leaving out a level. === = is exactly the same
  const points = payPoints ?? zone.payPoints ?? []; // ?? takes the next one if a value is missing: first the prop, then the zone's own list, then an empty list
  const walkMin = walkToIus(zone); // client/src/utils/walking.js

  return ( // everything inside the brackets appears on the screen
    <div className="zone-details">{/* the whole block. className = the name(s) under which the CSS files describe the look: "zone-details" */}
      <div className="zone-details__head">{/* heading + star side by side */}
        <Heading id={headingId} ref={headingRef} className="zone-details__title" tabIndex={-1}>{/* focusable by code. id = a name that exists only once on the page. ref = connects the element with a box made by useRef */}
          {zone.name}{/* the zone name */}
        </Heading>{/* end of the heading */}
        <FavoriteButton zone={zone} />{/* 2.1: ☆ / ★. <FavoriteButton> is our own component from FavoriteButton.jsx; the names after it are the values it gets */}
      </div>{/* end of the head */}

      <p className="tags">{/* type and accessibility tags */}
        <TypeTag type={zone.type} />{/* "Paid" ... <TypeTag> is our own component from StatusBadge.jsx; the names after it are the values it gets */}
        <AccessTag access={zone.access} />{/* 2.5: "Customers only" (nothing for public zones). <AccessTag> is our own component from StatusBadge.jsx; the names after it are the values it gets */}
        {zone.isAccessible && <AccessibleTag />}{/* "Has accessible spots". condition && something = draw it only if the condition is true. <AccessibleTag> is our own component from StatusBadge.jsx; the names after it are the values it gets */}
      </p>{/* end of the tags */}

      {zone.scheduledClosure && ( // 2.1: a planned closure applies now
        <p className="schedule-note" role="note">{/* highlighted box. <p> = a paragraph. role = tells screen readers what this is */}
          <span aria-hidden="true">⊘ </span>{/* closed symbol. <span> = a small piece inside a line. aria-hidden = screen readers skip it */}
          {t('schedule.closedNow', { time: zone.scheduledClosure.until })}{/* "Closed by schedule until 18:00.". t('name') takes the text from en.js or bs.js */}
          {zone.scheduledClosure.note && ` ${zone.scheduledClosure.note}`}{/* the reason, if any. `text ${value}` = a text with values put into it */}
        </p> // end of the note
      )}{/* end of the closure check: ) ends the group, } ends the JavaScript part */}

      {zone.hasRamp && ( // the zone has a ramp
        <p className="ramp-note">{/* a sentence that explains this part */}
          <span aria-hidden="true">⊘ </span>{/* closed symbol */}
          {t('panel.ramp')}{/* "This parking has a ramp ..." */}
        </p> // end of the note
      )}{/* end of the ramp check: ) ends the group, } ends the JavaScript part */}

      {zone.leavingCount > 0 && ( // someone is leaving
        <p className="leaving-note">{/* highlighted line */}
          <span aria-hidden="true">🚗 </span>{/* car symbol */}
          {t('leaving.badge', { n: zone.leavingCount })}{/* "2 leaving" */}
        </p> // end of the line
      )}{/* end of the leaving check: ) ends the group, } ends the JavaScript part */}

      <dl className="info-list">{/* label/value pairs. <dl> = a list of pairs: name and value */}
        <dt>{t('panel.status')}</dt>{/* "Current status". <dt> = the name in a pair */}
        <dd>{/* value. <dd> = the value in a pair */}
          <StatusBadge status={zone.status} current />{/* e.g. "Free" (2.4: marked as old while offline). <StatusBadge> is our own component from StatusBadge.jsx; the names after it are the values it gets */}
        </dd>{/* end of the value */}
        {zone.area && ( // 2.4: the part of Ilidža
          <>{/* two elements without a wrapper. <> </> = a wrapper that leaves nothing on the page */}
            <dt>{t('area.label')}</dt>{/* "Area" */}
            <dd>{zone.area}</dd>{/* e.g. "Pejton" */}
          </> // end of the pair
        )}{/* end of the area check: ) ends the group, } ends the JavaScript part */}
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
        )}{/* end of the note check: ) ends the group, } ends the JavaScript part */}
        {walkMin !== null && ( // 2.4: only for zones near IUS. !== = is not the same
          <>{/* two elements without a wrapper */}
            <dt>{t('walk.label')}</dt>{/* 2.2: "Walk to IUS" */}
            <dd>{/* the estimate */}
              {t('walk.minutes', { n: walkMin })}{/* "about 4 min" */}
              <span className="visually-hidden"> {t('walk.estimate')}</span>{/* "(estimate)" for screen readers; the hint below explains it */}
            </dd>{/* end of the value */}
          </> // end of the pair
        )}{/* end of the distance check: ) ends the group, } ends the JavaScript part */}
        {zone.isAccessible && ( // 2.1: only for zones with accessible spots
          <>{/* two elements without a wrapper (a <dl> may only contain dt/dd) */}
            <dt>{t('panel.accessibleSpots')}</dt>{/* "Accessible spots" */}
            <dd>{zone.accessibleSpots ?? t('panel.notEntered')}</dd>{/* the number, or "Not entered yet" */}
          </> // end of the pair
        )}{/* end of the accessible check: ) ends the group, } ends the JavaScript part */}
        <dt>{t('panel.reports')}</dt>{/* "Active reports" */}
        <dd>{zone.activeReports}</dd>{/* the count */}
        <dt>{t('panel.lastUpdated')}</dt>{/* "Last updated" */}
        <dd>{timeAgo(zone.lastUpdated)}</dd>{/* "5 min ago" */}
        {zone.openProblems !== undefined && ( // only the zone page has this number
          <>{/* two elements without a wrapper */}
            <dt>{t('panel.openProblems')}</dt>{/* "Open problems" */}
            <dd>{zone.openProblems}</dd>{/* the count */}
          </> // end of the pair
        )}{/* end of the problems check: ) ends the group, } ends the JavaScript part */}
      </dl>{/* end of the list */}
      {walkMin !== null && <p className="hint">{t('walk.hint')}</p>}{/* 2.2: how the walking time is estimated. condition && something = draw it only if the condition is true. <p> = a paragraph */}

      <PayPointList zone={zone} points={points} headingLevel={SubHeading} />{/* 2.2: where to pay (nothing if none entered). <PayPointList> is our own component from PayPointList.jsx; the names after it are the values it gets */}

      <TypicalNow zoneId={zone.id} />{/* 2.1: "Usually at 08:00 on Mondays: Crowded". <TypicalNow> is our own component from TypicalNow.jsx; the names after it are the values it gets */}
      <ArrivalForecast zoneId={zone.id} zoneStatus={zone.status} idPrefix={idPrefix} />{/* 2.2: "In 20 minutes it will probably be: Crowded". <ArrivalForecast> is our own component from ArrivalForecast.jsx; the names after it are the values it gets */}
      <NavigateLinks zone={zone} />{/* 2.1: Google Maps / Apple Maps. <NavigateLinks> is our own component from NavigateLinks.jsx; the names after it are the values it gets */}

      <ParkButton zone={zone} onLeaving={onLeaving} busy={busy} />{/* 2.7: "I parked here" / "I'm leaving now" (no account needed). <ParkButton> is our own component from ParkButton.jsx; the names after it are the values it gets */}
      <TimerControls zone={zone} idPrefix={idPrefix} />{/* 2.1: parking timer (2.7: only while parked here). <TimerControls> is our own component from TimerControls.jsx; the names after it are the values it gets */}

      <ReportActions zone={zone} user={user} onReport={onReport} onLeaving={onLeaving} busy={busy} />{/* report buttons. <ReportActions> is written further up in this file */}

      <WatchButton zone={zone} idPrefix={idPrefix} />{/* 2.2: notify me when free (no account needed). <WatchButton> is our own component from WatchButton.jsx; the names after it are the values it gets */}

      {showLinks && ( // links to other pages
        <p className="zone-links">{/* two links. className = the name(s) under which the CSS files describe the look: .zone-links is in components.css */}
          <Link to={`/zones/${zone.id}`}>{t('panel.details')}</Link>{/* "Zone details". Link (react-router-dom) = a link that changes the page without loading it again; "to" is the address. t('name') takes the text from en.js or bs.js */}
          <Link to={`/report?zone=${zone.id}`}>{t('panel.reportProblem')}</Link>{/* "Report a problem here". `text ${value}` = a text with values put into it */}
        </p> // end of the links
      )}{/* end of the links check: ) ends the group, } ends the JavaScript part */}
    </div> // end of the block
  ); // end of return: ) ends what return gives back, the semicolon ends the command
} // end of ZoneDetails: } ends the function ZoneDetails
