/**
 * ParkingBanner.jsx - "Parked: ...", shown under the header on every page:
 * the zone, the countdown (if a timer runs), a link to the zone and, since
 * 2.7, "I'm leaving now". (Before 2.7: TimerBanner.jsx, only with a timer.)
 * The countdown is NOT a live region (screen readers would read it every
 * second); the reminders are announced through toast messages instead.
 *
 * Uses: client/src/context/ParkingContext.jsx, client/src/hooks/useZoneActions.js,
 *    client/src/i18n/I18nContext.jsx, client/src/utils/timerMath.js
 * Used by: client/src/components/Layout.jsx
 */
import { Link } from 'react-router-dom'; // links that do not load the page again. Link = a link that does not reload the page. import { a } from file = take the part with the name a out of that file
import { useI18n } from '../i18n/I18nContext.jsx'; // the texts in Bosnian and English
import { useParking, useCountdown } from '../context/ParkingContext.jsx'; // where the driver is parked
import useZoneActions from '../hooks/useZoneActions.js'; // the "leaving" action. without { } = the main thing ("export default") of that file
import { formatCountdown, timerPhase } from '../utils/timerMath.js'; // timer maths

export default function ParkingBanner() { // Layout.jsx draws it under the header on every page. export default = the main thing of this file; it is imported without { }
  const { t } = useI18n(); // t('name') gives a text in the chosen language (client/src/i18n/I18nContext.jsx). const { a, b } = x takes the parts a and b out of the object x. const = a name whose value is set once
  const { parking } = useParking(); // from ParkingContext.jsx
  const { leave, busy } = useZoneActions(); // leave() sends the notice "leaving now" and forgets the spot (client/src/hooks/useZoneActions.js)
  const left = useCountdown(parking); // this value changes every second and draws the banner again
  if (!parking) return null; // null draws nothing. ! = not. return = the result of the function

  const phase = timerPhase(parking); // one of four words from client/src/utils/timerMath.js; it becomes the end of the class name
  const ended = phase === 'ended'; // true or false. === = is exactly the same

  return ( // everything inside the brackets appears on the screen
    <section className={`timer-banner timer-banner--${phase}`} aria-label={t('parking.region')}>{/* "Your parking" region. t('name') takes the text from en.js or bs.js. <section> = a part of the page with its own heading */}
      <p className="timer-banner__text">{/* zone + time. <p> = a paragraph. className = the name(s) under which the CSS files describe the look: .timer-banner__text is in components.css */}
        <span aria-hidden="true">{left === null ? '🅿' : '⏱'} </span>{/* P sign or stopwatch (decoration). a ? b : c = if a is true take b, otherwise c. <span> = a small piece inside a line */}
        {ended ? ( // the time is up. { } inside the tags = here JavaScript begins, and its result is shown
          <strong>{t('timer.ended', { zone: parking.zoneName })}</strong> // "Time is up at ...". <strong> = important text, shown bold
        ) : ( // still parked
          <>{/* one or two parts. <> </> = a wrapper that leaves nothing on the page */}
            {t('timer.running', { zone: parking.zoneName })}{/* "Parked: ..." */}
            {left !== null && ' · '}{/* a separator before the time. condition && something = draw it only if the condition is true. !== = is not the same */}
            {left !== null && <strong className="timer-banner__time">{t('timer.left', { time: formatCountdown(left) })}</strong>}{/* "42:10 left" */}
          </> // end of the parts
        )}{/* end of the choice: ) ends the group, } ends the JavaScript part */}
      </p>{/* end of the text: </...> closes the tag with the same name */}
      <div className="timer-banner__actions">{/* the link and the button. <div> = a plain box that groups other elements */}
        <Link to={`/zones/${parking.zoneId}`}>{t('timer.showZone')}</Link>{/* "Show zone". Link (react-router-dom) = a link that changes the page without loading it again; "to" is the address. `text ${value}` = a text with values put into it */}
        <button type="button" className="btn btn--primary btn--small" disabled={busy} onClick={() => leave({ id: parking.zoneId, name: parking.zoneName })}>{/* only the number and the name of the zone are saved, so an object with these two is enough for leave(). <button> = something to press; type="button" keeps it from sending a form. disabled = grey and not usable while the condition is true */}
          <span aria-hidden="true">🚗 </span>{/* car (decoration). aria-hidden = screen readers skip it */}
          {t('leaving.button')}{/* "I'm leaving now" */}
        </button>{/* end of the button */}
      </div>{/* end of the actions */}
    </section> // end of the banner
  ); // end of return: ) ends what return gives back, the semicolon ends the command
} // end of ParkingBanner: } ends the function ParkingBanner
