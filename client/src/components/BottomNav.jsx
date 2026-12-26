/**
 * BottomNav.jsx - 2.4 navigation bar at the bottom of the screen on phones,
 * within reach of the thumb: Map, Report, Statistics, Profile (or Log in)
 * and Menu, which opens the full menu from the header. Hidden on wide
 * screens (CSS), where the header shows all links.
 */
import { NavLink, useLocation } from 'react-router-dom'; // links that know when they are active
import { useI18n } from '../i18n/I18nContext.jsx'; // translations

const ICONS = { // simple line icons (SVG paths on a 24 x 24 grid)
  map: 'M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z', // a map pin
  report: 'M12 3 2.5 20h19L12 3zM12 10v4M12 17v.5', // a warning triangle
  stats: 'M4 20h16M7 20v-7M12 20V5M17 20v-10', // a bar chart
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5', // a person
  menu: 'M4 6h16M4 12h16M4 18h16', // three bars
}; // end of ICONS

/**
 * One icon (decoration: the text next to it says the same).
 * @param {{name: string}} props a key of ICONS
 */
function Icon({ name }) { // used by every item
  return ( // the drawing
    <svg className="bottom-nav__icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">{/* scaled by CSS */}
      <path d={ICONS[name]} />{/* the lines */}
    </svg> // end of the drawing
  ); // end of return
} // end of Icon

/**
 * @param {object} props
 *   user         the logged-in user, or null
 *   menuOpen     is the full menu open?
 *   onToggleMenu open / close the full menu
 *   menuRef      ref to the Menu button (focus returns there)
 */
export default function BottomNav({ user, menuOpen, onToggleMenu, menuRef }) { // used by Layout
  const { t } = useI18n(); // translate function
  const location = useLocation(); // the current address
  const items = [ // the links, from left to right
    { to: '/', icon: 'map', text: t('nav.map'), name: t('nav.map') }, // the map
    { to: '/report', icon: 'report', text: t('nav.reportShort'), name: t('nav.report') }, // short text, full name for screen readers
    { to: '/stats', icon: 'stats', text: t('nav.stats'), name: t('nav.stats') }, // statistics
    user // logged in?
      ? { to: '/profile', icon: 'user', text: t('nav.profile'), name: t('nav.profile') } // the profile
      : { to: '/login', icon: 'user', text: t('nav.login'), name: t('nav.login') }, // or the login page
  ]; // end of items

  /**
   * Tapping "Map" on the map page goes back up to the map.
   * @param {string} to the address of the link
   */
  function handleClick(to) { // runs before the router changes the page
    if (to === '/' && location.pathname === '/') window.scrollTo(0, 0); // already there: scroll to the top
  } // end of handleClick

  return ( // what this component draws
    <nav className="bottom-nav" aria-label={t('nav.quick')}>{/* "Quick navigation" */}
      <ul className="bottom-nav__list">{/* five equal columns */}
        {items.map((item) => ( // one item per link
          <li key={item.to}>{/* list item */}
            <NavLink to={item.to} end={item.to === '/'} className="bottom-nav__item" aria-label={item.name} onClick={() => handleClick(item.to)}>{/* sets aria-current="page" on the active link */}
              <Icon name={item.icon} />{/* the icon */}
              <span className="bottom-nav__text">{item.text}</span>{/* the short text */}
            </NavLink>{/* end of the link */}
          </li> // end of the item
        ))}{/* end of the links */}
        <li>{/* the menu item */}
          <button // opens the full menu
            ref={menuRef} // focus returns here when the menu closes
            type="button" // not a form submit
            className="bottom-nav__item" // same look as the links
            aria-expanded={menuOpen} // open/closed for screen readers
            aria-controls="main-menu" // which element it opens
            onClick={onToggleMenu} // toggle
          >{/* end of the opening tag */}
            <Icon name="menu" />{/* the icon */}
            <span className="bottom-nav__text">{t('nav.menu')}</span>{/* "Menu" */}
          </button>{/* end of the button */}
        </li>{/* end of the item */}
      </ul>{/* end of the list */}
    </nav> // end of the bar
  ); // end of return
} // end of BottomNav
