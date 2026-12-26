/**
 * DisplaySettings.jsx - 2.1 "Display" menu in the header: theme (device /
 * light / dark) and text size (normal / large); 2.2: keyboard shortcuts on
 * the map on / off. Built on <details>/<summary>,
 * which browsers make keyboard- and screen-reader-friendly without extra code.
 * The choices are saved in this browser only (see SettingsContext).
 *
 * Uses: client/src/context/SettingsContext.jsx, client/src/i18n/I18nContext.jsx
 * Used by: client/src/components/Layout.jsx
 */
import { useEffect, useRef } from 'react'; // tools of React for components. useEffect = does something after drawing, useRef = a box that keeps its content. import { a } from file = take the part with the name a out of that file
import { useI18n } from '../i18n/I18nContext.jsx'; // the texts in Bosnian and English
import { useSettings, THEMES, TEXT_SIZES } from '../context/SettingsContext.jsx'; // the settings

const THEME_LABELS = { system: 'settings.themeSystem', light: 'settings.themeLight', dark: 'settings.themeDark' }; // the words come from SettingsContext.jsx, the texts from en.js / bs.js. const = a name whose value is set once
const SIZE_LABELS = { normal: 'settings.textNormal', large: 'settings.textLarge' }; // the words come from SettingsContext.jsx, the texts from en.js / bs.js

export default function DisplaySettings() { // Layout.jsx draws it in the header. export default = the main thing of this file; it is imported without { }
  const { t } = useI18n(); // t('name') gives a text in the chosen language (client/src/i18n/I18nContext.jsx). const { a, b } = x takes the parts a and b out of the object x
  const { theme, textSize, shortcuts, setTheme, setTextSize, setShortcuts } = useSettings(); // the three present choices and the three functions that change them, from SettingsContext.jsx
  const ref = useRef(null); // needed below to close the menu from code. useRef = a box whose content (.current) stays the same between two drawings

  useEffect(() => { // the browser closes <details> only by a click on its button, so the other two ways are added here. useEffect runs this function after drawing; the list at its end says when to run it again. (x) => y = a short function: it gets x and gives back y
    const onKey = (event) => { // the function for all keys
      if (event.key === 'Escape' && ref.current?.open) { // && = both must be true; ?. in case the element is not there. === = is exactly the same. if (condition) = do it only when the condition is true
        ref.current.open = false; // the property "open" of <details> can be set directly
        ref.current.querySelector('summary')?.focus(); // querySelector finds the <summary>, and focus() puts the keyboard on it
      } // end of the Escape case: } ends the "if" part
    }; // end of onKey: } ends the function, the semicolon ends the command
    const onClick = (event) => { // the function for all clicks
      if (ref.current?.open && !ref.current.contains(event.target)) ref.current.open = false; // contains() asks if the click was inside the menu; if not, the menu is closed. ! = not
    }; // end of onClick: } ends the function, the semicolon ends the command
    document.addEventListener('keydown', onKey); // "document" = the whole page, so it works no matter where the focus is. addEventListener = call this function whenever the event happens
    document.addEventListener('click', onClick); // the same for clicks
    return () => { // React calls this function when the component disappears. return = the result of the function
      document.removeEventListener('keydown', onKey); // the listeners would otherwise stay for ever. removeEventListener = stop calling the function
      document.removeEventListener('click', onClick); // the same for clicks
    }; // end of cleanup: } ends the function, the semicolon ends the command
  }, []); // [] = only once

  return ( // everything inside the brackets appears on the screen
    <details ref={ref} className="display-settings">{/* opens and closes by itself. <details> opens and closes by itself. ref = connects the element with a box made by useRef */}
      <summary className="display-settings__toggle">{/* the button. <summary> = the line that is always visible and opens the rest. className = the name(s) under which the CSS files describe the look: .display-settings__toggle is in components.css */}
        <span aria-hidden="true">◐ </span>{/* half-moon symbol (decoration). <span> = a small piece inside a line. aria-hidden = screen readers skip it */}
        {t('nav.display')}{/* "Display". t('name') takes the text from en.js or bs.js. { } inside the tags = here JavaScript begins, and its result is shown */}
      </summary>{/* end of the button: </...> closes the tag with the same name */}
      <div className="display-settings__panel">{/* the dropdown box. <div> = a plain box that groups other elements */}
        <p className="display-settings__title">{t('settings.title')}</p>{/* "Display settings". <p> = a paragraph */}
        <label htmlFor="theme-select">{t('settings.theme')}</label>{/* "Theme". <label> = the text of a field; htmlFor names the id of that field */}
        <select id="theme-select" value={theme} onChange={(e) => setTheme(e.target.value)}>{/* e.target.value is the chosen word, e.g. "dark"; SettingsContext.jsx changes the colours and saves the choice. <select> = a list from which one entry is chosen. id = a name that exists only once on the page */}
          {THEMES.map((value) => ( // one option per theme. .map() makes a new list by doing something with every element
            <option key={value} value={value}>{/* e.g. "dark". <option> = one entry; value is what the program gets. key = a different value for each element of a list, so React can tell them apart */}
              {t(THEME_LABELS[value])}{/* e.g. "Dark" */}
            </option> // end of the option
          ))}{/* end of the options: ) ends the result of the short function, ) ends THEMES.map(, } ends the JavaScript part */}
        </select>{/* end of the theme select */}
        <label htmlFor="text-size-select">{t('settings.textSize')}</label>{/* "Text size" */}
        <select id="text-size-select" value={textSize} onChange={(e) => setTextSize(e.target.value)}>{/* the chosen word, e.g. "large"; SettingsContext.jsx changes the letter size and saves the choice. value = what is shown or chosen now. onChange = the function that runs when the value changes */}
          {TEXT_SIZES.map((value) => ( // one option per size
            <option key={value} value={value}>{/* e.g. "large" */}
              {t(SIZE_LABELS[value])}{/* e.g. "Large" */}
            </option> // end of the option
          ))}{/* end of the options: ) ends the result of the short function, ) ends TEXT_SIZES.map(, } ends the JavaScript part */}
        </select>{/* end of the size select */}
        <label className="check display-settings__check">{/* 2.2: shortcuts on/off */}
          <input type="checkbox" checked={shortcuts} onChange={(e) => setShortcuts(e.target.checked)} />{' '}{/* e.target.checked is true or false; {' '} writes a real space, because JSX would swallow it at the end of the line. <input> = a field; "type" says which kind */}
          <span>{t('settings.shortcuts')}</span>{/* "Keyboard shortcuts on the map" */}
        </label>{/* end of the checkbox */}
        <p className="hint">{t('settings.savedHint')}</p>{/* "Saved in this browser only." */}
      </div>{/* end of the dropdown box */}
    </details> // end of the menu
  ); // end of return: ) ends what return gives back, the semicolon ends the command
} // end of DisplaySettings: } ends the function DisplaySettings
