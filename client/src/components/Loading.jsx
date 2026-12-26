import { useI18n } from '../i18n/I18nContext.jsx';

/** Small "Loading…" placeholder, announced politely to screen readers. */
export default function Loading() {
  const { t } = useI18n();
  return (
    <div className="container">
      <p className="muted" role="status">
        {t('app.loading')}
      </p>
    </div>
  );
}
