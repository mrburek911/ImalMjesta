/**
 * Profile page: user info, trust level with progress, own reports.
 * Only reachable when logged in (wrapped in <RequireAuth> in App.jsx).
 */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { users } from '../services/api.js';
import { useI18n } from '../i18n/I18nContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import useFormat from '../hooks/useFormat.js';
import usePageTitle from '../hooks/usePageTitle.js';
import { StatusBadge, ProblemStatusTag } from '../components/StatusBadge.jsx';

export default function ProfilePage() {
  const { t } = useI18n();
  const showToast = useToast();
  const { formatDate, timeAgo, errorMessage } = useFormat();
  const [profile, setProfile] = useState(null);
  usePageTitle(t('profile.title'));

  useEffect(() => {
    users
      .profile()
      .then(setProfile)
      .catch((err) => showToast(errorMessage(err), 'error'));
  }, [showToast, errorMessage]);

  if (!profile) {
    return (
      <div className="container">
        <h1>{t('profile.title')}</h1>
        <p className="muted" role="status">
          {t('app.loading')}
        </p>
      </div>
    );
  }

  const { user, trust, statusReports, problemReports } = profile;

  return (
    <div className="container">
      <h1>{t('profile.title')}</h1>
      <div className="grid grid--2">
        <section className="card" aria-labelledby="user-name">
          <h2 id="user-name">{user.name}</h2>
          <dl className="info-list">
            <dt>{t('auth.email')}</dt>
            <dd>{user.email}</dd>
            <dt>{t('profile.role')}</dt>
            <dd>{user.role === 'admin' ? t('profile.roleAdmin') : t('profile.roleDriver')}</dd>
          </dl>
          <p className="muted">{t('profile.memberSince', { date: formatDate(user.createdAt) })}</p>
        </section>

        <section className="card" aria-labelledby="trust-title">
          <h2 id="trust-title">{t('profile.trust')}</h2>
          <p className="trust-level">{t(`trust.${trust.level}`)}</p>
          <p id="trust-points">{t('profile.trustPoints', { n: trust.points })}</p>
          {/* Progress towards the next level (full at the top level). */}
          <progress
            className="trust-meter"
            max={trust.nextLevelAt ?? Math.max(trust.points, 1)}
            value={trust.points}
            aria-labelledby="trust-points"
          />
          <p className="muted">
            {trust.nextLevel
              ? t('profile.trustNext', { n: trust.nextLevelAt - trust.points, level: t(`trust.${trust.nextLevel}`) })
              : t('profile.trustMax')}
          </p>
          <p className="hint">{t('profile.trustExplain')}</p>
        </section>
      </div>

      <div className="grid grid--2">
        <section className="card" aria-labelledby="sr-title">
          <h2 id="sr-title">{t('profile.myStatusReports')}</h2>
          <ul className="report-list">
            {statusReports.length === 0 && <li className="muted">{t('profile.noStatusReports')}</li>}
            {statusReports.map((r) => (
              <li key={r.id}>
                <StatusBadge status={r.status} />
                <Link to={`/zones/${r.zoneId}`}>{r.zoneName}</Link>
                <span className="muted">
                  {timeAgo(r.createdAt)} · {r.isActive ? t('profile.active') : t('profile.expired')}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section className="card" aria-labelledby="pr-title">
          <h2 id="pr-title">{t('profile.myProblemReports')}</h2>
          <ul className="report-list">
            {problemReports.length === 0 && <li className="muted">{t('profile.noProblemReports')}</li>}
            {problemReports.map((r) => (
              <li key={r.id}>
                <ProblemStatusTag status={r.status} />
                <span>{t(`category.${r.category}`)}</span>
                <Link to={`/zones/${r.zoneId}`}>{r.zoneName}</Link>
                <span className="muted">{formatDate(r.createdAt)}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
