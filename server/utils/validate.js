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
 * - Works for JSON bodies and query strings. In query strings every value
 *   arrives as a string, so numbers and booleans are parsed.
 *
 * Supported types: string, email, int, number, bool, enum, enumList,
 * time ("HH:MM", new in 2.1) and datetime (ISO 8601, new in 2.1).
 *
 * Uses: server/utils/httpError.js
 * Used by: server/controllers/adminController.js, server/controllers/alertsController.js,
 *    server/controllers/authController.js, server/controllers/dashboardController.js,
 *    server/controllers/leavingController.js, server/controllers/payPointsController.js,
 *    server/controllers/problemReportsController.js,
 *    server/controllers/rampSchedulesController.js,
 *    server/controllers/statusReportsController.js, server/controllers/usersController.js,
 *    server/controllers/zonesController.js, tests/unit/server-utils.test.js
 */
import { badRequest } from './httpError.js'; // creates the 400 error; from httpError.js. import { a } from file = take the part with the name a out of that file

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/; // a regular expression, written between two slashes. ^ = start, [^\s@]+ = one or more characters that are neither a space nor @, then @, then the same again, \. = a real dot, and $ = end. /.../ = a pattern that a text can be compared with
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/; // ( | ) means "either or": 00-19 or 20-23, then a colon, then 00-59. \d is any digit. const = a name whose value is set once
const ISO_DATETIME_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?(Z|[+-]\d{2}:\d{2})$/; // \d{4} means exactly four digits and "?" means optional: year-month-day, the letter T, hours:minutes, optional seconds and fractions, and at the end Z (= UTC) or an offset such as +01:00

/**
 * Is a value "empty" (missing, null, or only spaces)?
 * @param {*} value any input value
 * @returns {boolean} true when there is nothing to validate
 */
function isEmpty(value) { // private helper; validate() below uses it to choose between "required" and "use the default"
  return value === undefined || value === null || (typeof value === 'string' && value.trim() === ''); // "||" = or: missing, null, or a text of which nothing remains after trim(). typeof is checked first, because only texts have trim(). || = or. && = and
} // end of isEmpty: } ends the function isEmpty

/**
 * Validate one value against one rule.
 * @param {*} raw the incoming value
 * @param {object} rule the schema rule, e.g. { type: 'int', min: 1 }
 * @returns {[any, string|null]} [cleanValue, errorReason or null]
 */
function checkField(raw, rule) { // private helper; validate() calls it once per field. Returns two values in an array: the clean value and the reason for an error; one of them is always null
  switch (rule.type) { // switch jumps to the "case" that equals rule.type
    case 'string': // no "break" or "return" here, so a string continues with the block of 'email', which handles both
    case 'email': { // the { } around a case give its variables their own space
      if (typeof raw !== 'string') return [null, 'invalid']; // a JSON body can contain numbers or objects where we expect text; typeof tells what it really is. !== = is not the same. return = the result of the function
      if (raw.includes('\u0000')) return [null, 'invalid']; // 2.6: \u0000 is the invisible character number zero. PostgreSQL cannot store it, and without this line the answer would be a server error (500). .includes() = is it in there?. if (condition) = do it only when the condition is true
      let value = raw.trim(); // "let" because the value may change below; trim() removes spaces at both ends. let = a name whose value may change later. .trim() cuts off spaces at both ends
      if (rule.type === 'email') { // only for the type 'email'. === = is exactly the same
        value = value.toLowerCase(); // "Ana@Mail.com" and "ana@mail.com" must be the same account. .toLowerCase() makes small letters
        if (!EMAIL_RE.test(value) || value.length > 254) return [null, 'invalid_email']; // test() is true when the text fits the pattern; 254 is the longest possible e-mail address and the size of the column in db/schema.sql. .test() = does the text fit the pattern?. ! = not
      } // end of e-mail rules: } ends the "if" part
      if (rule.min && value.length < rule.min) return [null, 'too_short']; // the first part checks whether the rule has a minimum at all
      if (rule.max && value.length > rule.max) return [null, 'too_long']; // the same for the maximum
      return [value, null]; // everything fits: the clean text, and no error
    } // end of string/email: } ends the block
    case 'int': // 'int' continues with the block of 'number'
    case 'number': { // both kinds of numbers
      const value = typeof raw === 'number' ? raw : Number(String(raw).trim()); // a real number stays as it is; anything else becomes text, loses its spaces and is converted. "abc" gives NaN ("not a number"). a ? b : c = if a is true take b, otherwise c. Number() makes a number out of text
      if (!Number.isFinite(value)) return [null, 'not_a_number']; // isFinite is false for NaN and for infinity. Number.isFinite = is it a real number?
      if (rule.type === 'int' && !Number.isInteger(value)) return [null, 'not_an_integer']; // 1.5 is allowed for 'number' but not for 'int'. Number.isInteger = is it a whole number?
      if (rule.min !== undefined && value < rule.min) return [null, 'too_small']; // "!== undefined" and not just "if (rule.min)", because the minimum 0 would count as false
      if (rule.max !== undefined && value > rule.max) return [null, 'too_large']; // the same for the maximum
      return [value, null]; // the number is fine
    } // end of int/number: } ends the block
    case 'bool': { // yes/no values
      if (raw === true || raw === 'true' || raw === '1') return [true, null]; // JSON sends a real true, address parameters send text; all three forms mean "yes"
      if (raw === false || raw === 'false' || raw === '0') return [false, null]; // and these mean "no"
      return [null, 'invalid']; // anything else, e.g. "maybe", is refused
    } // end of bool: } ends the block
    case 'enum': { // "enum" = one value from a fixed list, e.g. 'free' from ['free', 'crowded', 'full', 'closed']
      return rule.values.includes(raw) ? [raw, null] : [null, 'invalid_choice']; // includes() looks for the value in the rule's list
    } // end of enum: } ends the block
    case 'enumList': { // several values from a fixed list, e.g. the zone types in the map's filter
      const list = Array.isArray(raw) ? raw : String(raw).split(',').map((s) => s.trim()).filter(Boolean); // an array stays an array; "free,paid" is cut at the commas, each piece loses its spaces, and filter(Boolean) throws empty pieces away. Array.isArray = is it a list?. String() makes text out of a value
      if (!list.every((v) => rule.values.includes(v))) return [null, 'invalid_choice']; // every() is true only if the test is true for all items; "!" turns it around. (x) => y = a short function: it gets x and gives back y
      return [[...new Set(list)], null]; // a Set keeps each value once; "[...]" turns it back into an array. The outer [ , null] is the pair "value, no error". ... = copy all parts into here. new Set() = a list in which every value exists only once
    } // end of enumList: } ends the block
    case 'time': { // 2.1: a clock time such as "08:30", used for the ramp's timetable
      if (typeof raw !== 'string') return [null, 'invalid_time']; // numbers or objects are refused
      const value = raw.trim(); // remove spaces at both ends
      if (rule.allowMidnightEnd && value === '24:00') return [value, null]; // "24:00" is not a normal clock time but useful as "until midnight"; only allowed if the rule says so (rampSchedulesController.js)
      return TIME_RE.test(value) ? [value, null] : [null, 'invalid_time']; // must fit the pattern from the top of the file
    } // end of time: } ends the block
    case 'datetime': { // 2.1: used for the start and end of an announcement (alertsController.js)
      if (typeof raw !== 'string' || !ISO_DATETIME_RE.test(raw.trim())) return [null, 'invalid_date']; // "||": not a text, or a text in the wrong form
      const date = new Date(raw.trim()); // create a Date object, which can be compared and given to the database. new Date() = a moment in time
      return Number.isNaN(date.getTime()) ? [null, 'invalid_date'] : [date, null]; // getTime() is NaN for dates that do not exist; the pattern alone cannot find those
    } // end of datetime: } ends the block
    default: // none of the cases fits: a mistake in our own code, not in the visitor's input
      throw new Error(`Unknown validation type: ${rule.type}`); // stop with a clear message, so that the developer notices it at the first try. throw = stop here and report an error. new = make a new object of this kind
  } // end of switch: } ends the switch
} // end of checkField: } ends the function checkField

