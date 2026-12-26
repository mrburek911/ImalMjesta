/**
 * ArrivalForecast.jsx - 2.2 "When I arrive": what the zone will probably be
 * like in 10 / 20 / 30 / 45 / 60 minutes. The server decides (see
 * server/utils/forecast.js); this component shows the result and WHY
 * (planned closure, current reports, usual situation, or not enough data).
 *
 * Uses: client/src/components/StatusBadge.jsx, client/src/hooks/useFormat.js,
 *    client/src/i18n/I18nContext.jsx, client/src/services/api.js
 * Used by: client/src/components/ZoneDetails.jsx
 */
import { useEffect, useState } from 'react'; // tools of React for components. useEffect = does something after drawing, useState = keeps a value between two drawings. import { a } from file = take the part with the name a out of that file
import { zones as zonesApi } from '../services/api.js'; // the zones API. "a as b" = use it here under the name b
import { useI18n } from '../i18n/I18nContext.jsx'; // the texts in Bosnian and English
import useFormat from '../hooks/useFormat.js'; // weekday and hour formatting. without { } = the main thing ("export default") of that file
import { StatusBadge } from './StatusBadge.jsx'; // the status pill

export const FORECAST_MINUTES = [10, 20, 30, 45, 60]; // the same five numbers as in server/utils/forecast.js; the select below is made of them. export = other files may import it. const = a name whose value is set once
const DEFAULT_MINUTES = 20; // chosen when the box appears: a typical drive to the campus

/**
 * @param {{zoneId: number, zoneStatus: string, idPrefix?: string}} props
 *   zoneStatus: the current status (a change reloads the forecast)
 * Used by: client/src/components/ZoneDetails.jsx
 */
