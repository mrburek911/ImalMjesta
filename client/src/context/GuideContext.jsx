/**
 * GuideContext.jsx - 2.2 first-visit guide: three short screens that explain
 * ImalMjesta. It opens by itself on the first visit in this browser; after
 * that, the footer link and the About page can open it again (openGuide()).
 *
 * It is a native <dialog> opened with showModal(): the browser traps focus
 * inside it, closes it with Escape and returns focus afterwards. Whether it
 * was seen is saved in this browser only (localStorage "imalmjesta.guideSeen").
 *
 * Uses: client/src/i18n/I18nContext.jsx, client/src/utils/storage.js
 * Used by: client/src/components/Layout.jsx, client/src/main.jsx, client/src/pages/AboutPage.jsx
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'; // React building blocks. import { a } from file = take the part with the name a out of that file
import { useI18n } from '../i18n/I18nContext.jsx'; // translations
import { readText, writeText } from '../utils/storage.js'; // safe localStorage access

const STORAGE_KEY = 'imalmjesta.guideSeen'; // the text "1" means: already seen. const = a name whose value is set once
export const GUIDE_STEPS = [ // a list of pairs: a sign and the beginning of the text's name; "Title" and "Text" are added below. export = other files may import it
  ['🅿', 'guide.step1'], // texts guide.step1Title and guide.step1Text
  ['🕒', 'guide.step2'], // texts guide.step2Title and guide.step2Text
  ['☆', 'guide.step3'], // texts guide.step3Title and guide.step3Text
]; // end of GUIDE_STEPS: ] ends the list, the semicolon ends the command

const GuideContext = createContext(null); // the channel for openGuide()

/**
 * Provides openGuide() and draws the dialog.
 * @param {{children: React.ReactNode}} props the app
 * Used by: client/src/main.jsx
 */
