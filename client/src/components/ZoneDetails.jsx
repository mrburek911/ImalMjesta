/**
 * Zone information + report buttons, used by the map panel and the zone page.
 *
 * Purely presentational: it receives data and callbacks, and the page does
 * the API calls (through useZoneActions).
 *
 * Props:
 *   zone, user
 *   onReport(zone, status), onLeaving(zone), busy
 *   headingLevel  'h1' | 'h2'
 *   headingId     id for aria-labelledby (the heading can receive focus)
 *   headingRef    ref to the heading, so the page can move focus to it
 *   showLinks     show "Zone details" / "Report a problem" links
 */
import { Link, useLocation } from 'react-router-dom';
import { useI18n } from '../i18n/I18nContext.jsx';
import useFormat from '../hooks/useFormat.js';
import { StatusBadge, TypeTag, AccessibleTag, STATUS_SYMBOLS } from './StatusBadge.jsx';

const BASE_STATUSES = ['free', 'crowded', 'full'];

function ReportActions({ zone, user, onReport, onLeaving, busy }) {
  const { t } = useI18n();
  const location = useLocation();

  if (!user) {
    const next = encodeURIComponent(location.pathname + location.search);
    return (
      <p className="notice">
        <Link to={`/login?next=${next}`}>{t('nav.login')}</Link> - {t('panel.loginToReport')}
      </p>
    );
  }

  // "Closed" is only offered for zones with a ramp (the API enforces this too).
  const statuses = zone.hasRamp ? [...BASE_STATUSES, 'closed'] : BASE_STATUSES;

  return (
    <div className="zone-actions">
      <fieldset className="status-buttons">
        <legend>{t('panel.reportStatus')}</legend>
        <div className="button-row">
          {statuses.map((status) => (
            <button
              key={status}
              type="button"
              className={`btn btn--status btn--${status}`}
              disabled={busy}
              onClick={() => onReport(zone, status)}
            >
              <span aria-hidden="true">{STATUS_SYMBOLS[status]} </span>
              {t(`status.${status}`)}
            </button>
          ))}
        </div>
      </fieldset>
      <button type="button" className="btn btn--secondary" disabled={busy} onClick={() => onLeaving(zone)}>
        <span aria-hidden="true">🚗 </span>
        {t('leaving.button')}
      </button>
    </div>
  );
}

export default function ZoneDetails({
  zone,
  user,
  onReport,
  onLeaving,
  busy = false,
  headingLevel = 'h2',
  headingId,
  headingRef,
  showLinks = true,
}) {
  const { t } = useI18n();
  const { timeAgo, formatPrice, formatTimeLimit, formatPayment } = useFormat();
  const Heading = headingLevel;

  return (
    <div className="zone-details">
      <Heading id={headingId} ref={headingRef} className="zone-details__title" tabIndex={-1}>
        {zone.name}
      </Heading>

      <p className="tags">
        <TypeTag type={zone.type} />
        {zone.isAccessible && <AccessibleTag />}
      </p>

      {zone.hasRamp && (
        <p className="ramp-note">
          <span aria-hidden="true">⊘ </span>
          {t('panel.ramp')}
        </p>
      )}

      {zone.leavingCount > 0 && (
        <p className="leaving-note">
          <span aria-hidden="true">🚗 </span>
          {t('leaving.badge', { n: zone.leavingCount })}
        </p>
      )}

      <dl className="info-list">
        <dt>{t('panel.status')}</dt>
        <dd>
          <StatusBadge status={zone.status} />
        </dd>
        <dt>{t('panel.price')}</dt>
        <dd>{formatPrice(zone.pricePerHour)}</dd>
        <dt>{t('panel.timeLimit')}</dt>
        <dd>{formatTimeLimit(zone.timeLimitMinutes)}</dd>
        <dt>{t('panel.payment')}</dt>
        <dd>{formatPayment(zone.paymentMethods)}</dd>
        <dt>{t('panel.reports')}</dt>
        <dd>{zone.activeReports}</dd>
        <dt>{t('panel.lastUpdated')}</dt>
        <dd>{timeAgo(zone.lastUpdated)}</dd>
        {zone.openProblems !== undefined && (
          <>
            <dt>{t('panel.openProblems')}</dt>
            <dd>{zone.openProblems}</dd>
          </>
        )}
      </dl>

      <ReportActions zone={zone} user={user} onReport={onReport} onLeaving={onLeaving} busy={busy} />

      {showLinks && (
        <p className="zone-links">
          <Link to={`/zones/${zone.id}`}>{t('panel.details')}</Link>
          <Link to={`/report?zone=${zone.id}`}>{t('panel.reportProblem')}</Link>
        </p>
      )}
    </div>
  );
}
