/**
 * timerMath.js - 2.1 parking timer calculations (pure functions, no React).
 * 2.7: "I parked here" and the timer are one object, the parking spot:
 * { zoneId, zoneName, startedAt, endsAt, warned, endedNotified } where
 * startedAt/endsAt are milliseconds since 1970. endsAt is null without a timer.
 */

export const TIMER_DURATIONS = [15, 30, 60, 90, 120, 180, 240]; // choices offered, in minutes
export const DEFAULT_DURATION = 60; // used when the zone has no time limit
export const REMINDER_BEFORE_MINUTES = 10; // remind the driver this long before the end
const MAX_DURATION = 24 * 60; // a timer can run at most one day
const FORGET_AFTER_MS = 24 * 60 * 60_000; // 2.7: a forgotten parking spot disappears after one day

/**
 * The duration choices for a zone: the standard list plus the zone's own
 * time limit (if it has one and it is not already in the list).
 * @param {number|null} timeLimitMinutes the zone's limit, or null
 * @returns {number[]} sorted durations in minutes
 */
export function durationOptions(timeLimitMinutes) { // used by the timer controls
  const list = new Set(TIMER_DURATIONS); // start with the standard choices (a Set has no duplicates)
  if (Number.isInteger(timeLimitMinutes) && timeLimitMinutes > 0 && timeLimitMinutes <= MAX_DURATION) list.add(timeLimitMinutes); // add a valid zone limit
  return [...list].sort((a, b) => a - b); // back to a sorted array
} // end of durationOptions

/**
 * The duration that is selected first: the zone's time limit if it has one.
 * @param {number|null} timeLimitMinutes the zone's limit, or null
 * @returns {number} minutes
 */
export function defaultDuration(timeLimitMinutes) { // used by the timer controls
  return durationOptions(timeLimitMinutes).includes(timeLimitMinutes) ? timeLimitMinutes : DEFAULT_DURATION; // the limit, or 60
} // end of defaultDuration

/**
 * 2.7: create a parking spot, without a timer.
 * @param {{id: number, name: string}} zone where the car is parked
 * @param {number} [now] the current time in ms (tests pass a fixed value)
 * @returns {object} the parking spot
 */
export function createParking(zone, now = Date.now()) { // used when "I parked here" is pressed
  return { // the parking spot
    zoneId: zone.id, // zone number
    zoneName: zone.name, // zone name (shown in the banner)
    startedAt: now, // when the driver parked
    endsAt: null, // no timer yet
    warned: false, // the "10 minutes left" reminder has not been shown yet
    endedNotified: false, // the "time is up" message has not been shown yet
  }; // end of the object
} // end of createParking

/**
 * 2.7: the same parking spot with a timer that starts now.
 * @param {object} parking the parking spot
 * @param {number} minutes how long
 * @param {number} [now] the current time in ms
 * @returns {object} a new object with the timer
 */
export function withTimer(parking, minutes, now = Date.now()) { // used when "Start timer" is pressed
  const safeMinutes = Math.min(Math.max(1, Math.round(minutes)), MAX_DURATION); // keep the duration between 1 minute and 1 day
  return { ...parking, endsAt: now + safeMinutes * 60_000, warned: false, endedNotified: false }; // end time in milliseconds, no reminder shown yet
} // end of withTimer

/**
 * 2.7: was this parking spot forgotten? (The driver left without pressing
 * "I'm leaving now".) True one day after parking or after the timer's end.
 * @param {{startedAt: number, endsAt: number|null}} parking the parking spot
 * @param {number} [now] the current time in ms
 * @returns {boolean} true if it should be removed
 */
export function isForgotten(parking, now = Date.now()) { // checked at start-up and while the app is open
  return now - Math.max(parking.startedAt, parking.endsAt ?? 0) > FORGET_AFTER_MS; // more than one day
} // end of isForgotten

/**
 * Milliseconds left (negative after the end).
 * @param {{endsAt: number}} timer the timer
 * @param {number} [now] the current time in ms
 * @returns {number} remaining milliseconds
 */
export function remainingMs(timer, now = Date.now()) { // used for the countdown
  return timer.endsAt - now; // end minus now
} // end of remainingMs

/**
 * Which phase the timer is in.
 * @param {{endsAt: number|null}} timer the parking spot
 * @param {number} [now] the current time in ms
 * @returns {'none'|'running'|'warning'|'ended'} 2.7: no timer; running normally, less than 10 minutes left, or over
 */
export function timerPhase(timer, now = Date.now()) { // decides colours and reminders
  if (timer.endsAt === null) return 'none'; // 2.7: parked without a timer
  const left = remainingMs(timer, now); // time left
  if (left <= 0) return 'ended'; // the time is up
  if (left <= REMINDER_BEFORE_MINUTES * 60_000) return 'warning'; // 10 minutes or less
  return 'running'; // more than 10 minutes
} // end of timerPhase

/**
 * Format milliseconds as a countdown: "1:05:09" or "42:10". Never negative.
 * @param {number} ms milliseconds
 * @returns {string} the countdown text
 */
export function formatCountdown(ms) { // shown in the banner and the panel
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000)); // whole seconds, at least 0 (round up so "0:00" appears only at the end)
  const hours = Math.floor(totalSeconds / 3600); // full hours
  const minutes = Math.floor((totalSeconds % 3600) / 60); // remaining full minutes
  const seconds = totalSeconds % 60; // remaining seconds
  const two = (n) => String(n).padStart(2, '0'); // always two digits, e.g. 5 -> "05"
  return hours > 0 ? `${hours}:${two(minutes)}:${two(seconds)}` : `${minutes}:${two(seconds)}`; // with or without hours
} // end of formatCountdown

/**
 * Is a value read from storage a usable parking spot (with or without a timer)?
 * @param {*} value anything
 * @returns {boolean} true if it has the needed fields
 */
export function isValidParking(value) { // protects against old or damaged saved data
  return Boolean( // turn the result into true/false
    value && // not null/undefined
      Number.isInteger(value.zoneId) && // a zone number
      typeof value.zoneName === 'string' && // a zone name
      Number.isFinite(value.startedAt) && // a start time
      (value.endsAt === null || (Number.isFinite(value.endsAt) && value.endsAt > value.startedAt)), // no timer (2.7), or an end after the start
  ); // end of Boolean
} // end of isValidParking
