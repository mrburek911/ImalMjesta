/** Shown for any address that does not match a page. */
import { Link } from 'react-router-dom';
import { useI18n } from '../i18n/I18nContext.jsx';
import usePageTitle from '../hooks/usePageTitle.js';

export default function NotFoundPage() {
  const { t } = useI18n();
  usePageTitle(t('notFound.title'));

  return (
    <div className="container container--narrow">
      <h1>{t('notFound.title')}</h1>
      <p>{t('notFound.text')}</p>
      <p>
        <Link className="btn" to="/">
          {t('zone.backToMap')}
        </Link>
      </p>
    </div>
  );
}
