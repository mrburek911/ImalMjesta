/**
 * Profile page: user info, trust level with progress, own reports.
 */
import { users } from '../services/api.js';
import { initPage } from '../components/layout.js';
import { t } from '../i18n/i18n.js';
import { el, replaceChildren } from '../utils/dom.js';
import { formatDate, timeAgo, errorMessage } from '../utils/format.js';
import { statusBadge } from '../components/statusBadge.js';
import { showToast } from '../components/toast.js';

let profile = null;

function renderUser() {
  const { user } = profile;
  document.getElementById('user-name').textContent = user.name;
  replaceChildren(
    document.getElementById('user-info'),
    el('dt', {}, t('auth.email')),
    el('dd', {}, user.email),
    el('dt', {}, t('profile.role')),
    el('dd', {}, user.role === 'admin' ? t('profile.roleAdmin') : t('profile.roleDriver')),
  );
  document.getElementById('member-since').textContent = t('profile.memberSince', { date: formatDate(user.createdAt) });
}

function renderTrust() {
  const { trust } = profile;
  document.getElementById('trust-level').textContent = t(`trust.${trust.level}`);
  document.getElementById('trust-points').textContent = t('profile.trustPoints', { n: trust.points });

  // The bar shows progress towards the next level (full at the top level).
  const meter = document.getElementById('trust-meter');
  meter.max = trust.nextLevelAt ?? trust.points;
  meter.value = trust.points;

  document.getElementById('trust-next').textContent = trust.nextLevel
    ? t('profile.trustNext', { n: trust.nextLevelAt - trust.points, level: t(`trust.${trust.nextLevel}`) })
    : t('profile.trustMax');
}

function renderStatusReports() {
  const items = profile.statusReports.map((r) =>
    el(
      'li',
      {},
      statusBadge(r.status),
      el('a', { href: `/pages/zone.html?id=${r.zoneId}` }, r.zoneName),
      el('span', { class: 'muted' }, `${timeAgo(r.createdAt)} · ${r.isActive ? t('profile.active') : t('profile.expired')}`),
    ),
  );
  replaceChildren(
    document.getElementById('status-report-list'),
    items.length ? items : el('li', { class: 'muted' }, t('profile.noStatusReports')),
  );
}

function renderProblemReports() {
  const items = profile.problemReports.map((r) =>
    el(
      'li',
      {},
      el('span', { class: `tag tag--problem-${r.status}` }, t(`problemStatus.${r.status}`)),
      el('span', {}, t(`category.${r.category}`)),
      el('a', { href: `/pages/zone.html?id=${r.zoneId}` }, r.zoneName),
      el('span', { class: 'muted' }, formatDate(r.createdAt)),
    ),
  );
  replaceChildren(
    document.getElementById('problem-report-list'),
    items.length ? items : el('li', { class: 'muted' }, t('profile.noProblemReports')),
  );
}

function render() {
  renderUser();
  renderTrust();
  renderStatusReports();
  renderProblemReports();
}

async function main() {
  await initPage({ requireLogin: true });
  try {
    profile = await users.profile();
    render();
  } catch (err) {
    showToast(errorMessage(err), 'error');
  }
  window.addEventListener('languagechange', () => profile && render());
}

main();
