/**
 * ZonePage.jsx - zone details page (/zones/:id): full info, active reports,
 * report buttons and "leaving now". 2.1 adds the typical occupancy for
 * every hour of a chosen weekday and the planned ramp closures.
 * Reloads instantly through live updates and every 30 seconds as a fallback.
 * 2.7: the details also show "I parked here" (through ZoneDetails.jsx).
 *
 * Uses: client/src/components/StatusBadge.jsx, client/src/components/ZoneDetails.jsx,
 *    client/src/context/AuthContext.jsx, client/src/context/ConnectionContext.jsx,
 *    client/src/context/LiveUpdatesContext.jsx, client/src/hooks/useFormat.js,
 *    client/src/hooks/usePageTitle.js, client/src/hooks/usePolling.js,
 *    client/src/hooks/useZoneActions.js, client/src/i18n/I18nContext.jsx,
 *    client/src/services/api.js, client/src/utils/format.js, client/src/utils/offline.js
 * Used by: client/src/App.jsx
 */
import { useCallback, useEffect, useRef, useState } from 'react'; // tools of React for components. useCallback = remembers a function, useEffect = does something after drawing, useRef = a box that keeps its content, useState = keeps a value between two drawings. import { a } from file = take the part with the name a out of that file
import { Link, useParams } from 'react-router-dom'; // links + the :id from the address. Link = a link that does not reload the page, useParams = the variable parts of the address, e.g. :id
import { zones as zonesApi } from '../services/api.js'; // the zones API. "a as b" = use it here under the name b
import { useI18n } from '../i18n/I18nContext.jsx'; // the texts in Bosnian and English
import { useAuth } from '../context/AuthContext.jsx'; // who is logged in, or null for a guest
import { useLiveEvent } from '../context/LiveUpdatesContext.jsx'; // 2.1: live updates
import useFormat from '../hooks/useFormat.js'; // functions that write times, prices, distances and errors as text (client/src/hooks/useFormat.js). without { } = the main thing ("export default") of that file
import usePageTitle from '../hooks/usePageTitle.js'; // writes the title of the browser tab
import { useOnline, useOnReconnect } from '../context/ConnectionContext.jsx'; // 2.4: online / offline
import { withoutExpiredStatus } from '../utils/offline.js'; // 2.4: old reports do not count
import usePolling from '../hooks/usePolling.js'; // loads the data again regularly, in case the live connection is down
import useZoneActions from '../hooks/useZoneActions.js'; // sends reports and notices
import ZoneDetails from '../components/ZoneDetails.jsx'; // zone information
import { StatusBadge } from '../components/StatusBadge.jsx'; // status pill
import { minutesUntil } from '../utils/format.js'; // "expires in"

const POLL_INTERVAL_MS = 30_000; // 30_000 milliseconds; only needed if the live connection is down. const = a name whose value is set once
const WEEKDAYS = [1, 2, 3, 4, 5, 6, 7]; // the select "Day" is made of them

/**
 * 2.1: typical occupancy for each hour of one weekday.
 * @param {{zoneId: number}} props which zone
 */
