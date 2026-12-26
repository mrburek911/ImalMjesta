/**
 * I18nContext.jsx - translations (Bosnian / English) as a React context.
 *
 * - All visible text lives in en.js and bs.js.
 * - Components call `const { t } = useI18n()` and then t('map.title') or
 *   t('time.minutesAgo', { n: 5 }).
 * - The chosen language is stored in localStorage ("imalmjesta.lang").
 *   Changing it re-renders every component that uses the hook.
 *
 * Uses: client/src/i18n/bs.js, client/src/i18n/en.js, client/src/utils/storage.js
 * Used by: client/src/components/AccountSettings.jsx, client/src/components/AlertBanner.jsx,
 *    client/src/components/ArrivalForecast.jsx, client/src/components/BottomNav.jsx,
 *    client/src/components/DisplaySettings.jsx, client/src/components/FavoriteButton.jsx,
 *    client/src/components/FormErrors.jsx, client/src/components/Layout.jsx,
 *    client/src/components/Loading.jsx, client/src/components/NavigateLinks.jsx,
 *    client/src/components/OfflineBanner.jsx, client/src/components/ParkButton.jsx,
 *    client/src/components/ParkingBanner.jsx, client/src/components/ParkingDialog.jsx,
 *    client/src/components/PayPointList.jsx, client/src/components/QuickReport.jsx,
 *    client/src/components/ShortcutHelp.jsx, client/src/components/StatusBadge.jsx,
 *    client/src/components/TimerControls.jsx, client/src/components/TypicalNow.jsx,
 *    client/src/components/WatchButton.jsx, client/src/components/ZoneDetails.jsx,
 *    client/src/components/ZoneLayer.jsx, client/src/components/admin/AdminDashboard.jsx,
 *    client/src/components/admin/AlertsAdmin.jsx,
 *    client/src/components/admin/PayPointsAdmin.jsx,
 *    client/src/components/admin/ProblemMapAdmin.jsx,
 *    client/src/components/admin/RampScheduleAdmin.jsx, client/src/context/GuideContext.jsx,
 *    client/src/context/ParkingContext.jsx, client/src/context/WatchContext.jsx,
 *    client/src/hooks/useFormat.js, client/src/hooks/usePageTitle.js,
 *    client/src/hooks/useZoneActions.js, client/src/main.jsx,
 *    client/src/pages/AboutPage.jsx, client/src/pages/AdminPage.jsx,
 *    client/src/pages/LoginPage.jsx, client/src/pages/MapPage.jsx,
 *    client/src/pages/NotFoundPage.jsx, client/src/pages/ProfilePage.jsx,
 *    client/src/pages/RegisterPage.jsx, client/src/pages/ReportPage.jsx,
 *    client/src/pages/StatsPage.jsx, client/src/pages/ZonePage.jsx
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'; // React building blocks. import { a } from file = take the part with the name a out of that file
import en from './en.js'; // English texts. without { } = the main thing ("export default") of that file
import bs from './bs.js'; // Bosnian texts
import { readText, writeText } from '../utils/storage.js'; // safe localStorage access

const DICTIONARIES = { bs, en }; // the two dictionaries under their short names. const = a name whose value is set once
export const LANGUAGES = ['bs', 'en']; // Layout.jsx makes the BS / EN select of this list. export = other files may import it. Used by Layout.jsx
const STORAGE_KEY = 'imalmjesta.lang'; // the name under which the browser keeps the choice
const DEFAULT_LANG = 'bs'; // most users live in Sarajevo

const I18nContext = createContext(null); // createContext makes a "channel" through which a value reaches all components, without handing it from one to the next

/**
 * The language to start with: the saved one, else English for English
 * browsers, else Bosnian.
 * @returns {'bs'|'en'} language code
 */
function initialLanguage() { // decides the first language, before anything is drawn
  const stored = readText(STORAGE_KEY); // null at the very first visit
  if (LANGUAGES.includes(stored)) return stored; // includes() also protects against damaged data. return = the result of the function. if (condition) = do it only when the condition is true
  return navigator.language?.toLowerCase().startsWith('en') ? 'en' : DEFAULT_LANG; // for example "en-US" starts with "en"; ?. because some browsers do not tell their language. a ? b : c = if a is true take b, otherwise c. .startsWith() = does the text begin with it?
} // end of initialLanguage: } ends the function initialLanguage

/**
 * Find a nested key such as "map.title" in a dictionary.
 * @param {object} dict the dictionary
 * @param {string} key dotted key
 * @returns {string|undefined} the text, or undefined if missing
 */
function lookup(dict, key) { // "map.title" is found as dict.map.title
  return key.split('.').reduce((node, part) => (node && typeof node === 'object' ? node[part] : undefined), dict); // split makes ['map', 'title']; reduce goes one step deeper with each part; && checks that there is something to go into. typeof = which kind of value is it?. (x) => y = a short function: it gets x and gives back y
} // end of lookup: } ends the function lookup

/**
 * Translate a key. A missing key falls back to English, then to the key
 * itself (a missing translation is visible but never breaks the page).
 * @param {'bs'|'en'} lang language
 * @param {string} key dotted key
 * @param {object} [vars] values for {placeholders}
 * @returns {string} the translated text
 * Used by: only this file
 */
