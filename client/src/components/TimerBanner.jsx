/**
 * TimerBanner.jsx - 2.1 running parking timer, shown under the header on
 * every page: zone, countdown, a link to the zone and a stop button.
 * The countdown is NOT a live region (screen readers would read it every
 * second); the reminders are announced through toast messages instead.
 */
import { Link } from 'react-router-dom'; // links inside the app
import { useI18n } from '../i18n/I18nContext.jsx'; // translations
import { useParkingTimer, useCountdown } from '../context/ParkingTimerContext.jsx'; // the timer
import { formatCountdown, REMINDER_BEFORE_MINUTES } from '../utils/timerMath.js'; // timer maths

export default function TimerBanner() { // shown by Layout on every page
  const { t } = useI18n(); // translate function
  const { timer, stop } = useParkingTimer(); // the timer and the stop action
  const left = useCountdown(timer); // milliseconds left, updated every second
  if (!timer) return null; // no timer: draw nothing

  const ended = left <= 0; // the time is up
  const warning = !ended && left <= REMINDER_BEFORE_MINUTES * 60_000; // 10 minutes or less
  const modifier = ended ? 'ended' : warning ? 'warning' : 'running'; // the CSS variant

  return ( // what this component draws
    <section className={`timer-banner timer-banner--${modifier}`} aria-label={t('timer.title')}>{/* "Parking timer" region */}
      <p className="timer-banner__text">{/* zone + time */}
        <span aria-hidden="true">⏱ </span>{/* stopwatch symbol (decoration) */}
        {ended ? ( // the time is up
          <strong>{t('timer.ended', { zone: timer.zoneName })}</strong> // "Time is up at ..."
        ) : ( // still running
          <>{/* two parts */}
            {t('timer.running', { zone: timer.zoneName })}{' · '}{/* "Parked at ..." and a separator */}
            <strong className="timer-banner__time">{t('timer.left', { time: formatCountdown(left) })}</strong>{/* "42:10 left" */}
          </> // end of the two parts
        )}{/* end of the choice */}
      </p>{/* end of the text */}
      <div className="timer-banner__actions">{/* the link and the button */}
        <Link to={`/zones/${timer.zoneId}`}>{t('timer.showZone')}</Link>{/* "Show zone" */}
        <button type="button" className="btn btn--secondary btn--small" onClick={stop}>{/* stops the timer */}
          {t('timer.stop')}{/* "Stop timer" */}
        </button>{/* end of the button */}
      </div>{/* end of the actions */}
    </section> // end of the banner
  ); // end of return
} // end of TimerBanner
