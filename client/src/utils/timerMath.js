/**
 * timerMath.js - 2.1 parking timer calculations (pure functions, no React).
 *
 * A timer is a plain object: { zoneId, zoneName, startedAt, endsAt,
 * warned, endedNotified } where startedAt/endsAt are milliseconds since 1970.
 */

export const TIMER_DURATIONS = [15, 30, 60, 90, 120, 180, 240]; // choices offered, in minutes
export const DEFAULT_DURATION = 60; // used when the zone has no time limit
export const REMINDER_BEFORE_MINUTES = 10; // remind the driver this long before the end
const MAX_DURATION = 24 * 60; // a timer can run at most one day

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
 * Create a new timer object.
 * @param {{id: number, name: string}} zone where the car is parked
 * @param {number} minutes how long
 * @param {number} [now] the current time in ms (tests pass a fixed value)
 * @returns {object} the timer
 */
export function createTimer(zone, minutes, now = Date.now()) { // used when "Start timer" is pressed
  const safeMinutes = Math.min(Math.max(1, Math.round(minutes)), MAX_DURATION); // keep the duration between 1 minute and 1 day
  return { // the timer object
    zoneId: zone.id, // zone number
    zoneName: zone.name, // zone name (shown in the banner)
    startedAt: now, // start time
    endsAt: now + safeMinutes * 60_000, // end time (minutes to milliseconds)
    warned: false, // the "10 minutes left" reminder has not been shown yet
    endedNotified: false, // the "time is up" message has not been shown yet
  }; // end of the object
} // end of createTimer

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
 * @param {{endsAt: number}} timer the timer
 * @param {number} [now] the current time in ms
 * @returns {'running'|'warning'|'ended'} running normally, less than 10 minutes left, or over
 */
export function timerPhase(timer, now = Date.now()) { // decides colours and reminders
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
 * Is a value read from storage a usable timer?
 * @param {*} value anything
 * @returns {boolean} true if it has the needed fields
 */
export function isValidTimer(value) { // protects against old or damaged saved data
  return Boolean( // turn the result into true/false
    value && // not null/undefined
      Number.isInteger(value.zoneId) && // a zone number
      typeof value.zoneName === 'string' && // a zone name
      Number.isFinite(value.startedAt) && // a start time
      Number.isFinite(value.endsAt) && // an end time
      value.endsAt > value.startedAt, // the end after the start
  ); // end of Boolean
} // end of isValidTimer
