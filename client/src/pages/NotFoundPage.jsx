/**
 * NotFoundPage.jsx - shown for any address that does not match a page.
 */
import { Link } from 'react-router-dom'; // links inside the app
import { useI18n } from '../i18n/I18nContext.jsx'; // translations
import usePageTitle from '../hooks/usePageTitle.js'; // tab title

export default function NotFoundPage() { // the route "*"
  const { t } = useI18n(); // translate function
  usePageTitle(t('notFound.title')); // tab title

  return ( // what the page draws
    <div className="container container--narrow">{/* narrow page */}
      <h1>{t('notFound.title')}</h1>{/* "Page not found" */}
      <p>{t('notFound.text')}</p>{/* explanation */}
      <p>{/* back link */}
        <Link className="btn" to="/">{/* styled as a button */}
          {t('zone.backToMap')}{/* "Back to the map" */}
        </Link>{/* end of the link */}
      </p>{/* end of the paragraph */}
    </div> // end of the page
  ); // end of return
} // end of NotFoundPage
