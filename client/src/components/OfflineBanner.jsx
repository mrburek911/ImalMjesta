/**
 * OfflineBanner.jsx - 2.4 message under the header while the server cannot
 * be reached. The outer element is always in the page (empty while online),
 * so screen readers announce the message when it appears. OfflineNote is the
 * short text next to report buttons.
 */
import { useI18n } from '../i18n/I18nContext.jsx'; // translations
import { useOnline } from '../context/ConnectionContext.jsx'; // is there a connection?

export default function OfflineBanner() { // shown by Layout on every page
  const { t } = useI18n(); // translate function
  const online = useOnline(); // is the server reachable?
  return ( // what this component draws
    <div role="status">{/* announced politely */}
      {!online && ( // only without a connection
        <p className="offline-banner">{/* dark strip */}
          <span aria-hidden="true">⚠ </span>{/* warning sign (decoration) */}
          {t('offline.banner')}{/* "You are offline. The statuses may be out of date." */}
        </p> // end of the strip
      )}{/* end of the check */}
    </div> // end of the live region
  ); // end of return
} // end of OfflineBanner

/**
 * "Reporting needs an internet connection." - nothing while online.
 */
export function OfflineNote() { // used above report buttons
  const { t } = useI18n(); // translate function
  const online = useOnline(); // is the server reachable?
  if (online) return null; // nothing to say
  return ( // the note
    <p className="notice offline-note">{/* soft info box */}
      <span aria-hidden="true">⚠ </span>{/* warning sign (decoration) */}
      {t('offline.reporting')}{/* the text */}
    </p> // end of the note
  ); // end of return
} // end of OfflineNote
