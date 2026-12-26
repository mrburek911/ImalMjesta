/**
 * useZoneActions.js - actions shared by the map panel and the zone page:
 * send a status report or a "leaving now" notice, show feedback, and return
 * the updated zone (or null on failure) so the page can update its state.
 *
 * `busy` is true while a request runs, so buttons can be disabled and a
 * double click cannot send the same report twice.
 *
 * Uses: client/src/context/AuthContext.jsx, client/src/context/ConnectionContext.jsx,
 *    client/src/context/ParkingContext.jsx, client/src/context/ToastContext.jsx,
 *    client/src/hooks/useFormat.js, client/src/i18n/I18nContext.jsx, client/src/services/api.js
 * Used by: client/src/components/ParkingBanner.jsx, client/src/components/QuickReport.jsx,
 *    client/src/pages/MapPage.jsx, client/src/pages/ZonePage.jsx
 */
import { useCallback, useState } from 'react'; // React hooks. useCallback = remembers a function, useState = keeps a value between two drawings. import { a } from file = take the part with the name a out of that file
import { statusReports, leaving } from '../services/api.js'; // the API calls
import { useI18n } from '../i18n/I18nContext.jsx'; // translations
import { useAuth } from '../context/AuthContext.jsx'; // 2.7: the logged-in user
import { useOnline } from '../context/ConnectionContext.jsx'; // 2.7: is there a connection?
import { useParking } from '../context/ParkingContext.jsx'; // 2.7: where the driver is parked
import { useToast } from '../context/ToastContext.jsx'; // on-page messages
import useFormat from './useFormat.js'; // error messages. without { } = the main thing ("export default") of that file

/**
 * @returns {{report: Function, leave: Function, busy: boolean}} the actions
 */
export default function useZoneActions() { // used by MapPage.jsx, ZonePage.jsx, QuickReport.jsx and ParkingBanner.jsx, so all four behave in exactly the same way. export default = the main thing of this file; it is imported without { }
  const { t } = useI18n(); // for the messages. const { a, b } = x takes the parts a and b out of the object x. const = a name whose value is set once
  const showToast = useToast(); // shows a small message at the bottom (ToastContext.jsx)
  const { errorMessage } = useFormat(); // turns an error of the server into a sentence
  const { user } = useAuth(); // 2.7: null for guests; they may end their own parking, but cannot tell other drivers
  const online = useOnline(); // 2.7: true or false
  const { endParking, askAfterLeaving } = useParking(); // 2.7: both come from ParkingContext.jsx
  const [busy, setBusy] = useState(false); // true while a request is on its way; the buttons are switched off then. useState keeps a value between two drawings: [the value, the function that changes it]; changing it draws the component again

  const report = useCallback( // useCallback keeps the same function between two drawings, so children are not drawn again without a reason
    async (zone, status) => { // zone = the zone object, status = free / crowded / full / closed. (x) => y = a short function: it gets x and gives back y
      setBusy(true); // from now on a second click does nothing
      try { // the server may say no. try = if something goes wrong in here, catch takes over
        const result = await statusReports.create(zone.id, status); // POST /api/status-reports. await = wait for the answer before going on
        showToast(t('panel.reportSent'), 'success'); // "Thank you! Your report is active for 30 minutes.". t('name') takes the text from en.js or bs.js
        return result.zone; // the page puts this zone into its list, so the new colour appears at once. return = the result of the function
      } catch (err) { // err is the ApiError from services/api.js
        showToast(errorMessage(err), 'error'); // for example "You can report this zone again in 5 minutes."
        return null; // null tells the page that nothing has changed
      } finally { // "finally" runs after success and after an error
        setBusy(false); // the buttons work again
      } // end of try/catch/finally: } ends the "finally" part
    }, // end of the function: } ends the function, the comma says that something follows
    [t, showToast, errorMessage], // the function is built again only when one of these changes
  ); // end of report: ) ends useCallback(, the semicolon ends the command

  const leave = useCallback( // 2.7: three steps: end the own parking, tell the others, ask how full it is
    async (zone) => { // zone needs at least id and name
      endParking(zone.id); // 2.7: first of all and always, even without account or connection
      if (!user || !online) { // ! = not, || = or. if (condition) = do it only when the condition is true
        showToast(t(user ? 'parking.endedOffline' : 'parking.ended'), 'info'); // 2.7: two texts: "ended" for guests, "ended, but others could not be told" without a connection. a ? b : c = if a is true take b, otherwise c
        return null; // null = nothing changed on the server
      } // end of the local case: } ends the "if" part
      setBusy(true); // switch the buttons off
      try { // the server may say no
        await leaving.create(zone.id); // POST /api/leaving; the notice lives 5 minutes
        askAfterLeaving(zone); // 2.7: opens ParkingDialog.jsx with "How full is it now?"
        return { ...zone, leavingCount: (zone.leavingCount ?? 0) + 1 }; // a copy of the zone with one more person leaving, so the number is right before the server is asked again. ... = copy all parts into here. ?? = take the value on the right if the left one is missing (null or undefined)
      } catch (err) { // for example too many requests
        showToast(errorMessage(err), 'error'); // show the reason as a message
        return null; // nothing changed
      } finally { // after success and after an error
        setBusy(false); // the buttons work again
      } // end of try/catch/finally: } ends the "finally" part
    }, // end of the function: } ends the function, the comma says that something follows
    [t, showToast, errorMessage, user, online, endParking, askAfterLeaving], // the function is built again only when one of these changes
  ); // end of leave: ) ends useCallback(, the semicolon ends the command

  return { report, leave, busy }; // the component writes: const { report, leave, busy } = useZoneActions();
} // end of useZoneActions: } ends the function useZoneActions
