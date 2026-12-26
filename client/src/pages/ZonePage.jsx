/**
 * ZonePage.jsx - zone details page (/zones/:id): full info, active reports,
 * report buttons and "leaving now". 2.1 adds the typical occupancy for
 * every hour of a chosen weekday and the planned ramp closures.
 * Reloads instantly through live updates and every 30 seconds as a fallback.
 */
import { useCallback, useEffect, useRef, useState } from 'react'; // React hooks
import { Link, useParams } from 'react-router-dom'; // links + the :id from the address
import { zones as zonesApi } from '../services/api.js'; // the zones API
import { useI18n } from '../i18n/I18nContext.jsx'; // translations
import { useAuth } from '../context/AuthContext.jsx'; // the user
import { useLiveEvent } from '../context/LiveUpdatesContext.jsx'; // 2.1: live updates
import useFormat from '../hooks/useFormat.js'; // formatting
import usePageTitle from '../hooks/usePageTitle.js'; // tab title
import { useOnline, useOnReconnect } from '../context/ConnectionContext.jsx'; // 2.4: online / offline
import { withoutExpiredStatus } from '../utils/offline.js'; // 2.4: old reports do not count
import usePolling from '../hooks/usePolling.js'; // fallback refresh
import useZoneActions from '../hooks/useZoneActions.js'; // report / leaving actions
import ZoneDetails from '../components/ZoneDetails.jsx'; // zone information
import { StatusBadge } from '../components/StatusBadge.jsx'; // status pill
import { minutesUntil } from '../utils/format.js'; // "expires in"

const POLL_INTERVAL_MS = 30_000; // fallback refresh every 30 seconds
const WEEKDAYS = [1, 2, 3, 4, 5, 6, 7]; // ISO weekdays, 1 = Monday

/**
 * 2.1: typical occupancy for each hour of one weekday.
 * @param {{zoneId: number}} props which zone
 */
function TypicalDay({ zoneId }) { // used by the page
  const { t } = useI18n(); // translate function
  const { formatWeekday, formatHour, errorMessage } = useFormat(); // formatting
  const [day, setDay] = useState(null); // the chosen weekday (null = today)
  const [data, setData] = useState(null); // the API answer
  const [error, setError] = useState(null); // a load error

  useEffect(() => { // load when the zone or the day changes
    let cancelled = false; // ignore late answers
    zonesApi // the API
      .typical(zoneId, day ?? undefined) // without a day the server uses today
      .then((result) => { // success
        if (cancelled) return; // no longer relevant
        setData(result); // show it
        setError(null); // clear an old error
      }) // end of then
      .catch((err) => { // failure
        if (!cancelled) setError(err); // show the error
      }); // end of catch
    return () => { // cleanup
      cancelled = true; // ignore the answer of this request
    }; // end of cleanup
  }, [zoneId, day]); // when these change

  const rows = data ? data.hours.filter((h) => h.usual) : []; // only hours with enough data
  const isToday = data && data.day === data.today; // the shown day is today
  const selectValue = day ?? data?.day ?? ''; // the select shows today until the user chooses

  return ( // what this component draws
    <section className="card" aria-labelledby="typical-title">{/* a card */}
      <h2 id="typical-title">{t('typical.title')}</h2>{/* "Typical occupancy" */}
      {data && <p className="muted">{t('typical.intro', { weeks: data.weeks, min: data.minReports })}</p>}{/* how it is calculated */}
      <label htmlFor="typical-day">{t('typical.day')}</label>{/* "Day" */}
      <select id="typical-day" value={selectValue} onChange={(e) => setDay(Number(e.target.value))}>{/* weekday choice */}
        {WEEKDAYS.map((d) => ( // one option per weekday
          <option key={d} value={d}>{/* 1 ... 7 */}
            {data && d === data.today ? t('typical.today', { day: formatWeekday(d) }) : formatWeekday(d)}{/* "Monday (today)" or "Monday" */}
          </option> // end of the option
        ))}{/* end of the options */}
      </select>{/* end of the select */}
      {error && <p className="form-error">{errorMessage(error)}</p>}{/* load error */}
      {data && rows.length === 0 && <p className="muted">{t('typical.empty')}</p>}{/* no hour has enough data */}
      {data && rows.length > 0 && ( // a table of hours
        <div className="table-wrap">{/* scrolls sideways on narrow screens */}
          <table className="data-table typical-table">{/* the table */}
            <caption>{t('typical.caption', { day: formatWeekday(data.day) })}</caption>{/* "Typical occupancy on Monday" */}
            <thead>{/* header */}
              <tr>{/* header row */}
                <th scope="col">{t('typical.hour')}</th>{/* "Hour" */}
                <th scope="col">{t('typical.usual')}</th>{/* "Usually" */}
                <th scope="col">{t('typical.reports')}</th>{/* "Reports" */}
              </tr>{/* end of the header row */}
            </thead>{/* end of the header */}
            <tbody>{/* body */}
              {rows.map((h) => ( // one row per hour
                <tr key={h.hour} className={isToday && h.hour === data.currentHour ? 'is-current' : undefined}>{/* highlight the current hour today */}
                  <th scope="row">{formatHour(h.hour)}</th>{/* "08:00" */}
                  <td><StatusBadge status={h.usual} /></td>{/* the usual status */}
                  <td>{h.total}</td>{/* number of reports */}
                </tr> // end of the row
              ))}{/* end of the rows */}
            </tbody>{/* end of the body */}
          </table>{/* end of the table */}
        </div> // end of the wrapper
      )}{/* end of the table check */}
    </section> // end of the card
  ); // end of return
} // end of TypicalDay

