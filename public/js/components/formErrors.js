/**
 * Accessible form error display.
 *
 * - Each invalid field gets aria-invalid="true" and an error message linked
 *   with aria-describedby, so screen readers read the error with the field.
 * - A summary box at the top of the form receives focus.
 * API field names (details keys) must match the input `name` attributes.
 */
import { t } from '../i18n/i18n.js';
import { el } from '../utils/dom.js';
import { errorMessage } from '../utils/format.js';

export function clearFormErrors(form) {
  form.querySelectorAll('.field-error, .form-error').forEach((node) => node.remove());
  form.querySelectorAll('[aria-invalid]').forEach((input) => {
    input.removeAttribute('aria-invalid');
    const ids = (input.getAttribute('aria-describedby') ?? '').split(' ').filter((id) => !id.endsWith('-error'));
    if (ids.length) input.setAttribute('aria-describedby', ids.join(' '));
    else input.removeAttribute('aria-describedby');
  });
}

/** Show an ApiError on a form: field errors when available, else one message. */
export function showFormError(form, err) {
  clearFormErrors(form);
  const details = err?.details ?? {};
  let fieldCount = 0;

  for (const [name, reason] of Object.entries(details)) {
    const input = form.elements.namedItem(name);
    if (!input || !(input instanceof HTMLElement) || !input.id) continue;
    fieldCount += 1;
    const errorId = `${input.id}-error`;
    input.setAttribute('aria-invalid', 'true');
    input.setAttribute('aria-describedby', `${input.getAttribute('aria-describedby') ?? ''} ${errorId}`.trim());
    const target = input.closest('.field') ?? input.parentElement;
    target.append(el('p', { id: errorId, class: 'field-error' }, t(`form.${reason}`)));
  }

  const summary = el(
    'div',
    { class: 'form-error', role: 'alert', tabindex: '-1' },
    fieldCount > 0 ? t('form.errorSummary') : errorMessage(err),
  );
  form.prepend(summary);
  summary.focus();
}
