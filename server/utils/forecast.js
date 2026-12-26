/**
 * forecast.js - 2.2 arrival forecast: what a zone will probably be like
 * when the driver arrives in N minutes. Plain function (no database), so it
 * can be unit-tested. The controller collects the inputs.
 *
 * Rules, in this order (the first that applies wins):
 *  1. A ramp schedule entry applies at the arrival time -> "closed" (basis "schedule").
 *  2. Arrival within 15 minutes and the current status is known -> the current status (basis "current").
 *  3. The usual status at the arrival hour is known (enough past reports) -> it (basis "typical").
 *  4. Arrival within 30 minutes and the current status is known -> the current status (basis "current").
 *  5. Otherwise there is not enough information (status null, basis "none").
 */

export const FORECAST_MINUTES = [10, 20, 30, 45, 60]; // the choices offered in the app
const KNOWN = ['free', 'crowded', 'full', 'closed']; // statuses that carry information ("unknown" does not)
const NEAR_MINUTES = 15; // the current situation is the best guess this soon
const MEDIUM_MINUTES = 30; // the current situation is still useful up to here

/**
 * @param {{minutes: number, current: string|null, typical: string|null, scheduledClosed: boolean}} input
 *   minutes: how far ahead; current: the status now (null if it should be ignored);
 *   typical: the usual status at the arrival hour (or null); scheduledClosed: a closure applies at arrival
 * @returns {{status: string|null, basis: 'schedule'|'current'|'typical'|'none'}} the forecast and why
 */
export function forecastStatus({ minutes, current, typical, scheduledClosed }) { // used by zonesController.forecast
  const currentKnown = KNOWN.includes(current); // is the current status useful?
  if (scheduledClosed) return { status: 'closed', basis: 'schedule' }; // rule 1: planned closure
  if (currentKnown && minutes <= NEAR_MINUTES) return { status: current, basis: 'current' }; // rule 2: very soon
  if (typical) return { status: typical, basis: 'typical' }; // rule 3: the usual situation
  if (currentKnown && minutes <= MEDIUM_MINUTES) return { status: current, basis: 'current' }; // rule 4: fairly soon
  return { status: null, basis: 'none' }; // rule 5: not enough information
} // end of forecastStatus
