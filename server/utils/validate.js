/**
 * Tiny input validator (no external library, keeps dependencies minimal).
 *
 * Usage:
 *   const data = validate(req.body, {
 *     email: { type: 'email', required: true },
 *     price: { type: 'number', min: 0, max: 100 },
 *   });
 *
 * - Returns a NEW object containing only the fields in the schema
 *   (unknown fields are dropped, so clients cannot sneak in e.g. "role").
 * - Throws a 400 HttpError with `details: { field: reason }` on failure.
 *   `reason` is a short key ("required", "too_short", ...) that the
 *   frontend can translate.
 * - Works for JSON bodies, query strings and multipart forms, where every
 *   value arrives as a string, so numbers and booleans are parsed.
 */
import { badRequest } from './httpError.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isEmpty(value) {
  return value === undefined || value === null || (typeof value === 'string' && value.trim() === '');
}

/** Validate one value. Returns [cleanValue, errorReason|null]. */
function checkField(raw, rule) {
  switch (rule.type) {
    case 'string':
    case 'email': {
      if (typeof raw !== 'string') return [null, 'invalid'];
      let value = raw.trim();
      if (rule.type === 'email') {
        value = value.toLowerCase();
        if (!EMAIL_RE.test(value) || value.length > 254) return [null, 'invalid_email'];
      }
      if (rule.min && value.length < rule.min) return [null, 'too_short'];
      if (rule.max && value.length > rule.max) return [null, 'too_long'];
      return [value, null];
    }
    case 'int':
    case 'number': {
      const value = typeof raw === 'number' ? raw : Number(String(raw).trim());
      if (!Number.isFinite(value)) return [null, 'not_a_number'];
      if (rule.type === 'int' && !Number.isInteger(value)) return [null, 'not_an_integer'];
      if (rule.min !== undefined && value < rule.min) return [null, 'too_small'];
      if (rule.max !== undefined && value > rule.max) return [null, 'too_large'];
      return [value, null];
    }
    case 'bool': {
      if (raw === true || raw === 'true' || raw === '1') return [true, null];
      if (raw === false || raw === 'false' || raw === '0') return [false, null];
      return [null, 'invalid'];
    }
    case 'enum': {
      return rule.values.includes(raw) ? [raw, null] : [null, 'invalid_choice'];
    }
    case 'enumList': {
      // Accepts an array or a comma-separated string ("free,paid").
      const list = Array.isArray(raw) ? raw : String(raw).split(',').map((s) => s.trim()).filter(Boolean);
      if (!list.every((v) => rule.values.includes(v))) return [null, 'invalid_choice'];
      return [[...new Set(list)], null];
    }
    default:
      throw new Error(`Unknown validation type: ${rule.type}`);
  }
}

export function validate(input, schema) {
  const source = input ?? {};
  const clean = {};
  const errors = {};

  for (const [field, rule] of Object.entries(schema)) {
    const raw = source[field];
    if (isEmpty(raw)) {
      if (rule.required) errors[field] = 'required';
      else clean[field] = rule.default ?? null;
      continue;
    }
    const [value, error] = checkField(raw, rule);
    if (error) errors[field] = error;
    else clean[field] = value;
  }

  if (Object.keys(errors).length > 0) {
    throw badRequest('Some fields are invalid.', errors);
  }
  return clean;
}

/** Validate a numeric route parameter such as /zones/:id. */
export function idParam(value) {
  return validate({ id: value }, { id: { type: 'int', required: true, min: 1, max: 2147483647 } }).id;
}
