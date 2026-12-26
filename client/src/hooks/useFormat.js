/**
 * useFormat.js - formatting helpers for the current language (see utils/format.js).
 * Usage: const { timeAgo, formatPrice } = useFormat();
 *
 * Uses: client/src/i18n/I18nContext.jsx, client/src/utils/format.js
 * Used by: client/src/components/AlertBanner.jsx, client/src/components/ArrivalForecast.jsx,
 *    client/src/components/FormErrors.jsx, client/src/components/Layout.jsx,
 *    client/src/components/ParkingDialog.jsx, client/src/components/PayPointList.jsx,
 *    client/src/components/QuickReport.jsx, client/src/components/TimerControls.jsx,
 *    client/src/components/TypicalNow.jsx, client/src/components/ZoneDetails.jsx,
 *    client/src/components/ZoneLayer.jsx, client/src/components/admin/AdminDashboard.jsx,
 *    client/src/components/admin/AlertsAdmin.jsx, client/src/components/admin/PayPointsAdmin.jsx,
 *    client/src/components/admin/ProblemMapAdmin.jsx,
 *    client/src/components/admin/RampScheduleAdmin.jsx, client/src/hooks/useZoneActions.js,
 *    client/src/pages/AdminPage.jsx, client/src/pages/MapPage.jsx,
 *    client/src/pages/ProfilePage.jsx, client/src/pages/ReportPage.jsx,
 *    client/src/pages/StatsPage.jsx, client/src/pages/ZonePage.jsx
 */
import { useMemo } from 'react'; // remember a value between renders. useMemo = remembers a calculated result. import { a } from file = take the part with the name a out of that file
import { useI18n } from '../i18n/I18nContext.jsx'; // the language and translations
import { createFormatters } from '../utils/format.js'; // the plain formatter functions

/**
 * @returns {object} the formatters for the current language
 */
export default function useFormat() { // a "hook" is a function whose name starts with "use" and that may use other hooks; every component that writes prices, times or errors calls it. export default = the main thing of this file; it is imported without { }
  const { t, lang } = useI18n(); // t translates, lang is 'bs' or 'en'. const { a, b } = x takes the parts a and b out of the object x. const = a name whose value is set once
  return useMemo(() => createFormatters(t, lang), [t, lang]); // useMemo keeps the finished object; the list [t, lang] says when it has to be built again. (x) => y = a short function: it gets x and gives back y. return = the result of the function
} // end of useFormat: } ends the function useFormat