function TypicalDay({ zoneId }) { // only used in this file. ({ a, b }) = the function gets one object and takes these parts out of it
  const { t } = useI18n(); // t('name') gives a text in the chosen language (client/src/i18n/I18nContext.jsx). const { a, b } = x takes the parts a and b out of the object x
  const { formatWeekday, formatHour, errorMessage } = useFormat(); // functions that write times, prices, distances and errors as text (client/src/hooks/useFormat.js)
  const [day, setDay] = useState(null); // null = the user has not chosen yet. useState keeps a value between two drawings: [the value, the function that changes it]; changing it draws the component again. [a, b] = takes the first and the second element out of a list
  const [data, setData] = useState(null); // null until the answer has arrived
  const [error, setError] = useState(null); // null = no error

  useEffect(() => { // an effect, because loading data is not part of drawing. useEffect runs this function after drawing; the list at its end says when to run it again. (x) => y = a short function: it gets x and gives back y
    let cancelled = false; // every run of the effect has its own "cancelled". let = a name whose value may change later
    zonesApi // the object "zones" of client/src/services/api.js, here under the name zonesApi
      .typical(zoneId, day ?? undefined) // GET /api/zones/:id/typical?day=...; undefined leaves "day" out. ?? = take the value on the right if the left one is missing (null or undefined)
      .then((result) => { // .then() runs when the answer has arrived
        if (cancelled) return; // the user has chosen another day in the meantime. return = leave the function here. if (condition) = do it only when the condition is true
        setData(result); // React draws the table
        setError(null); // an old error disappears
      }) // end of then: } ends the function, ) ends then(
      .catch((err) => { // .catch runs if the request has failed
        if (!cancelled) setError(err); // only if this request still matters. ! = not
      }); // end of catch: } ends the function, ) ends catch(, the semicolon ends the command
    return () => { // React calls this function before the next run and when the component disappears
      cancelled = true; // the answer of the old request is ignored
    }; // end of cleanup: } ends the function, the semicolon ends the command
  }, [zoneId, day]); // a new choice leads to a new request

  const rows = data ? data.hours.filter((h) => h.usual) : []; // h.usual is null if there were too few reports for that hour. a ? b : c = if a is true take b, otherwise c. .filter() keeps only the elements for which the condition is true
  const isToday = data && data.day === data.today; // only then does it make sense to mark "now". && = and. === = is exactly the same
  const selectValue = day ?? data?.day ?? ''; // ?? takes the next one if a value is missing. ?. = stop without an error if the part before it is missing

  return ( // everything inside the brackets appears on the screen
    <section className="card" aria-labelledby="typical-title">{/* a box with a border and a shadow. <section> = a part of the page with its own heading. className = the name(s) under which the CSS files describe the look: .card is in base.css */}
      <h2 id="typical-title">{t('typical.title')}</h2>{/* "Typical occupancy". t('name') takes the text from en.js or bs.js. <h2> = a heading one level below <h1> */}
      {data && <p className="muted">{t('typical.intro', { weeks: data.weeks, min: data.minReports })}</p>}{/* how it is calculated. condition && something = draw it only if the condition is true. <p> = a paragraph */}
      <label htmlFor="typical-day">{t('typical.day')}</label>{/* "Day". <label> = the text of a field; htmlFor names the id of that field. { } inside the tags = here JavaScript begins, and its result is shown */}
      <select id="typical-day" value={selectValue} onChange={(e) => setDay(Number(e.target.value))}>{/* e.target.value is text, Number() makes a number of it. <select> = a list from which one entry is chosen. id = a name that exists only once on the page */}
        {WEEKDAYS.map((d) => ( // one option per weekday. .map() makes a new list by doing something with every element
          <option key={d} value={d}>{/* 1 ... 7. <option> = one entry; value is what the program gets. key = a different value for each element of a list, so React can tell them apart */}
            {data && d === data.today ? t('typical.today', { day: formatWeekday(d) }) : formatWeekday(d)}{/* "Monday (today)" or "Monday" */}
          </option> // end of the option: </...> closes the tag with the same name
        ))}{/* end of the options: ) ends the result of the short function, ) ends WEEKDAYS.map(, } ends the JavaScript part */}
      </select>{/* end of the select */}
      {error && <p className="form-error">{errorMessage(error)}</p>}{/* load error */}
      {data && rows.length === 0 && <p className="muted">{t('typical.empty')}</p>}{/* no hour has enough data */}
      {data && rows.length > 0 && ( // a table of hours
        <div className="table-wrap">{/* on a narrow screen only the table moves sideways, not the whole page. <div> = a plain box that groups other elements */}
          <table className="data-table typical-table">{/* the table. <table> = rows and columns */}
            <caption>{t('typical.caption', { day: formatWeekday(data.day) })}</caption>{/* "Typical occupancy on Monday". <caption> = the title of the table */}
            <thead>{/* the titles of the columns. <thead> = the rows with the titles */}
              <tr>{/* the row with the titles. <tr> = one row */}
                <th scope="col">{t('typical.hour')}</th>{/* "Hour". <th> = a title cell; scope says if it belongs to the column or the row */}
                <th scope="col">{t('typical.usual')}</th>{/* "Usually" */}
                <th scope="col">{t('typical.reports')}</th>{/* "Reports" */}
              </tr>{/* end of the header row */}
            </thead>{/* end of the header */}
            <tbody>{/* <tbody> = the rows with the data */}
              {rows.map((h) => ( // one row per hour
                <tr key={h.hour} className={isToday && h.hour === data.currentHour ? 'is-current' : undefined}>{/* the class "is-current" colours the row (components.css) */}
                  <th scope="row">{formatHour(h.hour)}</th>{/* "08:00" */}
                  <td><StatusBadge status={h.usual} /></td>{/* the usual status. <StatusBadge> is our own component from StatusBadge.jsx; the names after it are the values it gets. <td> = a normal cell */}
                  <td>{h.total}</td>{/* number of reports */}
                </tr> // end of the row
              ))}{/* end of the rows: ) ends the result of the short function, ) ends rows.map(, } ends the JavaScript part */}
            </tbody>{/* end of the body */}
          </table>{/* end of the table */}
        </div> // end of the wrapper
      )}{/* end of the table check: ) ends the group, } ends the JavaScript part */}
    </section> // end of the card
  ); // end of return: ) ends what return gives back, the semicolon ends the command
} // end of TypicalDay: } ends the function TypicalDay

