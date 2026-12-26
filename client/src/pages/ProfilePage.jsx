/**
 * ProfilePage.jsx - profile page (/profile): user info, trust level with
 * progress, own reports. Only reachable when logged in (wrapped in
 * <RequireAuth> in App.jsx). 2.2: a link to the "after" photo of fixed problems.
 */
import { useEffect, useState } from 'react'; // React hooks
import { Link } from 'react-router-dom'; // links inside the app
import { users } from '../services/api.js'; // the users API
import { useI18n } from '../i18n/I18nContext.jsx'; // translations
import { useToast } from '../context/ToastContext.jsx'; // on-page messages
import useFormat from '../hooks/useFormat.js'; // formatting
import usePageTitle from '../hooks/usePageTitle.js'; // tab title
import { StatusBadge, ProblemStatusTag } from '../components/StatusBadge.jsx'; // badges

export default function ProfilePage() { // the route "/profile"
  const { t } = useI18n(); // translate function
  const showToast = useToast(); // show messages
  const { formatDate, timeAgo, errorMessage } = useFormat(); // formatting
  const [profile, setProfile] = useState(null); // the API answer
  usePageTitle(t('profile.title')); // tab title

  useEffect(() => { // load the profile once
    users // the API
      .profile() // GET /api/users/me/profile
      .then(setProfile) // show it
      .catch((err) => showToast(errorMessage(err), 'error')); // explain a failure
  }, [showToast, errorMessage]); // once (these never change)

  if (!profile) { // still loading
    return ( // a placeholder
      <div className="container">{/* page width */}
        <h1>{t('profile.title')}</h1>{/* "Profile" */}
        <p className="muted" role="status">{/* announced politely */}
          {t('app.loading')}{/* "Loading…" */}
        </p>{/* end of the text */}
      </div> // end of the page
    ); // end of return
  } // end of the loading case

  const { user, trust, statusReports, problemReports } = profile; // the parts of the answer

  return ( // what the page draws
    <div className="container">{/* page width */}
      <h1>{t('profile.title')}</h1>{/* "Profile" */}
      <div className="grid grid--2">{/* two columns */}
        <section className="card" aria-labelledby="user-name">{/* user info */}
          <h2 id="user-name">{user.name}</h2>{/* the name */}
          <dl className="info-list">{/* label/value pairs */}
            <dt>{t('auth.email')}</dt>{/* "E-mail" */}
            <dd>{user.email}</dd>{/* the e-mail */}
            <dt>{t('profile.role')}</dt>{/* "Role" */}
            <dd>{user.role === 'admin' ? t('profile.roleAdmin') : t('profile.roleDriver')}</dd>{/* "Admin" / "Driver" */}
          </dl>{/* end of the list */}
          <p className="muted">{t('profile.memberSince', { date: formatDate(user.createdAt) })}</p>{/* "Member since ..." */}
        </section>{/* end of the user card */}

        <section className="card" aria-labelledby="trust-title">{/* trust level */}
          <h2 id="trust-title">{t('profile.trust')}</h2>{/* "Trust level" */}
          <p className="trust-level">{t(`trust.${trust.level}`)}</p>{/* "Reliable" */}
          <p id="trust-points">{t('profile.trustPoints', { n: trust.points })}</p>{/* "12 points" */}
          <progress // progress towards the next level (full at the top level)
            className="trust-meter" // styled bar
            max={trust.nextLevelAt ?? Math.max(trust.points, 1)} // the next level's points (or full)
            value={trust.points} // current points
            aria-labelledby="trust-points" // read together with the points text
          />{/* end of the bar */}
          <p className="muted">{/* what is next */}
            {trust.nextLevel // not at the top yet
              ? t('profile.trustNext', { n: trust.nextLevelAt - trust.points, level: t(`trust.${trust.nextLevel}`) }) // "18 more points to Trusted"
              : t('profile.trustMax')}{/* "You have the highest level" */}
          </p>{/* end of the text */}
          <p className="hint">{t('profile.trustExplain')}</p>{/* how points work */}
        </section>{/* end of the trust card */}
      </div>{/* end of the first row */}

      <div className="grid grid--2">{/* two columns */}
        <section className="card" aria-labelledby="sr-title">{/* own status reports */}
          <h2 id="sr-title">{t('profile.myStatusReports')}</h2>{/* "My status reports" */}
          <ul className="report-list">{/* the reports */}
            {statusReports.length === 0 && <li className="muted">{t('profile.noStatusReports')}</li>}{/* empty list */}
            {statusReports.map((r) => ( // one item per report
              <li key={r.id}>{/* the report */}
                <StatusBadge status={r.status} />{/* what was reported */}
                <Link to={`/zones/${r.zoneId}`}>{r.zoneName}</Link>{/* the zone */}
                <span className="muted">{/* time + state */}
                  {timeAgo(r.createdAt)} · {r.isActive ? t('profile.active') : t('profile.expired')}{/* "5 min ago · Active" */}
                </span>{/* end of the time */}
              </li> // end of the report
            ))}{/* end of the reports */}
          </ul>{/* end of the list */}
        </section>{/* end of the card */}

        <section className="card" aria-labelledby="pr-title">{/* own problem reports */}
          <h2 id="pr-title">{t('profile.myProblemReports')}</h2>{/* "My problem reports" */}
          <ul className="report-list">{/* the reports */}
            {problemReports.length === 0 && <li className="muted">{t('profile.noProblemReports')}</li>}{/* empty list */}
            {problemReports.map((r) => ( // one item per report
              <li key={r.id}>{/* the report */}
                <ProblemStatusTag status={r.status} />{/* "Open" ... */}
                <span>{t(`category.${r.category}`)}</span>{/* the category */}
                <Link to={`/zones/${r.zoneId}`}>{r.zoneName}</Link>{/* the zone */}
                <span className="muted">{formatDate(r.createdAt)}</span>{/* the date */}
                {r.afterPhotoUrl && ( // 2.2: the municipality added a photo of the fix
                  <a href={r.afterPhotoUrl} target="_blank" rel="noopener noreferrer">{/* opens in a new tab */}
                    {t('gallery.seeFix')}{/* "Photo after the fix" */}
                    <span className="visually-hidden"> {t('navigate.newTab')}</span>{/* "(opens in a new tab)" */}
                  </a> // end of the link
                )}{/* end of the photo check */}
              </li> // end of the report
            ))}{/* end of the reports */}
          </ul>{/* end of the list */}
        </section>{/* end of the card */}
      </div>{/* end of the second row */}
    </div> // end of the page
  ); // end of return
} // end of ProfilePage
