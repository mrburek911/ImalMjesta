/**
 * I18nContext.jsx - translations (Bosnian / English) as a React context.
 *
 * - All visible text lives in en.js and bs.js.
 * - Components call `const { t } = useI18n()` and then t('map.title') or
 *   t('time.minutesAgo', { n: 5 }).
 * - The chosen language is stored in localStorage ("imalmjesta.lang").
 *   Changing it re-renders every component that uses the hook.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'; // React building blocks
import en from './en.js'; // English texts
import bs from './bs.js'; // Bosnian texts
import { readText, writeText } from '../utils/storage.js'; // safe localStorage access

const DICTIONARIES = { bs, en }; // language code -> texts
export const LANGUAGES = ['bs', 'en']; // the languages offered in the switch
const STORAGE_KEY = 'imalmjesta.lang'; // where the choice is saved
const DEFAULT_LANG = 'bs'; // Bosnian unless the browser prefers English

const I18nContext = createContext(null); // the context object (null = no provider)

/**
 * The language to start with: the saved one, else English for English
 * browsers, else Bosnian.
 * @returns {'bs'|'en'} language code
 */
function initialLanguage() { // runs once when the app starts
  const stored = readText(STORAGE_KEY); // the saved choice, or null
  if (LANGUAGES.includes(stored)) return stored; // a valid saved choice wins
  return navigator.language?.toLowerCase().startsWith('en') ? 'en' : DEFAULT_LANG; // browser language, else Bosnian
} // end of initialLanguage

/**
 * Find a nested key such as "map.title" in a dictionary.
 * @param {object} dict the dictionary
 * @param {string} key dotted key
 * @returns {string|undefined} the text, or undefined if missing
 */
function lookup(dict, key) { // walks down the object one part at a time
  return key.split('.').reduce((node, part) => (node && typeof node === 'object' ? node[part] : undefined), dict); // undefined as soon as a part is missing
} // end of lookup

/**
 * Translate a key. A missing key falls back to English, then to the key
 * itself (a missing translation is visible but never breaks the page).
 * @param {'bs'|'en'} lang language
 * @param {string} key dotted key
 * @param {object} [vars] values for {placeholders}
 * @returns {string} the translated text
 */
export function translate(lang, key, vars = {}) { // also usable outside React
  const text = lookup(DICTIONARIES[lang], key) ?? lookup(en, key) ?? key; // chosen language -> English -> the key
  return String(text).replace(/\{(\w+)\}/g, (match, name) => (name in vars ? String(vars[name]) : match)); // fill in {name} parts
} // end of translate

/**
 * Provides the language and t() to every component inside it.
 * @param {{children: React.ReactNode}} props the app
 */
export function I18nProvider({ children }) { // wraps the whole app (see main.jsx)
  const [lang, setLangState] = useState(initialLanguage); // the current language

  const setLang = useCallback((next) => { // change the language
    if (!LANGUAGES.includes(next)) return; // ignore unknown codes
    setLangState(next); // re-render with the new language
    writeText(STORAGE_KEY, next); // remember it
  }, []); // never changes

  useEffect(() => { // keep <html lang="..."> correct for screen readers and spell-checkers
    document.documentElement.lang = lang; // e.g. <html lang="bs">
  }, [lang]); // whenever the language changes

  const t = useCallback((key, vars) => translate(lang, key, vars), [lang]); // translate in the current language
  const value = useMemo(() => ({ lang, setLang, t }), [lang, setLang, t]); // the object components receive

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>; // make it available
} // end of I18nProvider

/**
 * Hook: const { t, lang, setLang } = useI18n();
 * @returns {{lang: string, setLang: Function, t: Function}} the context value
 */
export function useI18n() { // used by almost every component
  const context = useContext(I18nContext); // read the context
  if (!context) throw new Error('useI18n must be used inside <I18nProvider>'); // programming mistake
  return context; // the value
} // end of useI18n
