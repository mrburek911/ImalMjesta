/**
 * Status badge: color + symbol + text. Color is never the only indicator,
 * so the status is readable for color-blind users and screen readers.
 * Also the small zone-type and "accessible" tags.
 */
import { useI18n } from '../i18n/I18nContext.jsx';

export const STATUS_SYMBOLS = {
  free: '✓',
  crowded: '◐',
  full: '✕',
  closed: '⊘', // ramp down
  unknown: '?',
};

export function StatusBadge({ status }) {
  const { t } = useI18n();
  const safe = STATUS_SYMBOLS[status] ? status : 'unknown';
  return (
    <span className={`status status--${safe}`}>
      <span className="status__icon" aria-hidden="true">
        {STATUS_SYMBOLS[safe]}
      </span>
      {t(`status.${safe}`)}
    </span>
  );
}

export function TypeTag({ type }) {
  const { t } = useI18n();
  return <span className={`tag tag--${type}`}>{t(`zoneType.${type}`)}</span>;
}

export function AccessibleTag() {
  const { t } = useI18n();
  return (
    <span className="tag tag--accessible">
      <span aria-hidden="true">♿ </span>
      {t('panel.accessible')}
    </span>
  );
}

/** Problem report status (open / in progress / resolved). */
export function ProblemStatusTag({ status }) {
  const { t } = useI18n();
  return <span className={`tag tag--problem-${status}`}>{t(`problemStatus.${status}`)}</span>;
}
