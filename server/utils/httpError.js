/**
 * httpError.js - an Error that carries an HTTP status and a machine-readable code.
 *
 * Controllers `throw new HttpError(...)` (or use the shortcuts below); the
 * central error handler turns it into the JSON shape every API error uses:
 *   { "error": { "code": "VALIDATION_ERROR", "message": "...", "details": {...} } }
 *
 * The frontend translates `code` (and the detail reasons), so the messages
 * here are short English fallbacks for developers.
 *
 * Uses: no other file of the project
 * Used by: server/controllers/adminController.js, server/controllers/alertsController.js,
 *    server/controllers/authController.js, server/controllers/payPointsController.js,
 *    server/controllers/problemReportsController.js,
 *    server/controllers/rampSchedulesController.js,
 *    server/controllers/statusReportsController.js, server/controllers/usersController.js,
 *    server/controllers/zonesController.js, server/middleware/auth.js,
 *    server/middleware/errorHandler.js, server/utils/validate.js
 */
export class HttpError extends Error { // "extends Error": our class can do everything a normal JavaScript error can, and adds three values. errorHandler.js recognises it with instanceof. export = other files may import it. Used by authController.js, payPointsController.js, rampSchedulesController.js, usersController.js, errorHandler.js
  /**
   * @param {number} status  HTTP status code, e.g. 400
   * @param {string} code    short code the frontend translates, e.g. 'VALIDATION_ERROR'
   * @param {string} message English text for developers
   * @param {object} [details] optional per-field reasons, e.g. { email: 'required' }
   */
  constructor(status, code, message, details) { // the constructor runs when somebody writes "new HttpError(...)" and receives the four values
    super(message); // super(...) calls the constructor of Error; this must come first and stores the message
    this.status = status; // "this" is the new error object; keep the HTTP status in it
    this.code = code; // keep the short code; the frontend looks it up in client/src/i18n under "errors"
    this.details = details; // keep the reasons per field; undefined when there are none
  } // end of constructor: } ends the function
} // end of HttpError: } ends the class

/**
 * 400: some input fields are invalid.
 * Used by: server/controllers/adminController.js, server/controllers/alertsController.js,
 *    server/controllers/payPointsController.js,
 *    server/controllers/rampSchedulesController.js,
 *    server/controllers/statusReportsController.js, server/controllers/usersController.js,
 *    server/controllers/zonesController.js, server/utils/validate.js
 */
export const badRequest = (message, details) => // an arrow function in a constant: badRequest('text', {...}) creates the error; the caller throws it. Used by validate.js and several controllers. (x) => y = a short function: it gets x and gives back y. const = a name whose value is set once
  new HttpError(400, 'VALIDATION_ERROR', message, details); // 400 with the fixed code VALIDATION_ERROR; the forms in the frontend show the details next to their fields. new = make a new object of this kind
/**
 * 401: the user must log in first.
 * Used by: server/middleware/auth.js
 */
export const unauthorized = (message = 'Please log in.') => // "message = '...'" is a default text for calls without an input. Used by requireAuth in middleware/auth.js
  new HttpError(401, 'UNAUTHORIZED', message); // 401 means "we do not know who you are"
/**
 * 403: logged in, but not allowed (e.g. a driver opening an admin route).
 * Used by: server/middleware/auth.js
 */
export const forbidden = (message = 'You are not allowed to do this.') => // used by requireRole in middleware/auth.js
  new HttpError(403, 'FORBIDDEN', message); // 403 means "we know who you are, but you may not do this"
/**
 * 404: the requested record does not exist.
 * Used by: server/controllers/alertsController.js, server/controllers/payPointsController.js,
 *    server/controllers/problemReportsController.js, server/controllers/rampSchedulesController.js,
 *    server/controllers/zonesController.js
 */
export const notFound = (message = 'Not found.') => // used by controllers when an id does not exist
  new HttpError(404, 'NOT_FOUND', message); // 404 means "there is no such thing"
/**
 * 409: conflict with existing data (e.g. e-mail already registered).
 * Used by: server/controllers/authController.js
 */
export const conflict = (code, message) => new HttpError(409, code, message); // 409 = conflict; the caller chooses the code, e.g. EMAIL_TAKEN in authController.js
/**
 * 429: too many requests (cooldowns, limits).
 * Used by: server/controllers/problemReportsController.js,
 *    server/controllers/statusReportsController.js
 */
export const tooMany = (code, message) => new HttpError(429, code, message); // 429 = too many; used for the limits per user, e.g. REPORT_COOLDOWN in statusReportsController.js
