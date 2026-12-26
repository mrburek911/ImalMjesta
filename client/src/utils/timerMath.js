/**
 * timerMath.js - 2.1 parking timer calculations (pure functions, no React).
 * 2.7: "I parked here" and the timer are one object, the parking spot:
 * { zoneId, zoneName, startedAt, endsAt, warned, endedNotified } where
 * startedAt/endsAt are milliseconds since 1970. endsAt is null without a timer.
 *
 * Uses: no other file of the project
 * Used by: client/src/components/ParkingBanner.jsx, client/src/components/TimerControls.jsx,
 *    client/src/context/ParkingContext.jsx, tests/unit/client-utils.test.js
 */

export const TIMER_DURATIONS = [15, 30, 60, 90, 120, 180, 240]; // a quarter of an hour up to four hours; TimerControls.jsx shows them as choices. export = other files may import it. const = a name whose value is set once
export const DEFAULT_DURATION = 60; // one hour is the most usual time
export const REMINDER_BEFORE_MINUTES = 10; // enough time to walk back to the car
const MAX_DURATION = 24 * 60; // 24 hours x 60 minutes = 1440
const FORGET_AFTER_MS = 24 * 60 * 60_000; // 2.7: 24 hours x 60 minutes x 60000 milliseconds

/**
 * The duration choices for a zone: the standard list plus the zone's own
 * time limit (if it has one and it is not already in the list).
 * @param {number|null} timeLimitMinutes the zone's limit, or null
 * @returns {number[]} sorted durations in minutes
 * Used by: client/src/components/TimerControls.jsx, tests/unit/client-utils.test.js
 */
export function durationOptions(timeLimitMinutes) { // timeLimitMinutes comes from the zone, e.g. 90, or null
  const list = new Set(TIMER_DURATIONS); // a Set drops doubles by itself, so 60 can never appear twice. new Set() = a list in which every value exists only once
  if (Number.isInteger(timeLimitMinutes) && timeLimitMinutes > 0 && timeLimitMinutes <= MAX_DURATION) list.add(timeLimitMinutes); // three checks: a whole number, bigger than 0, not more than a day; only then it is added. Number.isInteger = is it a whole number?. && = and
  return [...list].sort((a, b) => a - b); // [...list] turns the Set back into a list; a - b sorts numbers from small to big (without it, 120 would come before 15). .sort() puts a list in order. ... = copy all parts into here
} // end of durationOptions: } ends the function durationOptions

/**
 * The duration that is selected first: the zone's time limit if it has one.
 * @param {number|null} timeLimitMinutes the zone's limit, or null
 * @returns {number} minutes
 * Used by: client/src/components/TimerControls.jsx, tests/unit/client-utils.test.js
 */
export function defaultDuration(timeLimitMinutes) { // what is selected when the box appears
  return durationOptions(timeLimitMinutes).includes(timeLimitMinutes) ? timeLimitMinutes : DEFAULT_DURATION; // if the limit is one of the choices take it, otherwise 60. a ? b : c = if a is true take b, otherwise c. .includes() = is it in there?
} // end of defaultDuration: } ends the function defaultDuration

/**
 * 2.7: create a parking spot, without a timer.
 * @param {{id: number, name: string}} zone where the car is parked
 * @param {number} [now] the current time in ms (tests pass a fixed value)
 * @returns {object} the parking spot
 * Used by: client/src/context/ParkingContext.jsx, tests/unit/client-utils.test.js
 */
export function createParking(zone, now = Date.now()) { // now can be given in tests; normally it is the present moment in milliseconds. Date.now() = now, in milliseconds
  return { // this object is saved in the browser by ParkingContext.jsx. return = the result of the function
    zoneId: zone.id, // needed to know whether a zone on the screen is "our" zone
    zoneName: zone.name, // saved too, so the banner can show it without asking the server
    startedAt: now, // needed for "forgotten after one day"
    endsAt: null, // null = no timer; pressing "Start timer" fills it in
    warned: false, // becomes true after the reminder, so it is shown only once
    endedNotified: false, // becomes true after "time is up", so that is shown only once
  }; // end of the object: } ends the object, the semicolon ends the command
} // end of createParking: } ends the function createParking

/**
 * 2.7: the same parking spot with a timer that starts now.
 * @param {object} parking the parking spot
 * @param {number} minutes how long
 * @param {number} [now] the current time in ms
 * @returns {object} a new object with the timer
 * Used by: client/src/context/ParkingContext.jsx, tests/unit/client-utils.test.js
 */
export function withTimer(parking, minutes, now = Date.now()) { // gives back a new object; the old one is not changed, because React only notices new objects
  const safeMinutes = Math.min(Math.max(1, Math.round(minutes)), MAX_DURATION); // round makes it whole, max keeps it at 1 or more, min at one day or less. Math.min = the smallest of the values. Math.max = the biggest of the values
  return { ...parking, endsAt: now + safeMinutes * 60_000, warned: false, endedNotified: false }; // 60_000 = the milliseconds of one minute; both marks go back to false for the new timer
} // end of withTimer: } ends the function withTimer

