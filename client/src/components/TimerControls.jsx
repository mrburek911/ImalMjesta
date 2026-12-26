/**
 * TimerControls.jsx - 2.1 "Parking timer" box in the zone details and (2.7)
 * in the parking dialog. 2.7: only shown while parked in this zone:
 * choose a duration (the zone's time limit is pre-selected when it has one)
 * and start; or see the countdown and stop when the timer is for this zone.
 *
 * Uses: client/src/context/ParkingContext.jsx, client/src/hooks/useFormat.js,
 *    client/src/i18n/I18nContext.jsx, client/src/utils/timerMath.js
 * Used by: client/src/components/ParkingDialog.jsx, client/src/components/ZoneDetails.jsx
 */
import { useEffect, useState } from 'react'; // tools of React for components. useEffect = does something after drawing, useState = keeps a value between two drawings. import { a } from file = take the part with the name a out of that file
import { useI18n } from '../i18n/I18nContext.jsx'; // the texts in Bosnian and English
import { useParking, useCountdown } from '../context/ParkingContext.jsx'; // the parking spot and its timer
import useFormat from '../hooks/useFormat.js'; // duration text. without { } = the main thing ("export default") of that file
import { durationOptions, defaultDuration, formatCountdown } from '../utils/timerMath.js'; // timer maths

/**
 * @param {{zone: {id: number, name: string, timeLimitMinutes: number|null}, idPrefix?: string}} props the zone; a prefix keeps ids unique
 */
export default function TimerControls({ zone, idPrefix = 'timer' }) { // used by ZoneDetails and ParkingDialog. export default = the main thing of this file; it is imported without { }. ({ a, b }) = the function gets one object and takes these parts out of it
  const { t } = useI18n(); // t('name') gives a text in the chosen language (client/src/i18n/I18nContext.jsx). const { a, b } = x takes the parts a and b out of the object x. const = a name whose value is set once
  const { formatDuration } = useFormat(); // "1 h 30 min"
  const { parking, startTimer, stopTimer } = useParking(); // from ParkingContext.jsx
  const [minutes, setMinutes] = useState(() => defaultDuration(zone.timeLimitMinutes)); // () => ... = calculated only once, at the start: the limit of the zone or 60 minutes. useState keeps a value between two drawings: [the value, the function that changes it]; changing it draws the component again
  const left = useCountdown(parking); // counts down every second

  useEffect(() => { // the panel stays open when another marker is chosen, so the old choice would stay too. useEffect runs this function after drawing; the list at its end says when to run it again. (x) => y = a short function: it gets x and gives back y
    setMinutes(defaultDuration(zone.timeLimitMinutes)); // the limit of the new zone, or 60 minutes
  }, [zone.id, zone.timeLimitMinutes]); // not when the timer ticks

  const selectId = `${idPrefix}-duration-${zone.id}`; // every id may exist only once on the page. `text ${value}` = a text with values put into it
  if (parking?.zoneId !== zone.id) return null; // a timer makes sense only where one is parked. ?. = stop without an error if the part before it is missing. !== = is not the same

  return ( // everything inside the brackets appears on the screen. return = the result of the function
    <section className="timer-controls" aria-labelledby={`${selectId}-title`}>{/* a named group. <section> = a part of the page with its own heading. className = the name(s) under which the CSS files describe the look: .timer-controls is in components.css */}
      <h3 id={`${selectId}-title`} className="timer-controls__title">{t('timer.title')}</h3>{/* "Parking timer". t('name') takes the text from en.js or bs.js. <h3> = a heading one level below <h2> */}
      {left !== null ? ( // a number = a timer is running, null = no timer. a ? b : c = if a is true take b, otherwise c. { } inside the tags = here JavaScript begins, and its result is shown
        <div className="timer-controls__running">{/* countdown + stop. <div> = a plain box that groups other elements */}
          <p>{/* the time left. <p> = a paragraph */}
            <strong>{left > 0 ? t('timer.left', { time: formatCountdown(left) }) : t('timer.ended', { zone: zone.name })}</strong>{/* formatCountdown (client/src/utils/timerMath.js) makes "42:10" of the milliseconds. <strong> = important text, shown bold */}
          </p>{/* end of the time: </...> closes the tag with the same name */}
          <button type="button" className="btn btn--secondary" onClick={stopTimer}>{/* stops it. <button> = something to press; type="button" keeps it from sending a form. onClick = the function that runs after a click */}
            {t('timer.stop')}{/* "Stop timer" */}
          </button>{/* end of the button */}
        </div> // end of the running view
      ) : ( // no timer: offer to start one
        <div className="timer-controls__form">{/* select + button */}
          <label htmlFor={selectId}>{t('timer.duration')}</label>{/* "How long will you park?". <label> = the text of a field; htmlFor names the id of that field */}
          <div className="timer-controls__row">{/* select and button side by side */}
            <select id={selectId} value={minutes} onChange={(e) => setMinutes(Number(e.target.value))}>{/* e.target.value is text, Number() makes a number of it. <select> = a list from which one entry is chosen. id = a name that exists only once on the page */}
              {durationOptions(zone.timeLimitMinutes).map((value) => ( // the list from client/src/utils/timerMath.js, with the limit of this zone in it. .map() makes a new list by doing something with every element
                <option key={value} value={value}>{/* minutes. <option> = one entry; value is what the program gets. key = a different value for each element of a list, so React can tell them apart */}
                  {formatDuration(value)}{/* e.g. "1 h 30 min" */}
                </option> // end of the option
              ))}{/* end of the options: ) ends the result of the short function, ) ends map(, } ends the JavaScript part */}
            </select>{/* end of the select */}
            <button type="button" className="btn btn--secondary" onClick={() => startTimer(minutes)}>{/* starts the timer in ParkingContext.jsx; it may ask for permission to send notifications */}
              {t('timer.start')}{/* "Start timer" */}
            </button>{/* end of the button */}
          </div>{/* end of the row */}
        </div> // end of the form view
      )}{/* end of the choice: ) ends the group, } ends the JavaScript part */}
      <p className="hint">{t('timer.note')}</p>{/* "Works while this page is open ..." */}
    </section> // end of the box
  ); // end of return: ) ends what return gives back, the semicolon ends the command
} // end of TimerControls: } ends the function TimerControls
