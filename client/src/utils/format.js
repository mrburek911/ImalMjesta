/**
 * format.js - formatting helpers that depend on the current language.
 *
 * They are plain functions created for one language at a time; components
 * get them through the useFormat() hook (hooks/useFormat.js), which rebuilds
 * them when the language changes. No React code here, so they can be tested.
 */

/**
 * 2.4: Chrome says it knows Bosnian but has no Bosnian data, and then writes
 * "2026 M12 21" and "1.00". Test one word; if it is wrong, use the Latin
 * locale of the same country, whose weekdays, times and numbers are the same.
 */
const KNOWS_BOSNIAN = new Intl.DateTimeFormat('bs-BA', { weekday: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(2026, 11, 21))) === 'ponedjeljak'; // 21 Dec 2026 is a Monday
const LOCALES = { en: 'en-GB', bs: KNOWS_BOSNIAN ? 'bs-BA' : 'sr-Latn-BA' }; // our language codes -> browser locale codes

/**
 * Minutes until a date (never negative). Does not depend on the language.
 * @param {string} isoDate e.g. "2026-12-05T14:00:00Z"
 * @returns {number} whole minutes, rounded up
 */
export function minutesUntil(isoDate) { // used for "expires in 12 min"
  return Math.max(0, Math.ceil((new Date(isoDate).getTime() - Date.now()) / 60000)); // difference in minutes, at least 0
} // end of minutesUntil

/**
 * Build all formatters for one language.
 * @param {(key: string, vars?: object) => string} t the translate function
 * @param {'bs'|'en'} lang the language
 * @returns {object} the formatter functions
 */
