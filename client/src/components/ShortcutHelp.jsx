/**
 * ShortcutHelp.jsx - 2.2 dialog that lists the keyboard shortcuts of the
 * map page. Uses the browser's native <dialog> element with showModal():
 * it traps focus, closes with Escape and returns focus by itself.
 * The parent opens it through a ref: helpRef.current.open().
 */
import { forwardRef, useImperativeHandle, useRef } from 'react'; // React helpers
import { useI18n } from '../i18n/I18nContext.jsx'; // translations

export const SHORTCUTS = [ // key -> translation key of its description
  ['/', 'shortcuts.search'], // focus the search
  ['b', 'shortcuts.best'], // best spot now
  ['f', 'shortcuts.favorites'], // favourites filter
  ['n', 'shortcuts.nearMe'], // notices near me
  ['r', 'shortcuts.refresh'], // refresh now
  ['?', 'shortcuts.help'], // this list
]; // end of SHORTCUTS

const ShortcutHelp = forwardRef(function ShortcutHelp(_props, ref) { // the parent gets { open }
  const { t } = useI18n(); // translate function
  const dialogRef = useRef(null); // the <dialog> element

  useImperativeHandle(ref, () => ({ // what the parent's ref receives
    open: () => { // show the dialog
      if (!dialogRef.current?.open) dialogRef.current?.showModal(); // modal: the rest of the page is inert
    }, // end of open
  }), []); // never changes

  return ( // what this component draws
    <dialog ref={dialogRef} className="dialog" aria-labelledby="shortcuts-title">{/* hidden until showModal() */}
      <h2 id="shortcuts-title">{t('shortcuts.title')}</h2>{/* "Keyboard shortcuts" */}
      <p className="muted">{t('shortcuts.intro')}</p>{/* when they work and how to turn them off */}
      <dl className="shortcut-list">{/* key / description pairs */}
        {SHORTCUTS.map(([key, label]) => ( // one pair per shortcut
          <div key={key} className="shortcut-list__row">{/* a <div> may group dt/dd inside a <dl> */}
            <dt><kbd>{key}</kbd></dt>{/* the key */}
            <dd>{t(label)}</dd>{/* what it does */}
          </div> // end of the pair
        ))}{/* end of the pairs */}
      </dl>{/* end of the list */}
      <form method="dialog">{/* a button in a method="dialog" form closes the dialog without JavaScript */}
        <button type="submit" className="btn">{t('shortcuts.close')}</button>{/* "Close" */}
      </form>{/* end of the form */}
    </dialog> // end of the dialog
  ); // end of return
}); // end of ShortcutHelp

export default ShortcutHelp; // used by the map page
