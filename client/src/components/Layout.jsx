/**
 * Layout.jsx - page frame: skip link, header (brand, navigation, language
 * switch, 2.1 display settings), 2.1 announcement and parking banners,
 * <main> with the current page (<Outlet />), and footer.
 * 2.4: on phones a navigation bar at the bottom (BottomNav.jsx) replaces the
 * menu button in the header, and an offline message can appear.
 */
import { useEffect, useRef, useState } from 'react'; // React hooks
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'; // routing
import { useI18n, LANGUAGES } from '../i18n/I18nContext.jsx'; // translations + language list
import { useAuth } from '../context/AuthContext.jsx'; // the logged-in user
import { useToast } from '../context/ToastContext.jsx'; // on-page messages
import useFormat from '../hooks/useFormat.js'; // error messages
import DisplaySettings from './DisplaySettings.jsx'; // 2.1: theme + text size
import AlertBanner from './AlertBanner.jsx'; // 2.1: announcements
import ParkingBanner from './ParkingBanner.jsx'; // 2.1: running parking timer, 2.7: "Parked: ..."
import ParkingDialog from './ParkingDialog.jsx'; // 2.7: "How full is it?" after parking and leaving
import OfflineBanner from './OfflineBanner.jsx'; // 2.4: "You are offline"
import BottomNav from './BottomNav.jsx'; // 2.4: navigation bar on phones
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
  const headerRef = useRef(null); // 2.4: the header (its height is measured)
  const bannersRef = useRef(null); // 2.4: the banners under it (their height is measured)
  const menuRef = useRef(null); // 2.4: the list of all links
  const menuButtonRef = useRef(null); // 2.4: the Menu button in the bottom bar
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

  // 2.4: tell the CSS how high the header and banners are, so the map can
  // fill exactly the rest of a phone screen (--top-height in the CSS files).
  useEffect(() => { // set up once
    const measure = () => { // store the current heights
      const root = document.documentElement; // the <html> element
      const header = headerRef.current.offsetHeight; // height of the header (it stays on top while scrolling)
      root.style.setProperty('--header-height', `${header}px`); // only the header
      root.style.setProperty('--top-height', `${header + bannersRef.current.offsetHeight}px`); // header + banners
    }; // end of measure
    measure(); // now
    if (typeof ResizeObserver === 'undefined') return undefined; // very old browsers: only once
    const observer = new ResizeObserver(measure); // and whenever the size changes (e.g. a banner appears)
    observer.observe(headerRef.current); // watch the header
    observer.observe(bannersRef.current); // watch the banners
    return () => observer.disconnect(); // stop watching on unmount
  }, []); // only once

  // 2.4: the open phone menu: focus its first link, close it with Escape or a tap outside.
  useEffect(() => { // when the menu opens or closes
    if (!menuOpen) return undefined; // closed: nothing to do
    menuRef.current?.querySelector('a, button')?.focus(); // move the keyboard / screen reader into the menu
    const onKey = (event) => { // a key was pressed
      if (event.key !== 'Escape') return; // only Escape
      event.stopPropagation(); // do not close anything else as well
      setMenuOpen(false); // close the menu
      menuButtonRef.current?.focus(); // back to the button
    }; // end of onKey
    const onPointer = (event) => { // the screen was touched
      if (!menuRef.current?.contains(event.target) && !menuButtonRef.current?.contains(event.target)) setMenuOpen(false); // outside: close
    }; // end of onPointer
    document.addEventListener('keydown', onKey, true); // listen (first, before the pages)
    document.addEventListener('pointerdown', onPointer); // listen
    return () => { // clean up when it closes
      document.removeEventListener('keydown', onKey, true); // stop listening
      document.removeEventListener('pointerdown', onPointer); // stop listening
    }; // end of cleanup
  }, [menuOpen]); // when the menu opens or closes

  async function handleLogout() { // the "Log out" button
    setMenuOpen(false); // 2.4: close the phone menu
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
      <header ref={headerRef} className="site-header">{/* the top bar */}
        <div className="header__inner">{/* centred content */}
          <Link to="/" className="brand">{/* logo + name, links to the map */}
            <span className="brand__mark" aria-hidden="true">{/* the "P" square (decoration) */}
              P{/* the letter */}
            </span>{/* end of the mark */}
            {t('app.name')}{/* "ImalMjesta" */}
          </Link>{/* end of the brand */}
          <nav className="nav" aria-label={t('nav.label')}>{/* "Main navigation" */}
            <ul id="main-menu" ref={menuRef} className={`nav__list${menuOpen ? ' is-open' : ''}`}>{/* the links (2.4: on phones a box above the bottom bar) */}
              {items.map((item) => ( // one item per link
                <li key={item.to}>{/* list item */}
                  <NavLink to={item.to} end={item.end} onClick={() => setMenuOpen(false)}>{/* NavLink sets aria-current="page" on the active link */}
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

      <div ref={bannersRef}>{/* 2.4: all banners together (measured for the map height) */}
        <OfflineBanner />{/* 2.4: "You are offline" (empty while online) */}
        <AlertBanner />{/* 2.1: announcements (renders nothing when there are none) */}
        <ParkingBanner />{/* 2.7: where the driver is parked, and the timer (renders nothing when not parked) */}
      </div>{/* end of the banners */}

      <main id="main" ref={mainRef} tabIndex={-1}>{/* the skip link target; focusable by code */}
        <Outlet />{/* the current page */}
      </main>{/* end of the main content */}

      <footer className="site-footer">{/* the bottom bar */}
        <p>{t('app.footer')}</p>{/* version and credits */}
        <p>{/* 2.2: reopen the guide */}
          <button type="button" className="link-button" onClick={openGuide}>{t('guide.reopen')}</button>{/* "How ImalMjesta works (short guide)" */}
        </p>{/* end of the line */}
      </footer>{/* end of the footer */}

      <ParkingDialog />{/* 2.7: hidden until "I parked here" or "I'm leaving now" */}
      <BottomNav user={user} menuOpen={menuOpen} onToggleMenu={() => setMenuOpen((open) => !open)} menuRef={menuButtonRef} />{/* 2.4: only visible on phones */}
    </> // end of the fragment
  ); // end of return
} // end of Layout
