/**
 * WatchButton.jsx - 2.2 "Notify me when free" toggle button in the zone
 * details. aria-pressed tells screen readers whether it is on.
 * See context/WatchContext.jsx for how the check works.
 *
 * Uses: client/src/context/ToastContext.jsx, client/src/context/WatchContext.jsx,
 *    client/src/i18n/I18nContext.jsx
 * Used by: client/src/components/ZoneDetails.jsx
 */
import { useI18n } from '../i18n/I18nContext.jsx'; // the texts in Bosnian and English. import { a } from file = take the part with the name a out of that file
import { useToast } from '../context/ToastContext.jsx'; // small messages at the bottom of the screen
import { useWatches, MAX_WATCHES, notificationsSupported } from '../context/WatchContext.jsx'; // the watches

/**
 * @param {{zone: object, idPrefix?: string}} props the zone; a prefix for unique ids
 */
export default function WatchButton({ zone, idPrefix = 'zone' }) { // used by ZoneDetails.jsx. export default = the main thing of this file; it is imported without { }. ({ a, b }) = the function gets one object and takes these parts out of it
  const { t } = useI18n(); // t('name') gives a text in the chosen language (client/src/i18n/I18nContext.jsx). const { a, b } = x takes the parts a and b out of the object x. const = a name whose value is set once
  const showToast = useToast(); // showToast(text, type) shows a small message at the bottom of the screen (client/src/context/ToastContext.jsx)
  const { isWatching, watch, unwatch } = useWatches(); // from WatchContext.jsx
  const active = isWatching(zone.id); // true or false
  const hintId = `${idPrefix}-watch-hint`; // aria-describedby below points to this id. `text ${value}` = a text with values put into it

  function handleClick() { // one function for switching on and off
    if (active) { // it is on, so the click means "off". if (condition) = do it only when the condition is true
      unwatch(zone.id); // the zone disappears from the list in WatchContext.jsx
      showToast(t('watch.stopped', { name: zone.name })); // the grey message at the bottom. t('name') takes the text from en.js or bs.js
      return; // leaves the function, so the lines below do not run. return = leave the function here
    } // end of the off case: } ends the "if" part
    const result = watch(zone); // gives back one word that says what has happened
    if (result === 'alreadyFree') showToast(t('watch.alreadyFree', { name: zone.name }), 'success'); // the zone is free already. === = is exactly the same
    else if (result === 'full') showToast(t('watch.limit', { n: MAX_WATCHES }), 'error'); // MAX_WATCHES zones are being watched already
    else showToast(t('watch.started', { name: zone.name }), 'success'); // the usual case: from now on the zone is checked
  } // end of handleClick: } ends the function handleClick

  return ( // everything inside the brackets appears on the screen
    <div className="watch">{/* button + hint. <div> = a plain box that groups other elements. className = the name(s) under which the CSS files describe the look: .watch is in components.css */}
      <button // the toggle. <button> = something to press; type="button" keeps it from sending a form
        type="button" // without type="button" a button inside a form would send the form
        className={`btn btn--secondary btn--small watch__button${active ? ' is-active' : ''}`} // highlighted when on. a ? b : c = if a is true take b, otherwise c. { } inside the tags = here JavaScript begins, and its result is shown
        aria-pressed={active} // on/off for screen readers. aria-pressed = tells screen readers if it is switched on
        aria-describedby={hintId} // the hint explains when it works. aria-describedby = the id of a text that explains more
        onClick={handleClick} // toggle. onClick = the function that runs after a click
      >{/* end of the opening tag: > ends the first tag of <button>; what follows stands inside it */}
        <span aria-hidden="true">{active ? '🔔 ' : '🔕 '}</span>{/* bell symbol (decoration). <span> = a small piece inside a line. aria-hidden = screen readers skip it */}
        {t('watch.button')}{/* "Notify me when free" (the pressed state says whether it is on) */}
      </button>{/* end of the button: </...> closes the tag with the same name */}
      <p id={hintId} className="hint">{/* when the notification can appear. <p> = a paragraph. id = a name that exists only once on the page */}
        {t(active ? 'watch.activeHint' : 'watch.hint')}{/* "Works while ImalMjesta is open in a tab ..." */}
        {active && notificationsSupported() && Notification.permission === 'denied' && ` ${t('watch.blocked')}`}{/* three conditions: it is on, the browser knows notifications, and the user has forbidden them. condition && something = draw it only if the condition is true. && = and */}
      </p>{/* end of the hint */}
    </div> // end of the block
  ); // end of return: ) ends what return gives back, the semicolon ends the command
} // end of WatchButton: } ends the function WatchButton