/**
 * 2.1: the planned ramp closures of a zone (public, read-only).
 * @param {{schedule: object[]}} props the entries from the API
 */
function RampScheduleList({ schedule }) { // used by the page
  const { t } = useI18n(); // translate function
  const { formatWeekday } = useFormat(); // weekday names
  return ( // what this component draws
    <section className="card" aria-labelledby="schedule-title">{/* a card */}
      <h2 id="schedule-title">{t('schedule.title')}</h2>{/* "Planned ramp closures" */}
      <ul className="plain-list">{/* the entries */}
        {schedule.length === 0 && <li className="muted">{t('schedule.none')}</li>}{/* empty list */}
        {schedule.map((entry) => ( // one item per entry
          <li key={entry.id}>{/* the entry */}
            {t('schedule.entry', { day: formatWeekday(entry.weekday), start: entry.startsAt, end: entry.endsAt })}{/* "Sunday, 14:00–18:00" */}
            {entry.note && <span className="muted"> · {entry.note}</span>}{/* the note, if any */}
          </li> // end of the entry
        ))}{/* end of the entries */}
      </ul>{/* end of the list */}
    </section> // end of the card
  ); // end of return
} // end of RampScheduleList

export default function ZonePage() { // the route "/zones/:id"
  const { id } = useParams(); // the id from the address (text)
  const { t } = useI18n(); // translate function
  const { user } = useAuth(); // the user
  const { timeAgo, errorMessage } = useFormat(); // formatting
  const { report, leave, busy } = useZoneActions(); // report actions
  const [loadedZone, setZone] = useState(null); // the zone from the API
  const [loadedAt, setLoadedAt] = useState(null); // 2.4: when it was loaded
  const online = useOnline(); // 2.4: is the server reachable?
  const zone = loadedZone && withoutExpiredStatus(loadedZone, online, loadedAt); // 2.4: "unknown" when offline for more than 30 minutes
  const [error, setError] = useState(null); // a load error
  const headingRef = useRef(null); // the heading (focus after actions)
  usePageTitle(zone?.name ?? t('zone.title')); // tab title

  const zoneId = /^[1-9]\d*$/.test(id ?? '') ? Number(id) : null; // only positive whole numbers are valid ids

  const load = useCallback(async () => { // load the zone
    if (!zoneId) { // invalid id
      setError({ code: 'NOT_FOUND' }); // treat as not found
      return; // stop
    } // end of the id check
    try { // the request may fail
      setZone((await zonesApi.get(zoneId)).zone); // show it
      setLoadedAt(new Date()); // 2.4: remember when
      setError(null); // clear an old error
    } catch (err) { // failed
      setError(err); // show the error
    } // end of try/catch
  }, [zoneId]); // rebuilt when the id changes

  useEffect(() => { // when the id changes
    setZone(null); // forget the old zone
    load(); // load the new one
  }, [load]); // when load changes
  usePolling(load, POLL_INTERVAL_MS); // fallback: every 30 seconds
  useOnReconnect(load); // 2.4: at once when the connection is back
  useLiveEvent('zones', (data) => { // 2.1: the server says a zone changed
    if (!data.zoneId || data.zoneId === zoneId) load(); // reload if it is this zone (or unknown which)
  }); // end of useLiveEvent

  async function handleReport(z, status) { // a status button
    if (await report(z, status)) { // success
      await load(); // reload (new report in the list)
      headingRef.current?.focus(); // keep focus at the top
    } // end of the success case
  } // end of handleReport

  async function handleLeaving(z) { // "I'm leaving now"
    if (await leave(z)) { // success
      await load(); // reload
      headingRef.current?.focus(); // keep focus at the top
    } // end of the success case
  } // end of handleLeaving

  return ( // what the page draws
    <div className="container">{/* page width */}
      <p>{/* back link */}
        <Link to="/">{t('zone.backToMap')}</Link>{/* "Back to the map" */}
      </p>{/* end of the back link */}

      {error && !zone ? ( // failed and nothing to show
        <section className="card">{/* error card */}
          <h1>{t('zone.title')}</h1>{/* "Zone details" */}
          <p className="form-error">{error.code === 'NOT_FOUND' ? t('zone.notFound') : errorMessage(error)}</p>{/* the error */}
        </section> // end of the error card
      ) : !zone ? ( // still loading
        <p className="muted" role="status">{/* announced politely */}
          {t('app.loading')}{/* "Loading…" */}
        </p> // end of the loading text
      ) : ( // loaded
        <>{/* the content */}
          <div className="grid grid--2">{/* two columns on wide screens */}
            <section className="card" aria-labelledby="zone-title">{/* zone information */}
              <ZoneDetails // the details
                zone={zone} // the zone
                user={user} // the user
                busy={busy} // a request is running
                onReport={handleReport} // status buttons
                onLeaving={handleLeaving} // "I'm leaving now"
                headingLevel="h1" // the page heading
                headingId="zone-title" // its id
                headingRef={headingRef} // its ref
                showLinks={false} // we are already on the details page
                idPrefix="page" // unique ids
              />{/* end of the details */}
              <p>{/* problem link */}
                <Link to={`/report?zone=${zone.id}`}>{t('panel.reportProblem')}</Link>{/* "Report a problem here" */}
              </p>{/* end of the link */}
            </section>{/* end of the information card */}

            <section className="card" aria-labelledby="reports-title">{/* active reports */}
              <h2 id="reports-title">{t('zone.activeReports')}</h2>{/* "Active reports (last 30 minutes)" */}
              <ul className="report-list">{/* the reports */}
                {zone.reports.length === 0 && <li className="muted">{t('zone.noReports')}</li>}{/* empty list */}
                {zone.reports.map((r) => ( // one item per report
                  <li key={r.id}>{/* the report */}
                    <StatusBadge status={r.status} />{/* what was reported */}
                    <span>{timeAgo(r.createdAt)}</span>{/* when */}
                    <span className="muted">{t('zone.reportedBy', { level: t(`trust.${r.reporterTrustLevel}`) })}</span>{/* trust level only, never a name */}
                    <span className="muted">{t('zone.expiresIn', { n: minutesUntil(r.expiresAt) })}</span>{/* "expires in 12 min" */}
                  </li> // end of the report
                ))}{/* end of the reports */}
              </ul>{/* end of the list */}
              <p className="hint">{t('zone.howStatus')}</p>{/* how the status is calculated */}
            </section>{/* end of the reports card */}
          </div>{/* end of the two columns */}

          <div className="grid grid--2">{/* 2.1: second row */}
            <TypicalDay zoneId={zone.id} />{/* 2.1: typical occupancy */}
            {zone.hasRamp && <RampScheduleList schedule={zone.rampSchedule ?? []} />}{/* 2.1: only for zones with a ramp */}
          </div>{/* end of the second row */}
        </> // end of the content
      )}{/* end of the choice */}
    </div> // end of the page
  ); // end of return
} // end of ZonePage
