/**
 * HttpError carries an HTTP status plus a machine-readable `code`.
 *
 * Controllers `throw new HttpError(...)`; the central error handler turns it
 * into the JSON shape every API error uses:
 *   { "error": { "code": "VALIDATION_ERROR", "message": "...", "details": {...} } }
 *
 * The frontend translates `code` (and detail keys) via i18n, so messages
 * here are short English fallbacks for developers.
 */
export class HttpError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export const badRequest = (message, details) =>
  new HttpError(400, 'VALIDATION_ERROR', message, details);
export const unauthorized = (message = 'Please log in.') =>
  new HttpError(401, 'UNAUTHORIZED', message);
export const forbidden = (message = 'You are not allowed to do this.') =>
  new HttpError(403, 'FORBIDDEN', message);
export const notFound = (message = 'Not found.') =>
  new HttpError(404, 'NOT_FOUND', message);
export const conflict = (code, message) => new HttpError(409, code, message);
export const tooMany = (code, message) => new HttpError(429, code, message);
