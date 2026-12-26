/**
 * Actions shared by the map panel and the zone page: send a status report
 * or a "leaving now" notice, show feedback, and return the updated zone
 * (or null on failure) so the page can update its state.
 *
 * `busy` is true while a request runs, so buttons can be disabled and a
 * double click cannot send the same report twice.
 */
import { useCallback, useState } from 'react';
import { statusReports, leaving } from '../services/api.js';
import { useI18n } from '../i18n/I18nContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import useFormat from './useFormat.js';

export default function useZoneActions() {
  const { t } = useI18n();
  const showToast = useToast();
  const { errorMessage } = useFormat();
  const [busy, setBusy] = useState(false);

  const report = useCallback(
    async (zone, status) => {
      setBusy(true);
      try {
        const result = await statusReports.create(zone.id, status);
        showToast(t('panel.reportSent'), 'success');
        return result.zone;
      } catch (err) {
        showToast(errorMessage(err), 'error');
        return null;
      } finally {
        setBusy(false);
      }
    },
    [t, showToast, errorMessage],
  );

  const leave = useCallback(
    async (zone) => {
      setBusy(true);
      try {
        await leaving.create(zone.id);
        showToast(t('leaving.sent'), 'success');
        return { ...zone, leavingCount: (zone.leavingCount ?? 0) + 1 };
      } catch (err) {
        showToast(errorMessage(err), 'error');
        return null;
      } finally {
        setBusy(false);
      }
    },
    [t, showToast, errorMessage],
  );

  return { report, leave, busy };
}
