/**
 * SettingsContext.jsx - 2.1 display settings: theme (light / dark / like the
 * device) and text size (normal / large); 2.2 adds keyboard shortcuts on the
 * map (on / off - WCAG 2.1.4 requires that single-key shortcuts can be
 * turned off). Works without an account: the choice is saved in this
 * browser only (localStorage).
 *
 * The settings are applied as attributes on <html>:
 *   <html data-theme="dark" data-text-size="large">
 * and the CSS (styles/base.css) reacts to them.
 *
 * Uses: client/src/utils/storage.js
 * Used by: client/src/components/DisplaySettings.jsx, client/src/main.jsx,
 *    client/src/pages/MapPage.jsx, client/src/pages/StatsPage.jsx
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'; // React building blocks. import { a } from file = take the part with the name a out of that file
import { readJson, writeJson } from '../utils/storage.js'; // safe localStorage access

const STORAGE_KEY = 'imalmjesta.display'; // the name in the browser's storage. const = a name whose value is set once
export const THEMES = ['system', 'light', 'dark']; // DisplaySettings.jsx makes a select of this list. export = other files may import it. Used by DisplaySettings.jsx
export const TEXT_SIZES = ['normal', 'large']; // DisplaySettings.jsx makes a select of this list. Used by DisplaySettings.jsx
const DEFAULTS = { theme: 'system', textSize: 'normal', shortcuts: true }; // the values for the very first visit

/**
 * Read the saved settings and fix anything invalid.
 * @returns {{theme: string, textSize: string, shortcuts: boolean}} valid settings
 */
function loadSettings() { // a normal function, used before the first drawing and by useState
  const saved = readJson(STORAGE_KEY, DEFAULTS) ?? DEFAULTS; // ?? DEFAULTS in case the word "null" was saved
  return { // every value is checked on its own, so one damaged value does not spoil the others. return = the result of the function
    theme: THEMES.includes(saved.theme) ? saved.theme : DEFAULTS.theme, // an unknown word becomes "system". a ? b : c = if a is true take b, otherwise c. .includes() = is it in there?
    textSize: TEXT_SIZES.includes(saved.textSize) ? saved.textSize : DEFAULTS.textSize, // an unknown word becomes "normal"
    shortcuts: typeof saved.shortcuts === 'boolean' ? saved.shortcuts : DEFAULTS.shortcuts, // 2.2: typeof = what kind of value is it? Only true or false is accepted. === = is exactly the same
  }; // end of the object: } ends the object, the semicolon ends the command
} // end of loadSettings: } ends the function loadSettings

/**
 * Does the device currently prefer dark mode?
 * @returns {boolean} true for dark
 */
function deviceIsDark() { // a question to the device, not to the user
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false; // matchMedia asks a CSS question; .matches is the answer. ?. = stop without an error if the part before it is missing
} // end of deviceIsDark: } ends the function deviceIsDark

/**
 * Put the settings on <html> so the CSS can react.
 * @param {{theme: string, textSize: string}} settings the settings
 */
function applyToDocument(settings) { // the only place that touches <html>
  const effective = settings.theme === 'system' ? (deviceIsDark() ? 'dark' : 'light') : settings.theme; // two conditions in one line: is it "system"? Then ask the device; otherwise take the choice
  document.documentElement.dataset.theme = effective; // dataset.theme writes the attribute data-theme; base.css has other colours for [data-theme="dark"]
  document.documentElement.dataset.textSize = settings.textSize; // base.css makes the basic letter size bigger for "large", and everything grows with it
} // end of applyToDocument: } ends the function applyToDocument

// Apply the saved settings immediately when this file is loaded, before
// React draws anything, so the page does not flash light before turning dark.
applyToDocument(loadSettings()); // this line stands outside of every function, so it runs as soon as the file is loaded

const SettingsContext = createContext(null); // the channel for the settings

/**
 * Provides the settings and setters to every component inside it.
 * @param {{children: React.ReactNode}} props the app
 * Used by: client/src/main.jsx
 */
