/**
 * useZoneActions.js - actions shared by the map panel and the zone page:
 * send a status report or a "leaving now" notice, show feedback, and return
 * the updated zone (or null on failure) so the page can update its state.
 *
 * `busy` is true while a request runs, so buttons can be disabled and a
 * double click cannot send the same report twice.
 */
import { useCallback, useState } from 'react'; // React hooks
import { statusReports, leaving } from '../services/api.js'; // the API calls
import { useI18n } from '../i18n/I18nContext.jsx'; // translations
import { useToast } from '../context/ToastContext.jsx'; // on-page messages
import useFormat from './useFormat.js'; // error messages

/**
 * @returns {{report: Function, leave: Function, busy: boolean}} the actions
 */
export default function useZoneActions() { // used by ZoneDetails' parents
  const { t } = useI18n(); // translate function
  const showToast = useToast(); // show messages
  const { errorMessage } = useFormat(); // translate API errors
  const [busy, setBusy] = useState(false); // is a request running?

  const report = useCallback( // send "free / crowded / full / closed"
    async (zone, status) => { // the zone and the chosen status
      setBusy(true); // disable the buttons
      try { // the request may fail
        const result = await statusReports.create(zone.id, status); // send it
        showToast(t('panel.reportSent'), 'success'); // "Thank you"
        return result.zone; // the zone with its new status
      } catch (err) { // e.g. cooldown, not logged in
        showToast(errorMessage(err), 'error'); // explain why
        return null; // nothing changed
      } finally { // in both cases
        setBusy(false); // enable the buttons again
      } // end of try/catch/finally
    }, // end of the function
    [t, showToast, errorMessage], // rebuild when these change
  ); // end of report

  const leave = useCallback( // send "I'm leaving now"
    async (zone) => { // the zone
      setBusy(true); // disable the buttons
      try { // the request may fail
        await leaving.create(zone.id); // send it
        showToast(t('leaving.sent'), 'success'); // confirmation
        return { ...zone, leavingCount: (zone.leavingCount ?? 0) + 1 }; // show the new count at once
      } catch (err) { // e.g. cooldown
        showToast(errorMessage(err), 'error'); // explain why
        return null; // nothing changed
      } finally { // in both cases
        setBusy(false); // enable the buttons again
      } // end of try/catch/finally
    }, // end of the function
    [t, showToast, errorMessage], // rebuild when these change
  ); // end of leave

  return { report, leave, busy }; // give them to the component
} // end of useZoneActions
