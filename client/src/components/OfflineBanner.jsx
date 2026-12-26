/**
 * OfflineBanner.jsx - 2.4 message under the header while the server cannot
 * be reached. The outer element is always in the page (empty while online),
 * so screen readers announce the message when it appears. OfflineNote is the
 * short text next to report buttons.
 *
 * Uses: client/src/context/ConnectionContext.jsx, client/src/i18n/I18nContext.jsx
 * Used by: client/src/components/Layout.jsx, client/src/components/ParkingDialog.jsx,
 *    client/src/components/QuickReport.jsx, client/src/components/ZoneDetails.jsx,
 *    client/src/pages/ReportPage.jsx
 */
import { useI18n } from '../i18n/I18nContext.jsx'; // the texts in Bosnian and English. import { a } from file = take the part with the name a out of that file
import { useOnline } from '../context/ConnectionContext.jsx'; // is there a connection?

export default function OfflineBanner() { // shown by Layout on every page. export default = the main thing of this file; it is imported without { }. Used by Layout.jsx
  const { t } = useI18n(); // t('name') gives a text in the chosen language (client/src/i18n/I18nContext.jsx). const { a, b } = x takes the parts a and b out of the object x. const = a name whose value is set once
  const online = useOnline(); // from ConnectionContext.jsx
  return ( // everything inside the brackets appears on the screen. return = the result of the function
    <div role="status">{/* announced politely. <div> = a plain box that groups other elements. role = tells screen readers what this is */}
      {!online && ( // ! = not: draws the strip only while there is no connection. condition && something = draw it only if the condition is true. { } inside the tags = here JavaScript begins, and its result is shown
        <p className="offline-banner">{/* dark strip. <p> = a paragraph. className = the name(s) under which the CSS files describe the look: .offline-banner is in base.css */}
          <span aria-hidden="true">⚠ </span>{/* warning sign (decoration). <span> = a small piece inside a line. aria-hidden = screen readers skip it */}
          {t('offline.banner')}{/* "You are offline. The statuses may be out of date.". t('name') takes the text from en.js or bs.js */}
        </p> // end of the strip: </...> closes the tag with the same name
      )}{/* end of the check: ) ends the group, } ends the JavaScript part */}
    </div> // end of the live region
  ); // end of return: ) ends what return gives back, the semicolon ends the command
} // end of OfflineBanner: } ends the function OfflineBanner

/**
 * "Reporting needs an internet connection." - nothing while online.
 * Used by: client/src/components/ParkingDialog.jsx, client/src/components/QuickReport.jsx,
 *    client/src/components/ZoneDetails.jsx, client/src/pages/ReportPage.jsx
 */
export function OfflineNote() { // used by ZoneDetails.jsx, QuickReport.jsx, ParkingDialog.jsx and ReportPage.jsx. export = other files may import it
  const { t } = useI18n(); // t('name') gives a text in the chosen language (client/src/i18n/I18nContext.jsx)
  const online = useOnline(); // true or false (client/src/context/ConnectionContext.jsx)
  if (online) return null; // null draws nothing. if (condition) = do it only when the condition is true
  return ( // the note
    <p className="notice offline-note">{/* soft info box */}
      <span aria-hidden="true">⚠ </span>{/* warning sign (decoration) */}
      {t('offline.reporting')}{/* "Reporting needs an internet connection." in the chosen language */}
    </p> // end of the note
  ); // end of return: ) ends what return gives back, the semicolon ends the command
} // end of OfflineNote: } ends the function OfflineNote
