/**
 * Client-side checks that mirror the server rules, for instant feedback.
 * The server ALWAYS validates again - these are only a convenience.
 */
export const MAX_PHOTO_BYTES = 3 * 1024 * 1024;
export const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

/** Create an error object shaped like an ApiError, for showFormError(). */
export function badRequestError(code, details) {
  return { status: 400, code, details };
}
