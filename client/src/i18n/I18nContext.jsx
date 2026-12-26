/**
 * Translations (Bosnian / English) as a React context.
 *
 * - All visible text lives in en.json and bs.json (same files as v1.0).
 * - Components call `const { t } = useI18n()` and then t('map.title') or
 *   t('time.minutesAgo', { n: 5 }).
 * - The chosen language is stored in localStorage ("imalmjesta.lang").
 *   Changing it re-renders every component that uses the hook.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import en from './en.json';
import bs from './bs.json';

const DICTIONARIES = { bs, en };
export const LANGUAGES = ['bs', 'en'];
const STORAGE_KEY = 'imalmjesta.lang';
const DEFAULT_LANG = 'bs';

const I18nContext = createContext(null);

function initialLanguage() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (LANGUAGES.includes(stored)) return stored;
  } catch {
    /* storage blocked (private mode etc.): fall through */
  }
  return navigator.language?.toLowerCase().startsWith('en') ? 'en' : DEFAULT_LANG;
}

function lookup(dict, key) {
  return key.split('.').reduce((node, part) => (node && typeof node === 'object' ? node[part] : undefined), dict);
}

/**
 * Translate a key. Missing keys fall back to English, then to the key itself
 * (a missing translation is visible but never breaks the page).
 */
export function translate(lang, key, vars = {}) {
  const text = lookup(DICTIONARIES[lang], key) ?? lookup(en, key) ?? key;
  return String(text).replace(/\{(\w+)\}/g, (match, name) => (name in vars ? String(vars[name]) : match));
}

export function I18nProvider({ children }) {
  const [lang, setLangState] = useState(initialLanguage);

  const setLang = useCallback((next) => {
    if (!LANGUAGES.includes(next)) return;
    setLangState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* ignore: the choice just will not be remembered */
    }
  }, []);

  // Keep <html lang> correct for screen readers and spell-checkers.
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const t = useCallback((key, vars) => translate(lang, key, vars), [lang]);
  const value = useMemo(() => ({ lang, setLang, t }), [lang, setLang, t]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const context = useContext(I18nContext);
  if (!context) throw new Error('useI18n must be used inside <I18nProvider>');
  return context;
}
