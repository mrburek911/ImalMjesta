/**
 * TypicalNow.jsx - 2.1 one line in the zone details: what the zone is
 * usually like at this hour on this weekday (from the last 8 weeks of
 * reports). Renders nothing while loading or if the request fails, because
 * it is extra information, not essential.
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

/**
 * @param {{zoneId: number}} props which zone
 */
export default function TypicalNow({ zoneId }) { // used by ZoneDetails.jsx. export default = the main thing of this file; it is imported without { }. ({ a, b }) = the function gets one object and takes these parts out of it
  const { t } = useI18n(); // t('name') gives a text in the chosen language (client/src/i18n/I18nContext.jsx). const { a, b } = x takes the parts a and b out of the object x. const = a name whose value is set once
  const { formatWeekday, formatHour } = useFormat(); // functions that write times, prices, distances and errors as text (client/src/hooks/useFormat.js)
  const [data, setData] = useState(null); // the API answer for today. useState keeps a value between two drawings: [the value, the function that changes it]; changing it draws the component again. [a, b] = takes the first and the second element out of a list

  useEffect(() => { // an effect, because loading data is not part of drawing. useEffect runs this function after drawing; the list at its end says when to run it again. (x) => y = a short function: it gets x and gives back y
    let cancelled = false; // every run of the effect has its own "cancelled". let = a name whose value may change later
    setData(null); // the numbers of the old zone must not stand next to the new name
    zonesApi // the object "zones" of client/src/services/api.js, here under the name zonesApi
      .typical(zoneId) // GET /api/zones/:id/typical; without a day the server takes today in Sarajevo
      .then((result) => { // .then runs when the answer has arrived. .then() runs when the answer is there
        if (!cancelled) setData(result); // the user may have opened another zone in the meantime. ! = not. if (condition) = do it only when the condition is true
      }) // end of then: } ends the function, ) ends then(
      .catch(() => {}); // () => {} does nothing: this line of text is not essential. .catch() runs if something went wrong
    return () => { // React calls this function when zoneId changes or the component disappears. return = the result of the function
      cancelled = true; // the answer of the old request is ignored
    }; // end of cleanup: } ends the function, the semicolon ends the command
  }, [zoneId]); // only for another zone

  if (!data) return null; // null draws nothing
  const hour = data.hours[data.currentHour]; // the list has 24 elements, so the hour is at the same time the position
  return ( // everything inside the brackets appears on the screen
    <p className="typical-now">{/* one line. <p> = a paragraph. className = the name(s) under which the CSS files describe the look: .typical-now is in components.css */}
      <span>{t('typical.now', { hour: formatHour(data.currentHour), day: formatWeekday(data.day) })}</span>{' '}{/* "Usually at 08:00 on Mondays:" and a space. t('name') takes the text from en.js or bs.js. <span> = a small piece inside a line */}
      {hour?.usual ? ( // usual is null if there are too few reports for this hour. a ? b : c = if a is true take b, otherwise c. ?. = stop without an error if the part before it is missing
        <>{/* badge + count. <> </> = a wrapper that leaves nothing on the page */}
          <StatusBadge status={hour.usual} />{' '}{/* e.g. "Crowded". <StatusBadge> is our own component from StatusBadge.jsx; the names after it are the values it gets. { } inside the tags = here JavaScript begins, and its result is shown */}
          <span className="muted">({t('typical.basedOn', { n: hour.total, weeks: data.weeks })})</span>{/* "(12 reports in the last 8 weeks)" */}
        </> // end of badge + count
      ) : ( // too few reports
        <span className="muted">{t('typical.noData')}</span> // "Not enough past reports ..."
      )}{/* end of the choice: ) ends the group, } ends the JavaScript part */}
    </p> // end of the line: </...> closes the tag with the same name
  ); // end of return: ) ends what return gives back, the semicolon ends the command
} // end of TypicalNow: } ends the function TypicalNow
