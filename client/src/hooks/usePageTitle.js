/**
 * usePageTitle.js - set the browser tab title: "<title> · ImalMjesta".
 * Pass already-translated text (or nothing while data is loading).
 */
import { useEffect } from 'react'; // run code after rendering
import { useI18n } from '../i18n/I18nContext.jsx'; // translations

/**
 * @param {string} [title] the page's title
 */
export default function usePageTitle(title) { // used by every page
  const { t } = useI18n(); // translate function
  useEffect(() => { // after rendering ...
    document.title = title ? `${title} · ${t('app.name')}` : t('app.name'); // ... set the tab title
  }, [title, t]); // again when the title or the language changes
} // end of usePageTitle
