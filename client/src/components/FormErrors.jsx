/**
 * FormErrors.jsx - accessible form errors:
 *  - a summary box at the top of the form gets focus and is announced;
 *  - each invalid field gets aria-invalid="true" and its message is linked
 *    with aria-describedby, so screen readers read it with the field.
 *
 * `error` is an ApiError (or the same shape): { code, details: { field: reason } }.
 * Field names in `details` match the API field names.
 */
import { useEffect, useRef } from 'react'; // React hooks
import { useI18n } from '../i18n/I18nContext.jsx'; // translations
import useFormat from '../hooks/useFormat.js'; // error messages

/**
 * The reason key for one field ("too_short" ...), or null.
 * @param {object|null} error the ApiError
 * @param {string} name the field name
 * @returns {string|null} the reason
 */
export function fieldReason(error, name) { // used below and by forms
  return error?.details?.[name] ?? null; // the reason, or null
} // end of fieldReason

/**
 * Props for an input: id, name, aria-invalid and aria-describedby (hint + error).
 * Usage: <input {...fieldProps('email', error, 'email-hint')} />
 * @param {string} name the API field name
 * @param {object|null} error the ApiError
 * @param {string} [hintId] id of a hint text under the field
 * @param {string} [id] the input's id (default: the name)
 * @returns {object} props for the input
 */
export function fieldProps(name, error, hintId, id = name) { // used by every form field
  const invalid = !!fieldReason(error, name); // does this field have an error?
  const describedBy = [hintId, invalid ? `${id}-error` : null].filter(Boolean).join(' '); // hint and/or error ids
  return { // the props
    id, // links the <label htmlFor>
    name, // the field name
    'aria-invalid': invalid || undefined, // "true" only when invalid
    'aria-describedby': describedBy || undefined, // only when there is something to describe
  }; // end of the props
} // end of fieldProps

/**
 * The message under a field (renders nothing when the field is valid).
 * @param {{name: string, error: object|null, id?: string}} props field name, error, input id
 */
export function FieldError({ name, error, id = name }) { // placed under each field
  const { t } = useI18n(); // translate function
  const reason = fieldReason(error, name); // the reason, or null
  if (!reason) return null; // valid: draw nothing
  return ( // what this component draws
    <p id={`${id}-error`} className="field-error">{/* the id is referenced by aria-describedby */}
      {t(`form.${reason}`)}{/* e.g. "This field is required." */}
    </p> // end of the message
  ); // end of return
} // end of FieldError

/**
 * Summary at the top of a form. Shows "please correct the fields" when
 * there are field errors for this form, otherwise the translated error.
 * @param {{error: object|null, fields?: string[]}} props the error and the field names this form shows
 */
export function FormErrorSummary({ error, fields = [] }) { // placed at the top of each form
  const { t } = useI18n(); // translate function
  const { errorMessage } = useFormat(); // translate error codes
  const ref = useRef(null); // the box, so it can receive focus

  useEffect(() => { // every time a new error arrives ...
    if (error) ref.current?.focus(); // ... move focus to the summary
  }, [error]); // when the error changes

  if (!error) return null; // no error: draw nothing
  const hasFieldErrors = fields.some((name) => fieldReason(error, name)); // does any shown field have an error?
  return ( // what this component draws
    <div ref={ref} className="form-error" role="alert" tabIndex={-1}>{/* role=alert: announced at once; tabIndex -1: focusable by code */}
      {hasFieldErrors ? t('form.errorSummary') : errorMessage(error)}{/* the summary or the error */}
    </div> // end of the box
  ); // end of return
} // end of FormErrorSummary
