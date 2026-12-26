/** About page: why the app exists, how it works, trust points, privacy, limits. */
import { Link } from 'react-router-dom';
import { useI18n } from '../i18n/I18nContext.jsx';
import usePageTitle from '../hooks/usePageTitle.js';

export default function AboutPage() {
  const { t } = useI18n();
  usePageTitle(t('about.title'));

  return (
    <div className="container">
      <article className="card prose">
        <h1>{t('about.title')}</h1>
        <p className="lead">{t('about.lead')}</p>

        <h2>{t('about.whyTitle')}</h2>
        <ul>
          {[1, 2, 3, 4].map((n) => (
            <li key={n}>{t(`about.why${n}`)}</li>
          ))}
        </ul>

        <h2>{t('about.howTitle')}</h2>
        <ol>
          {[1, 2, 3, 4].map((n) => (
            <li key={n}>{t(`about.how${n}`)}</li>
          ))}
        </ol>

        <h2>{t('about.trustTitle')}</h2>
        <p>{t('about.trustText')}</p>

        <h2>{t('about.privacyTitle')}</h2>
        <p>{t('about.privacyText')}</p>

        <h2>{t('about.limitsTitle')}</h2>
        <p>{t('about.limitsText')}</p>

        <p>
          <Link className="btn" to="/">
            {t('zone.backToMap')}
          </Link>
        </p>
      </article>
    </div>
  );
}