export function SettingsProvider({ children }) { // the outermost provider in main.jsx. ({ a, b }) = the function gets one object and takes these parts out of it
  const [settings, setSettings] = useState(loadSettings); // { theme, textSize, shortcuts }. useState keeps a value between two drawings: [the value, the function that changes it]; changing it draws the component again. [a, b] = takes the first and the second element out of a list
  const [effectiveTheme, setEffectiveTheme] = useState(() => document.documentElement.dataset.theme); // what is really shown: "light" or "dark", never "system". (x) => y = a short function: it gets x and gives back y

  useEffect(() => { // an effect, because <html> and the storage are outside of React. useEffect runs this function after drawing; the list at its end says when to run it again
    applyToDocument(settings); // the colours change at once
    setEffectiveTheme(document.documentElement.dataset.theme); // the charts on StatsPage.jsx are painted, so CSS cannot reach them; they need to know the theme
    writeJson(STORAGE_KEY, settings); // remembered for the next visit
  }, [settings]); // after every change

  useEffect(() => { // many phones become dark in the evening by themselves
    if (settings.theme !== 'system' || !window.matchMedia) return undefined; // with a fixed choice we do not listen to the device. || = or. ! = not
    const query = window.matchMedia('(prefers-color-scheme: dark)'); // the browser's object that tells us about changes
    const onChange = () => { // runs when the device changes
      applyToDocument(settings); // new colours
      setEffectiveTheme(document.documentElement.dataset.theme); // the charts change too
    }; // end of onChange: } ends the function, the semicolon ends the command
    query.addEventListener('change', onChange); // start listening. addEventListener = call this function whenever the event happens
    return () => query.removeEventListener('change', onChange); // stop listening. removeEventListener = stop calling the function
  }, [settings]); // again when the settings change

  const setTheme = useCallback((theme) => { // for the theme select. useCallback keeps the same function until something in the list at its end changes
    if (THEMES.includes(theme)) setSettings((s) => ({ ...s, theme })); // (s) => ({ ...s, theme }) = copy everything and change only the theme. ... = copy all parts into here. if (condition) = do it only when the condition is true
  }, []); // [] = always the same function
  const setTextSize = useCallback((textSize) => { // for the text size select
    if (TEXT_SIZES.includes(textSize)) setSettings((s) => ({ ...s, textSize })); // copy everything and change only the size
  }, []); // [] = always the same function

  const setShortcuts = useCallback((on) => { // 2.2: for the checkbox; blind users may need single keys for their screen reader
    setSettings((s) => ({ ...s, shortcuts: Boolean(on) })); // Boolean() makes a clean true or false
  }, []); // [] = always the same function

  const value = useMemo( // useMemo keeps the same object as long as nothing has changed
    () => ({ ...settings, effectiveTheme, setTheme, setTextSize, setShortcuts }), // ...settings puts theme, textSize and shortcuts directly into the object
    [settings, effectiveTheme, setTheme, setTextSize, setShortcuts], // the list of values that lead to a new object
  ); // end of useMemo: ) ends useMemo(, the semicolon ends the command
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>; // everything inside can read it. value = what every component inside can read with useContext. { } inside the tags = here JavaScript begins, and its result is shown
} // end of SettingsProvider: } ends the function SettingsProvider

/**
 * Hook: const { theme, textSize, shortcuts, effectiveTheme, setTheme, setTextSize, setShortcuts } = useSettings();
 * @returns {object} the context value
 * Used by: client/src/components/DisplaySettings.jsx, client/src/pages/MapPage.jsx,
 *    client/src/pages/StatsPage.jsx
 */
export function useSettings() { // used by DisplaySettings.jsx, MapPage.jsx (shortcuts) and StatsPage.jsx (colours). export = other files may import it
  const context = useContext(SettingsContext); // reads the value of the provider in main.jsx
  if (!context) throw new Error('useSettings must be used inside <SettingsProvider>'); // only possible if the provider is missing: a mistake of the programmer. throw = stop here and report an error. new = make a new object of this kind
  return context; // the object from "const value" above
} // end of useSettings: } ends the function useSettings
