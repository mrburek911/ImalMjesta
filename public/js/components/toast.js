/**
 * Toast messages announced to screen readers via an aria-live region.
 * Usage: showToast(t('panel.reportSent'), 'success')
 */
import { el } from '../utils/dom.js';

const DISPLAY_MS = 5000;

function region() {
  let box = document.getElementById('toast-region');
  if (!box) {
    box = el('div', { id: 'toast-region', class: 'toast-region', 'aria-live': 'polite', role: 'status' });
    document.body.append(box);
  }
  return box;
}

/** type: 'info' | 'success' | 'error' */
export function showToast(message, type = 'info') {
  const toast = el('div', { class: `toast toast--${type}` }, message);
  region().append(toast);
  setTimeout(() => toast.remove(), DISPLAY_MS);
}
