/**
 * AlertBanner.jsx - 2.1 announcements from the municipality (e.g. "Zone 4
 * closed on Saturday because of an event"), shown under the header on every
 * page. Updates instantly through live updates, and every 2 minutes as a
 * fallback. A user can hide an announcement; the hidden ids are remembered
 * in this browser only.
 */
import { useCallback, useEffect, useState } from 'react'; // React hooks
import { Link } from 'react-router-dom'; // links inside the app
import { alerts as alertsApi } from '../services/api.js'; // the alerts API
import { useI18n } from '../i18n/I18nContext.jsx'; // translations
import { useLiveEvent } from '../context/LiveUpdatesContext.jsx'; // instant updates
import usePolling from '../hooks/usePolling.js'; // fallback refresh
import useFormat from '../hooks/useFormat.js'; // date formatting
import { readJson, writeJson } from '../utils/storage.js'; // safe localStorage access

const STORAGE_KEY = 'imalmjesta.dismissedAlerts'; // where hidden ids are saved
const REFRESH_MS = 120_000; // fallback refresh every 2 minutes

/**
 * Read the hidden ids.
 * @returns {number[]} alert ids
 */
function loadDismissed() { // runs at start-up
  const saved = readJson(STORAGE_KEY, []); // the saved array, or empty
  return Array.isArray(saved) ? saved.filter(Number.isInteger) : []; // only whole numbers
} // end of loadDismissed

export default function AlertBanner() { // shown by Layout on every page
  const { t } = useI18n(); // translate function
  const { formatDate } = useFormat(); // date formatting
  const [list, setList] = useState([]); // the current announcements
  const [dismissed, setDismissed] = useState(loadDismissed); // ids the user has hidden

  const load = useCallback(async () => { // fetch the announcements
    try { // the request may fail
      const data = await alertsApi.current(); // { alerts }
      setList(data.alerts); // show them
      setDismissed((ids) => { // forget hidden ids that no longer exist, so storage stays small
        const kept = ids.filter((id) => data.alerts.some((alert) => alert.id === id)); // still present
        return kept.length === ids.length ? ids : kept; // same array if nothing changed (no re-render)
      }); // end of setDismissed
    } catch { // offline etc.: keep what we have
      /* the banner is not essential; try again later */
    } // end of try/catch
  }, []); // never changes

  useEffect(() => { // when the banner appears ...
    load(); // ... load at once
  }, [load]); // only once
  useEffect(() => { // save the hidden ids
    writeJson(STORAGE_KEY, dismissed); // store the array
  }, [dismissed]); // when they change
  useLiveEvent('alerts', load); // reload instantly when the server says so
  usePolling(load, REFRESH_MS); // and every 2 minutes as a fallback

  const visible = list.filter((alert) => !dismissed.includes(alert.id)); // not hidden by the user
  if (visible.length === 0) return null; // nothing to show

  return ( // what this component draws
    <section className="alert-banner" aria-label={t('alerts.region')}>{/* a named region, easy to find with a screen reader */}
      <ul className="alert-banner__list">{/* one item per announcement */}
        {visible.map((alert) => ( // each announcement
          <li key={alert.id} className={`alert-banner__item${alert.isActive ? ' is-active' : ''}`}>{/* active ones are highlighted */}
            <div className="alert-banner__text">{/* everything except the button */}
              <span className="alert-banner__state">{t(alert.isActive ? 'alerts.now' : 'alerts.upcoming')}</span>{/* "Now" / "Upcoming" */}
              <p className="alert-banner__message">{alert.message}</p>{/* the text (React escapes it, so it cannot inject HTML) */}
              <p className="alert-banner__meta">{/* period and zone */}
                {t('alerts.period', { start: formatDate(alert.startsAt, true), end: formatDate(alert.endsAt, true) })}{/* "5 Dec 2026, 14:00 – 6 Dec 2026, 18:00" */}
                {alert.zoneId && ( // linked to a zone
                  <>{/* separator + link */}
                    {' · '}<Link to={`/zones/${alert.zoneId}`}>{t('alerts.zone', { zone: alert.zoneName })}</Link>{/* "Zone: ..." */}
                  </> // end of the zone part
                )}{/* end of the zone check */}
              </p>{/* end of the meta line */}
            </div>{/* end of the text */}
            <button // the hide button
              type="button" // not a form submit
              className="icon-button" // small round button
              aria-label={t('alerts.dismiss')} // "Hide this announcement"
              onClick={() => setDismissed((ids) => [...ids, alert.id])} // remember the id
            >{/* end of the opening tag */}
              <span aria-hidden="true">✕</span>{/* the visible cross */}
            </button>{/* end of the button */}
          </li> // end of one announcement
        ))}{/* end of the list */}
      </ul>{/* end of the list element */}
    </section> // end of the banner
  ); // end of return
} // end of AlertBanner
