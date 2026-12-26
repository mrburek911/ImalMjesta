/**
 * DisplaySettings.jsx - 2.1 "Display" menu in the header: theme (device /
 * light / dark) and text size (normal / large); 2.2: keyboard shortcuts on
 * the map on / off. Built on <details>/<summary>,
 * which browsers make keyboard- and screen-reader-friendly without extra code.
 * The choices are saved in this browser only (see SettingsContext).
 */
import { useEffect, useRef } from 'react'; // React hooks
import { useI18n } from '../i18n/I18nContext.jsx'; // translations
import { useSettings, THEMES, TEXT_SIZES } from '../context/SettingsContext.jsx'; // the settings

const THEME_LABELS = { system: 'settings.themeSystem', light: 'settings.themeLight', dark: 'settings.themeDark' }; // translation key per theme
const SIZE_LABELS = { normal: 'settings.textNormal', large: 'settings.textLarge' }; // translation key per size

export default function DisplaySettings() { // shown in the header by Layout
  const { t } = useI18n(); // translate function
  const { theme, textSize, shortcuts, setTheme, setTextSize, setShortcuts } = useSettings(); // current choices + setters
  const ref = useRef(null); // the <details> element

  useEffect(() => { // close the menu with Escape or a click outside
    const onKey = (event) => { // a key was pressed
      if (event.key === 'Escape' && ref.current?.open) { // Escape while open
        ref.current.open = false; // close it
        ref.current.querySelector('summary')?.focus(); // give focus back to the button
      } // end of the Escape case
    }; // end of onKey
    const onClick = (event) => { // a click anywhere
      if (ref.current?.open && !ref.current.contains(event.target)) ref.current.open = false; // outside: close
    }; // end of onClick
    document.addEventListener('keydown', onKey); // listen for keys
    document.addEventListener('click', onClick); // listen for clicks
    return () => { // clean up on unmount
      document.removeEventListener('keydown', onKey); // stop listening for keys
      document.removeEventListener('click', onClick); // stop listening for clicks
    }; // end of cleanup
  }, []); // set up once

  return ( // what this component draws
    <details ref={ref} className="display-settings">{/* opens and closes by itself */}
      <summary className="display-settings__toggle">{/* the button */}
        <span aria-hidden="true">◐ </span>{/* half-moon symbol (decoration) */}
        {t('nav.display')}{/* "Display" */}
      </summary>{/* end of the button */}
      <div className="display-settings__panel">{/* the dropdown box */}
        <p className="display-settings__title">{t('settings.title')}</p>{/* "Display settings" */}
        <label htmlFor="theme-select">{t('settings.theme')}</label>{/* "Theme" */}
        <select id="theme-select" value={theme} onChange={(e) => setTheme(e.target.value)}>{/* changes at once */}
          {THEMES.map((value) => ( // one option per theme
            <option key={value} value={value}>{/* e.g. "dark" */}
              {t(THEME_LABELS[value])}{/* e.g. "Dark" */}
            </option> // end of the option
          ))}{/* end of the options */}
        </select>{/* end of the theme select */}
        <label htmlFor="text-size-select">{t('settings.textSize')}</label>{/* "Text size" */}
        <select id="text-size-select" value={textSize} onChange={(e) => setTextSize(e.target.value)}>{/* changes at once */}
          {TEXT_SIZES.map((value) => ( // one option per size
            <option key={value} value={value}>{/* e.g. "large" */}
              {t(SIZE_LABELS[value])}{/* e.g. "Large" */}
            </option> // end of the option
          ))}{/* end of the options */}
        </select>{/* end of the size select */}
        <label className="check display-settings__check">{/* 2.2: shortcuts on/off */}
          <input type="checkbox" checked={shortcuts} onChange={(e) => setShortcuts(e.target.checked)} />{' '}{/* the checkbox and a space */}
          <span>{t('settings.shortcuts')}</span>{/* "Keyboard shortcuts on the map" */}
        </label>{/* end of the checkbox */}
        <p className="hint">{t('settings.savedHint')}</p>{/* "Saved in this browser only." */}
      </div>{/* end of the dropdown box */}
    </details> // end of the menu
  ); // end of return
} // end of DisplaySettings