/**
 * 2.7: was this parking spot forgotten? (The driver left without pressing
 * "I'm leaving now".) True one day after parking or after the timer's end.
 * @param {{startedAt: number, endsAt: number|null}} parking the parking spot
 * @param {number} [now] the current time in ms
 * @returns {boolean} true if it should be removed
 * Used by: client/src/context/ParkingContext.jsx, tests/unit/client-utils.test.js
 */
export function isForgotten(parking, now = Date.now()) { // checked once a second by ParkingContext.jsx and when the app starts
  return now - Math.max(parking.startedAt, parking.endsAt ?? 0) > FORGET_AFTER_MS; // the later one of the two moments counts, so a long timer is not cut off; ?? 0 if there is no timer
} // end of isForgotten: } ends the function isForgotten

/**
 * Milliseconds left (negative after the end).
 * @param {{endsAt: number}} timer the timer
 * @param {number} [now] the current time in ms
 * @returns {number} remaining milliseconds
 * Used by: client/src/context/ParkingContext.jsx
 */
export function remainingMs(timer, now = Date.now()) { // used for the countdown. export = other files may import it
  return timer.endsAt - now; // the end minus now; negative when the time is over
} // end of remainingMs: } ends the function remainingMs

/**
 * Which phase the timer is in.
 * @param {{endsAt: number|null}} timer the parking spot
 * @param {number} [now] the current time in ms
 * @returns {'none'|'running'|'warning'|'ended'} 2.7: no timer; running normally, less than 10 minutes left, or over
 * Used by: client/src/components/ParkingBanner.jsx, client/src/context/ParkingContext.jsx,
 *    tests/unit/client-utils.test.js
 */
export function timerPhase(timer, now = Date.now()) { // four words; the banner uses them for its colour, ParkingContext.jsx for the reminders
  if (timer.endsAt === null) return 'none'; // 2.7: parked, but without a timer. === = is exactly the same. if (condition) = do it only when the condition is true
  const left = remainingMs(timer, now); // milliseconds until the end
  if (left <= 0) return 'ended'; // 0 or less. <= = smaller or equal
  if (left <= REMINDER_BEFORE_MINUTES * 60_000) return 'warning'; // 10 x 60000 = the last ten minutes
  return 'running'; // everything is fine
} // end of timerPhase: } ends the function timerPhase

/**
 * Format milliseconds as a countdown: "1:05:09" or "42:10". Never negative.
 * @param {number} ms milliseconds
 * @returns {string} the countdown text
 * Used by: client/src/components/ParkingBanner.jsx, client/src/components/TimerControls.jsx,
 *    tests/unit/client-utils.test.js
 */
export function formatCountdown(ms) { // ms = milliseconds
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000)); // / 1000 = seconds; ceil rounds up, so "0:00" appears only when it is really over. Math.ceil rounds up
  const hours = Math.floor(totalSeconds / 3600); // 3600 seconds are one hour. Math.floor rounds down
  const minutes = Math.floor((totalSeconds % 3600) / 60); // % 3600 = what is left after the full hours, / 60 = minutes
  const seconds = totalSeconds % 60; // % 60 = what is left after the full minutes
  const two = (n) => String(n).padStart(2, '0'); // a tiny helper that puts a 0 in front of one digit. String() makes text out of a value. .padStart() puts something in front until the text is long enough
  return hours > 0 ? `${hours}:${two(minutes)}:${two(seconds)}` : `${minutes}:${two(seconds)}`; // "1:05:09" with hours, "42:10" without. a ? b : c = if a is true take b, otherwise c. `text ${value}` = a text with values put into it
} // end of formatCountdown: } ends the function formatCountdown

/**
 * Is a value read from storage a usable parking spot (with or without a timer)?
 * @param {*} value anything
 * @returns {boolean} true if it has the needed fields
 * Used by: client/src/context/ParkingContext.jsx, tests/unit/client-utils.test.js
 */
export function isValidParking(value) { // somebody could have changed the saved text, or it comes from an old version
  return Boolean( // && gives back the last value, not always true/false; Boolean() makes a clean true or false of it
    value && // null && ... stops here, so the next lines cannot crash
      Number.isInteger(value.zoneId) && // the zone has to be a whole number. Number.isInteger = is it a whole number?
      typeof value.zoneName === 'string' && // the name has to be text. typeof = which kind of value is it?
      Number.isFinite(value.startedAt) && // isFinite = a real number, not "NaN" or endless. Number.isFinite = is it a real number?
      (value.endsAt === null || (Number.isFinite(value.endsAt) && value.endsAt > value.startedAt)), // either no timer at all (2.7), or an end that lies after the start. || = or
  ); // end of Boolean: ) ends Boolean(, the semicolon ends the command
} // end of isValidParking: } ends the function isValidParking
