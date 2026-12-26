/**
 * AlertBanner.jsx - 2.1 announcements from the municipality (e.g. "Zone 4
 * closed on Saturday because of an event"), shown under the header on every
 * page. Updates instantly through live updates, and every 2 minutes as a
 * fallback. A user can hide an announcement; the hidden ids are remembered
 * in this browser only.
 *
 * Uses: client/src/context/LiveUpdatesContext.jsx, client/src/hooks/useFormat.js,
 *    client/src/hooks/usePolling.js, client/src/i18n/I18nContext.jsx, client/src/services/api.js,
 *    client/src/utils/storage.js
 * Used by: client/src/components/Layout.jsx
 */
import { useCallback, useEffect, useState } from 'react'; // tools of React for components. useCallback = remembers a function, useEffect = does something after drawing, useState = keeps a value between two drawings. import { a } from file = take the part with the name a out of that file
import { Link } from 'react-router-dom'; // links that do not load the page again. Link = a link that does not reload the page
import { alerts as alertsApi } from '../services/api.js'; // the alerts API. "a as b" = use it here under the name b
import { useI18n } from '../i18n/I18nContext.jsx'; // the texts in Bosnian and English
import { useLiveEvent } from '../context/LiveUpdatesContext.jsx'; // instant updates
import usePolling from '../hooks/usePolling.js'; // loads the data again regularly, in case the live connection is down. without { } = the main thing ("export default") of that file
import useFormat from '../hooks/useFormat.js'; // date formatting
import { readJson, writeJson } from '../utils/storage.js'; // safe localStorage access

const STORAGE_KEY = 'imalmjesta.dismissedAlerts'; // the name in the browser's storage under which the numbers of the hidden announcements are kept. const = a name whose value is set once
const REFRESH_MS = 120_000; // 120_000 milliseconds = 2 minutes; only needed if the live connection is down

/**
 * Read the hidden ids.
 * @returns {number[]} alert ids
 */
function loadDismissed() { // a normal function, used once by useState below
  const saved = readJson(STORAGE_KEY, []); // readJson (client/src/utils/storage.js) gives back [] if nothing was saved or the browser forbids it
  return Array.isArray(saved) ? saved.filter(Number.isInteger) : []; // the saved data could be damaged, so only whole numbers are kept. a ? b : c = if a is true take b, otherwise c. Array.isArray = is it a list?
} // end of loadDismissed: } ends the function loadDismissed

