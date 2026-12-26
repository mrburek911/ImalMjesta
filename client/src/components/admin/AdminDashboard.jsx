/**
 * AdminDashboard.jsx - 2.2 admin section "Today at a glance": reports today,
 * open problems, the busiest zone, zones that are full or closed right now
 * and more. Updates by itself through live updates and every 60 seconds.
 * "Today" means since midnight in Sarajevo (the server decides).
 */
import { useCallback, useEffect, useRef, useState } from 'react'; // React hooks
import { Link } from 'react-router-dom'; // links inside the app
import { admin } from '../../services/api.js'; // the admin API
import { useI18n } from '../../i18n/I18nContext.jsx'; // translations
import { useLiveEvent } from '../../context/LiveUpdatesContext.jsx'; // live updates
import useFormat from '../../hooks/useFormat.js'; // formatting
import usePolling from '../../hooks/usePolling.js'; // fallback refresh
import { StatusBadge } from '../StatusBadge.jsx'; // status pill

const POLL_INTERVAL_MS = 60_000; // fallback refresh every 60 seconds
const LIVE_DEBOUNCE_MS = 1000; // several live events in a row cause only one reload
const AVOID_LIMIT = 10; // 2.4: a longer list is folded after this many zones
const STATUS_ORDER = ['free', 'crowded', 'full', 'closed', 'unknown']; // order of the status counts

