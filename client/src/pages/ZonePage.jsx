/**
 * Zone details page (/zones/:id): full info, active reports, report
 * buttons and "leaving now". Refreshes every 30 seconds.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { zones as zonesApi } from '../services/api.js';
import { useI18n } from '../i18n/I18nContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import useFormat from '../hooks/useFormat.js';
import usePageTitle from '../hooks/usePageTitle.js';
import usePolling from '../hooks/usePolling.js';
import useZoneActions from '../hooks/useZoneActions.js';
import ZoneDetails from '../components/ZoneDetails.jsx';
import { StatusBadge } from '../components/StatusBadge.jsx';
import { minutesUntil } from '../utils/format.js';

const POLL_INTERVAL_MS = 30_000;

export default function ZonePage() {
  const { id } = useParams();
  const { t } = useI18n();
  const { user } = useAuth();
  const { timeAgo, errorMessage } = useFormat();
  const { report, leave, busy } = useZoneActions();
  const [zone, setZone] = useState(null);
  const [error, setError] = useState(null);
  const headingRef = useRef(null);
  usePageTitle(zone?.name ?? t('zone.title'));

  // Only positive whole numbers are valid ids; anything else is "not found".
  const zoneId = /^[1-9]\d*$/.test(id ?? '') ? Number(id) : null;

  const load = useCallback(async () => {
    if (!zoneId) {
      setError({ code: 'NOT_FOUND' });
      return;
    }
    try {
      setZone((await zonesApi.get(zoneId)).zone);
      setError(null);
    } catch (err) {
      setError(err);
    }
  }, [zoneId]);

  useEffect(() => {
    setZone(null);
    load();
  }, [load]);
  usePolling(load, POLL_INTERVAL_MS);

  async function handleReport(z, status) {
    if (await report(z, status)) {
      await load();
      headingRef.current?.focus();
    }
  }

  async function handleLeaving(z) {
    if (await leave(z)) {
      await load();
      headingRef.current?.focus();
    }
  }

  return (
    <div className="container">
      <p>
        <Link to="/">{t('zone.backToMap')}</Link>
      </p>

      {error && !zone ? (
        <section className="card">
          <h1>{t('zone.title')}</h1>
          <p className="form-error">{error.code === 'NOT_FOUND' ? t('zone.notFound') : errorMessage(error)}</p>
        </section>
      ) : !zone ? (
        <p className="muted" role="status">
          {t('app.loading')}
        </p>
      ) : (
        <div className="grid grid--2">
          <section className="card" aria-labelledby="zone-title">
            <ZoneDetails
              zone={zone}
              user={user}
              busy={busy}
              onReport={handleReport}
              onLeaving={handleLeaving}
              headingLevel="h1"
              headingId="zone-title"
              headingRef={headingRef}
              showLinks={false}
            />
            <p>
              <Link to={`/report?zone=${zone.id}`}>{t('panel.reportProblem')}</Link>
            </p>
          </section>

          <section className="card" aria-labelledby="reports-title">
            <h2 id="reports-title">{t('zone.activeReports')}</h2>
            <ul className="report-list">
              {zone.reports.length === 0 && <li className="muted">{t('zone.noReports')}</li>}
              {zone.reports.map((r) => (
                <li key={r.id}>
                  <StatusBadge status={r.status} />
                  <span>{timeAgo(r.createdAt)}</span>
                  <span className="muted">{t('zone.reportedBy', { level: t(`trust.${r.reporterTrustLevel}`) })}</span>
                  <span className="muted">{t('zone.expiresIn', { n: minutesUntil(r.expiresAt) })}</span>
                </li>
              ))}
            </ul>
            <p className="hint">{t('zone.howStatus')}</p>
          </section>
        </div>
      )}
    </div>
  );
}