export default function AlertBanner() { // Layout.jsx draws it under the header on every page. export default = the main thing of this file; it is imported without { }
  const { t } = useI18n(); // t('name') gives a text in the chosen language (client/src/i18n/I18nContext.jsx). const { a, b } = x takes the parts a and b out of the object x
  const { formatDate } = useFormat(); // date formatting
  const [list, setList] = useState([]); // empty at first; load() below fills it. useState keeps a value between two drawings: [the value, the function that changes it]; changing it draws the component again. [a, b] = takes the first and the second element out of a list
  const [dismissed, setDismissed] = useState(loadDismissed); // useState calls loadDismissed once, at the start; the numbers of the announcements that the user has closed

  const load = useCallback(async () => { // asks the server; called at the start, after a live message and every 2 minutes. useCallback keeps the same function until something in the list at its end changes. (x) => y = a short function: it gets x and gives back y
    try { // without a connection, for example; then "catch" below takes over. try = if something goes wrong in here, catch takes over
      const data = await alertsApi.current(); // GET /api/alerts; the answer is { alerts: [...] }. await = wait for the answer before going on
      setList(data.alerts); // setList stores the answer, and React draws the banner again
      setDismissed((ids) => { // the function gets the present list of hidden numbers and gives back the new one
        const kept = ids.filter((id) => data.alerts.some((alert) => alert.id === id)); // keeps a number only if an announcement with this number still exists (some = at least one). .filter() keeps only the elements for which the condition is true. .some() = does at least one element fit?
        return kept.length === ids.length ? ids : kept; // the lengths are equal, so nothing was removed: giving back the same list saves a drawing. === = is exactly the same. return = the result of the function
      }); // end of setDismissed: } ends the function, ) ends setDismissed(, the semicolon ends the command
    } catch { // without a connection nothing changes; the old announcements stay visible
      /* the banner is not essential; try again later */
    } // end of try/catch: } ends the "catch" part
  }, []); // [] = always the same function, so the effect below runs only once

  useEffect(() => { // an effect runs after the component has been drawn. useEffect runs this function after drawing; the list at its end says when to run it again
    load(); // the first request
  }, [load]); // load never changes, so this happens once
  useEffect(() => { // a second effect with another task: saving
    writeJson(STORAGE_KEY, dismissed); // writes the list into the browser's storage as text
  }, [dismissed]); // only when the list has changed
  useLiveEvent('alerts', load); // the admin has published or deleted something: the server sends "alerts" to everybody
  usePolling(load, REFRESH_MS); // usePolling (client/src/hooks/usePolling.js) calls load again and again

  const visible = list.filter((alert) => !dismissed.includes(alert.id)); // filter keeps the announcements whose number is not in the hidden list (! = not). .includes() = is it in there?
  if (visible.length === 0) return null; // null = React draws nothing at all, not even an empty box. if (condition) = do it only when the condition is true

  return ( // everything inside the brackets appears on the screen
    <section className="alert-banner" aria-label={t('alerts.region')}>{/* a named region, easy to find with a screen reader. t('name') takes the text from en.js or bs.js. <section> = a part of the page with its own heading */}
      <ul className="alert-banner__list">{/* one item per announcement. <ul> = a list without numbers. className = the name(s) under which the CSS files describe the look: .alert-banner__list is in components.css */}
        {visible.map((alert) => ( // each announcement. .map() makes a new list by doing something with every element. { } inside the tags = here JavaScript begins, and its result is shown
          <li key={alert.id} className={`alert-banner__item${alert.isActive ? ' is-active' : ''}`}>{/* the class "is-active" is added only while the announcement is running (components.css colours it). <li> = one line of a list. key = a different value for each element of a list, so React can tell them apart */}
            <div className="alert-banner__text">{/* everything except the button. <div> = a plain box that groups other elements */}
              <span className="alert-banner__state">{t(alert.isActive ? 'alerts.now' : 'alerts.upcoming')}</span>{/* the condition ? a : b chooses between the two words "Now" and "Upcoming". <span> = a small piece inside a line */}
              <p className="alert-banner__message">{alert.message}</p>{/* the text (React escapes it, so it cannot inject HTML). <p> = a paragraph */}
              <p className="alert-banner__meta">{/* period and zone */}
                {t('alerts.period', { start: formatDate(alert.startsAt, true), end: formatDate(alert.endsAt, true) })}{/* "5 Dec 2026, 14:00 – 6 Dec 2026, 18:00" */}
                {alert.zoneId && ( // alert.zoneId is null if the announcement is not about one zone; then && draws nothing. condition && something = draw it only if the condition is true
                  <>{/* separator + link. <> </> = a wrapper that leaves nothing on the page */}
                    {' · '}<Link to={`/zones/${alert.zoneId}`}>{t('alerts.zone', { zone: alert.zoneName })}</Link>{/* "Zone: ...". Link (react-router-dom) = a link that changes the page without loading it again; "to" is the address. `text ${value}` = a text with values put into it */}
                  </> // end of the zone part
                )}{/* end of the zone check: ) ends the group, } ends the JavaScript part */}
              </p>{/* end of the meta line: </...> closes the tag with the same name */}
            </div>{/* end of the text */}
            <button // the hide button. <button> = something to press; type="button" keeps it from sending a form
              type="button" // without type="button" a button inside a form would send the form
              className="icon-button" // small round button
              aria-label={t('alerts.dismiss')} // "Hide this announcement". aria-label = the name that screen readers say
              onClick={() => setDismissed((ids) => [...ids, alert.id])} // [...ids, alert.id] is a new list with one more number; the effect above saves it. ... = copy all parts into here. onClick = the function that runs after a click
            >{/* end of the opening tag: > ends the first tag of <button>; what follows stands inside it */}
              <span aria-hidden="true">✕</span>{/* the visible cross. aria-hidden = screen readers skip it */}
            </button>{/* end of the button */}
          </li> // end of one announcement
        ))}{/* end of the list: ) ends the result of the short function, ) ends visible.map(, } ends the JavaScript part */}
      </ul>{/* end of the list element */}
    </section> // end of the banner
  ); // end of return: ) ends what return gives back, the semicolon ends the command
} // end of AlertBanner: } ends the function AlertBanner
