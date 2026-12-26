/**
 * ParkButton.jsx - 2.7 the main button of a zone: "I parked here", or "I'm
 * leaving now" while the driver is parked in this zone. Works without an
 * account; the parking spot is saved only in this browser.
 *
 * It is ONE button whose text changes, so the keyboard focus stays on it.
 *
 * Uses: client/src/context/ParkingContext.jsx, client/src/i18n/I18nContext.jsx
 * Used by: client/src/components/QuickReport.jsx, client/src/components/ZoneDetails.jsx
 */
import { useI18n } from '../i18n/I18nContext.jsx'; // the texts in Bosnian and English. import { a } from file = take the part with the name a out of that file
import { useParking } from '../context/ParkingContext.jsx'; // where the driver is parked

/**
 * @param {object} props
 *   zone       the zone
 *   onLeaving  called with (zone) when the driver leaves
 *   busy       a request is running
 */
export default function ParkButton({ zone, onLeaving, busy }) { // used by ZoneDetails.jsx and QuickReport.jsx. export default = the main thing of this file; it is imported without { }. ({ a, b }) = the function gets one object and takes these parts out of it
  const { t } = useI18n(); // t('name') gives a text in the chosen language (client/src/i18n/I18nContext.jsx). const { a, b } = x takes the parts a and b out of the object x. const = a name whose value is set once
  const { parking, park } = useParking(); // park() saves the spot in the browser and opens the question "How full is it?" (ParkingContext.jsx)
  const here = parking?.zoneId === zone.id; // true if the driver stands in exactly this zone; ?. because parking can be null. === = is exactly the same
  const elsewhere = parking && !here; // the driver stands somewhere else, so a new spot will replace the old one. && = and. ! = not

  return ( // everything inside the brackets appears on the screen. return = the result of the function
    <div className="park-button">{/* button + hint. <div> = a plain box that groups other elements. className = the name(s) under which the CSS files describe the look: .park-button is in components.css */}
      <button type="button" className="btn btn--primary" disabled={busy} onClick={() => (here ? onLeaving(zone) : park(zone))}>{/* here ? ... : ... = in this zone the button means leaving, everywhere else it means parking. a ? b : c = if a is true take b, otherwise c. <button> = something to press; type="button" keeps it from sending a form */}
        <span aria-hidden="true">{here ? '🚗' : '🅿'} </span>{/* car or P sign (decoration). <span> = a small piece inside a line. aria-hidden = screen readers skip it */}
        {t(here ? 'leaving.button' : 'parking.button')}{/* "I'm leaving now" / "I parked here". t('name') takes the text from en.js or bs.js. { } inside the tags = here JavaScript begins, and its result is shown */}
      </button>{/* end of the button: </...> closes the tag with the same name */}
      {elsewhere && <p className="hint">{t('parking.replaces', { zone: parking.zoneName })}</p>}{/* tells the driver before the click that the other spot will be forgotten. condition && something = draw it only if the condition is true. <p> = a paragraph */}
    </div> // end of the block
  ); // end of return: ) ends what return gives back, the semicolon ends the command
} // end of ParkButton: } ends the function ParkButton