/**
 * 2.1: the planned ramp closures of a zone (public, read-only).
 * @param {{schedule: object[]}} props the entries from the API
 */
function RampScheduleList({ schedule }) { // only used in this file. ({ a, b }) = the function gets one object and takes these parts out of it
  const { t } = useI18n(); // t('name') gives a text in the chosen language (client/src/i18n/I18nContext.jsx). const { a, b } = x takes the parts a and b out of the object x
  const { formatWeekday } = useFormat(); // weekday names
  return ( // everything inside the brackets appears on the screen
    <section className="card" aria-labelledby="schedule-title">{/* a box with a border and a shadow. aria-labelledby = the id of the text that gives this part its name */}
      <h2 id="schedule-title">{t('schedule.title')}</h2>{/* "Planned ramp closures" */}
      <ul className="plain-list">{/* the entries. <ul> = a list without numbers */}
        {schedule.length === 0 && <li className="muted">{t('schedule.none')}</li>}{/* a sentence instead of an empty list. <li> = one line of a list */}
        {schedule.map((entry) => ( // one item per entry. (x) => y = a short function: it gets x and gives back y
          <li key={entry.id}>{/* the entry */}
            {t('schedule.entry', { day: formatWeekday(entry.weekday), start: entry.startsAt, end: entry.endsAt })}{/* "Sunday, 14:00–18:00" */}
            {entry.note && <span className="muted"> · {entry.note}</span>}{/* the note, if any. <span> = a small piece inside a line */}
          </li> // end of the entry
        ))}{/* end of the entries: ) ends the result of the short function, ) ends schedule.map(, } ends the JavaScript part */}
      </ul>{/* end of the list */}
    </section> // end of the card
  ); // end of return: ) ends what return gives back, the semicolon ends the command
} // end of RampScheduleList: } ends the function RampScheduleList

