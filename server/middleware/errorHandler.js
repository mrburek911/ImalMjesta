/**
 * errorHandler.js - central error handling. Every error in the API ends up
 * here and is sent in the same JSON shape:  { error: { code, message, details? } }
 */
import multer from 'multer'; // upload library (to recognise its errors)
import { HttpError } from '../utils/httpError.js'; // our own error class

/** Handler for an unknown /api/* route: always a JSON 404. */
export function apiNotFound(_req, res) { // placed after all API routes
  res.status(404).json({ error: { code: 'NOT_FOUND', message: 'API route not found.' } }); // JSON, not the React page
} // end of apiNotFound

// PostgreSQL error codes mapped to friendly API errors, so a database rule
// that slips past validation still gives a 4xx answer, not a 500.
const PG_ERRORS = { // code -> [HTTP status, our code, message]
  '23505': [409, 'ALREADY_EXISTS', 'This record already exists.'], // unique rule broken
  '23503': [400, 'INVALID_REFERENCE', 'A referenced record does not exist.'], // foreign key rule broken
  '23514': [400, 'VALIDATION_ERROR', 'A value is not allowed.'], // CHECK rule broken
  '22P02': [400, 'VALIDATION_ERROR', 'A value has the wrong format.'], // text could not be converted
}; // end of PG_ERRORS

/**
 * Express error handler. Express recognises it by its 4 parameters, so
 * "_next" must stay even though it is not used.
 */
export function errorHandler(err, req, res, _next) { // registered last in app.js
  if (err instanceof HttpError) { // our own, expected errors
    return res.status(err.status).json({ // send status and JSON
      error: { code: err.code, message: err.message, ...(err.details && { details: err.details }) }, // add details only if present
    }); // end of json
  } // end of the HttpError case

  if (err instanceof multer.MulterError) { // upload errors (file too large, too many files ...)
    const code = err.code === 'LIMIT_FILE_SIZE' ? 'FILE_TOO_LARGE' : 'UPLOAD_ERROR'; // pick our code
    return res.status(400).json({ error: { code, message: err.message } }); // 400 Bad Request
  } // end of the multer case

  if (err.type === 'entity.parse.failed') { // the request body was not valid JSON
    return res.status(400).json({ error: { code: 'INVALID_JSON', message: 'Request body is not valid JSON.' } }); // 400
  } // end of the JSON case
  if (err.type === 'entity.too.large') { // the request body was larger than allowed
    return res.status(413).json({ error: { code: 'PAYLOAD_TOO_LARGE', message: 'Request body is too large.' } }); // 413
  } // end of the size case

  // Errors from Express itself carry a 4xx status that is safe to show.
  if (err.expose && err.status >= 400 && err.status < 500) { // "expose" means the message is safe for users
    const code = err.status === 404 ? 'NOT_FOUND' : 'BAD_REQUEST'; // choose our code
    return res.status(err.status).json({ error: { code, message: err.message } }); // send it
  } // end of the Express case
  // 2.2 fix: a missing file under /uploads comes from the static file server
  // with status 404 but expose: false (its message contains server paths).
  // Answer 404 with our own message - never the original one.
  if (err.status === 404) { // e.g. a deleted photo
    return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Not found.' } }); // safe, generic text
  } // end of the hidden-404 case

  if (err.code && PG_ERRORS[err.code]) { // a known database error
    const [status, code, message] = PG_ERRORS[err.code]; // look up the mapping
    return res.status(status).json({ error: { code, message } }); // send the friendly version
  } // end of the database case

  // Anything else is a bug: log the details, but never show them to the user.
  console.error(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl}`, err); // time, method, address and error
  res.status(500).json({ error: { code: 'SERVER_ERROR', message: 'Something went wrong. Please try again.' } }); // generic answer
} // end of errorHandler
