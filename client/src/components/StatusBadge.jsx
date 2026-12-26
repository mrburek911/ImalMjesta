/**
 * StatusBadge.jsx - status badge: colour + symbol + text. Colour is never
 * the only indicator, so the status is readable for colour-blind users and
 * screen readers. Also the small zone-type, "accessible" and problem tags.
 */
import { useI18n } from '../i18n/I18nContext.jsx'; // translations

export const STATUS_SYMBOLS = { // one symbol per status (also used on map markers)
  free: '✓', // a tick
  crowded: '◐', // a half circle
  full: '✕', // a cross
  closed: '⊘', // ramp down
  unknown: '?', // no reports
}; // end of STATUS_SYMBOLS

/**
 * The coloured status badge.
 * @param {{status: string}} props the status key
 */
export function StatusBadge({ status }) { // used in lists, panels and tables
  const { t } = useI18n(); // translate function
  const safe = STATUS_SYMBOLS[status] ? status : 'unknown'; // unknown values become "unknown"
  return ( // what this component draws
    <span className={`status status--${safe}`}>{/* the coloured pill */}
      <span className="status__icon" aria-hidden="true">{/* the symbol is decoration for screen readers */}
        {STATUS_SYMBOLS[safe]}{/* e.g. ✓ */}
      </span>{/* end of the symbol */}
      {t(`status.${safe}`)}{/* the text, e.g. "Free" */}
    </span> // end of the pill
  ); // end of return
} // end of StatusBadge

/**
 * The zone type tag ("Free", "Paid", "Private").
 * @param {{type: string}} props the type key
 */
export function TypeTag({ type }) { // used in the zone details
  const { t } = useI18n(); // translate function
  return <span className={`tag tag--${type}`}>{t(`zoneType.${type}`)}</span>; // a small grey tag
} // end of TypeTag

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
