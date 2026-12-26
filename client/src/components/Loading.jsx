/**
 * Loading.jsx - small "Loading…" placeholder, announced politely to screen readers.
 */
import { useI18n } from '../i18n/I18nContext.jsx'; // translations

export default function Loading() { // used while pages load data
  const { t } = useI18n(); // translate function
  return ( // what this component draws
    <div className="container">{/* normal page width */}
      <p className="muted" role="status">{/* role=status: read out politely */}
        {t('app.loading')}{/* "Loading…" */}
      </p>{/* end of the text */}
    </div> // end of the container
  ); // end of return
} // end of Loading
