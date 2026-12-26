/**
 * Accessible form errors (same behaviour as v1.0):
 *  - a summary box at the top of the form gets focus and is announced;
 *  - each invalid field gets aria-invalid="true" and its message is linked
 *    with aria-describedby, so screen readers read it with the field.
 *
 * `error` is an ApiError (or the same shape): { code, details: { field: reason } }.
 * Field names in `details` match the API field names.
 */
import { useEffect, useRef } from 'react';
import { useI18n } from '../i18n/I18nContext.jsx';
import useFormat from '../hooks/useFormat.js';

/** The reason key for one field ("too_short"...), or null. */
export function fieldReason(error, name) {
  return error?.details?.[name] ?? null;
}

/**
 * Props for an input: id, aria-invalid and aria-describedby (hint + error).
 * Usage: <input {...fieldProps('email', error, 'email-hint')} />
 */
export function fieldProps(name, error, hintId, id = name) {
  const invalid = !!fieldReason(error, name);
  const describedBy = [hintId, invalid ? `${id}-error` : null].filter(Boolean).join(' ');
  return {
    id,
    name,
    'aria-invalid': invalid || undefined,
    'aria-describedby': describedBy || undefined,
  };
}

/** The message under a field (renders nothing when the field is valid). */
export function FieldError({ name, error, id = name }) {
  const { t } = useI18n();
  const reason = fieldReason(error, name);
  if (!reason) return null;
  return (
    <p id={`${id}-error`} className="field-error">
      {t(`form.${reason}`)}
    </p>
  );
}

/**
 * Summary at the top of a form. Shows "please correct the fields" when
 * there are field errors for this form, otherwise the translated error.
 * `fields` lists the field names this form shows.
 */
export function FormErrorSummary({ error, fields = [] }) {
  const { t } = useI18n();
  const { errorMessage } = useFormat();
  const ref = useRef(null);

  // Move focus to the summary every time a new error arrives.
  useEffect(() => {
    if (error) ref.current?.focus();
  }, [error]);

  if (!error) return null;
  const hasFieldErrors = fields.some((name) => fieldReason(error, name));
  return (
    <div ref={ref} className="form-error" role="alert" tabIndex={-1}>
      {hasFieldErrors ? t('form.errorSummary') : errorMessage(error)}
    </div>
  );
}
