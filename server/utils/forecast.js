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
 *
 * Uses: no other file of the project
 * Used by: server/controllers/zonesController.js, tests/unit/server-utils.test.js
 */

export const FORECAST_MINUTES = [10, 20, 30, 45, 60]; // the choices in the select "I will arrive in"; the unit tests check them. export = other files may import it. const = a name whose value is set once. Used by server-utils.test.js
const KNOWN = ['free', 'crowded', 'full', 'closed']; // "unknown" is missing here on purpose
const NEAR_MINUTES = 15; // up to 15 minutes ahead, things will hardly have changed
const MEDIUM_MINUTES = 30; // up to 30 minutes it still helps, but past experience is better

/**
 * @param {{minutes: number, current: string|null, typical: string|null, scheduledClosed: boolean}} input
 *   minutes: how far ahead; current: the status now (null if it should be ignored);
 *   typical: the usual status at the arrival hour (or null); scheduledClosed: a closure applies at arrival
 * @returns {{status: string|null, basis: 'schedule'|'current'|'typical'|'none'}} the forecast and why
 * Used by: server/controllers/zonesController.js, tests/unit/server-utils.test.js
 */
export function forecastStatus({ minutes, current, typical, scheduledClosed }) { // the { } in the brackets take the four values directly out of the object that zonesController.js passes in. ({ a, b }) = the function gets one object and takes these parts out of it
  const currentKnown = KNOWN.includes(current); // true if we really know the situation now. .includes() = is it in there?
  if (scheduledClosed) return { status: 'closed', basis: 'schedule' }; // rule 1: a planned closure beats everything. return = the result of the function. if (condition) = do it only when the condition is true
  if (currentKnown && minutes <= NEAR_MINUTES) return { status: current, basis: 'current' }; // rule 2: "<=" means less than or equal. && = and. <= = smaller or equal
  if (typical) return { status: typical, basis: 'typical' }; // rule 3: null counts as false, so this only applies with enough past reports
  if (currentKnown && minutes <= MEDIUM_MINUTES) return { status: current, basis: 'current' }; // rule 4: nothing better is known
  return { status: null, basis: 'none' }; // rule 5: say honestly that we do not know; the page shows "not enough information"
} // end of forecastStatus: } ends the function forecastStatus
