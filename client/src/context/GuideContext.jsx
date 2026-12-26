/**
 * GuideContext.jsx - 2.2 first-visit guide: three short screens that explain
 * ImalMjesta. It opens by itself on the first visit in this browser; after
 * that, the footer link and the About page can open it again (openGuide()).
 *
 * It is a native <dialog> opened with showModal(): the browser traps focus
 * inside it, closes it with Escape and returns focus afterwards. Whether it
 * was seen is saved in this browser only (localStorage "imalmjesta.guideSeen").
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'; // React building blocks
import { useI18n } from '../i18n/I18nContext.jsx'; // translations
import { readText, writeText } from '../utils/storage.js'; // safe localStorage access

const STORAGE_KEY = 'imalmjesta.guideSeen'; // "1" once the guide was closed
export const GUIDE_STEPS = [ // the three screens: [symbol, translation key prefix]
  ['🅿', 'guide.step1'], // find a spot and report in one tap
  ['🕒', 'guide.step2'], // plan the arrival
  ['☆', 'guide.step3'], // useful without an account
]; // end of GUIDE_STEPS

const GuideContext = createContext(null); // the context object

/**
 * Provides openGuide() and draws the dialog.
 * @param {{children: React.ReactNode}} props the app
 */
export function GuideProvider({ children }) { // wraps the app (see main.jsx)
  const { t } = useI18n(); // translate function
  const dialogRef = useRef(null); // the <dialog> element
  const headingRef = useRef(null); // the step heading
  const [step, setStep] = useState(0); // the screen shown (0, 1, 2)

  const openGuide = useCallback(() => { // show the guide from the first screen
    setStep(0); // start at the beginning
    if (!dialogRef.current?.open) dialogRef.current?.showModal(); // modal: the rest of the page is inert
  }, []); // never changes

  useEffect(() => { // first visit in this browser: open by itself
    if (readText(STORAGE_KEY) !== '1') openGuide(); // not seen yet
  }, [openGuide]); // only once in practice

  useEffect(() => { // a new screen: move focus to its heading so screen readers read it
    if (dialogRef.current?.open) headingRef.current?.focus(); // only while the dialog is open
  }, [step]); // when the screen changes

  const close = () => dialogRef.current?.close(); // closing fires the "close" event below
  const onClose = () => writeText(STORAGE_KEY, '1'); // any way of closing (button, Escape) counts as seen

  const last = step === GUIDE_STEPS.length - 1; // the third screen?
  const [symbol, prefix] = GUIDE_STEPS[step]; // this screen's symbol and texts
  const value = useMemo(() => ({ openGuide }), [openGuide]); // the object components receive

  return ( // what this provider draws
    <GuideContext.Provider value={value}>{/* give openGuide to every child */}
      {children}{/* the app */}
      <dialog ref={dialogRef} className="dialog guide" aria-labelledby="guide-title" aria-describedby="guide-text" onClose={onClose}>{/* hidden until showModal() */}
        <p className="guide__progress">{t('guide.progress', { n: step + 1, total: GUIDE_STEPS.length })}</p>{/* "Step 1 of 3" */}
        <p className="guide__symbol" aria-hidden="true">{symbol}</p>{/* a big symbol (decoration) */}
        <h2 id="guide-title" ref={headingRef} tabIndex={-1}>{t(`${prefix}Title`)}</h2>{/* the screen's heading (focusable by code) */}
        <p id="guide-text">{t(`${prefix}Text`)}</p>{/* the screen's text */}
        <div className="button-row guide__buttons">{/* navigation */}
          <button type="button" className="btn btn--ghost" onClick={close}>{/* skip */}
            {t('guide.skip')}{/* "Skip" */}
          </button>{/* end of the button */}
          {step > 0 && ( // not on the first screen
            <button type="button" className="btn btn--secondary" onClick={() => setStep((n) => n - 1)}>{/* back */}
              {t('guide.back')}{/* "Back" */}
            </button> // end of the button
          )}{/* end of the back check */}
          <button // next / finish
            type="button" // not a form submit
            className="btn" // main button
            onClick={() => (last ? close() : setStep((n) => n + 1))} // finish or go on
          >{/* end of the opening tag */}
            {last ? t('guide.finish') : t('guide.next')}{/* "Start using ImalMjesta" / "Next" */}
          </button>{/* end of the button */}
        </div>{/* end of the navigation */}
      </dialog>{/* end of the dialog */}
    </GuideContext.Provider> // end of the provider
  ); // end of return
} // end of GuideProvider

/**
 * Hook: const { openGuide } = useGuide();
 * @returns {{openGuide: Function}} the context value
 */
export function useGuide() { // used by the footer and the About page
  const context = useContext(GuideContext); // read the context
  if (!context) throw new Error('useGuide must be used inside <GuideProvider>'); // programming mistake
  return context; // the value
} // end of useGuide
