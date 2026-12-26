/**
 * WatchButton.jsx - 2.2 "Notify me when free" toggle button in the zone
 * details. aria-pressed tells screen readers whether it is on.
 * See context/WatchContext.jsx for how the check works.
 */
import { useI18n } from '../i18n/I18nContext.jsx'; // translations
import { useToast } from '../context/ToastContext.jsx'; // on-page messages
import { useWatches, MAX_WATCHES, notificationsSupported } from '../context/WatchContext.jsx'; // the watches

/**
 * @param {{zone: object, idPrefix?: string}} props the zone; a prefix for unique ids
 */
export default function WatchButton({ zone, idPrefix = 'zone' }) { // used by ZoneDetails
  const { t } = useI18n(); // translate function
  const showToast = useToast(); // show messages
  const { isWatching, watch, unwatch } = useWatches(); // the watches
  const active = isWatching(zone.id); // is this zone watched?
  const hintId = `${idPrefix}-watch-hint`; // id of the explanation

  function handleClick() { // runs on click
    if (active) { // switch off
      unwatch(zone.id); // stop watching
      showToast(t('watch.stopped', { name: zone.name })); // confirmation
      return; // done
    } // end of the off case
    const result = watch(zone); // try to switch on
    if (result === 'alreadyFree') showToast(t('watch.alreadyFree', { name: zone.name }), 'success'); // nothing to wait for
    else if (result === 'full') showToast(t('watch.limit', { n: MAX_WATCHES }), 'error'); // too many watches
    else showToast(t('watch.started', { name: zone.name }), 'success'); // confirmation
  } // end of handleClick

  return ( // what this component draws
    <div className="watch">{/* button + hint */}
      <button // the toggle
        type="button" // not a form submit
        className={`btn btn--secondary btn--small watch__button${active ? ' is-active' : ''}`} // highlighted when on
        aria-pressed={active} // on/off for screen readers
        aria-describedby={hintId} // the hint explains when it works
        onClick={handleClick} // toggle
      >{/* end of the opening tag */}
        <span aria-hidden="true">{active ? '🔔 ' : '🔕 '}</span>{/* bell symbol (decoration) */}
        {t('watch.button')}{/* "Notify me when free" (the pressed state says whether it is on) */}
      </button>{/* end of the button */}
      <p id={hintId} className="hint">{/* when the notification can appear */}
        {t(active ? 'watch.activeHint' : 'watch.hint')}{/* "Works while ImalMjesta is open in a tab ..." */}
        {active && notificationsSupported() && Notification.permission === 'denied' && ` ${t('watch.blocked')}`}{/* system notifications are blocked: only the toast */}
      </p>{/* end of the hint */}
    </div> // end of the block
  ); // end of return
} // end of WatchButton
