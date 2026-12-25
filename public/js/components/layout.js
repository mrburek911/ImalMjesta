/**
 * Page layout: header with navigation + language switch, and footer.
 *
 * Every page calls `initPage()` first. It loads translations, finds out who
 * is logged in, renders the header/footer and returns { user }.
 * (In React this becomes a <Layout> component + an AuthContext.)
 */
import { auth } from '../services/api.js';
import { initI18n, t, getLanguage, setLanguage, LANGUAGES } from '../i18n/i18n.js';
import { el, replaceChildren } from '../utils/dom.js';
import { showToast } from './toast.js';
import { errorMessage } from '../utils/format.js';

let currentUser = null;

/** Links shown in the main menu. `show` decides visibility per user. */
const NAV_ITEMS = [
  { key: 'map', href: '/', label: 'nav.map' },
  { key: 'report', href: '/pages/report.html', label: 'nav.report' },
  { key: 'stats', href: '/pages/stats.html', label: 'nav.stats' },
  { key: 'about', href: '/pages/about.html', label: 'nav.about' },
  { key: 'admin', href: '/pages/admin.html', label: 'nav.admin', show: (u) => u?.role === 'admin' },
  { key: 'profile', href: '/pages/profile.html', label: 'nav.profile', show: (u) => !!u },
  { key: 'login', href: '/pages/login.html', label: 'nav.login', show: (u) => !u },
  { key: 'register', href: '/pages/register.html', label: 'nav.register', show: (u) => !u },
];

export function getCurrentUser() {
  return currentUser;
}

async function logout() {
  try {
    await auth.logout();
    location.href = '/';
  } catch (err) {
    showToast(errorMessage(err), 'error');
  }
}

function languageSwitch() {
  const id = 'lang-switch';
  const select = el(
    'select',
    { id, class: 'lang-switch__select', onchange: (e) => setLanguage(e.target.value) },
    LANGUAGES.map((lang) => el('option', { value: lang, selected: lang === getLanguage() }, lang.toUpperCase())),
  );
  return el('div', { class: 'lang-switch' }, el('label', { for: id }, t('nav.language')), select);
}

function renderHeader() {
  const header = document.getElementById('site-header');
  if (!header) return;
  const active = document.body.dataset.nav;

  const menuId = 'main-menu';
  const toggle = el(
    'button',
    { class: 'nav-toggle', type: 'button', 'aria-expanded': 'false', 'aria-controls': menuId },
    el('span', { class: 'nav-toggle__bars', 'aria-hidden': 'true' }),
    t('nav.menu'),
  );

  const items = NAV_ITEMS.filter((item) => !item.show || item.show(currentUser)).map((item) =>
    el(
      'li',
      {},
      el('a', { href: item.href, 'aria-current': item.key === active ? 'page' : null }, t(item.label)),
    ),
  );
  if (currentUser) {
    items.push(el('li', {}, el('button', { type: 'button', class: 'link-button', onclick: logout }, t('nav.logout'))));
  }

  const menu = el('ul', { id: menuId, class: 'nav__list' }, items);
  toggle.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') === 'true';
    toggle.setAttribute('aria-expanded', String(!open));
    menu.classList.toggle('is-open', !open);
  });

  replaceChildren(
    header,
    el(
      'div',
      { class: 'header__inner' },
      el('a', { href: '/', class: 'brand' }, el('span', { class: 'brand__mark', 'aria-hidden': 'true' }, 'P'), t('app.name')),
      el('nav', { class: 'nav', 'aria-label': t('nav.label') }, toggle, menu),
      languageSwitch(),
    ),
  );
}

function renderFooter() {
  const footer = document.getElementById('site-footer');
  if (footer) replaceChildren(footer, el('p', {}, t('app.footer')));
}

/**
 * Initialise a page. Options:
 *   requireLogin: true  -> redirect guests to the login page
 * Returns { user } (user is null for guests).
 */
export async function initPage({ requireLogin = false } = {}) {
  await initI18n();
  try {
    currentUser = (await auth.me()).user;
  } catch {
    currentUser = null; // server unreachable: render as guest
  }

  if (requireLogin && !currentUser) {
    const next = encodeURIComponent(location.pathname + location.search);
    location.replace(`/pages/login.html?next=${next}`);
    return new Promise(() => {}); // never resolves; we are navigating away
  }

  renderHeader();
  renderFooter();
  window.addEventListener('languagechange', () => {
    renderHeader();
    renderFooter();
  });
  return { user: currentUser };
}
