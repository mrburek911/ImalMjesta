/**
 * format.js - formatting helpers that depend on the current language.
 *
 * They are plain functions created for one language at a time; components
 * get them through the useFormat() hook (hooks/useFormat.js), which rebuilds
 * them when the language changes. No React code here, so they can be tested.
 *
 * Uses: no other file of the project
 * Used by: client/src/hooks/useFormat.js, client/src/pages/ZonePage.jsx,
 *    tests/unit/client-utils.test.js
 */

/**
 * 2.4: Chrome says it knows Bosnian but has no Bosnian data, and then writes
 * "2026 M12 21" and "1.00". Test one word; if it is wrong, use the Latin
 * locale of the same country, whose weekdays, times and numbers are the same.
 */
const KNOWS_BOSNIAN = new Intl.DateTimeFormat('bs-BA', { weekday: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(2026, 11, 21))) === 'ponedjeljak'; // Intl.DateTimeFormat writes dates in a language; we test one day whose Bosnian name we know. === compares the result; the outcome is true or false. new = make a new object of this kind. new Date() = a moment in time
const LOCALES = { en: 'en-GB', bs: KNOWS_BOSNIAN ? 'bs-BA' : 'sr-Latn-BA' }; // en-GB writes 21 Dec 2026 and 24-hour times; if Bosnian is missing, Serbian in Latin letters gives the same words and numbers. a ? b : c = if a is true take b, otherwise c. const = a name whose value is set once

/**
 * Minutes until a date (never negative). Does not depend on the language.
 * @param {string} isoDate e.g. "2026-12-05T14:00:00Z"
 * @returns {number} whole minutes, rounded up
 * Used by: client/src/pages/ZonePage.jsx
 */
export function minutesUntil(isoDate) { // used on the zone page for "expires in 12 min". export = other files may import it
  return Math.max(0, Math.ceil((new Date(isoDate).getTime() - Date.now()) / 60000)); // getTime() = milliseconds since 1970; / 60000 = minutes; ceil rounds up, so the last 20 seconds still count as 1; max(0, ...) prevents "-3 min". Math.max = the biggest of the values. Math.ceil rounds up
} // end of minutesUntil: } ends the function minutesUntil

/**
 * Build all formatters for one language.
 * @param {(key: string, vars?: object) => string} t the translate function
 * @param {'bs'|'en'} lang the language
 * @returns {object} the formatter functions
 * Used by: client/src/hooks/useFormat.js, tests/unit/client-utils.test.js
 */
