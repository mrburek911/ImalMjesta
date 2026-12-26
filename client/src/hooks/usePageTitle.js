/**
 * usePageTitle.js - set the browser tab title: "<title> · ImalMjesta".
 * Pass already-translated text (or nothing while data is loading).
 *
 * Uses: client/src/i18n/I18nContext.jsx
 * Used by: client/src/pages/AboutPage.jsx, client/src/pages/AdminPage.jsx,
 *    client/src/pages/LoginPage.jsx, client/src/pages/MapPage.jsx,
 *    client/src/pages/NotFoundPage.jsx, client/src/pages/ProfilePage.jsx,
 *    client/src/pages/RegisterPage.jsx, client/src/pages/ReportPage.jsx,
 *    client/src/pages/StatsPage.jsx, client/src/pages/ZonePage.jsx
 */
import { useEffect } from 'react'; // run code after rendering. useEffect = does something after drawing. import { a } from file = take the part with the name a out of that file
import { useI18n } from '../i18n/I18nContext.jsx'; // translations

/**
 * @param {string} [title] the page's title
 */
export default function usePageTitle(title) { // every page calls it with its own title. export default = the main thing of this file; it is imported without { }
  const { t } = useI18n(); // only the translate function is needed here. const { a, b } = x takes the parts a and b out of the object x. const = a name whose value is set once
  useEffect(() => { // the title is outside of React's part of the page, so it is changed in an effect. useEffect runs this function after drawing; the list at its end says when to run it again. (x) => y = a short function: it gets x and gives back y
    document.title = title ? `${title} · ${t('app.name')}` : t('app.name'); // document.title is the text on the browser tab; without a title only "ImalMjesta" stands there. a ? b : c = if a is true take b, otherwise c. t('name') takes the text from en.js or bs.js
  }, [title, t]); // runs again if the page or the language changes
} // end of usePageTitle: } ends the function usePageTitle
