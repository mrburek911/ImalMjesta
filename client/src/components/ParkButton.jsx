/**
 * ParkButton.jsx - 2.7 the main button of a zone: "I parked here", or "I'm
 * leaving now" while the driver is parked in this zone. Works without an
 * account; the parking spot is saved only in this browser.
 *
 * It is ONE button whose text changes, so the keyboard focus stays on it.
 */
import { useI18n } from '../i18n/I18nContext.jsx'; // translations
import { useParking } from '../context/ParkingContext.jsx'; // where the driver is parked

/**
 * @param {object} props
 *   zone       the zone
 *   onLeaving  called with (zone) when the driver leaves
 *   busy       a request is running
 */
export default function ParkButton({ zone, onLeaving, busy }) { // used by the zone details and the map popup
  const { t } = useI18n(); // translate function
  const { parking, park } = useParking(); // the parking spot and the action
  const here = parking?.zoneId === zone.id; // parked in this zone
  const elsewhere = parking && !here; // parked in another zone

  return ( // what this component draws
    <div className="park-button">{/* button + hint */}
      <button type="button" className="btn btn--primary" disabled={busy} onClick={() => (here ? onLeaving(zone) : park(zone))}>{/* leave or park */}
        <span aria-hidden="true">{here ? '🚗' : '🅿'} </span>{/* car or P sign (decoration) */}
        {t(here ? 'leaving.button' : 'parking.button')}{/* "I'm leaving now" / "I parked here" */}
      </button>{/* end of the button */}
      {elsewhere && <p className="hint">{t('parking.replaces', { zone: parking.zoneName })}</p>}{/* the other spot will be replaced */}
    </div> // end of the block
  ); // end of return
} // end of ParkButton
