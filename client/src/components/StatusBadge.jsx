/**
 * StatusBadge.jsx - status badge: colour + symbol + text. Colour is never
 * the only indicator, so the status is readable for colour-blind users and
 * screen readers. Also the small zone-type, "accessible" and problem tags.
 *
 * Uses: client/src/context/ConnectionContext.jsx, client/src/i18n/I18nContext.jsx
 * Used by: client/src/components/ArrivalForecast.jsx, client/src/components/ParkingDialog.jsx,
 *    client/src/components/QuickReport.jsx, client/src/components/TypicalNow.jsx,
 *    client/src/components/ZoneDetails.jsx, client/src/components/admin/AdminDashboard.jsx,
 *    client/src/components/mapConfig.js, client/src/pages/AdminPage.jsx,
 *    client/src/pages/MapPage.jsx, client/src/pages/ProfilePage.jsx, client/src/pages/ZonePage.jsx
 */
import { useI18n } from '../i18n/I18nContext.jsx'; // the texts in Bosnian and English. import { a } from file = take the part with the name a out of that file
import { useOnline } from '../context/ConnectionContext.jsx'; // 2.4: is there a connection?

export const STATUS_SYMBOLS = { // an object that works like a small dictionary: status -> symbol. export = other files may import it. const = a name whose value is set once. Used by ParkingDialog.jsx, QuickReport.jsx, ZoneDetails.jsx, mapConfig.js
  free: '✓', // a tick
  crowded: '◐', // a half circle
  full: '✕', // a cross
  closed: '⊘', // ramp down
  unknown: '?', // no reports
}; // end of STATUS_SYMBOLS: } ends the object, the semicolon ends the command

/**
 * The coloured status badge.
 * @param {{status: string, current?: boolean}} props the status key; 2.4: `current` = this is the status "now", so it is marked as possibly old without a connection
 * Used by: client/src/components/ArrivalForecast.jsx, client/src/components/QuickReport.jsx,
 *    client/src/components/TypicalNow.jsx, client/src/components/ZoneDetails.jsx,
 *    client/src/components/admin/AdminDashboard.jsx, client/src/pages/AdminPage.jsx,
 *    client/src/pages/MapPage.jsx, client/src/pages/ProfilePage.jsx, client/src/pages/ZonePage.jsx
 */
export function StatusBadge({ status, current = false }) { // used on nearly every page. ({ a, b }) = the function gets one object and takes these parts out of it
  const { t } = useI18n(); // t('name') gives a text in the chosen language (client/src/i18n/I18nContext.jsx). const { a, b } = x takes the parts a and b out of the object x
  const online = useOnline(); // 2.4: true or false (client/src/context/ConnectionContext.jsx)
  const safe = STATUS_SYMBOLS[status] ? status : 'unknown'; // STATUS_SYMBOLS[status] is undefined for a word that we do not know. a ? b : c = if a is true take b, otherwise c
  const old = current && !online && safe !== 'unknown'; // all three must be true; "unknown" cannot become old. && = and. ! = not
  return ( // everything inside the brackets appears on the screen. return = the result of the function
    <span className={`status status--${safe}${old ? ' status--old' : ''}`}>{/* the coloured pill (2.4: dashed when possibly old). <span> = a small piece inside a line. className = the name(s) under which the CSS files describe the look: .status is in components.css */}
      <span className="status__icon" aria-hidden="true">{/* the symbol is decoration for screen readers. aria-hidden = screen readers skip it */}
        {STATUS_SYMBOLS[safe]}{/* e.g. ✓. { } inside the tags = here JavaScript begins, and its result is shown */}
      </span>{/* end of the symbol: </...> closes the tag with the same name */}
      {t(`status.${safe}`)}{/* the text, e.g. "Free". t('name') takes the text from en.js or bs.js. `text ${value}` = a text with values put into it */}
      {old && <span>{t('offline.old')}</span>}{/* 2.4: "(may be old)". condition && something = draw it only if the condition is true */}
    </span> // end of the pill
  ); // end of return: ) ends what return gives back, the semicolon ends the command
} // end of StatusBadge: } ends the function StatusBadge

/**
 * The zone type tag ("Free", "Paid", "Private", 2.5: "Free or paid: not known").
 * @param {{type: string}} props the type key
 * Used by: client/src/components/ZoneDetails.jsx, client/src/pages/AdminPage.jsx
 */
export function TypeTag({ type }) { // used in the zone details
  const { t } = useI18n(); // t('name') gives a text in the chosen language (client/src/i18n/I18nContext.jsx)
  return <span className={`tag tag--${type}`}>{t(`zoneType.${type}`)}</span>; // the type becomes the end of the class name and the end of the text's name
} // end of TypeTag: } ends the function TypeTag

/**
 * 2.5: who may park there, if not everybody ("Customers only"). Draws
 * nothing for public zones.
 * @param {{access: string}} props 'public', 'customers' or 'residents'
 * Used by: client/src/components/QuickReport.jsx, client/src/components/ZoneDetails.jsx,
 *    client/src/pages/AdminPage.jsx, client/src/pages/MapPage.jsx
 */
export function AccessTag({ access }) { // used in the lists, the popup, the details and the admin table
  const { t } = useI18n(); // t('name') gives a text in the chosen language (client/src/i18n/I18nContext.jsx)
  if (!access || access === 'public') return null; // ! covers a missing value. || = or. === = is exactly the same
  return ( // everything inside the brackets appears on the screen
    <span className="tag tag--limited">{/* an amber tag */}
      <span aria-hidden="true">⚠ </span>{/* warning sign (decoration) */}
      {t(`access.${access}`)}{/* who may park here, e.g. "Customers only", in the chosen language */}
    </span> // end of the tag
  ); // end of return: ) ends what return gives back, the semicolon ends the command
} // end of AccessTag: } ends the function AccessTag

/**
 * The "Has accessible spots" tag.
 * Used by: client/src/components/ZoneDetails.jsx
 */
export function AccessibleTag() { // used in the zone details
  const { t } = useI18n(); // t('name') gives a text in the chosen language (client/src/i18n/I18nContext.jsx)
  return ( // everything inside the brackets appears on the screen
    <span className="tag tag--accessible">{/* a blue tag */}
      <span aria-hidden="true">♿ </span>{/* the wheelchair symbol (decoration) */}
      {t('panel.accessible')}{/* "Has accessible spots", in the chosen language */}
    </span> // end of the tag
  ); // end of return: ) ends what return gives back, the semicolon ends the command
} // end of AccessibleTag: } ends the function AccessibleTag

/**
 * Problem report status (open / in progress / resolved).
 * @param {{status: string}} props the status key
 * Used by: client/src/pages/ProfilePage.jsx
 */
export function ProblemStatusTag({ status }) { // used in problem tables. export = other files may import it
  const { t } = useI18n(); // t('name') gives a text in the chosen language (client/src/i18n/I18nContext.jsx)
  return <span className={`tag tag--problem-${status}`}>{t(`problemStatus.${status}`)}</span>; // the status becomes the end of the class name and the end of the text's name
} // end of ProblemStatusTag: } ends the function ProblemStatusTag