export function GuideProvider({ children }) { // it gives a function to everybody AND draws the window itself. ({ a, b }) = the function gets one object and takes these parts out of it
  const { t } = useI18n(); // for all texts of the window. const { a, b } = x takes the parts a and b out of the object x
  const dialogRef = useRef(null); // useRef gives access to the real element of the page
  const headingRef = useRef(null); // needed to move the focus there
  const [step, setStep] = useState(0); // counting starts at 0, so the first screen is 0. useState keeps a value between two drawings: [the value, the function that changes it]; changing it draws the component again. [a, b] = takes the first and the second element out of a list

  const openGuide = useCallback(() => { // Layout.jsx (footer) and AboutPage.jsx call it. useCallback keeps the same function until something in the list at its end changes. (x) => y = a short function: it gets x and gives back y
    setStep(0); // always begin with the first screen
    if (!dialogRef.current?.open) dialogRef.current?.showModal(); // showModal() is a function of the browser: it opens the window and blocks the rest of the page. ?. in case the element is not there yet; an open window must not be opened again. ! = not
  }, []); // [] = always the same function

  useEffect(() => { // runs after the first drawing. useEffect runs this function after drawing; the list at its end says when to run it again
    if (readText(STORAGE_KEY) !== '1') openGuide(); // !== = not equal: never closed before, so open it. if (condition) = do it only when the condition is true
  }, [openGuide]); // openGuide never changes, so this happens once

  useEffect(() => { // a new screen should be read out by a screen reader
    if (dialogRef.current?.open) headingRef.current?.focus(); // focus() puts the keyboard and the screen reader on the heading
  }, [step]); // runs when "step" changes

  const close = () => dialogRef.current?.close(); // the browser then sends the event "close"
  const onClose = () => writeText(STORAGE_KEY, '1'); // remembered for good, so the guide does not come back at the next visit

  const last = step === GUIDE_STEPS.length - 1; // length is 3, so the last one has number 2. === = is exactly the same
  const [symbol, prefix] = GUIDE_STEPS[step]; // [symbol, prefix] takes both parts of the pair
  const value = useMemo(() => ({ openGuide }), [openGuide]); // only one function is offered. useMemo calculates again only when something in the list at its end changes

  return ( // JSX: looks like HTML, but it is JavaScript. return = the result of the function
    <GuideContext.Provider value={value}>{/* everything inside can call openGuide(). value = what every component inside can read with useContext. { } inside the tags = here JavaScript begins, and its result is shown */}
      {children}{/* the whole app is drawn here */}
      <dialog ref={dialogRef} className="dialog guide" aria-labelledby="guide-title" aria-describedby="guide-text" onClose={onClose}>{/* <dialog> = the browser's own window; ref connects it with dialogRef; the two aria names say which texts describe it. className = the name(s) under which the CSS files describe the look: .dialog is in components.css */}
        <p className="guide__progress">{t('guide.progress', { n: step + 1, total: GUIDE_STEPS.length })}</p>{/* step + 1, because people start counting at 1. t('name') takes the text from en.js or bs.js. <p> = a paragraph */}
        <p className="guide__symbol" aria-hidden="true">{symbol}</p>{/* screen readers skip it because of aria-hidden. aria-hidden = screen readers skip it */}
        <h2 id="guide-title" ref={headingRef} tabIndex={-1}>{t(`${prefix}Title`)}</h2>{/* tabIndex -1 = can get the focus from code, but not with the Tab key. <h2> = a heading one level below <h1>. id = a name that exists only once on the page */}
        <p id="guide-text">{t(`${prefix}Text`)}</p>{/* the explanation of this screen. `text ${value}` = a text with values put into it */}
        <div className="button-row guide__buttons">{/* the buttons side by side. <div> = a plain box that groups other elements */}
          <button type="button" className="btn btn--ghost" onClick={close}>{/* can be left at any time. <button> = something to press; type="button" keeps it from sending a form. onClick = the function that runs after a click */}
            {t('guide.skip')}{/* the text comes from en.js / bs.js */}
          </button>{/* end of the button: </...> closes the tag with the same name */}
          {step > 0 && ( // && = draw this only if step is bigger than 0. condition && something = draw it only if the condition is true
            <button type="button" className="btn btn--secondary" onClick={() => setStep((n) => n - 1)}>{/* (n) => n - 1 takes the present number and makes it one smaller */}
              {t('guide.back')}{/* the text of the button */}
            </button> // end of the button
          )}{/* end of the back check: ) ends the group, } ends the JavaScript part */}
          <button // one button that changes its meaning on the last screen
            type="button" // without this a button inside a form would send the form
            className="btn" // the look, defined in base.css
            onClick={() => (last ? close() : setStep((n) => n + 1))} // last ? close : one step further. a ? b : c = if a is true take b, otherwise c
          >{/* end of the opening tag: > ends the first tag of <button>; what follows stands inside it */}
            {last ? t('guide.finish') : t('guide.next')}{/* two texts, depending on the screen */}
          </button>{/* end of the button */}
        </div>{/* end of the navigation */}
      </dialog>{/* end of the dialog */}
    </GuideContext.Provider> // end of the provider
  ); // end of return: ) ends what return gives back, the semicolon ends the command
} // end of GuideProvider: } ends the function GuideProvider

/**
 * Hook: const { openGuide } = useGuide();
 * @returns {{openGuide: Function}} the context value
 * Used by: client/src/components/Layout.jsx, client/src/pages/AboutPage.jsx
 */
export function useGuide() { // components write: const { openGuide } = useGuide(). export = other files may import it
  const context = useContext(GuideContext); // reads the value of the provider in main.jsx
  if (!context) throw new Error('useGuide must be used inside <GuideProvider>'); // only possible if the provider is missing: a mistake of the programmer. throw = stop here and report an error. new = make a new object of this kind
  return context; // { openGuide }
} // end of useGuide: } ends the function useGuide