export default function ZonePage() { // App.jsx shows it at the address /zones/:id. export default = the main thing of this file; it is imported without { }
  const { id } = useParams(); // for /zones/3 it is the text "3"
  const { t } = useI18n(); // t('name') gives a text in the chosen language (client/src/i18n/I18nContext.jsx)
  const { user } = useAuth(); // who is logged in, or null for a guest
  const { timeAgo, errorMessage } = useFormat(); // functions that write times, prices, distances and errors as text (client/src/hooks/useFormat.js)
  const { report, leave, busy } = useZoneActions(); // report and leave are functions, busy is true while a request is on its way
  const [loadedZone, setZone] = useState(null); // null until the answer has arrived. useState keeps a value between two drawings: [the value, the function that changes it]; changing it draws the component again. [a, b] = takes the first and the second element out of a list
  const [loadedAt, setLoadedAt] = useState(null); // needed to know how old the data is
  const online = useOnline(); // 2.4: true or false (client/src/context/ConnectionContext.jsx)
  const zone = loadedZone && withoutExpiredStatus(loadedZone, online, loadedAt); // && = null stays null; the rule about the age is in client/src/utils/offline.js
  const [error, setError] = useState(null); // null = no error
  const headingRef = useRef(null); // gets the focus after a report. useRef = a box whose content (.current) stays the same between two drawings
  usePageTitle(zone?.name ?? t('zone.title')); // usePageTitle writes the name of the zone into the tab of the browser. t('name') takes the text from en.js or bs.js. ?? = take the value on the right if the left one is missing (null or undefined)

  const zoneId = /^[1-9]\d*$/.test(id ?? '') ? Number(id) : null; // the pattern allows only whole numbers without a zero in front; condition ? this : that. Number() makes a number out of text. .test() = does the text fit the pattern?

  const load = useCallback(async () => { // called at the start, every 30 seconds, after live messages and after a report. useCallback keeps the same function until something in the list at its end changes
    if (!zoneId) { // for example /zones/abc. ! = not
      setError({ code: 'NOT_FOUND' }); // the same error that the server would send
      return; // leaves the function without asking the server
    } // end of the id check: } ends the "if" part
    try { // without a connection, for example; then "catch" below takes over. try = if something goes wrong in here, catch takes over
      setZone((await zonesApi.get(zoneId)).zone); // GET /api/zones/:id; the brackets make sure that we wait first and then take .zone. await = wait for the answer before going on
      setLoadedAt(new Date()); // the time of this computer. new Date() = a moment in time
      setError(null); // an old error disappears
    } catch (err) { // err = the error, with a code and a message (client/src/services/api.js)
      setError(err); // useFormat.js turns it into a sentence below
    } // end of try/catch: } ends the "catch" part
  }, [zoneId]); // the function uses this value

  useEffect(() => { // an effect, because loading data is not part of drawing. useEffect runs this function after drawing; the list at its end says when to run it again
    setZone(null); // the old zone must not stand under the new address
    load(); // the request
  }, [load]); // load changes when the number in the address changes
  usePolling(load, POLL_INTERVAL_MS); // client/src/hooks/usePolling.js
  useOnReconnect(load); // from ConnectionContext.jsx
  useLiveEvent('zones', (data) => { // data comes from broadcast() on the server
    if (!data.zoneId || data.zoneId === zoneId) load(); // messages about other zones do not matter here. || = or. === = is exactly the same
  }); // end of useLiveEvent: } ends the function, ) ends useLiveEvent(, the semicolon ends the command

  async function handleReport(z, status) { // gets the zone and the status from ZoneDetails.jsx. async = a function that may wait with await; it gives back a promise
    if (await report(z, status)) { // report() gives null if it did not work
      await load(); // so the new report appears in the list
      headingRef.current?.focus(); // the pressed button may have disappeared or been switched off. ?. = stop without an error if the part before it is missing. .focus() puts the keyboard on this element
    } // end of the success case: } ends the "if" part
  } // end of handleReport: } ends the function handleReport

  async function handleLeaving(z) { // gets the zone from ZoneDetails.jsx
    if (await leave(z)) { // leave() gives null if it did not work
      await load(); // so the number of leaving drivers is right
      headingRef.current?.focus(); // the pressed button may have disappeared or been switched off
    } // end of the success case: } ends the "if" part
  } // end of handleLeaving: } ends the function handleLeaving

  return ( // everything inside the brackets appears on the screen
    <div className="container">{/* keeps the page from becoming too wide on big screens. <div> = a plain box that groups other elements. className = the name(s) under which the CSS files describe the look: .container is in base.css */}
      <p>{/* back link. <p> = a paragraph */}
        <Link to="/">{t('zone.backToMap')}</Link>{/* "Back to the map". Link (react-router-dom) = a link that changes the page without loading it again; "to" is the address */}
      </p>{/* end of the back link */}

      {error && !zone ? ( // a zone that has already been loaded stays visible, even if a later request fails
        <section className="card">{/* error card. <section> = a part of the page with its own heading */}
          <h1>{t('zone.title')}</h1>{/* "Zone details". <h1> = the most important heading; every page has exactly one */}
          <p className="form-error">{error.code === 'NOT_FOUND' ? t('zone.notFound') : errorMessage(error)}</p>{/* the error */}
        </section> // end of the error card
      ) : !zone ? ( // a second question after the first one: no error, but also no zone yet
        <p className="muted" role="status">{/* announced politely. role = tells screen readers what this is */}
          {t('app.loading')}{/* "Loading…" */}
        </p> // end of the loading text
      ) : ( // loaded
        <>{/* the content. <> </> = a wrapper that leaves nothing on the page */}
          <div className="grid grid--2">{/* two columns on wide screens */}
            <section className="card" aria-labelledby="zone-title">{/* zone information. aria-labelledby = the id of the text that gives this part its name */}
              <ZoneDetails // the details. <ZoneDetails> is our own component from ZoneDetails.jsx; the names after it are the values it gets
                zone={zone} // the zone
                user={user} // who is logged in, or null for a guest
                busy={busy} // true while something is being sent; the buttons are grey then
                onReport={handleReport} // status buttons
                onLeaving={handleLeaving} // "I'm leaving now"
                headingLevel="h1" // the page heading
                headingId="zone-title" // its id
                headingRef={headingRef} // its ref
                showLinks={false} // we are already on the details page
                idPrefix="page" // unique ids
              />{/* end of the details: /> ends <ZoneDetails ...; the / says that nothing stands inside it */}
              <p>{/* problem link */}
                <Link to={`/report?zone=${zone.id}`}>{t('panel.reportProblem')}</Link>{/* "Report a problem here". t('name') takes the text from en.js or bs.js. `text ${value}` = a text with values put into it */}
              </p>{/* end of the link */}
            </section>{/* end of the information card */}

            <section className="card" aria-labelledby="reports-title">{/* active reports */}
              <h2 id="reports-title">{t('zone.activeReports')}</h2>{/* "Active reports (last 30 minutes)". <h2> = a heading one level below <h1>. id = a name that exists only once on the page */}
              <ul className="report-list">{/* the reports. <ul> = a list without numbers */}
                {zone.reports.length === 0 && <li className="muted">{t('zone.noReports')}</li>}{/* a sentence instead of an empty list. condition && something = draw it only if the condition is true. <li> = one line of a list */}
                {zone.reports.map((r) => ( // one item per report. .map() makes a new list by doing something with every element. (x) => y = a short function: it gets x and gives back y
                  <li key={r.id}>{/* the report. key = a different value for each element of a list, so React can tell them apart */}
                    <StatusBadge status={r.status} />{/* what was reported. <StatusBadge> is our own component from StatusBadge.jsx; the names after it are the values it gets */}
                    <span>{timeAgo(r.createdAt)}</span>{/* when. <span> = a small piece inside a line */}
                    <span className="muted">{t('zone.reportedBy', { level: t(`trust.${r.reporterTrustLevel}`) })}</span>{/* trust level only, never a name */}
                    <span className="muted">{t('zone.expiresIn', { n: minutesUntil(r.expiresAt) })}</span>{/* "expires in 12 min" */}
                  </li> // end of the report
                ))}{/* end of the reports: ) ends the result of the short function, ) ends .map(, } ends the JavaScript part */}
              </ul>{/* end of the list */}
              <p className="hint">{t('zone.howStatus')}</p>{/* how the status is calculated */}
            </section>{/* end of the reports card */}
          </div>{/* end of the two columns */}

          <div className="grid grid--2">{/* 2.1: second row */}
            <TypicalDay zoneId={zone.id} />{/* 2.1: typical occupancy. <TypicalDay> is written further up in this file */}
            {zone.hasRamp && <RampScheduleList schedule={zone.rampSchedule ?? []} />}{/* 2.1: only for zones with a ramp. <RampScheduleList> is written further up in this file */}
          </div>{/* end of the second row */}
        </> // end of the content
      )}{/* end of the choice: ) ends the group, } ends the JavaScript part */}
    </div> // end of the page
  ); // end of return: ) ends what return gives back, the semicolon ends the command
} // end of ZonePage: } ends the function ZonePage