export default function AdminDashboard() { // used first on the admin page
  const { t } = useI18n(); // translate function
  const { formatNumber, formatClock, errorMessage } = useFormat(); // formatting
  const [data, setData] = useState(null); // the API answer
  const [error, setError] = useState(null); // a load error
  const [loadedAt, setLoadedAt] = useState(null); // time of the last load
  const liveTimer = useRef(null); // debounce timer for live events

  const load = useCallback(async () => { // load the numbers
    try { // the request may fail
      setData(await admin.dashboard()); // store them
      setLoadedAt(new Date()); // remember the time
      setError(null); // clear an old error
    } catch (err) { // failed
      setError(err); // show it
    } // end of try/catch
  }, []); // never changes

  useEffect(() => { // load once at the start
    load(); // load
  }, [load]); // only once in practice
  usePolling(load, POLL_INTERVAL_MS); // fallback refresh
  useLiveEvent('zones', () => { // something changed on the map
    clearTimeout(liveTimer.current); // cancel a pending reload
    liveTimer.current = setTimeout(load, LIVE_DEBOUNCE_MS); // reload a moment later
  }); // end of useLiveEvent
  useEffect(() => () => clearTimeout(liveTimer.current), []); // cancel a pending reload on unmount

  /**
   * One zone in the "Full or closed right now" list.
   * @param {object} z zoneId, zoneName, status
   */
  const avoidItem = (z) => ( // 2.4: used by the visible and the folded part
    <li key={z.zoneId}>{/* the zone */}
      <StatusBadge status={z.status} current />{' '}{/* "Full" / "Closed" and a space */}
      <Link to={`/zones/${z.zoneId}`}>{z.zoneName}</Link>{/* link to the zone */}
    </li> // end of the zone
  ); // end of avoidItem

  const tiles = data ? [ // [value, label] of each number tile
    [formatNumber(data.reportsToday), t('dashboard.reportsToday')], // status reports since midnight
    [formatNumber(data.reportersToday), t('dashboard.reportersToday')], // different reporters
    [formatNumber(data.activeReports), t('dashboard.activeReports')], // reports that still count
    [formatNumber(data.openProblems), t('dashboard.openProblems')], // new problems
    [formatNumber(data.inProgressProblems), t('dashboard.inProgress')], // problems being handled
    [formatNumber(data.problemsToday), t('dashboard.problemsToday')], // problems since midnight
    [formatNumber(data.leavingToday), t('dashboard.leavingToday')], // "leaving now" since midnight
    [formatNumber(data.activeAlerts), t('dashboard.activeAlerts')], // announcements not ended
  ] : []; // nothing while loading

  return ( // what this component draws
    <section className="card dashboard" aria-labelledby="dashboard-title">{/* a card */}
      <h2 id="dashboard-title">{t('dashboard.title')}</h2>{/* "Today at a glance" */}
      <p className="muted">{/* when it was updated */}
        {t('dashboard.intro')}{' '}{/* "Since midnight (Sarajevo time). Updates by itself." */}
        {loadedAt && t('map.lastRefresh', { time: formatClock(loadedAt) })}{/* "Updated 14:05" */}
      </p>{/* end of the line */}
      {error && <p className="form-error" role="alert">{errorMessage(error)}</p>}{/* load error */}
      {!data && !error && <p className="muted">{t('app.loading')}</p>}{/* "Loading…" */}
      {data && ( // the numbers
        <>{/* several blocks */}
          <div className="grid grid--4">{/* number tiles */}
            {tiles.map(([value, label]) => ( // one tile per number
              <div key={label} className="stat-tile">{/* the tile */}
                <span className="stat-tile__value">{value}</span>{/* big number */}
                <span className="stat-tile__label">{label}</span>{/* what it means */}
              </div> // end of the tile
            ))}{/* end of the tiles */}
          </div>{/* end of the grid */}

          <div className="grid grid--2 dashboard__lists">{/* two lists side by side */}
            <div>{/* left column */}
              <h3>{t('dashboard.busiest')}</h3>{/* "Busiest zone today" */}
              {data.busiestZone ? ( // someone reported today
                <p>{/* the zone */}
                  <Link to={`/zones/${data.busiestZone.zoneId}`}>{data.busiestZone.zoneName}</Link>{' '}{/* link to the zone and a space */}
                  <span className="muted">{t('dashboard.busiestCount', { n: data.busiestZone.reports })}</span>{/* "(14 reports)" */}
                </p> // end of the zone
              ) : ( // nobody reported today
                <p className="muted">{t('dashboard.noReportsToday')}</p> // "No reports yet today."
              )}{/* end of the choice */}
              <h3>{t('dashboard.byStatus')}</h3>{/* "Zones by status right now" */}
              <ul className="plain-list dashboard__status">{/* one line per status */}
                {STATUS_ORDER.map((status) => ( // each status
                  <li key={status}>{/* the line */}
                    <StatusBadge status={status} />{' '}{/* e.g. "Free" and a space */}
                    <strong>{formatNumber(data.zonesByStatus[status] ?? 0)}</strong>{/* how many zones */}
                  </li> // end of the line
                ))}{/* end of the lines */}
              </ul>{/* end of the list */}
            </div>{/* end of the left column */}
            <div>{/* right column */}
              <h3>{t('dashboard.avoid')}</h3>{/* "Full or closed right now" */}
              <ul className="plain-list">{/* the zones */}
                {data.fullOrClosed.length === 0 && <li className="muted">{t('dashboard.noneAvoid')}</li>}{/* "None - good news." */}
                {data.fullOrClosed.slice(0, AVOID_LIMIT).map(avoidItem)}{/* 2.4: the first ten */}
              </ul>{/* end of the list */}
              {data.fullOrClosed.length > AVOID_LIMIT && ( // 2.4: the rest is folded
                <details className="data-table">{/* opens on click */}
                  <summary>{t('dashboard.showRest', { n: data.fullOrClosed.length - AVOID_LIMIT })}</summary>{/* "Show 5 more" */}
                  <ul className="plain-list">{data.fullOrClosed.slice(AVOID_LIMIT).map(avoidItem)}</ul>{/* the other zones */}
                </details> // end of the folded part
              )}{/* end of the length check */}
              <p>{/* shortcut to the problem table */}
                <a href="#problems-title">{t('dashboard.toProblems')}</a>{/* "Go to the problem reports" */}
              </p>{/* end of the line */}
            </div>{/* end of the right column */}
          </div>{/* end of the lists */}
        </> // end of the blocks
      )}{/* end of the data check */}
    </section> // end of the card
  ); // end of return
} // end of AdminDashboard
