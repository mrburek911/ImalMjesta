/**
 * Layout.jsx - page frame: skip link, header (brand, navigation, language
 * switch, 2.1 display settings), 2.1 announcement and timer banners,
 * <main> with the current page (<Outlet />), and footer.
 */
import { useEffect, useRef, useState } from 'react'; // React hooks
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'; // routing
import { useI18n, LANGUAGES } from '../i18n/I18nContext.jsx'; // translations + language list
import { useAuth } from '../context/AuthContext.jsx'; // the logged-in user
import { useToast } from '../context/ToastContext.jsx'; // on-page messages
import useFormat from '../hooks/useFormat.js'; // error messages
import DisplaySettings from './DisplaySettings.jsx'; // 2.1: theme + text size
import AlertBanner from './AlertBanner.jsx'; // 2.1: announcements
import TimerBanner from './TimerBanner.jsx'; // 2.1: running parking timer
import { useGuide } from '../context/GuideContext.jsx'; // 2.2: reopen the first-visit guide

/** Menu links. `show` decides visibility for the current user. */
const NAV_ITEMS = [ // in menu order
  { to: '/', label: 'nav.map', end: true }, // map (end: only exact "/" is active)
  { to: '/report', label: 'nav.report' }, // problem form
  { to: '/stats', label: 'nav.stats' }, // statistics
  { to: '/about', label: 'nav.about' }, // about
  { to: '/admin', label: 'nav.admin', show: (user) => user?.role === 'admin' }, // admins only
  { to: '/profile', label: 'nav.profile', show: (user) => !!user }, // logged in only
  { to: '/login', label: 'nav.login', show: (user) => !user }, // guests only
  { to: '/register', label: 'nav.register', show: (user) => !user }, // guests only
]; // end of NAV_ITEMS

/**
 * The language select (BS / EN).
 */
function LanguageSwitch() { // used in the header
  const { t, lang, setLang } = useI18n(); // current language + setter
  return ( // what this component draws
    <div className="lang-switch">{/* label + select */}
      <label htmlFor="lang-switch">{t('nav.language')}</label>{/* "Language" */}
      <select id="lang-switch" className="lang-switch__select" value={lang} onChange={(e) => setLang(e.target.value)}>{/* changes at once */}
        {LANGUAGES.map((code) => ( // one option per language
          <option key={code} value={code}>{/* e.g. "bs" */}
            {code.toUpperCase()}{/* e.g. "BS" */}
          </option> // end of the option
        ))}{/* end of the options */}
      </select>{/* end of the select */}
    </div> // end of the switch
  ); // end of return
} // end of LanguageSwitch

export default function Layout() { // used as the parent route in App.jsx
  const { t } = useI18n(); // translate function
  const { user, loading, logout } = useAuth(); // user + logout
  const showToast = useToast(); // show messages
  const { errorMessage } = useFormat(); // translate errors
  const { openGuide } = useGuide(); // 2.2: show the guide again
  const navigate = useNavigate(); // change page from code
  const location = useLocation(); // the current address
  const [menuOpen, setMenuOpen] = useState(false); // is the mobile menu open?
  const mainRef = useRef(null); // the <main> element
  const previousPath = useRef(location.pathname); // the last path, to detect real page changes

  // After navigating to another page: close the mobile menu, scroll to the
  // top and move keyboard/screen-reader focus to the new content (in a
  // single-page app the browser does not do this by itself).
  useEffect(() => { // runs when the path changes
    if (previousPath.current === location.pathname) return; // same page (e.g. only ?query changed)
    previousPath.current = location.pathname; // remember the new path
    setMenuOpen(false); // close the mobile menu
    window.scrollTo(0, 0); // scroll to the top
    mainRef.current?.focus(); // focus the content
  }, [location.pathname]); // when the path changes

  async function handleLogout() { // the "Log out" button
    try { // the request may fail
      await logout(); // log out on the server
      navigate('/'); // back to the map
    } catch (err) { // e.g. offline
      showToast(errorMessage(err), 'error'); // explain
    } // end of try/catch
  } // end of handleLogout

  const items = loading ? [] : NAV_ITEMS.filter((item) => !item.show || item.show(user)); // while /auth/me loads we do not know which links to show

  return ( // what this component draws
    <>{/* several top-level elements */}
      <a className="skip-link" href="#main">{/* visible only when focused with the keyboard */}
        {t('app.skipToContent')}{/* "Skip to main content" */}
      </a>{/* end of the skip link */}
      <header className="site-header">{/* the top bar */}
        <div className="header__inner">{/* centred content */}
          <Link to="/" className="brand">{/* logo + name, links to the map */}
            <span className="brand__mark" aria-hidden="true">{/* the "P" square (decoration) */}
              P{/* the letter */}
            </span>{/* end of the mark */}
            {t('app.name')}{/* "ImalMjesta" */}
          </Link>{/* end of the brand */}
          <nav className="nav" aria-label={t('nav.label')}>{/* "Main navigation" */}
            <button // the mobile menu button
              type="button" // not a form submit
              className="nav-toggle" // hidden on wide screens
              aria-expanded={menuOpen} // open/closed for screen readers
              aria-controls="main-menu" // which element it opens
              onClick={() => setMenuOpen((open) => !open)} // toggle
            >{/* end of the opening tag */}
              <span className="nav-toggle__bars" aria-hidden="true" />{/* the ☰ icon drawn by CSS */}
              {t('nav.menu')}{/* "Menu" */}
            </button>{/* end of the button */}
            <ul id="main-menu" className={`nav__list${menuOpen ? ' is-open' : ''}`}>{/* the links */}
              {items.map((item) => ( // one item per link
                <li key={item.to}>{/* list item */}
                  <NavLink to={item.to} end={item.end}>{/* NavLink sets aria-current="page" on the active link */}
                    {t(item.label)}{/* the link text */}
                  </NavLink>{/* end of the link */}
                </li> // end of the item
              ))}{/* end of the links */}
              {user && ( // logged in: show "Log out"
                <li>{/* list item */}
                  <button type="button" className="link-button" onClick={handleLogout}>{/* looks like a link */}
                    {t('nav.logout')}{/* "Log out" */}
                  </button>{/* end of the button */}
                </li> // end of the item
              )}{/* end of the logout check */}
            </ul>{/* end of the list */}
          </nav>{/* end of the navigation */}
          <div className="header__tools">{/* 2.1: display settings + language together */}
            <DisplaySettings />{/* 2.1: theme and text size */}
            <LanguageSwitch />{/* BS / EN */}
          </div>{/* end of the tools */}
        </div>{/* end of the inner header */}
      </header>{/* end of the header */}

      <AlertBanner />{/* 2.1: announcements (renders nothing when there are none) */}
      <TimerBanner />{/* 2.1: running timer (renders nothing without a timer) */}

      <main id="main" ref={mainRef} tabIndex={-1}>{/* the skip link target; focusable by code */}
        <Outlet />{/* the current page */}
      </main>{/* end of the main content */}

      <footer className="site-footer">{/* the bottom bar */}
        <p>{t('app.footer')}</p>{/* version and credits */}
        <p>{/* 2.2: reopen the guide */}
          <button type="button" className="link-button" onClick={openGuide}>{t('guide.reopen')}</button>{/* "How ImalMjesta works (short guide)" */}
        </p>{/* end of the line */}
      </footer>{/* end of the footer */}
    </> // end of the fragment
  ); // end of return
} // end of Layout
