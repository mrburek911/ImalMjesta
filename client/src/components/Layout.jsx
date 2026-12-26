/**
 * Page frame: skip link, header (brand, navigation, language switch),
 * <main> with the current page (<Outlet />), and footer.
 */
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useI18n, LANGUAGES } from '../i18n/I18nContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import useFormat from '../hooks/useFormat.js';

/** Menu links. `show` decides visibility for the current user. */
const NAV_ITEMS = [
  { to: '/', label: 'nav.map', end: true },
  { to: '/report', label: 'nav.report' },
  { to: '/stats', label: 'nav.stats' },
  { to: '/about', label: 'nav.about' },
  { to: '/admin', label: 'nav.admin', show: (user) => user?.role === 'admin' },
  { to: '/profile', label: 'nav.profile', show: (user) => !!user },
  { to: '/login', label: 'nav.login', show: (user) => !user },
  { to: '/register', label: 'nav.register', show: (user) => !user },
];

function LanguageSwitch() {
  const { t, lang, setLang } = useI18n();
  return (
    <div className="lang-switch">
      <label htmlFor="lang-switch">{t('nav.language')}</label>
      <select id="lang-switch" className="lang-switch__select" value={lang} onChange={(e) => setLang(e.target.value)}>
        {LANGUAGES.map((code) => (
          <option key={code} value={code}>
            {code.toUpperCase()}
          </option>
        ))}
      </select>
    </div>
  );
}

export default function Layout() {
  const { t } = useI18n();
  const { user, loading, logout } = useAuth();
  const showToast = useToast();
  const { errorMessage } = useFormat();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const mainRef = useRef(null);
  const previousPath = useRef(location.pathname);

  // After navigating to another page: close the mobile menu, scroll to the
  // top and move keyboard/screen-reader focus to the new content (in a
  // single-page app the browser does not do this by itself).
  useEffect(() => {
    if (previousPath.current === location.pathname) return;
    previousPath.current = location.pathname;
    setMenuOpen(false);
    window.scrollTo(0, 0);
    mainRef.current?.focus();
  }, [location.pathname]);

  async function handleLogout() {
    try {
      await logout();
      navigate('/');
    } catch (err) {
      showToast(errorMessage(err), 'error');
    }
  }

  // While /auth/me is loading we do not know which links to show yet.
  const items = loading ? [] : NAV_ITEMS.filter((item) => !item.show || item.show(user));

  return (
    <>
      <a className="skip-link" href="#main">
        {t('app.skipToContent')}
      </a>
      <header className="site-header">
        <div className="header__inner">
          <Link to="/" className="brand">
            <span className="brand__mark" aria-hidden="true">
              P
            </span>
            {t('app.name')}
          </Link>
          <nav className="nav" aria-label={t('nav.label')}>
            <button
              type="button"
              className="nav-toggle"
              aria-expanded={menuOpen}
              aria-controls="main-menu"
              onClick={() => setMenuOpen((open) => !open)}
            >
              <span className="nav-toggle__bars" aria-hidden="true" />
              {t('nav.menu')}
            </button>
            <ul id="main-menu" className={`nav__list${menuOpen ? ' is-open' : ''}`}>
              {items.map((item) => (
                <li key={item.to}>
                  {/* NavLink sets aria-current="page" on the active link. */}
                  <NavLink to={item.to} end={item.end}>
                    {t(item.label)}
                  </NavLink>
                </li>
              ))}
              {user && (
                <li>
                  <button type="button" className="link-button" onClick={handleLogout}>
                    {t('nav.logout')}
                  </button>
                </li>
              )}
            </ul>
          </nav>
          <LanguageSwitch />
        </div>
      </header>

      <main id="main" ref={mainRef} tabIndex={-1}>
        <Outlet />
      </main>

      <footer className="site-footer">
        <p>{t('app.footer')}</p>
      </footer>
    </>
  );
}
