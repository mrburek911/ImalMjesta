/**
 * ParkingBanner.jsx - "Parked: ...", shown under the header on every page:
 * the zone, the countdown (if a timer runs), a link to the zone and, since
 * 2.7, "I'm leaving now". (Before 2.7: TimerBanner.jsx, only with a timer.)
 * The countdown is NOT a live region (screen readers would read it every
 * second); the reminders are announced through toast messages instead.
 */
import { Link } from 'react-router-dom'; // links inside the app
import { useI18n } from '../i18n/I18nContext.jsx'; // translations
import { useParking, useCountdown } from '../context/ParkingContext.jsx'; // where the driver is parked
import useZoneActions from '../hooks/useZoneActions.js'; // the "leaving" action
import { formatCountdown, timerPhase } from '../utils/timerMath.js'; // timer maths

export default function ParkingBanner() { // shown by Layout on every page
  const { t } = useI18n(); // translate function
  const { parking } = useParking(); // the parking spot, or null
  const { leave, busy } = useZoneActions(); // "I'm leaving now"
  const left = useCountdown(parking); // milliseconds left, updated every second (null without a timer)
  if (!parking) return null; // not parked: draw nothing

  const phase = timerPhase(parking); // none / running / warning / ended: the CSS variant
  const ended = phase === 'ended'; // the time is up

  return ( // what this component draws
    <section className={`timer-banner timer-banner--${phase}`} aria-label={t('parking.region')}>{/* "Your parking" region */}
      <p className="timer-banner__text">{/* zone + time */}
        <span aria-hidden="true">{left === null ? '🅿' : '⏱'} </span>{/* P sign or stopwatch (decoration) */}
        {ended ? ( // the time is up
          <strong>{t('timer.ended', { zone: parking.zoneName })}</strong> // "Time is up at ..."
        ) : ( // still parked
          <>{/* one or two parts */}
            {t('timer.running', { zone: parking.zoneName })}{/* "Parked: ..." */}
            {left !== null && ' · '}{/* a separator before the time */}
            {left !== null && <strong className="timer-banner__time">{t('timer.left', { time: formatCountdown(left) })}</strong>}{/* "42:10 left" */}
          </> // end of the parts
        )}{/* end of the choice */}
      </p>{/* end of the text */}
      <div className="timer-banner__actions">{/* the link and the button */}
        <Link to={`/zones/${parking.zoneId}`}>{t('timer.showZone')}</Link>{/* "Show zone" */}
        <button type="button" className="btn btn--primary btn--small" disabled={busy} onClick={() => leave({ id: parking.zoneId, name: parking.zoneName })}>{/* leave */}
          <span aria-hidden="true">🚗 </span>{/* car (decoration) */}
          {t('leaving.button')}{/* "I'm leaving now" */}
        </button>{/* end of the button */}
      </div>{/* end of the actions */}
    </section> // end of the banner
  ); // end of return
} // end of ParkingBanner
