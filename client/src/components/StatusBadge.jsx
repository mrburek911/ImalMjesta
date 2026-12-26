/**
 * StatusBadge.jsx - status badge: colour + symbol + text. Colour is never
 * the only indicator, so the status is readable for colour-blind users and
 * screen readers. Also the small zone-type, "accessible" and problem tags.
 */
import { useI18n } from '../i18n/I18nContext.jsx'; // translations
import { useOnline } from '../context/ConnectionContext.jsx'; // 2.4: is there a connection?

export const STATUS_SYMBOLS = { // one symbol per status (also used on map markers)
  free: '✓', // a tick
  crowded: '◐', // a half circle
  full: '✕', // a cross
  closed: '⊘', // ramp down
  unknown: '?', // no reports
}; // end of STATUS_SYMBOLS

/**
 * The coloured status badge.
 * @param {{status: string, current?: boolean}} props the status key; 2.4: `current` = this is the status "now", so it is marked as possibly old without a connection
 */
export function StatusBadge({ status, current = false }) { // used in lists, panels and tables
  const { t } = useI18n(); // translate function
  const online = useOnline(); // 2.4: is the server reachable?
  const safe = STATUS_SYMBOLS[status] ? status : 'unknown'; // unknown values become "unknown"
  const old = current && !online && safe !== 'unknown'; // 2.4: the last known status, not a live one
  return ( // what this component draws
    <span className={`status status--${safe}${old ? ' status--old' : ''}`}>{/* the coloured pill (2.4: dashed when possibly old) */}
      <span className="status__icon" aria-hidden="true">{/* the symbol is decoration for screen readers */}
        {STATUS_SYMBOLS[safe]}{/* e.g. ✓ */}
      </span>{/* end of the symbol */}
      {t(`status.${safe}`)}{/* the text, e.g. "Free" */}
      {old && <span>{t('offline.old')}</span>}{/* 2.4: "(may be old)" */}
    </span> // end of the pill
  ); // end of return
} // end of StatusBadge

/**
 * The zone type tag ("Free", "Paid", "Private", 2.5: "Free or paid: not known").
 * @param {{type: string}} props the type key
 */
export function TypeTag({ type }) { // used in the zone details
  const { t } = useI18n(); // translate function
  return <span className={`tag tag--${type}`}>{t(`zoneType.${type}`)}</span>; // a small grey tag
} // end of TypeTag

/**
 * 2.5: who may park there, if not everybody ("Customers only"). Draws
 * nothing for public zones.
 * @param {{access: string}} props 'public', 'customers' or 'residents'
 */
export function AccessTag({ access }) { // used in the lists, the popup, the details and the admin table
  const { t } = useI18n(); // translate function
  if (!access || access === 'public') return null; // everybody may park: nothing to say
  return ( // what this component draws
    <span className="tag tag--limited">{/* an amber tag */}
      <span aria-hidden="true">⚠ </span>{/* warning sign (decoration) */}
      {t(`access.${access}`)}{/* the text */}
    </span> // end of the tag
  ); // end of return
} // end of AccessTag

/**
 * The "Has accessible spots" tag.
 */
export function AccessibleTag() { // used in the zone details
  const { t } = useI18n(); // translate function
  return ( // what this component draws
    <span className="tag tag--accessible">{/* a blue tag */}
      <span aria-hidden="true">♿ </span>{/* the wheelchair symbol (decoration) */}
      {t('panel.accessible')}{/* the text */}
    </span> // end of the tag
  ); // end of return
} // end of AccessibleTag

/**
 * Problem report status (open / in progress / resolved).
 * @param {{status: string}} props the status key
 */
export function ProblemStatusTag({ status }) { // used in problem tables
  const { t } = useI18n(); // translate function
  return <span className={`tag tag--problem-${status}`}>{t(`problemStatus.${status}`)}</span>; // a coloured tag
} // end of ProblemStatusTag