export default function ArrivalForecast({ zoneId, zoneStatus, idPrefix = 'zone' }) { // ZoneDetails.jsx draws it; idPrefix is different in the panel and on the page, so no id exists twice. export default = the main thing of this file; it is imported without { }. ({ a, b }) = the function gets one object and takes these parts out of it
  const { t } = useI18n(); // t('name') gives a text in the chosen language (client/src/i18n/I18nContext.jsx). const { a, b } = x takes the parts a and b out of the object x
  const { formatWeekday, formatHour } = useFormat(); // functions that write times, prices, distances and errors as text (client/src/hooks/useFormat.js)
  const [minutes, setMinutes] = useState(DEFAULT_MINUTES); // the choice in the select. useState keeps a value between two drawings: [the value, the function that changes it]; changing it draws the component again. [a, b] = takes the first and the second element out of a list
  const [data, setData] = useState(null); // the last answer of the server, or null
  const [failed, setFailed] = useState(false); // true after a failed request; a short sentence is shown then
  const selectId = `${idPrefix}-forecast-minutes`; // the label and the select find each other through this id. `text ${value}` = a text with values put into it

  useEffect(() => { // an effect, because loading data is not part of drawing. useEffect runs this function after drawing; the list at its end says when to run it again. (x) => y = a short function: it gets x and gives back y
    let cancelled = false; // every run of the effect has its own "cancelled". let = a name whose value may change later
    setFailed(false); // a new try, so the old error does not count any more
    zonesApi // the object "zones" of client/src/services/api.js, here under the name zonesApi
      .forecast(zoneId, minutes) // GET /api/zones/:id/forecast?minutes=...; the rules are in server/utils/forecast.js
      .then((result) => { // .then runs when the answer has arrived. .then() runs when the answer is there
        if (!cancelled) setData(result); // if the user has chosen something else in the meantime, this answer is thrown away. ! = not. if (condition) = do it only when the condition is true
      }) // end of then: } ends the function, ) ends then(
      .catch(() => { // .catch runs if the request has failed
        if (!cancelled) setFailed(true); // only if this request still matters
      }); // end of catch: } ends the function, ) ends catch(, the semicolon ends the command
    return () => { // React calls this function before the next run and when the component disappears. return = the result of the function
      cancelled = true; // from now on the answer of the old request is ignored
    }; // end of cleanup: } ends the function, the semicolon ends the command
  }, [zoneId, minutes, zoneStatus]); // a new choice, another zone or a new status leads to a new request

  const current = data && data.zoneId === zoneId && data.minutes === minutes ? data : null; // all three conditions must be true, otherwise the old answer would stand next to the new choice for a moment. a ? b : c = if a is true take b, otherwise c. && = and

  /**
   * The "why" sentence under the result.
   * @returns {string} the explanation
   */
  function basisText() { // turns the short word of the server into a sentence
    switch (current.basis) { // switch compares current.basis with every "case"
      case 'schedule': return t('forecast.basisSchedule', { time: current.scheduledUntil }); // the server found a plan of the ramp for that time. t('name') takes the text from en.js or bs.js
      case 'current': return t('forecast.basisCurrent'); // the reports of the last 30 minutes were used
      case 'typical': // the history was used
        return t('forecast.basisTypical', { // this sentence needs four values
          n: current.typicalReports, // how many old reports the answer is based on
          day: formatWeekday(current.arrivalDay), // the number 1 to 7 becomes the name of the day
          hour: formatHour(current.arrivalHour), // the number 14 becomes "14:00"
          weeks: current.weeks, // how far back the history goes
        }); // end of t: } ends the object, ) ends t(, the semicolon ends the command
      default: return t('forecast.basisNone'); // every other word: we honestly say that we do not know
    } // end of switch: } ends the switch
  } // end of basisText: } ends the function basisText

  return ( // everything inside the brackets appears on the screen
    <div className="forecast">{/* the block. <div> = a plain box that groups other elements. className = the name(s) under which the CSS files describe the look: .forecast is in components.css */}
      <div className="forecast__row">{/* label + select */}
        <label htmlFor={selectId}>{t('forecast.label')}</label>{/* "I will arrive in". <label> = the text of a field; htmlFor names the id of that field. { } inside the tags = here JavaScript begins, and its result is shown */}
        <select id={selectId} value={minutes} onChange={(e) => setMinutes(Number(e.target.value))}>{/* e.target.value is always text, and Number() makes a number of it. <select> = a list from which one entry is chosen. id = a name that exists only once on the page */}
          {FORECAST_MINUTES.map((m) => ( // one option per choice. .map() makes a new list by doing something with every element
            <option key={m} value={m}>{/* the number. <option> = one entry; value is what the program gets. key = a different value for each element of a list, so React can tell them apart */}
              {t('forecast.minutes', { n: m })}{/* "20 minutes" */}
            </option> // end of the option: </...> closes the tag with the same name
          ))}{/* end of the options: ) ends the result of the short function, ) ends FORECAST_MINUTES.map(, } ends the JavaScript part */}
        </select>{/* end of the select */}
      </div>{/* end of the row */}
      <div className="forecast__result" aria-live="polite">{/* a new result is read out. aria-live="polite" = screen readers say it when the text changes */}
        {failed && <p className="muted">{t('forecast.failed')}</p>}{/* "The forecast is not available right now.". condition && something = draw it only if the condition is true. <p> = a paragraph */}
        {!failed && !current && <p className="muted">{t('app.loading')}</p>}{/* "Loading…" */}
        {!failed && current && ( // the result
          <>{/* two lines. <> </> = a wrapper that leaves nothing on the page */}
            <p>{/* the forecast */}
              {current.status ? ( // current.status is null if nothing can be said
                <>{/* text + badge */}
                  {t('forecast.result', { n: current.minutes })}{' '}{/* "In 20 minutes it will probably be:" */}
                  <StatusBadge status={current.status} />{/* e.g. "Crowded". <StatusBadge> is our own component from StatusBadge.jsx; the names after it are the values it gets */}
                </> // end of text + badge
              ) : ( // not enough information
                t('forecast.unknown', { n: current.minutes }) // "We cannot say what it will be like in 20 minutes."
              )}{/* end of the choice: ) ends the group, } ends the JavaScript part */}
            </p>{/* end of the forecast */}
            <p className="hint">{basisText()}</p>{/* why */}
          </> // end of the two lines
        )}{/* end of the result: ) ends the group, } ends the JavaScript part */}
      </div>{/* end of the result area */}
    </div> // end of the block
  ); // end of return: ) ends what return gives back, the semicolon ends the command
} // end of ArrivalForecast: } ends the function ArrivalForecast
