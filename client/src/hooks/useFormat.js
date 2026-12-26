/**
 * Formatting helpers for the current language (see utils/format.js).
 * Usage: const { timeAgo, formatPrice } = useFormat();
 */
import { useMemo } from 'react';
import { useI18n } from '../i18n/I18nContext.jsx';
import { createFormatters } from '../utils/format.js';

export default function useFormat() {
  const { t, lang } = useI18n();
  return useMemo(() => createFormatters(t, lang), [t, lang]);
}
