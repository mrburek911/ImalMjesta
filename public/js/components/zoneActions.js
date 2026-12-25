/**
 * Shared handlers for the buttons inside zoneDetails (map panel + zone page):
 * send a status report or a "leaving now" notice, then show feedback.
 * They return the updated zone (or null) so the page can re-render.
 */
import { statusReports, leaving } from '../services/api.js';
import { t } from '../i18n/i18n.js';
import { errorMessage } from '../utils/format.js';
import { showToast } from './toast.js';

/** Disable a button while its request runs, so it cannot be sent twice. */
async function withBusyButton(button, action) {
  if (button) button.disabled = true;
  try {
    return await action();
  } finally {
    if (button) button.disabled = false;
  }
}

export function submitStatusReport(zone, status, button) {
  return withBusyButton(button, async () => {
    try {
      const result = await statusReports.create(zone.id, status);
      showToast(t('panel.reportSent'), 'success');
      return result.zone;
    } catch (err) {
      showToast(errorMessage(err), 'error');
      return null;
    }
  });
}

export function submitLeaving(zone, button) {
  return withBusyButton(button, async () => {
    try {
      await leaving.create(zone.id);
      showToast(t('leaving.sent'), 'success');
      return { ...zone, leavingCount: (zone.leavingCount ?? 0) + 1 };
    } catch (err) {
      showToast(errorMessage(err), 'error');
      return null;
    }
  });
}
