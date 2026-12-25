/**
 * Status badge: color + symbol + text. Color is never the only indicator,
 * so the status is readable for color-blind users and screen readers.
 */
import { t } from '../i18n/i18n.js';
import { el } from '../utils/dom.js';

export const STATUS_SYMBOLS = {
  free: '✓',
  crowded: '◐',
  full: '✕',
  closed: '⊘', // ramp down
  unknown: '?',
};

export function statusBadge(status) {
  const safe = STATUS_SYMBOLS[status] ? status : 'unknown';
  return el(
    'span',
    { class: `status status--${safe}` },
    el('span', { class: 'status__icon', 'aria-hidden': 'true' }, STATUS_SYMBOLS[safe]),
    t(`status.${safe}`),
  );
}

/** Small tag for zone type (free/paid/private) and the accessible marker. */
export function typeTag(type) {
  return el('span', { class: `tag tag--${type}` }, t(`zoneType.${type}`));
}

export function accessibleTag() {
  return el(
    'span',
    { class: 'tag tag--accessible' },
    el('span', { 'aria-hidden': 'true' }, '♿ '),
    t('panel.accessible'),
  );
}
