/**
 * Layout.jsx - page frame: skip link, header (brand, navigation, language
 * switch, 2.1 display settings), 2.1 announcement and parking banners,
 * <main> with the current page (<Outlet />), and footer.
 * 2.4: on phones a navigation bar at the bottom (BottomNav.jsx) replaces the
 * menu button in the header, and an offline message can appear.
 *
 * Uses: client/src/components/AlertBanner.jsx, client/src/components/BottomNav.jsx,
 *    client/src/components/DisplaySettings.jsx, client/src/components/OfflineBanner.jsx,
 *    client/src/components/ParkingBanner.jsx, client/src/components/ParkingDialog.jsx,
 *    client/src/context/AuthContext.jsx, client/src/context/GuideContext.jsx,
 *    client/src/context/ToastContext.jsx, client/src/hooks/useFormat.js,
 *    client/src/i18n/I18nContext.jsx
 * Used by: client/src/App.jsx
 */
import { useEffect, useRef, useState } from 'react'; // tools of React for components. useEffect = does something after drawing, useRef = a box that keeps its content, useState = keeps a value between two drawings. import { a } from file = take the part with the name a out of that file
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'; // routing. Link = a link that does not reload the page, NavLink = a link that knows if it is active, Outlet = the place for the present page, useLocation = the present address, useNavigate = change the page from code
import { useI18n, LANGUAGES } from '../i18n/I18nContext.jsx'; // translations + language list
import { useAuth } from '../context/AuthContext.jsx'; // who is logged in
import { useToast } from '../context/ToastContext.jsx'; // small messages at the bottom of the screen
import useFormat from '../hooks/useFormat.js'; // turns errors into sentences. without { } = the main thing ("export default") of that file
import DisplaySettings from './DisplaySettings.jsx'; // 2.1: theme + text size
import AlertBanner from './AlertBanner.jsx'; // 2.1: announcements
import ParkingBanner from './ParkingBanner.jsx'; // 2.1: running parking timer, 2.7: "Parked: ..."
import ParkingDialog from './ParkingDialog.jsx'; // 2.7: "How full is it?" after parking and leaving
import OfflineBanner from './OfflineBanner.jsx'; // 2.4: "You are offline"
import BottomNav from './BottomNav.jsx'; // 2.4: navigation bar on phones
import { useGuide } from '../context/GuideContext.jsx'; // 2.2: reopen the first-visit guide

/** Menu links. `show` decides visibility for the current user. */
const NAV_ITEMS = [ // a list instead of written-out links: a new page needs only one new line here. const = a name whose value is set once
  { to: '/', label: 'nav.map', end: true }, // "end" = active only if the address is exactly "/", because every address begins with "/"
  { to: '/report', label: 'nav.report' }, // ReportPage.jsx
  { to: '/stats', label: 'nav.stats' }, // StatsPage.jsx
  { to: '/about', label: 'nav.about' }, // AboutPage.jsx
  { to: '/admin', label: 'nav.admin', show: (user) => user?.role === 'admin' }, // "show" is a function that says who may see the link; the server checks the rights again. ?. = stop without an error if the part before it is missing. (x) => y = a short function: it gets x and gives back y
  { to: '/profile', label: 'nav.profile', show: (user) => !!user }, // !! turns the user object into true and null into false
  { to: '/login', label: 'nav.login', show: (user) => !user }, // ! turns null into true: only guests see it
  { to: '/register', label: 'nav.register', show: (user) => !user }, // only guests see it
]; // end of NAV_ITEMS: ] ends the list, the semicolon ends the command

/**
 * The language select (BS / EN).
 */
