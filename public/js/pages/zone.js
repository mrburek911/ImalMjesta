/**
 * Zone details page (/pages/zone.html?id=5): full info, active reports,
 * report buttons and "leaving now".
 */
import { zones as zonesApi } from '../services/api.js';
import { initPage } from '../components/layout.js';
import { t } from '../i18n/i18n.js';
import { el, replaceChildren, queryParamInt } from '../utils/dom.js';
import { timeAgo, minutesUntil, errorMessage } from '../utils/format.js';
import { zoneDetails } from '../components/zoneDetails.js';
import { statusBadge } from '../components/statusBadge.js';
import { submitStatusReport, submitLeaving } from '../components/zoneActions.js';

const POLL_INTERVAL_MS = 30_000;
const zoneCard = document.getElementById('zone-card');
const reportList = document.getElementById('report-list');

let user = null;
let zone = null;

function renderZone() {
  replaceChildren(
    zoneCard,
    zoneDetails(zone, {
      user,
      headingLevel: 'h1',
      headingId: 'zone-title',
      showLinks: false,
      onReport: async (z, status, button) => {
        if (await submitStatusReport(z, status, button)) load();
      },
      onLeaving: async (z, button) => {
        if (await submitLeaving(z, button)) load();
      },
    }),
    el('p', {}, el('a', { href: `/pages/report.html?zone=${zone.id}` }, t('panel.reportProblem'))),
  );
  document.title = `${zone.name} · ${t('app.name')}`;
}

function renderReports() {
  const items = zone.reports.map((r) =>
    el(
      'li',
      {},
      statusBadge(r.status),
      el('span', {}, timeAgo(r.createdAt)),
      el('span', { class: 'muted' }, t('zone.reportedBy', { level: t(`trust.${r.reporterTrustLevel}`) })),
      el('span', { class: 'muted' }, t('zone.expiresIn', { n: minutesUntil(r.expiresAt) })),
    ),
  );
  replaceChildren(reportList, items.length ? items : el('li', { class: 'muted' }, t('zone.noReports')));
}

async function load() {
  const id = queryParamInt('id');
  try {
    if (!id) throw { code: 'NOT_FOUND' };
    zone = (await zonesApi.get(id)).zone;
    // Keep keyboard focus stable: skip the re-render while the user is inside the card.
    if (!zoneCard.contains(document.activeElement)) renderZone();
    renderReports();
  } catch (err) {
    replaceChildren(zoneCard, el('h1', {}, t('zone.title')), el('p', { class: 'form-error' }, err.code === 'NOT_FOUND' ? t('zone.notFound') : errorMessage(err)));
  }
}

async function main() {
  ({ user } = await initPage());
  await load();
  setInterval(() => !document.hidden && load(), POLL_INTERVAL_MS);
  window.addEventListener('languagechange', () => {
    if (zone) {
      renderZone();
      renderReports();
    }
  });
}

main();
