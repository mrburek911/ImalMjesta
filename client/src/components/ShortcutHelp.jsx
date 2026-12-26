/**
 * ShortcutHelp.jsx - 2.2 dialog that lists the keyboard shortcuts of the
 * map page. Uses the browser's native <dialog> element with showModal():
 * it traps focus, closes with Escape and returns focus by itself.
 * The parent opens it through a ref: helpRef.current.open().
 *
 * Uses: client/src/i18n/I18nContext.jsx
 * Used by: client/src/pages/MapPage.jsx
 */
import { forwardRef, useImperativeHandle, useRef } from 'react'; // React helpers. forwardRef = lets the parent hand in a ref, useImperativeHandle = decides what the parent's ref can do, useRef = a box that keeps its content. import { a } from file = take the part with the name a out of that file
import { useI18n } from '../i18n/I18nContext.jsx'; // the texts in Bosnian and English

export const SHORTCUTS = [ // pairs of a key and the name of its text; the keys themselves work in MapPage.jsx. export = other files may import it. const = a name whose value is set once
  ['/', 'shortcuts.search'], // focus the search
  ['b', 'shortcuts.best'], // best spot now
  ['f', 'shortcuts.favorites'], // favourites filter
  ['n', 'shortcuts.nearMe'], // notices near me
  ['r', 'shortcuts.refresh'], // refresh now
  ['?', 'shortcuts.help'], // this list
]; // end of SHORTCUTS: ] ends the list, the semicolon ends the command

const ShortcutHelp = forwardRef(function ShortcutHelp(_props, ref) { // forwardRef lets MapPage.jsx hand in a ref; the _ in _props says "not used"
  const { t } = useI18n(); // t('name') gives a text in the chosen language (client/src/i18n/I18nContext.jsx). const { a, b } = x takes the parts a and b out of the object x
  const dialogRef = useRef(null); // the <dialog> element. useRef = a box whose content (.current) stays the same between two drawings

  useImperativeHandle(ref, () => ({ // normally a ref gives an element; here we decide ourselves what it gives: an object with one function. (x) => y = a short function: it gets x and gives back y
    open: () => { // MapPage.jsx calls helpRef.current.open()
      if (!dialogRef.current?.open) dialogRef.current?.showModal(); // an open window must not be opened again, that would be an error. ?. = stop without an error if the part before it is missing. ! = not
    }, // end of open: } ends the function, the comma says that something follows
  }), []); // [] = always the same object

  return ( // everything inside the brackets appears on the screen. return = the result of the function
    <dialog ref={dialogRef} className="dialog" aria-labelledby="shortcuts-title">{/* hidden until showModal(). <dialog> = the browser's own window. ref = connects the element with a box made by useRef */}
      <h2 id="shortcuts-title">{t('shortcuts.title')}</h2>{/* "Keyboard shortcuts". t('name') takes the text from en.js or bs.js. <h2> = a heading one level below <h1> */}
      <p className="muted">{t('shortcuts.intro')}</p>{/* when they work and how to turn them off. <p> = a paragraph. className = the name(s) under which the CSS files describe the look: .muted is in base.css */}
      <dl className="shortcut-list">{/* key / description pairs. <dl> = a list of pairs: name and value */}
        {SHORTCUTS.map(([key, label]) => ( // [key, label] takes both parts of the pair. .map() makes a new list by doing something with every element. [a, b] = takes the first and the second element out of a list
          <div key={key} className="shortcut-list__row">{/* a <div> may group dt/dd inside a <dl>. key = a different value for each element of a list, so React can tell them apart. { } inside the tags = here JavaScript begins, and its result is shown */}
            <dt><kbd>{key}</kbd></dt>{/* the key. <dt> = the name in a pair. <kbd> = a key of the keyboard */}
            <dd>{t(label)}</dd>{/* what it does. <dd> = the value in a pair */}
          </div> // end of the pair: </...> closes the tag with the same name
        ))}{/* end of the pairs: ) ends the result of the short function, ) ends SHORTCUTS.map(, } ends the JavaScript part */}
      </dl>{/* end of the list */}
      <form method="dialog">{/* a button in a method="dialog" form closes the dialog without JavaScript. <form> groups fields and buttons; this one has no onSubmit */}
        <button type="submit" className="btn">{t('shortcuts.close')}</button>{/* "Close". <button> = something to press; type="submit" sends the form, and a form with method="dialog" closes its dialog instead of sending anything */}
      </form>{/* end of the form */}
    </dialog> // end of the dialog
  ); // end of return: ) ends what return gives back, the semicolon ends the command
}); // end of ShortcutHelp: } ends the function, ) ends forwardRef(, the semicolon ends the command

export default ShortcutHelp; // used by the map page. export default = the main thing of this file; it is imported without { }
