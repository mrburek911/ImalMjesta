/**
 * BottomNav.jsx - 2.4 navigation bar at the bottom of the screen on phones,
 * within reach of the thumb: Map, Report, Statistics, Profile (or Log in)
 * and Menu, which opens the full menu from the header. Hidden on wide
 * screens (CSS), where the header shows all links.
 *
 * Uses: client/src/i18n/I18nContext.jsx
 * Used by: client/src/components/Layout.jsx
 */
import { NavLink, useLocation } from 'react-router-dom'; // links that know when they are active. NavLink = a link that knows if it is active, useLocation = the present address. import { a } from file = take the part with the name a out of that file
import { useI18n } from '../i18n/I18nContext.jsx'; // the texts in Bosnian and English

const ICONS = { // every text is the path of a pen: M = move to, L or a small letter = draw a line or a curve, z = close the shape. const = a name whose value is set once
  map: 'M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z', // a map pin
  report: 'M12 3 2.5 20h19L12 3zM12 10v4M12 17v.5', // a warning triangle
  stats: 'M4 20h16M7 20v-7M12 20V5M17 20v-10', // a bar chart
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5', // a person
  menu: 'M4 6h16M4 12h16M4 18h16', // three bars
}; // end of ICONS: } ends the object, the semicolon ends the command

/**
 * One icon (decoration: the text next to it says the same).
 * @param {{name: string}} props a key of ICONS
 */
function Icon({ name }) { // draws one of the drawings above. ({ a, b }) = the function gets one object and takes these parts out of it
  return ( // the drawing. return = the result of the function
    <svg className="bottom-nav__icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">{/* viewBox = the size of the drawing's own paper; aria-hidden and focusable="false" hide it from screen readers and from the Tab key. <svg> = a drawing made of lines */}
      <path d={ICONS[name]} />{/* ICONS[name] takes the drawing with this name. <path> = the lines of the drawing. { } inside the tags = here JavaScript begins, and its result is shown */}
    </svg> // end of the drawing: </...> closes the tag with the same name
  ); // end of return: ) ends what return gives back, the semicolon ends the command
} // end of Icon: } ends the function Icon

/**
 * @param {object} props
 *   user         the logged-in user, or null
 *   menuOpen     is the full menu open?
 *   onToggleMenu open / close the full menu
 *   menuRef      ref to the Menu button (focus returns there)
 */
export default function BottomNav({ user, menuOpen, onToggleMenu, menuRef }) { // Layout.jsx draws it; components.css shows it only on narrow screens. export default = the main thing of this file; it is imported without { }
  const { t } = useI18n(); // t('name') gives a text in the chosen language (client/src/i18n/I18nContext.jsx). const { a, b } = x takes the parts a and b out of the object x
  const location = useLocation(); // location.pathname and location.search = the present address
  const items = [ // one object per link: address, icon, visible text and full name
    { to: '/', icon: 'map', text: t('nav.map'), name: t('nav.map') }, // the map. t('name') takes the text from en.js or bs.js
    { to: '/report', icon: 'report', text: t('nav.reportShort'), name: t('nav.report') }, // short text, full name for screen readers
    { to: '/stats', icon: 'stats', text: t('nav.stats'), name: t('nav.stats') }, // statistics
    user // the fourth link depends on the login: condition ? this : that
      ? { to: '/profile', icon: 'user', text: t('nav.profile'), name: t('nav.profile') } // the profile
      : { to: '/login', icon: 'user', text: t('nav.login'), name: t('nav.login') }, // or the login page
  ]; // end of items: ] ends the list, the semicolon ends the command

  /**
   * Tapping "Map" on the map page goes back up to the map.
   * @param {string} to the address of the link
   */
  function handleClick(to) { // runs in addition to the normal work of the link
    if (to === '/' && location.pathname === '/') window.scrollTo(0, 0); // the address does not change in this case, so without this line nothing would happen. && = and. === = is exactly the same
  } // end of handleClick: } ends the function handleClick

  return ( // everything inside the brackets appears on the screen
    <nav className="bottom-nav" aria-label={t('nav.quick')}>{/* "Quick navigation". <nav> = a group of links for finding one's way. className = the name(s) under which the CSS files describe the look: .bottom-nav is in base.css */}
      <ul className="bottom-nav__list">{/* five equal columns. <ul> = a list without numbers */}
        {items.map((item) => ( // one item per link. .map() makes a new list by doing something with every element. (x) => y = a short function: it gets x and gives back y
          <li key={item.to}>{/* list item. <li> = one line of a list. key = a different value for each element of a list, so React can tell them apart */}
            <NavLink to={item.to} end={item.to === '/'} className="bottom-nav__item" aria-label={item.name} onClick={() => handleClick(item.to)}>{/* end = only the exact address counts as active; the CSS colours the link that has aria-current="page". NavLink = a Link that knows if it is the active one. aria-label = the name that screen readers say */}
              <Icon name={item.icon} />{/* the icon. <Icon> is written further up in this file */}
              <span className="bottom-nav__text">{item.text}</span>{/* the short text. <span> = a small piece inside a line */}
            </NavLink>{/* end of the link */}
          </li> // end of the item
        ))}{/* end of the links: ) ends the result of the short function, ) ends items.map(, } ends the JavaScript part */}
        <li>{/* the menu item */}
          <button // opens the full menu. <button> = something to press; type="button" keeps it from sending a form
            ref={menuRef} // focus returns here when the menu closes. ref = connects the element with a box made by useRef
            type="button" // without type="button" a button inside a form would send the form
            className="bottom-nav__item" // same look as the links
            aria-expanded={menuOpen} // open/closed for screen readers. aria-expanded = tells screen readers if it is open
            aria-controls="main-menu" // which element it opens. aria-controls = the id of the part it opens
            onClick={onToggleMenu} // toggle. onClick = the function that runs after a click
          >{/* end of the opening tag: > ends the first tag of <button>; what follows stands inside it */}
            <Icon name="menu" />{/* the icon */}
            <span className="bottom-nav__text">{t('nav.menu')}</span>{/* "Menu" */}
          </button>{/* end of the button */}
        </li>{/* end of the item */}
      </ul>{/* end of the list */}
    </nav> // end of the bar
  ); // end of return: ) ends what return gives back, the semicolon ends the command
} // end of BottomNav: } ends the function BottomNav
