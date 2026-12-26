/**
 * useFormat.js - formatting helpers for the current language (see utils/format.js).
 * Usage: const { timeAgo, formatPrice } = useFormat();
 */
import { useMemo } from 'react'; // remember a value between renders
import { useI18n } from '../i18n/I18nContext.jsx'; // the language and translations
import { createFormatters } from '../utils/format.js'; // the plain formatter functions

/**
 * @returns {object} the formatters for the current language
 */
export default function useFormat() { // used by most components
  const { t, lang } = useI18n(); // translate function + language code
  return useMemo(() => createFormatters(t, lang), [t, lang]); // rebuilt only when the language changes
} // end of useFormat
