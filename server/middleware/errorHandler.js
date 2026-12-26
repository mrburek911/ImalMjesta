/**
 * errorHandler.js - central error handling. Every error in the API ends up
 * here and is sent in the same JSON shape:  { error: { code, message, details? } }
 *
 * Uses: server/utils/httpError.js
 * Used by: server/app.js
 */
import { HttpError } from '../utils/httpError.js'; // our own error class from utils/httpError.js; needed below to recognise errors that we threw on purpose. import { a } from file = take the part with the name a out of that file

/**
 * Handler for an unknown /api/* route: always a JSON 404.
 * Used by: server/app.js
 */
export function apiNotFound(_req, res) { // app.js registers it after all API routes, so it only runs when no route has answered. "_req" is not used. export = other files may import it
  res.status(404).json({ error: { code: 'NOT_FOUND', message: 'API route not found.' } }); // status(404) sets the number, json(...) turns the object into JSON text and sends it. Without this function the visitor would get the HTML page instead. .json() sends or reads an object as JSON text
} // end of apiNotFound: } ends the function apiNotFound

// PostgreSQL error codes mapped to friendly API errors, so a database rule
// that slips past validation still gives a 4xx answer, not a 500.
const PG_ERRORS = { // an object used as a table: the key is PostgreSQL's error number, the value an array with [HTTP status, our code, message]. const = a name whose value is set once
  '23505': [409, 'ALREADY_EXISTS', 'This record already exists.'], // 23505 = a value that must be unique exists already
  '23503': [400, 'INVALID_REFERENCE', 'A referenced record does not exist.'], // 23503 = a foreign key points to a row that does not exist, e.g. a zone deleted a moment ago
  '23514': [400, 'VALIDATION_ERROR', 'A value is not allowed.'], // 23514 = a CHECK rule in db/schema.sql was broken
  '22P02': [400, 'VALIDATION_ERROR', 'A value has the wrong format.'], // 22P02 = a text could not be converted, e.g. letters where a number is needed
}; // end of PG_ERRORS: } ends the object, the semicolon ends the command

/**
 * Express error handler. Express recognises it by its 4 parameters, so
 * "_next" must stay even though it is not used.
 * Used by: server/app.js
 */
export function errorHandler(err, req, res, _next) { // all four inputs are required: Express counts them and treats the function as an error handler only when there are four
  if (err instanceof HttpError) { // instanceof asks "was this created from our class?"; if yes, status and code are already right. if (condition) = do it only when the condition is true
    return res.status(err.status).json({ // answer with the error's own status and leave the function. return = the result of the function
      error: { code: err.code, message: err.message, ...(err.details && { details: err.details }) }, // the common shape of all API errors. "...(a && b)" copies b only if a exists: "details" appears only when there are field errors, e.g. { email: 'required' }. ... = copy all parts into here
    }); // end of json: } ends the object, ) ends json(, the semicolon ends the command
  } // end of the HttpError case: } ends the "if" part

  if (err.type === 'entity.parse.failed') { // express.json() in app.js sets this type when the body is not proper JSON. === = is exactly the same
    return res.status(400).json({ error: { code: 'INVALID_JSON', message: 'Request body is not valid JSON.' } }); // 400 = the request is wrong
  } // end of the JSON case: } ends the "if" part
  if (err.type === 'entity.too.large') { // set by express.json() when the body is larger than the 20 kB allowed in app.js
    return res.status(413).json({ error: { code: 'PAYLOAD_TOO_LARGE', message: 'Request body is too large.' } }); // 413 = too large
  } // end of the size case: } ends the "if" part

  // Errors from Express itself carry a 4xx status that is safe to show.
  if (err.expose && err.status >= 400 && err.status < 500) { // "expose" is a flag from Express that says the message contains nothing secret; the two comparisons limit it to 400-499, the visitor's mistakes. && = and. >= = bigger or equal
    const code = err.status === 404 ? 'NOT_FOUND' : 'BAD_REQUEST'; // "condition ? a : b": one code for "not found", another one for everything else
    return res.status(err.status).json({ error: { code, message: err.message } }); // send Express's own status and message
  } // end of the Express case: } ends the "if" part
  // A 404 with expose: false (e.g. from a file server; its message may contain
  // server paths): answer 404 with our own message - never the original one.
  if (err.status === 404) { // a "not found" whose message might show folders of the server
    return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Not found.' } }); // so the original message is replaced by a neutral one
  } // end of the hidden-404 case: } ends the "if" part

  if (err.code && PG_ERRORS[err.code]) { // both must be true: the error has a code, and our table above knows it. The square brackets look the code up
    const [status, code, message] = PG_ERRORS[err.code]; // "destructuring": the three items of the array get names in one step. [a, b] = takes the first and the second element out of a list
    return res.status(status).json({ error: { code, message } }); // answer with the friendly version instead of the database's text
  } // end of the database case: } ends the "if" part

  // Anything else is a bug: log the details, but never show them to the user.
  console.error(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl}`, err); // everything that arrives here is unexpected: write the time (ISO format), the method, the address and the whole error to the server's log. .toISOString() = the moment as text in world time. new Date() = a moment in time
  res.status(500).json({ error: { code: 'SERVER_ERROR', message: 'Something went wrong. Please try again.' } }); // the visitor only learns that something went wrong; details would help attackers
} // end of errorHandler: } ends the function errorHandler
