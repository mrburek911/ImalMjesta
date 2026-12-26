/**
 * TypicalNow.jsx - 2.1 one line in the zone details: what the zone is
 * usually like at this hour on this weekday (from the last 8 weeks of
 * reports). Renders nothing while loading or if the request fails, because
 * it is extra information, not essential.
 */
import { useEffect, useState } from 'react'; // React hooks
import { zones as zonesApi } from '../services/api.js'; // the zones API
import { useI18n } from '../i18n/I18nContext.jsx'; // translations
import useFormat from '../hooks/useFormat.js'; // weekday and hour formatting
import { StatusBadge } from './StatusBadge.jsx'; // the status pill

/**
 * @param {{zoneId: number}} props which zone
 */
export default function TypicalNow({ zoneId }) { // used by ZoneDetails
  const { t } = useI18n(); // translate function
  const { formatWeekday, formatHour } = useFormat(); // formatting
  const [data, setData] = useState(null); // the API answer for today

  useEffect(() => { // load when the zone changes
    let cancelled = false; // set when the zone changes before the answer arrives
    setData(null); // forget the previous zone's data
    zonesApi // the API
      .typical(zoneId) // today's typical day (no "day" = today in Sarajevo)
      .then((result) => { // the answer
        if (!cancelled) setData(result); // only if still relevant
      }) // end of then
      .catch(() => {}); // failure: show nothing
    return () => { // cleanup when the zone changes / unmount
      cancelled = true; // ignore a late answer
    }; // end of cleanup
  }, [zoneId]); // when the zone changes

  if (!data) return null; // still loading (or failed)
  const hour = data.hours[data.currentHour]; // this hour's numbers
  return ( // what this component draws
    <p className="typical-now">{/* one line */}
      <span>{t('typical.now', { hour: formatHour(data.currentHour), day: formatWeekday(data.day) })}</span>{' '}{/* "Usually at 08:00 on Mondays:" and a space */}
      {hour?.usual ? ( // enough data
        <>{/* badge + count */}
          <StatusBadge status={hour.usual} />{' '}{/* e.g. "Crowded" */}
          <span className="muted">({t('typical.basedOn', { n: hour.total, weeks: data.weeks })})</span>{/* "(12 reports in the last 8 weeks)" */}
        </> // end of badge + count
      ) : ( // too few reports
        <span className="muted">{t('typical.noData')}</span> // "Not enough past reports ..."
      )}{/* end of the choice */}
    </p> // end of the line
  ); // end of return
} // end of TypicalNow
