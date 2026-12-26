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
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'; // React building blocks
import { readJson, writeJson } from '../utils/storage.js'; // safe localStorage access

const STORAGE_KEY = 'imalmjesta.display'; // where the settings are saved
export const THEMES = ['system', 'light', 'dark']; // allowed theme choices
export const TEXT_SIZES = ['normal', 'large']; // allowed text sizes
const DEFAULTS = { theme: 'system', textSize: 'normal', shortcuts: true }; // used the first time (2.2: shortcuts on)

/**
 * Read the saved settings and fix anything invalid.
 * @returns {{theme: string, textSize: string, shortcuts: boolean}} valid settings
 */
function loadSettings() { // runs at start-up
  const saved = readJson(STORAGE_KEY, DEFAULTS) ?? DEFAULTS; // saved object or the defaults
  return { // check each value
    theme: THEMES.includes(saved.theme) ? saved.theme : DEFAULTS.theme, // valid theme or the default
    textSize: TEXT_SIZES.includes(saved.textSize) ? saved.textSize : DEFAULTS.textSize, // valid size or the default
    shortcuts: typeof saved.shortcuts === 'boolean' ? saved.shortcuts : DEFAULTS.shortcuts, // 2.2: true/false or the default
  }; // end of the object
} // end of loadSettings

/**
 * Does the device currently prefer dark mode?
 * @returns {boolean} true for dark
 */
function deviceIsDark() { // asks the browser
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false; // false if the browser cannot tell
} // end of deviceIsDark

/**
 * Put the settings on <html> so the CSS can react.
 * @param {{theme: string, textSize: string}} settings the settings
 */
function applyToDocument(settings) { // changes the page's look
  const effective = settings.theme === 'system' ? (deviceIsDark() ? 'dark' : 'light') : settings.theme; // resolve "system" to light/dark
  document.documentElement.dataset.theme = effective; // <html data-theme="light|dark">
  document.documentElement.dataset.textSize = settings.textSize; // <html data-text-size="normal|large">
} // end of applyToDocument

// Apply the saved settings immediately when this file is loaded, before
// React draws anything, so the page does not flash light before turning dark.
applyToDocument(loadSettings()); // runs once at import time

const SettingsContext = createContext(null); // the context object

/**
 * Provides the settings and setters to every component inside it.
 * @param {{children: React.ReactNode}} props the app
 */
export function SettingsProvider({ children }) { // wraps the whole app (see main.jsx)
  const [settings, setSettings] = useState(loadSettings); // the current settings
  const [effectiveTheme, setEffectiveTheme] = useState(() => document.documentElement.dataset.theme); // the theme actually shown

  useEffect(() => { // whenever the settings change ...
    applyToDocument(settings); // ... update <html> ...
    setEffectiveTheme(document.documentElement.dataset.theme); // ... remember the real theme (charts need it) ...
    writeJson(STORAGE_KEY, settings); // ... and save them
  }, [settings]); // runs after every change

  useEffect(() => { // follow the device when the theme is "system"
    if (settings.theme !== 'system' || !window.matchMedia) return undefined; // only needed for "system"
    const query = window.matchMedia('(prefers-color-scheme: dark)'); // the device's preference
    const onChange = () => { // the device switched between light and dark
      applyToDocument(settings); // update <html>
      setEffectiveTheme(document.documentElement.dataset.theme); // update the real theme
    }; // end of onChange
    query.addEventListener('change', onChange); // listen for changes
    return () => query.removeEventListener('change', onChange); // stop listening when not needed
  }, [settings]); // re-run when the settings change

  const setTheme = useCallback((theme) => { // change the theme
    if (THEMES.includes(theme)) setSettings((s) => ({ ...s, theme })); // only valid values
  }, []); // never changes
  const setTextSize = useCallback((textSize) => { // change the text size
    if (TEXT_SIZES.includes(textSize)) setSettings((s) => ({ ...s, textSize })); // only valid values
  }, []); // never changes

  const setShortcuts = useCallback((on) => { // 2.2: switch keyboard shortcuts on or off
    setSettings((s) => ({ ...s, shortcuts: Boolean(on) })); // always a true/false value
  }, []); // never changes

  const value = useMemo( // the object components receive
    () => ({ ...settings, effectiveTheme, setTheme, setTextSize, setShortcuts }), // settings + real theme + setters
    [settings, effectiveTheme, setTheme, setTextSize, setShortcuts], // rebuild only when something changed
  ); // end of useMemo
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>; // make it available
} // end of SettingsProvider

/**
 * Hook: const { theme, textSize, shortcuts, effectiveTheme, setTheme, setTextSize, setShortcuts } = useSettings();
 * @returns {object} the context value
 */
export function useSettings() { // used by the display menu and the charts
  const context = useContext(SettingsContext); // read the context
  if (!context) throw new Error('useSettings must be used inside <SettingsProvider>'); // programming mistake
  return context; // the value
} // end of useSettings
