/**
 * AdminDashboard.jsx - 2.2 admin section "Today at a glance": reports today,
 * open problems, the busiest zone, zones that are full or closed right now
 * and more. Updates by itself through live updates and every 60 seconds.
 * "Today" means since midnight in Sarajevo (the server decides).
 *
 * Uses: client/src/components/StatusBadge.jsx, client/src/context/LiveUpdatesContext.jsx,
 *    client/src/hooks/useFormat.js, client/src/hooks/usePolling.js,
 *    client/src/i18n/I18nContext.jsx, client/src/services/api.js
 * Used by: client/src/pages/AdminPage.jsx
 */
import { useCallback, useEffect, useRef, useState } from 'react'; // tools of React for components. useCallback = remembers a function, useEffect = does something after drawing, useRef = a box that keeps its content, useState = keeps a value between two drawings. import { a } from file = take the part with the name a out of that file
import { Link } from 'react-router-dom'; // links that do not load the page again. Link = a link that does not reload the page
import { admin } from '../../services/api.js'; // the admin API
import { useI18n } from '../../i18n/I18nContext.jsx'; // the texts in Bosnian and English
import { useLiveEvent } from '../../context/LiveUpdatesContext.jsx'; // messages from the server that something has changed
import useFormat from '../../hooks/useFormat.js'; // functions that write times, prices, distances and errors as text (client/src/hooks/useFormat.js). without { } = the main thing ("export default") of that file
import usePolling from '../../hooks/usePolling.js'; // loads the data again regularly, in case the live connection is down
import { StatusBadge } from '../StatusBadge.jsx'; // status pill

const POLL_INTERVAL_MS = 60_000; // 60_000 milliseconds; only needed if the live connection is down. const = a name whose value is set once
const LIVE_DEBOUNCE_MS = 1000; // 1000 milliseconds = 1 second
const AVOID_LIMIT = 10; // with 39 zones the list could become very long
const STATUS_ORDER = ['free', 'crowded', 'full', 'closed', 'unknown']; // the lines of "Zones by status right now" follow this order

