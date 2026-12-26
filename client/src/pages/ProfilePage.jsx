/**
 * ProfilePage.jsx - profile page (/profile): user info, trust level with
 * progress, own reports. Only reachable when logged in (wrapped in
 * <RequireAuth> in App.jsx). 2.3: no photos. 2.9: + change password and delete the account.
 *
 * Uses: client/src/components/AccountSettings.jsx, client/src/components/StatusBadge.jsx,
 *    client/src/context/ToastContext.jsx, client/src/hooks/useFormat.js, client/src/hooks/usePageTitle.js,
 *    client/src/i18n/I18nContext.jsx, client/src/services/api.js
 * Used by: client/src/App.jsx
 */
import { useEffect, useState } from 'react'; // tools of React for components. useEffect = does something after drawing, useState = keeps a value between two drawings. import { a } from file = take the part with the name a out of that file
import { Link } from 'react-router-dom'; // links that do not load the page again. Link = a link that does not reload the page
import { users } from '../services/api.js'; // the users API
import { useI18n } from '../i18n/I18nContext.jsx'; // the texts in Bosnian and English
import { useToast } from '../context/ToastContext.jsx'; // small messages at the bottom of the screen
import useFormat from '../hooks/useFormat.js'; // functions that write times, prices, distances and errors as text (client/src/hooks/useFormat.js). without { } = the main thing ("export default") of that file
import usePageTitle from '../hooks/usePageTitle.js'; // writes the title of the browser tab
import { StatusBadge, ProblemStatusTag } from '../components/StatusBadge.jsx'; // badges
import AccountSettings from '../components/AccountSettings.jsx'; // 2.9: "Change password" and "Delete my account"

