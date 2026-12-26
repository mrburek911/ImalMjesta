/**
 * ArrivalForecast.jsx - 2.2 "When I arrive": what the zone will probably be
 * like in 10 / 20 / 30 / 45 / 60 minutes. The server decides (see
 * server/utils/forecast.js); this component shows the result and WHY
 * (planned closure, current reports, usual situation, or not enough data).
 */
import { useEffect, useState } from 'react'; // React hooks
import { zones as zonesApi } from '../services/api.js'; // the zones API
import { useI18n } from '../i18n/I18nContext.jsx'; // translations
import useFormat from '../hooks/useFormat.js'; // weekday and hour formatting
import { StatusBadge } from './StatusBadge.jsx'; // the status pill

export const FORECAST_MINUTES = [10, 20, 30, 45, 60]; // the choices (same list as the server)
const DEFAULT_MINUTES = 20; // a typical drive to the campus

/**
 * @param {{zoneId: number, zoneStatus: string, idPrefix?: string}} props
 *   zoneStatus: the current status (a change reloads the forecast)
 */
export default function ArrivalForecast({ zoneId, zoneStatus, idPrefix = 'zone' }) { // used by ZoneDetails
  const { t } = useI18n(); // translate function
  const { formatWeekday, formatHour } = useFormat(); // formatting
  const [minutes, setMinutes] = useState(DEFAULT_MINUTES); // the chosen time
  const [data, setData] = useState(null); // the API answer
  const [failed, setFailed] = useState(false); // the request failed
  const selectId = `${idPrefix}-forecast-minutes`; // unique id for the select

  useEffect(() => { // load when the zone, the time or the status changes
    let cancelled = false; // set when something changes before the answer arrives
    setFailed(false); // forget an old failure
    zonesApi // the API
      .forecast(zoneId, minutes) // ask the server
      .then((result) => { // the answer
        if (!cancelled) setData(result); // only if still relevant
      }) // end of then
      .catch(() => { // failure
        if (!cancelled) setFailed(true); // show a short note
      }); // end of catch
    return () => { // cleanup
      cancelled = true; // ignore a late answer
    }; // end of cleanup
  }, [zoneId, minutes, zoneStatus]); // when these change

  const current = data && data.zoneId === zoneId && data.minutes === minutes ? data : null; // show only an answer that matches the choice

  /**
   * The "why" sentence under the result.
   * @returns {string} the explanation
   */
  function basisText() { // used below
    switch (current.basis) { // the reason the server gave
      case 'schedule': return t('forecast.basisSchedule', { time: current.scheduledUntil }); // "A planned ramp closure applies then (until 18:00)."
      case 'current': return t('forecast.basisCurrent'); // "Based on the current reports."
      case 'typical': // the usual situation at that hour
        return t('forecast.basisTypical', { // "Based on 12 past reports on Mondays around 14:00 (last 8 weeks)."
          n: current.typicalReports, // number of reports
          day: formatWeekday(current.arrivalDay), // e.g. "Monday"
          hour: formatHour(current.arrivalHour), // e.g. "14:00"
          weeks: current.weeks, // e.g. 8
        }); // end of t
      default: return t('forecast.basisNone'); // "Not enough information ..."
    } // end of switch
  } // end of basisText

  return ( // what this component draws
    <div className="forecast">{/* the block */}
      <div className="forecast__row">{/* label + select */}
        <label htmlFor={selectId}>{t('forecast.label')}</label>{/* "I will arrive in" */}
        <select id={selectId} value={minutes} onChange={(e) => setMinutes(Number(e.target.value))}>{/* changes at once */}
          {FORECAST_MINUTES.map((m) => ( // one option per choice
            <option key={m} value={m}>{/* the number */}
              {t('forecast.minutes', { n: m })}{/* "20 minutes" */}
            </option> // end of the option
          ))}{/* end of the options */}
        </select>{/* end of the select */}
      </div>{/* end of the row */}
      <div className="forecast__result" aria-live="polite">{/* a new result is read out */}
        {failed && <p className="muted">{t('forecast.failed')}</p>}{/* "The forecast is not available right now." */}
        {!failed && !current && <p className="muted">{t('app.loading')}</p>}{/* "Loading…" */}
        {!failed && current && ( // the result
          <>{/* two lines */}
            <p>{/* the forecast */}
              {current.status ? ( // a forecast exists
                <>{/* text + badge */}
                  {t('forecast.result', { n: current.minutes })}{' '}{/* "In 20 minutes it will probably be:" */}
                  <StatusBadge status={current.status} />{/* e.g. "Crowded" */}
                </> // end of text + badge
              ) : ( // not enough information
                t('forecast.unknown', { n: current.minutes }) // "We cannot say what it will be like in 20 minutes."
              )}{/* end of the choice */}
            </p>{/* end of the forecast */}
            <p className="hint">{basisText()}</p>{/* why */}
          </> // end of the two lines
        )}{/* end of the result */}
      </div>{/* end of the result area */}
    </div> // end of the block
  ); // end of return
} // end of ArrivalForecast
