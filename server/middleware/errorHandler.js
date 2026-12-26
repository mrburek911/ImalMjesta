/**
 * Central error handling. Every error in the API ends up here and is sent
 * in the same JSON shape:  { error: { code, message, details? } }
 */
import multer from 'multer';
import { HttpError } from '../utils/httpError.js';

/** Unknown /api/* route. */
export function apiNotFound(_req, res) {
  res.status(404).json({ error: { code: 'NOT_FOUND', message: 'API route not found.' } });
}

// Map PostgreSQL error codes to friendly API errors, so a constraint
// violation that slips past validation still yields a 4xx, not a 500.
const PG_ERRORS = {
  '23505': [409, 'ALREADY_EXISTS', 'This record already exists.'],
  '23503': [400, 'INVALID_REFERENCE', 'A referenced record does not exist.'],
  '23514': [400, 'VALIDATION_ERROR', 'A value is not allowed.'],
  '22P02': [400, 'VALIDATION_ERROR', 'A value has the wrong format.'],
};

// eslint-disable-next-line no-unused-vars -- Express needs 4 arguments to treat this as an error handler
export function errorHandler(err, req, res, _next) {
  if (err instanceof HttpError) {
    return res.status(err.status).json({
      error: { code: err.code, message: err.message, ...(err.details && { details: err.details }) },
    });
  }

  // Upload errors from multer (file too large, too many files...)
  if (err instanceof multer.MulterError) {
    const code = err.code === 'LIMIT_FILE_SIZE' ? 'FILE_TOO_LARGE' : 'UPLOAD_ERROR';
    return res.status(400).json({ error: { code, message: err.message } });
  }

  // Malformed JSON body
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: { code: 'INVALID_JSON', message: 'Request body is not valid JSON.' } });
  }
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: { code: 'PAYLOAD_TOO_LARGE', message: 'Request body is too large.' } });
  }

  // Errors from Express itself or its helpers (e.g. a missing upload file)
  // carry a 4xx status that is safe to show.
  if (err.expose && err.status >= 400 && err.status < 500) {
    const code = err.status === 404 ? 'NOT_FOUND' : 'BAD_REQUEST';
    return res.status(err.status).json({ error: { code, message: err.message } });
  }

  if (err.code && PG_ERRORS[err.code]) {
    const [status, code, message] = PG_ERRORS[err.code];
    return res.status(status).json({ error: { code, message } });
  }

  // Anything else is a bug: log it, but never leak internals to the client.
  console.error(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl}`, err);
  res.status(500).json({ error: { code: 'SERVER_ERROR', message: 'Something went wrong. Please try again.' } });
}
