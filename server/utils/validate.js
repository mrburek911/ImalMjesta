/**
 * validate.js - a small input validator (no external library needed).
 *
 * Usage:
 *   const data = validate(req.body, {
 *     email: { type: 'email', required: true },
 *     price: { type: 'number', min: 0, max: 100 },
 *   });
 *
 * - Returns a NEW object with only the fields named in the schema
 *   (unknown fields are dropped, so a client cannot sneak in e.g. "role").
 * - Throws a 400 HttpError with details { field: reason } on failure.
 *   The reason is a short key ("required", "too_short" ...) that the
 *   frontend translates.
 * - Works for JSON bodies, query strings and multipart forms. In the last
 *   two every value arrives as a string, so numbers and booleans are parsed.
 *
 * Supported types: string, email, int, number, bool, enum, enumList,
 * time ("HH:MM", new in 2.1) and datetime (ISO 8601, new in 2.1).
 */
import { badRequest } from './httpError.js'; // creates the 400 error thrown on invalid input

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/; // "something@something.something" without spaces
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/; // 00:00 ... 23:59
const ISO_DATETIME_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?(Z|[+-]\d{2}:\d{2})$/; // e.g. 2026-12-05T14:00:00.000Z (time zone required)

/**
 * Is a value "empty" (missing, null, or only spaces)?
 * @param {*} value any input value
 * @returns {boolean} true when there is nothing to validate
 */
function isEmpty(value) { // used to decide between "required" and "use the default"
  return value === undefined || value === null || (typeof value === 'string' && value.trim() === ''); // all three count as empty
} // end of isEmpty

/**
 * Validate one value against one rule.
 * @param {*} raw the incoming value
 * @param {object} rule the schema rule, e.g. { type: 'int', min: 1 }
 * @returns {[any, string|null]} [cleanValue, errorReason or null]
 */
function checkField(raw, rule) { // the heart of the validator
  switch (rule.type) { // choose the check by type
    case 'string': // plain text
    case 'email': { // e-mail address (text with extra rules)
      if (typeof raw !== 'string') return [null, 'invalid']; // must really be text
      if (raw.includes('\u0000')) return [null, 'invalid']; // 2.6: a hidden "zero" character; PostgreSQL cannot store it (would be a 500)
      let value = raw.trim(); // ignore spaces at the start and end
      if (rule.type === 'email') { // extra e-mail rules
        value = value.toLowerCase(); // e-mails are stored in lower case
        if (!EMAIL_RE.test(value) || value.length > 254) return [null, 'invalid_email']; // wrong shape or too long
      } // end of e-mail rules
      if (rule.min && value.length < rule.min) return [null, 'too_short']; // fewer characters than allowed
      if (rule.max && value.length > rule.max) return [null, 'too_long']; // more characters than allowed
      return [value, null]; // valid: return the cleaned text
    } // end of string/email
    case 'int': // whole number
    case 'number': { // any number
      const value = typeof raw === 'number' ? raw : Number(String(raw).trim()); // convert text such as "12" to 12
      if (!Number.isFinite(value)) return [null, 'not_a_number']; // "abc", NaN or Infinity
      if (rule.type === 'int' && !Number.isInteger(value)) return [null, 'not_an_integer']; // 1.5 is not a whole number
      if (rule.min !== undefined && value < rule.min) return [null, 'too_small']; // below the minimum
      if (rule.max !== undefined && value > rule.max) return [null, 'too_large']; // above the maximum
      return [value, null]; // valid: return the number
    } // end of int/number
    case 'bool': { // true/false (forms send "true"/"false" or "1"/"0")
      if (raw === true || raw === 'true' || raw === '1') return [true, null]; // all ways of saying "yes"
      if (raw === false || raw === 'false' || raw === '0') return [false, null]; // all ways of saying "no"
      return [null, 'invalid']; // anything else is not a boolean
    } // end of bool
    case 'enum': { // exactly one value from a fixed list
      return rule.values.includes(raw) ? [raw, null] : [null, 'invalid_choice']; // must be one of rule.values
    } // end of enum
    case 'enumList': { // several values from a fixed list
      const list = Array.isArray(raw) ? raw : String(raw).split(',').map((s) => s.trim()).filter(Boolean); // accept an array or "free,paid"
      if (!list.every((v) => rule.values.includes(v))) return [null, 'invalid_choice']; // every item must be allowed
      return [[...new Set(list)], null]; // valid: remove duplicates
    } // end of enumList
    case 'time': { // 2.1: a clock time "HH:MM"
      if (typeof raw !== 'string') return [null, 'invalid_time']; // must be text
      const value = raw.trim(); // ignore surrounding spaces
      if (rule.allowMidnightEnd && value === '24:00') return [value, null]; // "24:00" = end of the day (only where allowed)
      return TIME_RE.test(value) ? [value, null] : [null, 'invalid_time']; // must match 00:00 ... 23:59
    } // end of time
    case 'datetime': { // 2.1: a date and time in ISO 8601 format with a time zone
      if (typeof raw !== 'string' || !ISO_DATETIME_RE.test(raw.trim())) return [null, 'invalid_date']; // wrong shape
      const date = new Date(raw.trim()); // turn the text into a Date object
      return Number.isNaN(date.getTime()) ? [null, 'invalid_date'] : [date, null]; // e.g. "2026-02-31" is not a real date
    } // end of datetime
    default: // a programming mistake in a schema
      throw new Error(`Unknown validation type: ${rule.type}`); // fail loudly so the developer notices
  } // end of switch
} // end of checkField

/**
 * Validate an input object against a schema.
 * @param {object} input  e.g. req.body or req.query
 * @param {object} schema { fieldName: rule, ... }
 * @returns {object} a new object with the clean values
 * @throws {HttpError} 400 with details { field: reason } when something is invalid
 */
export function validate(input, schema) { // used by every controller
  const source = input ?? {}; // treat a missing body as an empty object
  const clean = {}; // the validated values go here
  const errors = {}; // field -> reason for every invalid field

  for (const [field, rule] of Object.entries(schema)) { // check every field the schema knows
    const raw = source[field]; // the incoming value
    if (isEmpty(raw)) { // nothing was sent for this field
      if (rule.required) errors[field] = 'required'; // required fields must be present
      else clean[field] = rule.default ?? null; // optional fields get their default (or null)
      continue; // go to the next field
    } // end of the empty case
    const [value, error] = checkField(raw, rule); // run the type check
    if (error) errors[field] = error; // remember the problem
    else clean[field] = value; // keep the clean value
  } // end of the loop over fields

  if (Object.keys(errors).length > 0) { // at least one field was invalid
    throw badRequest('Some fields are invalid.', errors); // send all problems at once
  } // end of the error check
  return clean; // everything was fine
} // end of validate

/**
 * Validate a numeric route parameter such as the 5 in /zones/5.
 * @param {string} value the raw parameter text
 * @returns {number} the id as a number
 */
export function idParam(value) { // shared by all "/:id" routes
  return validate({ id: value }, { id: { type: 'int', required: true, min: 1, max: 2147483647 } }).id; // positive 32-bit integer
} // end of idParam