export function createFormatters(t, lang) { // t = the translate function of I18nContext.jsx; it is given as a parameter, so this file needs no React and can be tested
  const locale = LOCALES[lang] ?? LOCALES.en; // the language of the dates and numbers; English if an unknown code comes in. ?? = take the value on the right if the left one is missing (null or undefined)

  /**
   * A number with a fixed number of decimals in the local style (1,50 or 1.50).
   * @param {number} value the number
   * @param {number} [decimals] how many decimals
   * @returns {string} formatted text
   */
  function formatNumber(value, decimals = 0) { // decimals = 0: without a second value whole numbers are written
    return new Intl.NumberFormat(locale, { // "new" makes a formatter object of the browser. new = make a new object of this kind. return = the result of the function
      minimumFractionDigits: decimals, // 3 with 2 decimals becomes 3.00
      maximumFractionDigits: decimals, // 3.14159 with 2 decimals becomes 3.14
    }).format(value); // the finished text, e.g. "1,50" in Bosnian and "1.50" in English
  } // end of formatNumber: } ends the function formatNumber

  /**
   * "5 min ago", "2 h ago" ... or "no reports yet" for null.
   * @param {string|null} isoDate the date
   * @returns {string} relative time text
   */
  function timeAgo(isoDate) { // isoDate = a date as text, such as the server sends it
    if (!isoDate) return t('time.never'); // null or empty: there has never been a report. t('name') takes the text from en.js or bs.js. ! = not
    const minutes = Math.floor((Date.now() - new Date(isoDate).getTime()) / 60000); // now minus then, in minutes; floor cuts off, so 5.9 minutes is still "5 min ago". Date.now() = now, in milliseconds. .getTime() = the moment as a number of milliseconds
    if (minutes < 1) return t('time.justNow'); // 0 minutes sounds strange, so we write "just now". if (condition) = do it only when the condition is true
    if (minutes < 60) return t('time.minutesAgo', { n: minutes }); // { n: minutes } fills the {n} in the translated text
    const hours = Math.floor(minutes / 60); // 90 minutes / 60 = 1.5, cut off = 1
    if (hours < 24) return t('time.hoursAgo', { n: hours }); // up to 23 hours
    const days = Math.floor(hours / 24); // 25 hours / 24 = 1 day
    return days === 1 ? t('time.dayAgo') : t('time.daysAgo', { n: days }); // one day needs another word than several days. === = is exactly the same
  } // end of timeAgo: } ends the function timeAgo

  /**
   * Price per hour, or "Free" (2.4: or "Price not known").
   * @param {number|null} pricePerHour KM per hour (null = not known)
   * @returns {string} e.g. "1,00 KM / sat"
   */
  function formatPrice(pricePerHour) { // used in the map popup, the lists, the details and the admin table
    if (pricePerHour === null || pricePerHour === undefined) return t('price.unknown'); // 2.4: an unknown price must never look like a free zone. || = or
    if (pricePerHour === 0) return t('price.free'); // exactly 0 = it really costs nothing
    return t('price.perHour', { price: formatNumber(pricePerHour, 2) }); // always two decimals, as it is usual for money
  } // end of formatPrice: } ends the function formatPrice

  /**
   * Time limit text, e.g. "2 h" or "45 min" (2.4: or "No limit entered").
   * @param {number|null} minutes the limit
   * @returns {string} formatted text
   */
  function formatTimeLimit(minutes) { // used in the zone details
    if (!minutes) return t('time.noLimit'); // ! is true for null and for 0
    if (minutes % 60 === 0) return t('time.limitHours', { n: minutes / 60 }); // % = the rest of a division: 120 % 60 is 0, so it is a whole number of hours
    return t('time.limitMinutes', { n: minutes }); // for example 90 minutes stays "90 min"
  } // end of formatTimeLimit: } ends the function formatTimeLimit

  /**
   * A duration choice for the timer, e.g. "1 h 30 min".
   * @param {number} minutes duration
   * @returns {string} formatted text
   */
  function formatDuration(minutes) { // 2.1: used by TimerControls.jsx for the choices
    const hours = Math.floor(minutes / 60); // 90 / 60 = 1.5, floor gives 1
    const rest = minutes % 60; // 90 % 60 = 30
    if (hours === 0) return t('time.limitMinutes', { n: rest }); // less than an hour
    if (rest === 0) return t('time.limitHours', { n: hours }); // exactly 1, 2, 3 ... hours
    return `${t('time.limitHours', { n: hours })} ${t('time.limitMinutes', { n: rest })}`; // both parts with a space in between. `text ${value}` = a text with values put into it
  } // end of formatDuration: } ends the function formatDuration

  /**
   * Payment methods as text, e.g. "Cash, Card".
   * @param {string[]} methods method keys
   * @param {string} zoneType 2.4: 'free' | 'paid' | 'private' (2.5: | 'unknown')
   * @returns {string} formatted text
   */
  function formatPayment(methods, zoneType) { // used in the zone details
    if (!methods?.length) return t(zoneType === 'free' ? 'payment.none' : 'panel.notEntered'); // ?.length is undefined or 0 for "nothing": a free zone needs no payment, otherwise nobody has entered it yet. a ? b : c = if a is true take b, otherwise c. ?. = stop without an error if the part before it is missing
    return methods.map((m) => t(`payment.${m}`)).join(', '); // map translates every word, join(', ') puts commas between them. .join() makes one text of a list. .map() makes a new list by doing something with every element
  } // end of formatPayment: } ends the function formatPayment

  /**
   * A date, optionally with the time.
   * @param {string|Date} isoDate the date
   * @param {boolean} [withTime] also show the time
   * @returns {string} formatted text, e.g. "5 Dec 2026, 14:00"
   */
  function formatDate(isoDate, withTime = false) { // used on the profile, in the admin tables and in the announcement banner
    const options = withTime ? { dateStyle: 'medium', timeStyle: 'short' } : { dateStyle: 'medium' }; // two ways of writing it: with or without the time
    return new Intl.DateTimeFormat(locale, options).format(new Date(isoDate)); // the browser knows the order of day, month and year in each language. new = make a new object of this kind. new Date() = a moment in time
  } // end of formatDate: } ends the function formatDate

  /**
   * A clock time, e.g. "14:05".
   * @param {Date} [date] the moment (default: now)
   * @returns {string} formatted text
   */
  function formatClock(date = new Date()) { // date = new Date() means: without a value, take the present moment
    return new Intl.DateTimeFormat(locale, { timeStyle: 'short' }).format(date); // "short" = only hours and minutes
  } // end of formatClock: } ends the function formatClock

  /**
   * 2.1: the name of a weekday from its ISO number (1 = Monday ... 7 = Sunday).
   * @param {number} isoDay 1 ... 7
   * @returns {string} e.g. "Monday" / "ponedjeljak"
   */
  function formatWeekday(isoDay) { // the server sends numbers (1 = Monday), because a name would be in only one language
    const date = new Date(Date.UTC(2024, 0, isoDay)); // month 0 is January in JavaScript! 1 January 2024 was a Monday, so day 1 = Monday, day 2 = Tuesday ...
    return new Intl.DateTimeFormat(locale, { weekday: 'long', timeZone: 'UTC' }).format(date); // UTC, so the time zone of the phone cannot move the date to the day before
  } // end of formatWeekday: } ends the function formatWeekday

  /**
   * 2.1: an hour of the day as "08:00".
   * @param {number} hour 0 ... 23
   * @returns {string} formatted text
   */
  function formatHour(hour) { // used by TypicalNow.jsx, ArrivalForecast.jsx and the table on ZonePage.jsx
    return `${String(hour).padStart(2, '0')}:00`; // padStart(2, '0') puts a 0 in front if there is only one digit: 8 becomes "08". String() makes text out of a value
  } // end of formatHour: } ends the function formatHour

  /**
   * 2.1: a distance, e.g. "350 m" or "1,2 km".
   * @param {number} meters distance in metres
   * @returns {string} formatted text
   */
  function formatDistance(meters) { // used by "Best spot now" and the list of places to pay
    if (meters < 1000) return t('distance.meters', { n: formatNumber(Math.round(meters / 10) * 10) }); // divided by 10, rounded and times 10 again: 347 becomes 350, because more exactness would be false. t('name') takes the text from en.js or bs.js. Math.round = the nearest whole number
    return t('distance.km', { n: formatNumber(meters / 1000, 1) }); // 1240 m becomes 1.2 km
  } // end of formatDistance: } ends the function formatDistance

  /**
   * Translate an ApiError (or any error) into a message for the user.
   * @param {{code?: string}} err the error
   * @returns {string} translated message
   */
  function errorMessage(err) { // every page uses it in "catch"
    const key = `errors.${err?.code}`; // the server sends a code, for example NOT_FOUND; our text is under errors.NOT_FOUND
    const text = t(key); // if the text is missing, t() gives the key itself back
    return text === key ? t('errors.generic') : text; // then we show a general sentence instead of a strange key. === = is exactly the same
  } // end of errorMessage: } ends the function errorMessage

  return { // every function above, in one object
    formatNumber, // numbers with the right comma or point
    timeAgo, // "5 min ago"
    formatPrice, // "1,00 KM / h"
    formatTimeLimit, // "2 h"
    formatDuration, // 2.1: "1 h 30 min"
    formatPayment, // "Cash, Card"
    formatDate, // "21 Dec 2026"
    formatClock, // "14:05"
    formatWeekday, // 2.1: "Monday"
    formatHour, // 2.1: "08:00"
    formatDistance, // 2.1: "350 m"
    errorMessage, // a sentence for an error
  }; // end of the returned object: } ends the object, the semicolon ends the command
} // end of createFormatters: } ends the function createFormatters
