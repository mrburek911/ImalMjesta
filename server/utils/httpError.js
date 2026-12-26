/**
 * httpError.js - an Error that carries an HTTP status and a machine-readable code.
 *
 * Controllers `throw new HttpError(...)` (or use the shortcuts below); the
 * central error handler turns it into the JSON shape every API error uses:
 *   { "error": { "code": "VALIDATION_ERROR", "message": "...", "details": {...} } }
 *
 * The frontend translates `code` (and the detail reasons), so the messages
 * here are short English fallbacks for developers.
 */
export class HttpError extends Error { // a normal Error plus extra fields
  /**
   * @param {number} status  HTTP status code, e.g. 400
   * @param {string} code    short code the frontend translates, e.g. 'VALIDATION_ERROR'
   * @param {string} message English text for developers
   * @param {object} [details] optional per-field reasons, e.g. { email: 'required' }
   */
  constructor(status, code, message, details) { // runs when "new HttpError(...)" is called
    super(message); // let Error store the message (and the stack trace)
    this.status = status; // remember the HTTP status
    this.code = code; // remember the machine-readable code
    this.details = details; // remember the field details (may be undefined)
  } // end of constructor
} // end of HttpError

/** 400: some input fields are invalid. */
export const badRequest = (message, details) => // arrow function returning a new error
  new HttpError(400, 'VALIDATION_ERROR', message, details); // validation errors always use this code
/** 401: the user must log in first. */
export const unauthorized = (message = 'Please log in.') => // default message if none is given
  new HttpError(401, 'UNAUTHORIZED', message); // not logged in
/** 403: logged in, but not allowed (e.g. a driver opening an admin route). */
export const forbidden = (message = 'You are not allowed to do this.') => // default message
  new HttpError(403, 'FORBIDDEN', message); // wrong role
/** 404: the requested record does not exist. */
export const notFound = (message = 'Not found.') => // default message
  new HttpError(404, 'NOT_FOUND', message); // missing record
/** 409: conflict with existing data (e.g. e-mail already registered). */
export const conflict = (code, message) => new HttpError(409, code, message); // caller chooses the code
/** 429: too many requests (cooldowns, limits). */
export const tooMany = (code, message) => new HttpError(429, code, message); // caller chooses the code
