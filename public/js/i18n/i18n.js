/**
 * Minimal i18n (English / Bosnian).
 *
 * - All visible text lives in en.json and bs.json.
 * - Static HTML uses attributes:
 *     data-i18n="map.title"                  -> textContent
 *     data-i18n-placeholder="auth.email"     -> placeholder
 *     data-i18n-aria-label="nav.label"       -> aria-label
 *     data-i18n-title="panel.close"          -> title
 *     data-i18n-label="report.priceGroup"    -> label (optgroup)
 * - JavaScript uses t('key', { vars }).
 * - The chosen language is stored in localStorage ("imalmjesta.lang").
 * - Changing language dispatches a "languagechange" event on window, so
 *   pages can re-render their dynamic content.
 */

const STORAGE_KEY = 'imalmjesta.lang';
export const LANGUAGES = ['bs', 'en'];
const DEFAULT_LANG = 'bs';

const cache = {};
let current = DEFAULT_LANG;
let fallback = {};

function storedLanguage() {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return LANGUAGES.includes(value) ? value : null;
  } catch {
    return null; // storage blocked (private mode etc.)
  }
}

async function loadDictionary(lang) {
  if (!cache[lang]) {
    const response = await fetch(new URL(`./${lang}.json`, import.meta.url));
    cache[lang] = await response.json();
  }
  return cache[lang];
}

/** Load the stored (or browser) language. Call once on page start. */
export async function initI18n() {
  const browser = navigator.language?.toLowerCase().startsWith('en') ? 'en' : DEFAULT_LANG;
  current = storedLanguage() ?? browser;
  [fallback] = await Promise.all([loadDictionary('en'), loadDictionary(current)]);
  document.documentElement.lang = current;
  applyTranslations();
}

export function getLanguage() {
  return current;
}

/** Switch language, remember it, re-translate static text, notify pages. */
export async function setLanguage(lang) {
  if (!LANGUAGES.includes(lang) || lang === current) return;
  await loadDictionary(lang);
  current = lang;
  try {
    localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    /* ignore: the choice just will not be remembered */
  }
  document.documentElement.lang = lang;
  applyTranslations();
  window.dispatchEvent(new CustomEvent('languagechange', { detail: { lang } }));
}

function lookup(dict, key) {
  return key.split('.').reduce((node, part) => (node && typeof node === 'object' ? node[part] : undefined), dict);
}

/**
 * Translate a key. Missing keys fall back to English, then to the key itself
 * (so a missing translation is visible but never breaks the page).
 * Variables: t('time.minutesAgo', { n: 5 }) -> "5 min ago"
 */
export function t(key, vars = {}) {
  const text = lookup(cache[current], key) ?? lookup(fallback, key) ?? key;
  return String(text).replace(/\{(\w+)\}/g, (match, name) => (name in vars ? String(vars[name]) : match));
}

/** Translate every element with data-i18n* attributes inside `root`. */
export function applyTranslations(root = document) {
  root.querySelectorAll('[data-i18n]').forEach((el) => {
    el.textContent = t(el.dataset.i18n);
  });
  for (const attr of ['placeholder', 'aria-label', 'title', 'label']) {
    const dataName = `i18n${attr.replace(/(^|-)(\w)/g, (_m, _d, c) => c.toUpperCase())}`; // e.g. i18nAriaLabel
    root.querySelectorAll(`[data-i18n-${attr}]`).forEach((el) => {
      el.setAttribute(attr, t(el.dataset[dataName]));
    });
  }
  const titleKey = document.body?.dataset.pageTitle;
  if (titleKey) document.title = `${t(titleKey)} · ${t('app.name')}`;
}