/**
 * Validate an input object against a schema.
 * @param {object} input  e.g. req.body or req.query
 * @param {object} schema { fieldName: rule, ... }
 * @returns {object} a new object with the clean values
 * @throws {HttpError} 400 with details { field: reason } when something is invalid
 * Used by: server/controllers/adminController.js, server/controllers/alertsController.js,
 *    server/controllers/authController.js, server/controllers/dashboardController.js,
 *    server/controllers/leavingController.js, server/controllers/payPointsController.js,
 *    server/controllers/problemReportsController.js,
 *    server/controllers/rampSchedulesController.js,
 *    server/controllers/statusReportsController.js, server/controllers/usersController.js,
 *    server/controllers/zonesController.js, tests/unit/server-utils.test.js
 */
export function validate(input, schema) { // the only exported main function; every controller that receives input calls it first. export = other files may import it
  const source = input ?? {}; // "??": if there is no body at all, continue with an empty object, so that "required" fields are reported properly. ?? = take the value on the right if the left one is missing (null or undefined)
  const clean = {}; // only checked values are copied into this new object
  const errors = {}; // collects all problems, so that a form can show them all at once

  for (const [field, rule] of Object.entries(schema)) { // Object.entries turns the rules into pairs [name, rule]; the loop follows OUR list, so extra fields sent by an attacker (e.g. role: 'admin') are never looked at. for (... of list) = do this once for every element
    const raw = source[field]; // square brackets read the property whose name is stored in "field"
    if (isEmpty(raw)) { // nothing was sent for this field
      if (rule.required) errors[field] = 'required'; // a required field is missing: note the reason
      else clean[field] = rule.default ?? null; // an optional field gets the default from its rule, or null
      continue; // skip the type check and go on with the next field
    } // end of the empty case: } ends the "if" part
    const [value, error] = checkField(raw, rule); // call the function above and take its two results apart. [a, b] = takes the first and the second element out of a list
    if (error) errors[field] = error; // a text here means there was a problem
    else clean[field] = value; // no problem: keep the clean value
  } // end of the loop over fields: } ends the loop

  if (Object.keys(errors).length > 0) { // Object.keys gives the names of all noted problems
    throw badRequest('Some fields are invalid.', errors); // stop here; errorHandler.js turns this into a 400 answer with the reasons per field, and the frontend shows them (components/FormErrors.jsx)
  } // end of the error check: } ends the "if" part
  return clean; // only clean values leave this function
} // end of validate: } ends the function validate

/**
 * Validate a numeric route parameter such as the 5 in /zones/5.
 * @param {string} value the raw parameter text
 * @returns {number} the id as a number
 * Used by: server/controllers/alertsController.js, server/controllers/payPointsController.js,
 *    server/controllers/problemReportsController.js, server/controllers/rampSchedulesController.js,
 *    server/controllers/statusReportsController.js, server/controllers/zonesController.js
 */
export function idParam(value) { // used by every route that has ":id" in its address
  return validate({ id: value }, { id: { type: 'int', required: true, min: 1, max: 2147483647 } }).id; // reuse validate() with one field and take ".id" from the result. 2147483647 is the largest number that fits PostgreSQL's INTEGER type
} // end of idParam: } ends the function idParam