export default function ProfilePage() { // App.jsx shows it at the address /profile, inside <RequireAuth>. export default = the main thing of this file; it is imported without { }
  const { t } = useI18n(); // t('name') gives a text in the chosen language (client/src/i18n/I18nContext.jsx). const { a, b } = x takes the parts a and b out of the object x. const = a name whose value is set once
  const showToast = useToast(); // showToast(text, type) shows a small message at the bottom of the screen (client/src/context/ToastContext.jsx)
  const { formatDate, timeAgo, errorMessage } = useFormat(); // functions that write times, prices, distances and errors as text (client/src/hooks/useFormat.js)
  const [profile, setProfile] = useState(null); // null until the answer has arrived. useState keeps a value between two drawings: [the value, the function that changes it]; changing it draws the component again. [a, b] = takes the first and the second element out of a list
  usePageTitle(t('profile.title')); // usePageTitle writes it into the tab of the browser. t('name') takes the text from en.js or bs.js

  useEffect(() => { // an effect, because loading data is not part of drawing. useEffect runs this function after drawing; the list at its end says when to run it again. (x) => y = a short function: it gets x and gives back y
    users // the object "users" of client/src/services/api.js
      .profile() // GET /api/users/me/profile; the server takes the user from the cookie, so nobody can ask for another one
      .then(setProfile) // setProfile gets the answer directly and stores it. .then() runs when the answer is there
      .catch((err) => showToast(errorMessage(err), 'error')); // the red message at the bottom. .catch() runs if something went wrong
  }, [showToast, errorMessage]); // these functions do not change in practice, so it loads once

  if (!profile) { // ! = not: there is no answer yet. if (condition) = do it only when the condition is true
    return ( // something to look at while the data is loading. return = the result of the function
      <div className="container">{/* keeps the page from becoming too wide on big screens. <div> = a plain box that groups other elements. className = the name(s) under which the CSS files describe the look: .container is in base.css */}
        <h1>{t('profile.title')}</h1>{/* "Profile". <h1> = the most important heading; every page has exactly one. { } inside the tags = here JavaScript begins, and its result is shown */}
        <p className="muted" role="status">{/* announced politely. <p> = a paragraph. role = tells screen readers what this is */}
          {t('app.loading')}{/* "Loading…" */}
        </p>{/* end of the text: </...> closes the tag with the same name */}
      </div> // end of the page
    ); // end of return: ) ends what return gives back, the semicolon ends the command
  } // end of the loading case: } ends the "if" part

  const { user, trust, statusReports, problemReports } = profile; // takes four parts out of the answer at once

  return ( // everything inside the brackets appears on the screen
    <div className="container">{/* keeps the page from becoming too wide on big screens */}
      <h1>{t('profile.title')}</h1>{/* "Profile" */}
      <div className="grid grid--2">{/* two columns on wide screens, one on phones */}
        <section className="card" aria-labelledby="user-name">{/* user info. <section> = a part of the page with its own heading. aria-labelledby = the id of the text that gives this part its name */}
          <h2 id="user-name">{user.name}</h2>{/* the name. <h2> = a heading one level below <h1>. id = a name that exists only once on the page */}
          <dl className="info-list">{/* label/value pairs. <dl> = a list of pairs: name and value */}
            <dt>{t('auth.email')}</dt>{/* "E-mail". <dt> = the name in a pair */}
            <dd>{user.email}</dd>{/* the e-mail. <dd> = the value in a pair */}
            <dt>{t('profile.role')}</dt>{/* "Role" */}
            <dd>{user.role === 'admin' ? t('profile.roleAdmin') : t('profile.roleDriver')}</dd>{/* condition ? this : that. === = is exactly the same */}
          </dl>{/* end of the list */}
          <p className="muted">{t('profile.memberSince', { date: formatDate(user.createdAt) })}</p>{/* "Member since ..." */}
        </section>{/* end of the user card */}

        <section className="card" aria-labelledby="trust-title">{/* trust level */}
          <h2 id="trust-title">{t('profile.trust')}</h2>{/* "Trust level" */}
          <p className="trust-level">{t(`trust.${trust.level}`)}</p>{/* "Reliable". `text ${value}` = a text with values put into it */}
          <p id="trust-points">{t('profile.trustPoints', { n: trust.points })}</p>{/* "12 points" */}
          <progress // <progress> is the browser's own bar
            className="trust-meter" // styled bar
            max={trust.nextLevelAt ?? Math.max(trust.points, 1)} // without a next level the bar is full: max and value are equal; at least 1, because max may not be 0. ?? = take the value on the right if the left one is missing (null or undefined). Math.max = the biggest of the values
            value={trust.points} // how far the bar is filled. value = what is shown or chosen now
            aria-labelledby="trust-points" // the screen reader reads the text with the id "trust-points" as its name
          />{/* end of the bar: /> ends <progress ...; the / says that nothing stands inside it */}
          <p className="muted">{/* what is next */}
            {trust.nextLevel // null at the highest level
              ? t('profile.trustNext', { n: trust.nextLevelAt - trust.points, level: t(`trust.${trust.nextLevel}`) }) // how many points are missing, and the name of the next level
              : t('profile.trustMax')}{/* "You have the highest level" */}
          </p>{/* end of the text */}
          <p className="hint">{t('profile.trustExplain')}</p>{/* how points work */}
        </section>{/* end of the trust card */}
      </div>{/* end of the first row */}

      <div className="grid grid--2">{/* two columns on wide screens, one on phones */}
        <section className="card" aria-labelledby="sr-title">{/* own status reports */}
          <h2 id="sr-title">{t('profile.myStatusReports')}</h2>{/* "My status reports" */}
          <ul className="report-list">{/* the reports. <ul> = a list without numbers */}
            {statusReports.length === 0 && <li className="muted">{t('profile.noStatusReports')}</li>}{/* a sentence instead of an empty list. <li> = one line of a list */}
            {statusReports.map((r) => ( // one item per report. .map() makes a new list by doing something with every element
              <li key={r.id}>{/* the report. key = a different value for each element of a list, so React can tell them apart */}
                <StatusBadge status={r.status} />{/* what was reported. <StatusBadge> is our own component from StatusBadge.jsx; the names after it are the values it gets */}
                <Link to={`/zones/${r.zoneId}`}>{r.zoneName}</Link>{/* the zone. Link (react-router-dom) = a link that changes the page without loading it again; "to" is the address */}
                <span className="muted">{/* time + state. <span> = a small piece inside a line */}
                  {timeAgo(r.createdAt)} · {r.isActive ? t('profile.active') : t('profile.expired')}{/* "5 min ago · Active" */}
                </span>{/* end of the time */}
              </li> // end of the report
            ))}{/* end of the reports: ) ends the result of the short function, ) ends statusReports.map(, } ends the JavaScript part */}
          </ul>{/* end of the list */}
        </section>{/* end of the card */}

        <section className="card" aria-labelledby="pr-title">{/* own problem reports */}
          <h2 id="pr-title">{t('profile.myProblemReports')}</h2>{/* "My problem reports". t('name') takes the text from en.js or bs.js */}
          <ul className="report-list">{/* the reports */}
            {problemReports.length === 0 && <li className="muted">{t('profile.noProblemReports')}</li>}{/* a sentence instead of an empty list */}
            {problemReports.map((r) => ( // one item per report. (x) => y = a short function: it gets x and gives back y
              <li key={r.id}>{/* the report */}
                <ProblemStatusTag status={r.status} />{/* "Open" ... <ProblemStatusTag> is our own component from StatusBadge.jsx; the names after it are the values it gets */}
                <span>{t(`category.${r.category}`)}</span>{/* the category */}
                <Link to={`/zones/${r.zoneId}`}>{r.zoneName}</Link>{/* the zone */}
                <span className="muted">{formatDate(r.createdAt)}</span>{/* the date. className = the name(s) under which the CSS files describe the look: .muted is in base.css */}
              </li> // end of the report
            ))}{/* end of the reports: ) ends the result of the short function, ) ends problemReports.map(, } ends the JavaScript part */}
          </ul>{/* end of the list */}
        </section>{/* end of the card */}
      </div>{/* end of the second row */}

      <AccountSettings user={user} />{/* 2.9: the two account boxes. <AccountSettings> is our own component from AccountSettings.jsx; the names after it are the values it gets */}
    </div> // end of the page
  ); // end of return: ) ends what return gives back, the semicolon ends the command
} // end of ProfilePage: } ends the function ProfilePage
