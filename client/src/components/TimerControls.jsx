/**
 * TimerControls.jsx - 2.1 "Parking timer" box inside the zone details:
 * choose a duration (the zone's time limit is pre-selected when it has one)
 * and start; or see the countdown and stop when the timer is for this zone.
 */
import { useEffect, useState } from 'react'; // React hooks
import { useI18n } from '../i18n/I18nContext.jsx'; // translations
import { useParkingTimer, useCountdown } from '../context/ParkingTimerContext.jsx'; // the timer
import useFormat from '../hooks/useFormat.js'; // duration text
import { durationOptions, defaultDuration, formatCountdown } from '../utils/timerMath.js'; // timer maths

/**
 * @param {{zone: {id: number, name: string, timeLimitMinutes: number|null}, idPrefix?: string}} props the zone; a prefix keeps ids unique
 */
export default function TimerControls({ zone, idPrefix = 'timer' }) { // used by ZoneDetails
  const { t } = useI18n(); // translate function
  const { formatDuration } = useFormat(); // "1 h 30 min"
  const { timer, start, stop } = useParkingTimer(); // the timer and its actions
  const [minutes, setMinutes] = useState(() => defaultDuration(zone.timeLimitMinutes)); // the chosen duration
  const left = useCountdown(timer); // milliseconds left (null without a timer)

  useEffect(() => { // another zone was opened in the same panel ...
    setMinutes(defaultDuration(zone.timeLimitMinutes)); // ... pre-select its time limit again
  }, [zone.id, zone.timeLimitMinutes]); // when the zone changes

  const selectId = `${idPrefix}-duration-${zone.id}`; // unique id for the label
  const hereRunning = timer && timer.zoneId === zone.id; // the timer belongs to this zone
  const elsewhere = timer && timer.zoneId !== zone.id; // a timer runs for another zone

  return ( // what this component draws
    <section className="timer-controls" aria-labelledby={`${selectId}-title`}>{/* a named group */}
      <h3 id={`${selectId}-title`} className="timer-controls__title">{t('timer.title')}</h3>{/* "Parking timer" */}
      {hereRunning ? ( // the timer is for this zone: show it
        <div className="timer-controls__running">{/* countdown + stop */}
          <p>{/* the time left */}
            <strong>{left > 0 ? t('timer.left', { time: formatCountdown(left) }) : t('timer.ended', { zone: zone.name })}</strong>{/* "42:10 left" or "Time is up" */}
          </p>{/* end of the time */}
          <button type="button" className="btn btn--secondary" onClick={stop}>{/* stops it */}
            {t('timer.stop')}{/* "Stop timer" */}
          </button>{/* end of the button */}
        </div> // end of the running view
      ) : ( // no timer for this zone: offer to start one
        <div className="timer-controls__form">{/* select + button */}
          <label htmlFor={selectId}>{t('timer.duration')}</label>{/* "How long will you park?" */}
          <div className="timer-controls__row">{/* select and button side by side */}
            <select id={selectId} value={minutes} onChange={(e) => setMinutes(Number(e.target.value))}>{/* the duration */}
              {durationOptions(zone.timeLimitMinutes).map((value) => ( // every choice
                <option key={value} value={value}>{/* minutes */}
                  {formatDuration(value)}{/* e.g. "1 h 30 min" */}
                </option> // end of the option
              ))}{/* end of the options */}
            </select>{/* end of the select */}
            <button type="button" className="btn btn--primary" onClick={() => start(zone, minutes)}>{/* starts the timer */}
              {t('timer.start')}{/* "Start timer" */}
            </button>{/* end of the button */}
          </div>{/* end of the row */}
          {elsewhere && <p className="hint">{t('timer.replaces', { zone: timer.zoneName })}</p>}{/* warns that the other timer will be replaced */}
        </div> // end of the form view
      )}{/* end of the choice */}
      <p className="hint">{t('timer.note')}</p>{/* "Works while this page is open ..." */}
    </section> // end of the box
  ); // end of return
} // end of TimerControls