function LanguageSwitch() { // only used in this file
  const { t, lang, setLang } = useI18n(); // from I18nContext.jsx. const { a, b } = x takes the parts a and b out of the object x
  return ( // everything inside the brackets appears on the screen. return = the result of the function
    <div className="lang-switch">{/* label + select. <div> = a plain box that groups other elements. className = the name(s) under which the CSS files describe the look: .lang-switch is in base.css */}
      <label htmlFor="lang-switch">{t('nav.language')}</label>{/* "Language". t('name') takes the text from en.js or bs.js. <label> = the text of a field; htmlFor names the id of that field */}
      <select id="lang-switch" className="lang-switch__select" value={lang} onChange={(e) => setLang(e.target.value)}>{/* e.target.value is "bs" or "en"; every text of the page changes at once. <select> = a list from which one entry is chosen. id = a name that exists only once on the page */}
        {LANGUAGES.map((code) => ( // LANGUAGES comes from I18nContext.jsx. .map() makes a new list by doing something with every element. { } inside the tags = here JavaScript begins, and its result is shown
          <option key={code} value={code}>{/* e.g. "bs". <option> = one entry; value is what the program gets. key = a different value for each element of a list, so React can tell them apart */}
            {code.toUpperCase()}{/* e.g. "BS". .toUpperCase() makes capital letters */}
          </option> // end of the option: </...> closes the tag with the same name
        ))}{/* end of the options: ) ends the result of the short function, ) ends LANGUAGES.map(, } ends the JavaScript part */}
      </select>{/* end of the select */}
    </div> // end of the switch
  ); // end of return: ) ends what return gives back, the semicolon ends the command
} // end of LanguageSwitch: } ends the function LanguageSwitch