export default function AdminDashboard() { // AdminPage.jsx draws it first. export default = the main thing of this file; it is imported without { }
  const { t } = useI18n(); // t('name') gives a text in the chosen language (client/src/i18n/I18nContext.jsx). const { a, b } = x takes the parts a and b out of the object x
  const { formatNumber, formatClock, errorMessage } = useFormat(); // functions that write times, prices, distances and errors as text (client/src/hooks/useFormat.js)
  const [data, setData] = useState(null); // null until the first answer has arrived. useState keeps a value between two drawings: [the value, the function that changes it]; changing it draws the component again. [a, b] = takes the first and the second element out of a list
  const [error, setError] = useState(null); // a load error
  const [loadedAt, setLoadedAt] = useState(null); // time of the last load
  const liveTimer = useRef(null); // the number of the waiting timer. useRef = a box whose content (.current) stays the same between two drawings

  const load = useCallback(async () => { // called at the start, every 60 seconds and after live messages. useCallback keeps the same function until something in the list at its end changes. (x) => y = a short function: it gets x and gives back y
    try { // without a connection, for example; then "catch" below takes over. try = if something goes wrong in here, catch takes over
      setData(await admin.dashboard()); // GET /api/admin/dashboard (server/controllers/dashboardController.js). await = wait for the answer before going on
      setLoadedAt(new Date()); // the time of this computer, only for "Updated 14:05". new Date() = a moment in time
      setError(null); // clear an old error
    } catch (err) { // err = the error, with a code and a message (client/src/services/api.js)
      setError(err); // an old error disappears as soon as a request works
    } // end of try/catch: } ends the "catch" part
  }, []); // [] = always the same function

  useEffect(() => { // an effect, because loading data is not part of drawing. useEffect runs this function after drawing; the list at its end says when to run it again
    load(); // the first request
  }, [load]); // load never changes, so this happens once
  usePolling(load, POLL_INTERVAL_MS); // client/src/hooks/usePolling.js
  useLiveEvent('zones', () => { // the server says that a report, a notice or a zone has changed
    clearTimeout(liveTimer.current); // the reload that was waiting is not needed any more. clearTimeout = the waiting function does not run any more
    liveTimer.current = setTimeout(load, LIVE_DEBOUNCE_MS); // so ten messages in a second lead to one request. setTimeout = do it once, later
  }); // end of useLiveEvent: } ends the function, ) ends useLiveEvent(, the semicolon ends the command
  useEffect(() => () => clearTimeout(liveTimer.current), []); // two arrows: the effect does nothing, but gives back a function that cleans up

  /**
   * One zone in the "Full or closed right now" list.
   * @param {object} z zoneId, zoneName, status
   */
  const avoidItem = (z) => ( // a function that draws one line of the list
    <li key={z.zoneId}>{/* the zone. <li> = one line of a list. key = a different value for each element of a list, so React can tell them apart */}
      <StatusBadge status={z.status} current />{' '}{/* "Full" / "Closed" and a space. <StatusBadge> is our own component from StatusBadge.jsx; the names after it are the values it gets. { } inside the tags = here JavaScript begins, and its result is shown */}
      <Link to={`/zones/${z.zoneId}`}>{z.zoneName}</Link>{/* link to the zone. Link (react-router-dom) = a link that changes the page without loading it again; "to" is the address. `text ${value}` = a text with values put into it */}
    </li> // end of the zone: </...> closes the tag with the same name
  ); // end of avoidItem: ) ends the result of the short function, the semicolon ends the command

  const tiles = data ? [ // data ? [...] : [] = no tiles before the first answer
    [formatNumber(data.reportsToday), t('dashboard.reportsToday')], // formatNumber writes 1234 the way the chosen language does. t('name') takes the text from en.js or bs.js
    [formatNumber(data.reportersToday), t('dashboard.reportersToday')], // different reporters
    [formatNumber(data.activeReports), t('dashboard.activeReports')], // reports that still count
    [formatNumber(data.openProblems), t('dashboard.openProblems')], // new problems
    [formatNumber(data.inProgressProblems), t('dashboard.inProgress')], // problems being handled
    [formatNumber(data.problemsToday), t('dashboard.problemsToday')], // problems since midnight
    [formatNumber(data.leavingToday), t('dashboard.leavingToday')], // "leaving now" since midnight
    [formatNumber(data.activeAlerts), t('dashboard.activeAlerts')], // announcements not ended
  ] : []; // nothing while loading

  return ( // everything inside the brackets appears on the screen. return = the result of the function
    <section className="card dashboard" aria-labelledby="dashboard-title">{/* a box with a border and a shadow. <section> = a part of the page with its own heading. className = the name(s) under which the CSS files describe the look: .card is in base.css */}
      <h2 id="dashboard-title">{t('dashboard.title')}</h2>{/* "Today at a glance". <h2> = a heading one level below <h1>. id = a name that exists only once on the page */}
      <p className="muted">{/* when it was updated. <p> = a paragraph */}
        {t('dashboard.intro')}{' '}{/* "Since midnight (Sarajevo time). Updates by itself." */}
        {loadedAt && t('map.lastRefresh', { time: formatClock(loadedAt) })}{/* "Updated 14:05". condition && something = draw it only if the condition is true */}
      </p>{/* end of the line */}
      {error && <p className="form-error" role="alert">{errorMessage(error)}</p>}{/* load error. role = tells screen readers what this is */}
      {!data && !error && <p className="muted">{t('app.loading')}</p>}{/* "Loading…". && = and. ! = not */}
      {data && ( // the numbers
        <>{/* several blocks. <> </> = a wrapper that leaves nothing on the page */}
          <div className="grid grid--4">{/* number tiles. <div> = a plain box that groups other elements */}
            {tiles.map(([value, label]) => ( // one tile per number. .map() makes a new list by doing something with every element
              <div key={label} className="stat-tile">{/* the tile */}
                <span className="stat-tile__value">{value}</span>{/* big number. <span> = a small piece inside a line */}
                <span className="stat-tile__label">{label}</span>{/* what it means */}
              </div> // end of the tile
            ))}{/* end of the tiles: ) ends the result of the short function, ) ends tiles.map(, } ends the JavaScript part */}
          </div>{/* end of the grid */}

          <div className="grid grid--2 dashboard__lists">{/* two lists side by side */}
            <div>{/* left column */}
              <h3>{t('dashboard.busiest')}</h3>{/* "Busiest zone today". <h3> = a heading one level below <h2> */}
              {data.busiestZone ? ( // someone reported today
                <p>{/* the zone */}
                  <Link to={`/zones/${data.busiestZone.zoneId}`}>{data.busiestZone.zoneName}</Link>{' '}{/* link to the zone and a space */}
                  <span className="muted">{t('dashboard.busiestCount', { n: data.busiestZone.reports })}</span>{/* "(14 reports)" */}
                </p> // end of the zone
              ) : ( // nobody reported today
                <p className="muted">{t('dashboard.noReportsToday')}</p> // "No reports yet today."
              )}{/* end of the choice: ) ends the group, } ends the JavaScript part */}
              <h3>{t('dashboard.byStatus')}</h3>{/* "Zones by status right now" */}
              <ul className="plain-list dashboard__status">{/* one line per status. <ul> = a list without numbers */}
                {STATUS_ORDER.map((status) => ( // each status. (x) => y = a short function: it gets x and gives back y
                  <li key={status}>{/* the line */}
                    <StatusBadge status={status} />{' '}{/* e.g. "Free" and a space */}
                    <strong>{formatNumber(data.zonesByStatus[status] ?? 0)}</strong>{/* ?? 0 = the server leaves out a status that no zone has. <strong> = important text, shown bold */}
                  </li> // end of the line
                ))}{/* end of the lines: ) ends the result of the short function, ) ends STATUS_ORDER.map(, } ends the JavaScript part */}
              </ul>{/* end of the list */}
            </div>{/* end of the left column */}
            <div>{/* right column */}
              <h3>{t('dashboard.avoid')}</h3>{/* "Full or closed right now" */}
              <ul className="plain-list">{/* the zones */}
                {data.fullOrClosed.length === 0 && <li className="muted">{t('dashboard.noneAvoid')}</li>}{/* "None - good news.". === = is exactly the same */}
                {data.fullOrClosed.slice(0, AVOID_LIMIT).map(avoidItem)}{/* slice(0, 10) = the first ten */}
              </ul>{/* end of the list */}
              {data.fullOrClosed.length > AVOID_LIMIT && ( // 2.4: the rest is folded
                <details className="data-table">{/* opens on click. <details> opens and closes by itself */}
                  <summary>{t('dashboard.showRest', { n: data.fullOrClosed.length - AVOID_LIMIT })}</summary>{/* the number of the zones that are hidden. <summary> = the line that is always visible and opens the rest */}
                  <ul className="plain-list">{data.fullOrClosed.slice(AVOID_LIMIT).map(avoidItem)}</ul>{/* slice(10) = everything from the eleventh on */}
                </details> // end of the folded part
              )}{/* end of the length check: ) ends the group, } ends the JavaScript part */}
              <p>{/* shortcut to the problem table */}
                <a href="#problems-title">{t('dashboard.toProblems')}</a>{/* "Go to the problem reports". <a> = a link; href is the address */}
              </p>{/* end of the line */}
            </div>{/* end of the right column */}
          </div>{/* end of the lists */}
        </> // end of the blocks
      )}{/* end of the data check: ) ends the group, } ends the JavaScript part */}
    </section> // end of the card
  ); // end of return: ) ends what return gives back, the semicolon ends the command
} // end of AdminDashboard: } ends the function AdminDashboard