export function translate(lang, key, vars = {}) { // "export", so it can be tested and used outside of components
  const text = lookup(DICTIONARIES[lang], key) ?? lookup(en, key) ?? key; // three tries, one after the other; ?? takes the next one if the text is missing
  return String(text).replace(/\{(\w+)\}/g, (match, name) => (name in vars ? String(vars[name]) : match)); // the pattern finds {name}; (\w+) remembers the word inside the brackets; if vars has a value for it, it is put in, otherwise {name} stays visible. String() makes text out of a value. .replace() puts something else in the place of a text
} // end of translate: } ends the function translate

/**
 * Provides the language and t() to every component inside it.
 * @param {{children: React.ReactNode}} props the app
 * Used by: client/src/main.jsx
 */
export function I18nProvider({ children }) { // children = everything that stands between <I18nProvider> and </I18nProvider>. ({ a, b }) = the function gets one object and takes these parts out of it
  const [lang, setLangState] = useState(initialLanguage); // useState calls initialLanguage once; setLangState changes the value and draws the app again. [a, b] = takes the first and the second element out of a list

  const setLang = useCallback((next) => { // the function for the language select. useCallback keeps the same function until something in the list at its end changes
    if (!LANGUAGES.includes(next)) return; // an unknown code would leave the app without texts. ! = not
    setLangState(next); // every visible text changes immediately
    writeText(STORAGE_KEY, next); // so it is still chosen tomorrow
  }, []); // [] = nothing it depends on, so it stays the same function

  useEffect(() => { // an effect, because <html> stands outside of React. useEffect runs this function after drawing; the list at its end says when to run it again
    document.documentElement.lang = lang; // documentElement = the <html> element; screen readers then use the right voice
  }, [lang]); // again after every change of the language

  const t = useCallback((key, vars) => translate(lang, key, vars), [lang]); // t('map.title') is short for translate('bs', 'map.title')
  const value = useMemo(() => ({ lang, setLang, t }), [lang, setLang, t]); // one object with all three; useMemo keeps the same object as long as nothing has changed

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>; // everything inside can now read "value". { } inside the tags = here JavaScript begins, and its result is shown
} // end of I18nProvider: } ends the function I18nProvider

/**
 * Hook: const { t, lang, setLang } = useI18n();
 * @returns {{lang: string, setLang: Function, t: Function}} the context value
 * Used by: client/src/components/AccountSettings.jsx, client/src/components/AlertBanner.jsx,
 *    client/src/components/ArrivalForecast.jsx, client/src/components/BottomNav.jsx,
 *    client/src/components/DisplaySettings.jsx, client/src/components/FavoriteButton.jsx,
 *    client/src/components/FormErrors.jsx, client/src/components/Layout.jsx,
 *    client/src/components/Loading.jsx, client/src/components/NavigateLinks.jsx,
 *    client/src/components/OfflineBanner.jsx, client/src/components/ParkButton.jsx,
 *    client/src/components/ParkingBanner.jsx, client/src/components/ParkingDialog.jsx,
 *    client/src/components/PayPointList.jsx, client/src/components/QuickReport.jsx,
 *    client/src/components/ShortcutHelp.jsx, client/src/components/StatusBadge.jsx,
 *    client/src/components/TimerControls.jsx, client/src/components/TypicalNow.jsx,
 *    client/src/components/WatchButton.jsx, client/src/components/ZoneDetails.jsx,
 *    client/src/components/ZoneLayer.jsx, client/src/components/admin/AdminDashboard.jsx,
 *    client/src/components/admin/AlertsAdmin.jsx,
 *    client/src/components/admin/PayPointsAdmin.jsx,
 *    client/src/components/admin/ProblemMapAdmin.jsx,
 *    client/src/components/admin/RampScheduleAdmin.jsx, client/src/context/GuideContext.jsx,
 *    client/src/context/ParkingContext.jsx, client/src/context/WatchContext.jsx,
 *    client/src/hooks/useFormat.js, client/src/hooks/usePageTitle.js,
 *    client/src/hooks/useZoneActions.js, client/src/pages/AboutPage.jsx,
 *    client/src/pages/AdminPage.jsx, client/src/pages/LoginPage.jsx,
 *    client/src/pages/MapPage.jsx, client/src/pages/NotFoundPage.jsx,
 *    client/src/pages/ProfilePage.jsx, client/src/pages/RegisterPage.jsx,
 *    client/src/pages/ReportPage.jsx, client/src/pages/StatsPage.jsx,
 *    client/src/pages/ZonePage.jsx
 */
export function useI18n() { // components write: const { t } = useI18n();
  const context = useContext(I18nContext); // reads the value of the nearest provider above
  if (!context) throw new Error('useI18n must be used inside <I18nProvider>'); // this can only happen if a programmer forgot the provider; the message says what to do. throw = stop here and report an error. new = make a new object of this kind
  return context; // { lang, setLang, t }
} // end of useI18n: } ends the function useI18n