export default function Layout() { // App.jsx puts every page inside it. export default = the main thing of this file; it is imported without { }
  const { t } = useI18n(); // t('name') gives a text in the chosen language (client/src/i18n/I18nContext.jsx)
  const { user, loading, logout } = useAuth(); // loading is true until the server has said who is logged in
  const showToast = useToast(); // showToast(text, type) shows a small message at the bottom of the screen (client/src/context/ToastContext.jsx)
  const { errorMessage } = useFormat(); // errorMessage(err) turns an error into a sentence (client/src/hooks/useFormat.js)
  const { openGuide } = useGuide(); // opens the window of GuideContext.jsx
  const navigate = useNavigate(); // navigate('/') changes the page without loading it again
  const location = useLocation(); // location.pathname is, for example, "/stats"
  const [menuOpen, setMenuOpen] = useState(false); // only for phones; the CSS ignores it on wide screens. useState keeps a value between two drawings: [the value, the function that changes it]; changing it draws the component again. [a, b] = takes the first and the second element out of a list
  const mainRef = useRef(null); // gets the focus after a change of the page. useRef = a box whose content (.current) stays the same between two drawings
  const headerRef = useRef(null); // its height is needed below
  const bannersRef = useRef(null); // its height is needed below
  const menuRef = useRef(null); // needed to put the focus into the menu
  const menuButtonRef = useRef(null); // needed to give the focus back
  const previousPath = useRef(location.pathname); // a box that remembers the last address between two drawings

  // After navigating to another page: close the mobile menu, scroll to the
  // top and move keyboard/screen-reader focus to the new content (in a
  // single-page app the browser does not do this by itself).
  useEffect(() => { // an effect, because it works with the real page. useEffect runs this function after drawing; the list at its end says when to run it again
    if (previousPath.current === location.pathname) return; // the address is the same, for example at the very first drawing. === = is exactly the same. if (condition) = do it only when the condition is true
    previousPath.current = location.pathname; // for the next comparison
    setMenuOpen(false); // the user has chosen a page, so the menu has done its job
    window.scrollTo(0, 0); // (0, 0) = the top left corner
    mainRef.current?.focus(); // a screen reader then starts to read the new page. .focus() puts the keyboard on this element
  }, [location.pathname]); // only when the address changes

  // 2.4: tell the CSS how high the header and banners are, so the map can
  // fill exactly the rest of a phone screen (--top-height in the CSS files).
  useEffect(() => { // an effect, because sizes can be measured only after drawing
    const measure = () => { // called now and after every change of a size
      const root = document.documentElement; // variables of the CSS are set on this element
      const header = headerRef.current.offsetHeight; // offsetHeight = the height in pixels
      root.style.setProperty('--header-height', `${header}px`); // components.css reads it with var(--header-height). `text ${value}` = a text with values put into it
      root.style.setProperty('--top-height', `${header + bannersRef.current.offsetHeight}px`); // components.css reads it with var(--top-height) and gives the rest of the screen to the map
    }; // end of measure: } ends the function, the semicolon ends the command
    measure(); // the first measurement
    if (typeof ResizeObserver === 'undefined') return undefined; // typeof ... === 'undefined' = the browser does not have this tool
    const observer = new ResizeObserver(measure); // the browser calls "measure" whenever one of the observed elements changes its size. new = make a new object of this kind
    observer.observe(headerRef.current); // for example when the text becomes bigger
    observer.observe(bannersRef.current); // for example when an announcement is closed
    return () => observer.disconnect(); // React calls this function if the frame disappears
  }, []); // [] = only once

  // 2.4: the open phone menu: focus its first link, close it with Escape or a tap outside.
  useEffect(() => { // an effect, because it works with the real page. (x) => y = a short function: it gets x and gives back y
    if (!menuOpen) return undefined; // undefined = there is nothing to clean up
    menuRef.current?.querySelector('a, button')?.focus(); // querySelector('a, button') finds the first link or button inside the menu. ?. = stop without an error if the part before it is missing
    const onKey = (event) => { // the function for all keys
      if (event.key !== 'Escape') return; // !== = not equal: every other key is ignored
      event.stopPropagation(); // a page may listen to Escape too (for example to close the zone panel); one key press should do only one thing. stopPropagation() = nobody else gets this event
      setMenuOpen(false); // the menu disappears
      menuButtonRef.current?.focus(); // so the keyboard user stays at the same place
    }; // end of onKey: } ends the function, the semicolon ends the command
    const onPointer = (event) => { // pointerdown = a finger or the mouse was pressed
      if (!menuRef.current?.contains(event.target) && !menuButtonRef.current?.contains(event.target)) setMenuOpen(false); // ! = not: neither inside the menu nor on the button itself (its own click already switches the menu). && = and
    }; // end of onPointer: } ends the function, the semicolon ends the command
    document.addEventListener('keydown', onKey, true); // true = this listener is asked before all others. addEventListener = call this function whenever the event happens
    document.addEventListener('pointerdown', onPointer); // for touches outside of the menu
    return () => { // React calls this function when menuOpen changes
      document.removeEventListener('keydown', onKey, true); // "true" must stand here too, otherwise the listener is not found. removeEventListener = stop calling the function
      document.removeEventListener('pointerdown', onPointer); // the same for touches
    }; // end of cleanup: } ends the function, the semicolon ends the command
  }, [menuOpen]); // runs again when the menu opens or closes

  async function handleLogout() { // async, because the server has to be asked
    setMenuOpen(false); // 2.4: close the phone menu
    try { // without a connection, for example; then "catch" below takes over. try = if something goes wrong in here, catch takes over
      await logout(); // logout() of AuthContext.jsx; the login is deleted in the database too. await = wait for the answer before going on
      navigate('/'); // the present page may be only for logged-in users
    } catch (err) { // e.g. offline
      showToast(errorMessage(err), 'error'); // useFormat.js turns the error into a sentence
    } // end of try/catch: } ends the "catch" part
  } // end of handleLogout: } ends the function handleLogout

  const items = loading ? [] : NAV_ITEMS.filter((item) => !item.show || item.show(user)); // loading ? [] : ... = while we do not know who the user is, no link is shown; then filter keeps links without "show", and links whose "show" says true. a ? b : c = if a is true take b, otherwise c. || = or

  return ( // everything inside the brackets appears on the screen
    <>{/* several top-level elements. <> </> = a wrapper that leaves nothing on the page */}
      <a className="skip-link" href="#main">{/* visible only when focused with the keyboard. <a> = a link; href is the address. className = the name(s) under which the CSS files describe the look: .skip-link is in base.css */}
        {t('app.skipToContent')}{/* "Skip to main content". t('name') takes the text from en.js or bs.js */}
      </a>{/* end of the skip link */}
      <header ref={headerRef} className="site-header">{/* the top bar. <header> = the top of the page. ref = connects the element with a box made by useRef */}
        <div className="header__inner">{/* centred content. <div> = a plain box that groups other elements */}
          <Link to="/" className="brand">{/* logo + name, links to the map. Link (react-router-dom) = a link that changes the page without loading it again; "to" is the address */}
            <span className="brand__mark" aria-hidden="true">{/* the "P" square (decoration). <span> = a small piece inside a line. aria-hidden = screen readers skip it */}
              P{/* the letter */}
            </span>{/* end of the mark */}
            {t('app.name')}{/* "ImalMjesta" */}
          </Link>{/* end of the brand */}
          <nav className="nav" aria-label={t('nav.label')}>{/* "Main navigation". <nav> = a group of links for finding one's way. aria-label = the name that screen readers say */}
            <ul id="main-menu" ref={menuRef} className={`nav__list${menuOpen ? ' is-open' : ''}`}>{/* the links (2.4: on phones a box above the bottom bar). <ul> = a list without numbers. id = a name that exists only once on the page */}
              {items.map((item) => ( // map draws the part below once for every link. .map() makes a new list by doing something with every element
                <li key={item.to}>{/* list item. <li> = one line of a list. key = a different value for each element of a list, so React can tell them apart */}
                  <NavLink to={item.to} end={item.end} onClick={() => setMenuOpen(false)}>{/* NavLink sets aria-current="page" on the active link. end = only the exact address counts as active. onClick = the function that runs after a click */}
                    {t(item.label)}{/* the link text */}
                  </NavLink>{/* end of the link */}
                </li> // end of the item
              ))}{/* end of the links: ) ends the result of the short function, ) ends items.map(, } ends the JavaScript part */}
              {user && ( // logged in: show "Log out". condition && something = draw it only if the condition is true
                <li>{/* list item */}
                  <button type="button" className="link-button" onClick={handleLogout}>{/* looks like a link. <button> = something to press; type="button" keeps it from sending a form */}
                    {t('nav.logout')}{/* "Log out" */}
                  </button>{/* end of the button */}
                </li> // end of the item
              )}{/* end of the logout check: ) ends the group, } ends the JavaScript part */}
            </ul>{/* end of the list */}
          </nav>{/* end of the navigation */}
          <div className="header__tools">{/* 2.1: display settings + language together */}
            <DisplaySettings />{/* 2.1: theme and text size. <DisplaySettings> is our own component from DisplaySettings.jsx; the names after it are the values it gets */}
            <LanguageSwitch />{/* BS / EN. <LanguageSwitch> is written further up in this file */}
          </div>{/* end of the tools */}
        </div>{/* end of the inner header */}
      </header>{/* end of the header */}

      <div ref={bannersRef}>{/* 2.4: all banners together (measured for the map height) */}
        <OfflineBanner />{/* 2.4: "You are offline" (empty while online). <OfflineBanner> is our own component from OfflineBanner.jsx; the names after it are the values it gets */}
        <AlertBanner />{/* 2.1: announcements (renders nothing when there are none). <AlertBanner> is our own component from AlertBanner.jsx; the names after it are the values it gets */}
        <ParkingBanner />{/* 2.7: where the driver is parked, and the timer (renders nothing when not parked). <ParkingBanner> is our own component from ParkingBanner.jsx; the names after it are the values it gets */}
      </div>{/* end of the banners */}

      <main id="main" ref={mainRef} tabIndex={-1}>{/* the skip link target; focusable by code. <main> = the real content; it exists once per page. tabIndex={-1} = can get the focus from code, but not with the Tab key */}
        <Outlet />{/* the current page. Outlet = the place where the present page appears */}
      </main>{/* end of the main content */}

      <footer className="site-footer">{/* the bottom bar. <footer> = the bottom of the page */}
        <p>{t('app.footer')}</p>{/* version and credits. <p> = a paragraph */}
        <p>{/* 2.2: reopen the guide */}
          <button type="button" className="link-button" onClick={openGuide}>{t('guide.reopen')}</button>{/* "How ImalMjesta works (short guide)" */}
        </p>{/* end of the line */}
      </footer>{/* end of the footer */}

      <ParkingDialog />{/* 2.7: hidden until "I parked here" or "I'm leaving now". <ParkingDialog> is our own component from ParkingDialog.jsx; the names after it are the values it gets */}
      <BottomNav user={user} menuOpen={menuOpen} onToggleMenu={() => setMenuOpen((open) => !open)} menuRef={menuButtonRef} />{/* (open) => !open turns true into false and the other way round. <BottomNav> is our own component from BottomNav.jsx; the names after it are the values it gets. ! = not */}
    </> // end of the fragment
  ); // end of return: ) ends what return gives back, the semicolon ends the command
} // end of Layout: } ends the function Layout