export function createFormatters(t, lang) { // called by useFormat()
  const locale = LOCALES[lang] ?? LOCALES.en; // the locale for Intl (English if unknown)

  /**
   * A number with a fixed number of decimals in the local style (1,50 or 1.50).
   * @param {number} value the number
   * @param {number} [decimals] how many decimals
   * @returns {string} formatted text
   */
  function formatNumber(value, decimals = 0) { // used for prices and statistics
    return new Intl.NumberFormat(locale, { // the browser's number formatter
      minimumFractionDigits: decimals, // at least this many decimals
      maximumFractionDigits: decimals, // at most this many decimals
    }).format(value); // format the value
  } // end of formatNumber

  /**
   * "5 min ago", "2 h ago" ... or "no reports yet" for null.
   * @param {string|null} isoDate the date
   * @returns {string} relative time text
   */
  function timeAgo(isoDate) { // used in lists and the panel
    if (!isoDate) return t('time.never'); // no date at all
    const minutes = Math.floor((Date.now() - new Date(isoDate).getTime()) / 60000); // whole minutes since then
    if (minutes < 1) return t('time.justNow'); // less than a minute
    if (minutes < 60) return t('time.minutesAgo', { n: minutes }); // less than an hour
    const hours = Math.floor(minutes / 60); // whole hours
    if (hours < 24) return t('time.hoursAgo', { n: hours }); // less than a day
    const days = Math.floor(hours / 24); // whole days
    return days === 1 ? t('time.dayAgo') : t('time.daysAgo', { n: days }); // "1 day" needs the singular
  } // end of timeAgo

  /**
   * Price per hour, or "Free" (2.4: or "Price not known").
   * @param {number|null} pricePerHour KM per hour (null = not known)
   * @returns {string} e.g. "1,00 KM / sat"
   */
  function formatPrice(pricePerHour) { // used everywhere a price is shown
    if (pricePerHour === null || pricePerHour === undefined) return t('price.unknown'); // 2.4: never show an unknown price as free
    if (pricePerHour === 0) return t('price.free'); // no fee
    return t('price.perHour', { price: formatNumber(pricePerHour, 2) }); // with 2 decimals
  } // end of formatPrice

  /**
   * Time limit text, e.g. "2 h" or "45 min" (2.4: or "No limit entered").
   * @param {number|null} minutes the limit
   * @returns {string} formatted text
   */
  function formatTimeLimit(minutes) { // used in the zone details
    if (!minutes) return t('time.noLimit'); // no limit, or nobody entered it
    if (minutes % 60 === 0) return t('time.limitHours', { n: minutes / 60 }); // whole hours
    return t('time.limitMinutes', { n: minutes }); // otherwise minutes
  } // end of formatTimeLimit

  /**
   * A duration choice for the timer, e.g. "1 h 30 min".
   * @param {number} minutes duration
   * @returns {string} formatted text
   */
  function formatDuration(minutes) { // 2.1: used by the timer select
    const hours = Math.floor(minutes / 60); // full hours
    const rest = minutes % 60; // remaining minutes
    if (hours === 0) return t('time.limitMinutes', { n: rest }); // e.g. "45 min"
    if (rest === 0) return t('time.limitHours', { n: hours }); // e.g. "2 h"
    return `${t('time.limitHours', { n: hours })} ${t('time.limitMinutes', { n: rest })}`; // e.g. "1 h 30 min"
  } // end of formatDuration

  /**
   * Payment methods as text, e.g. "Cash, Card".
   * @param {string[]} methods method keys
   * @param {string} zoneType 2.4: 'free' | 'paid' | 'private' (2.5: | 'unknown')
   * @returns {string} formatted text
   */
  function formatPayment(methods, zoneType) { // used in the zone details
    if (!methods?.length) return t(zoneType === 'free' ? 'payment.none' : 'panel.notEntered'); // nothing to pay, or (2.4) nobody entered how to pay
    return methods.map((m) => t(`payment.${m}`)).join(', '); // translate each and join
  } // end of formatPayment

  /**
   * A date, optionally with the time.
   * @param {string|Date} isoDate the date
   * @param {boolean} [withTime] also show the time
   * @returns {string} formatted text, e.g. "5 Dec 2026, 14:00"
   */
  function formatDate(isoDate, withTime = false) { // used in lists and tables
    const options = withTime ? { dateStyle: 'medium', timeStyle: 'short' } : { dateStyle: 'medium' }; // with or without time
    return new Intl.DateTimeFormat(locale, options).format(new Date(isoDate)); // format it
  } // end of formatDate

  /**
   * A clock time, e.g. "14:05".
   * @param {Date} [date] the moment (default: now)
   * @returns {string} formatted text
   */
  function formatClock(date = new Date()) { // used for "Updated 14:05"
    return new Intl.DateTimeFormat(locale, { timeStyle: 'short' }).format(date); // short time
  } // end of formatClock

  /**
   * 2.1: the name of a weekday from its ISO number (1 = Monday ... 7 = Sunday).
   * @param {number} isoDay 1 ... 7
   * @returns {string} e.g. "Monday" / "ponedjeljak"
   */
  function formatWeekday(isoDay) { // used by typical occupancy and the ramp schedule
    const date = new Date(Date.UTC(2024, 0, isoDay)); // 1 January 2024 was a Monday, so day N of that week = ISO day N
    return new Intl.DateTimeFormat(locale, { weekday: 'long', timeZone: 'UTC' }).format(date); // the long weekday name
  } // end of formatWeekday

  /**
   * 2.1: an hour of the day as "08:00".
   * @param {number} hour 0 ... 23
   * @returns {string} formatted text
   */
  function formatHour(hour) { // used by typical occupancy
    return `${String(hour).padStart(2, '0')}:00`; // two digits + ":00"
  } // end of formatHour

  /**
   * 2.1: a distance, e.g. "350 m" or "1,2 km".
   * @param {number} meters distance in metres
   * @returns {string} formatted text
   */
  function formatDistance(meters) { // used by "best spot now"
    if (meters < 1000) return t('distance.meters', { n: formatNumber(Math.round(meters / 10) * 10) }); // round to 10 m
    return t('distance.km', { n: formatNumber(meters / 1000, 1) }); // kilometres with one decimal
  } // end of formatDistance

  /**
   * Translate an ApiError (or any error) into a message for the user.
   * @param {{code?: string}} err the error
   * @returns {string} translated message
   */
  function errorMessage(err) { // used in toasts and forms
    const key = `errors.${err?.code}`; // e.g. "errors.NOT_FOUND"
    const text = t(key); // translate it
    return text === key ? t('errors.generic') : text; // unknown code -> generic message
  } // end of errorMessage

  return { // everything the components can use
    formatNumber, // numbers
    timeAgo, // relative time
    formatPrice, // prices
    formatTimeLimit, // time limits
    formatDuration, // 2.1: timer durations
    formatPayment, // payment methods
    formatDate, // dates
    formatClock, // clock times
    formatWeekday, // 2.1: weekday names
    formatHour, // 2.1: hours
    formatDistance, // 2.1: distances
    errorMessage, // error messages
  }; // end of the returned object
} // end of createFormatters
