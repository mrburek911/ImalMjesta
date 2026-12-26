/**
 * AboutPage.jsx - about page (/about): why the app exists, how it works,
 * 2.1 what works without an account, trust points, privacy and limits.
 */
import { Link } from 'react-router-dom'; // links inside the app
import { useI18n } from '../i18n/I18nContext.jsx'; // translations
import usePageTitle from '../hooks/usePageTitle.js'; // tab title

export default function AboutPage() { // the route "/about"
  const { t } = useI18n(); // translate function
  usePageTitle(t('about.title')); // tab title

  return ( // what the page draws
    <div className="container">{/* page width */}
      <article className="card prose">{/* readable text block */}
        <h1>{t('about.title')}</h1>{/* "About ImalMjesta" */}
        <p className="lead">{t('about.lead')}</p>{/* introduction */}

        <h2>{t('about.whyTitle')}</h2>{/* "Why it matters" */}
        <ul>{/* reasons */}
          {[1, 2, 3, 4].map((n) => ( // four reasons
            <li key={n}>{t(`about.why${n}`)}</li> // one reason
          ))}{/* end of the reasons */}
        </ul>{/* end of the list */}

        <h2>{t('about.howTitle')}</h2>{/* "How it works" */}
        <ol>{/* steps */}
          {[1, 2, 3, 4].map((n) => ( // four steps
            <li key={n}>{t(`about.how${n}`)}</li> // one step
          ))}{/* end of the steps */}
        </ol>{/* end of the list */}

        <h2>{t('about.noAccountTitle')}</h2>{/* 2.1: "Useful without an account" */}
        <ul>{/* features */}
          {[1, 2, 3].map((n) => ( // three items
            <li key={n}>{t(`about.noAccount${n}`)}</li> // one item
          ))}{/* end of the items */}
        </ul>{/* end of the list */}

        <h2>{t('about.trustTitle')}</h2>{/* "Trust points" */}
        <p>{t('about.trustText')}</p>{/* explanation */}

        <h2>{t('about.privacyTitle')}</h2>{/* "Your data" */}
        <p>{t('about.privacyText')}</p>{/* explanation */}

        <h2>{t('about.limitsTitle')}</h2>{/* "Limits" */}
        <p>{t('about.limitsText')}</p>{/* explanation */}

        <p>{/* back link */}
          <Link className="btn" to="/">{/* styled as a button */}
            {t('zone.backToMap')}{/* "Back to the map" */}
          </Link>{/* end of the link */}
        </p>{/* end of the paragraph */}
      </article>{/* end of the article */}
    </div> // end of the page
  ); // end of return
} // end of AboutPage
