/**
 * Set the browser tab title: "<title> · ImalMjesta".
 * Pass already-translated text (or nothing while data is loading).
 */
import { useEffect } from 'react';
import { useI18n } from '../i18n/I18nContext.jsx';

export default function usePageTitle(title) {
  const { t } = useI18n();
  useEffect(() => {
    document.title = title ? `${title} · ${t('app.name')}` : t('app.name');
  }, [title, t]);
}
