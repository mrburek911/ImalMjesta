/**
 * Zone details block, shared by the map side panel and the zone page.
 *
 * Purely presentational: it receives data and callbacks and returns a DOM
 * node. All API calls happen in the page that uses it. (This maps directly
 * to a React component: <ZoneDetails zone user onReport onLeaving />.)
 */
import { t } from '../i18n/i18n.js';
import { el } from '../utils/dom.js';
import { timeAgo, formatPrice, formatTimeLimit, formatPayment } from '../utils/format.js';
import { statusBadge, typeTag, accessibleTag, STATUS_SYMBOLS } from './statusBadge.js';

function infoRow(label, value) {
  return [el('dt', {}, label), el('dd', {}, value)];
}

/** The free/crowded/full buttons + "I'm leaving now". */
function reportActions(zone, { user, onReport, onLeaving }) {
  if (!user) {
    return el(
      'p',
      { class: 'notice' },
      el('a', { href: `/pages/login.html?next=${encodeURIComponent(location.pathname + location.search)}` }, t('nav.login')),
      ' - ',
      t('panel.loginToReport'),
    );
  }

  // "Closed" is only offered for zones with a ramp (the API enforces this too).
  const statuses = zone.hasRamp ? ['free', 'crowded', 'full', 'closed'] : ['free', 'crowded', 'full'];
  const buttons = statuses.map((status) =>
    el(
      'button',
      { type: 'button', class: `btn btn--status btn--${status}`, onclick: (e) => onReport(zone, status, e.currentTarget) },
      el('span', { 'aria-hidden': 'true' }, `${STATUS_SYMBOLS[status]} `),
      t(`status.${status}`),
    ),
  );

  return el(
    'div',
    { class: 'zone-actions' },
    el('fieldset', { class: 'status-buttons' }, el('legend', {}, t('panel.reportStatus')), el('div', { class: 'button-row' }, buttons)),
    el(
      'button',
      { type: 'button', class: 'btn btn--secondary', onclick: (e) => onLeaving(zone, e.currentTarget) },
      el('span', { 'aria-hidden': 'true' }, '🚗 '),
      t('leaving.button'),
    ),
  );
}

/**
 * Options:
 *   headingLevel  'h2' | 'h1'
 *   headingId     id for aria-labelledby
 *   showLinks     show "Zone details" / "Report a problem" links
 */
export function zoneDetails(zone, { user, onReport, onLeaving, headingLevel = 'h2', headingId, showLinks = true } = {}) {
  const tags = el('p', { class: 'tags' }, typeTag(zone.type), zone.isAccessible ? accessibleTag() : null);

  const rampNote = zone.hasRamp
    ? el('p', { class: 'ramp-note' }, el('span', { 'aria-hidden': 'true' }, '⊘ '), t('panel.ramp'))
    : null;

  const leavingNote =
    zone.leavingCount > 0
      ? el('p', { class: 'leaving-note' }, el('span', { 'aria-hidden': 'true' }, '🚗 '), t('leaving.badge', { n: zone.leavingCount }))
      : null;

  const info = el(
    'dl',
    { class: 'info-list' },
    infoRow(t('panel.status'), statusBadge(zone.status)),
    infoRow(t('panel.price'), formatPrice(zone.pricePerHour)),
    infoRow(t('panel.timeLimit'), formatTimeLimit(zone.timeLimitMinutes)),
    infoRow(t('panel.payment'), formatPayment(zone.paymentMethods)),
    infoRow(t('panel.reports'), String(zone.activeReports)),
    infoRow(t('panel.lastUpdated'), timeAgo(zone.lastUpdated)),
    zone.openProblems !== undefined ? infoRow(t('panel.openProblems'), String(zone.openProblems)) : null,
  );

  const links = showLinks
    ? el(
        'p',
        { class: 'zone-links' },
        el('a', { href: `/pages/zone.html?id=${zone.id}` }, t('panel.details')),
        el('a', { href: `/pages/report.html?zone=${zone.id}` }, t('panel.reportProblem')),
      )
    : null;

  return el(
    'div',
    { class: 'zone-details' },
    el(headingLevel, { id: headingId, class: 'zone-details__title', tabindex: '-1' }, zone.name),
    tags,
    rampNote,
    leavingNote,
    info,
    reportActions(zone, { user, onReport, onLeaving }),
    links,
  );
}
