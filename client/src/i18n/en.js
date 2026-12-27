/**
 * en.js - all English text of the app.
 *
 * In 2.0 this was en.json. JSON cannot contain comments, so 2.1 uses a
 * JavaScript file instead (same keys, same structure). bs.js has exactly
 * the same keys in Bosnian. {name} parts are filled in by t(key, { name }).
 *
 * Uses: no other file of the project
 * Used by: client/src/i18n/I18nContext.jsx
 */
const en = { // the English dictionary
  app: { // general texts
    name: 'ImalMjesta', // the app's name. Used in Layout.jsx, WatchContext.jsx, usePageTitle.js
    skipToContent: 'Skip to main content', // link for keyboard users that jumps over the menu. Used in Layout.jsx
    loading: 'Loading…', // shown while data loads. Used in AdminDashboard.jsx, ArrivalForecast.jsx, Loading.jsx and 3 more
    footer: 'ImalMjesta Final · student project · map data © OpenStreetMap contributors', // footer line. Used in Layout.jsx
  }, // } closes the group "app"; the comma separates the groups
  nav: { // navigation menu
    label: 'Main navigation', // name of the menu for screen readers. Used in Layout.jsx
    menu: 'Menu', // mobile menu button. Used in BottomNav.jsx
    quick: 'Quick navigation', // 2.4: name of the bottom bar on phones. Used in BottomNav.jsx
    reportShort: 'Report', // 2.4: short text in the bottom bar. Used in BottomNav.jsx
    map: 'Map', // link to the map. Used in BottomNav.jsx, Layout.jsx
    report: 'Report a problem', // link to the problem form. Used in BottomNav.jsx, Layout.jsx
    stats: 'Statistics', // link to statistics. Used in BottomNav.jsx, Layout.jsx
    about: 'About', // link to the about page. Used in Layout.jsx
    admin: 'Admin', // link to the admin panel. Used in Layout.jsx
    profile: 'Profile', // link to the profile. Used in BottomNav.jsx, Layout.jsx
    login: 'Log in', // link to log in. Used in BottomNav.jsx, Layout.jsx, ParkingDialog.jsx and 3 more
    register: 'Register', // link to register. Used in Layout.jsx, LoginPage.jsx
    logout: 'Log out', // log out button. Used in Layout.jsx
    language: 'Language', // label of the language switch. Used in Layout.jsx
    display: 'Display', // 2.1: button that opens the display settings. Used in DisplaySettings.jsx
  }, // } closes the group "nav"; the comma separates the groups
  settings: { // 2.1: display settings (theme and text size)
    title: 'Display settings', // heading of the settings box. Used in DisplaySettings.jsx
    theme: 'Theme', // label of the theme select. Used in DisplaySettings.jsx
    themeSystem: 'Same as my device', // follow the operating system's light/dark mode. Used in DisplaySettings.jsx
    themeLight: 'Light', // always light. Used in DisplaySettings.jsx
    themeDark: 'Dark', // always dark. Used in DisplaySettings.jsx
    textSize: 'Text size', // label of the text size select. Used in DisplaySettings.jsx
    textNormal: 'Normal', // normal text. Used in DisplaySettings.jsx
    textLarge: 'Large', // bigger text. Used in DisplaySettings.jsx
    savedHint: 'Saved in this browser only.', // explains where the choice is kept. Used in DisplaySettings.jsx
    shortcuts: 'Keyboard shortcuts on the map', // 2.2: checkbox (single-key shortcuts can be turned off). Used in DisplaySettings.jsx
  }, // } closes the group "settings"; the comma separates the groups
  status: { // zone statuses
    free: 'Free', // spots available. Used in MapPage.jsx, ParkingDialog.jsx, QuickReport.jsx and 4 more
    crowded: 'Crowded', // few spots left. Used in MapPage.jsx, ParkingDialog.jsx, QuickReport.jsx and 4 more
    full: 'Full', // no spots. Used in MapPage.jsx, ParkingDialog.jsx, QuickReport.jsx and 4 more
    closed: 'Closed (ramp down)', // the ramp blocks the lot. Used in MapPage.jsx, ParkingDialog.jsx, QuickReport.jsx and 4 more
    unknown: 'Unknown', // no recent reports. Used in MapPage.jsx, ParkingDialog.jsx, QuickReport.jsx and 4 more
  }, // } closes the group "status"; the comma separates the groups
  zoneType: { // kinds of parking
    free: 'Free parking', // no fee. Used in AdminPage.jsx, MapPage.jsx, StatsPage.jsx and 1 more
    paid: 'Paid parking', // fee per hour. Used in AdminPage.jsx, MapPage.jsx, StatsPage.jsx and 1 more
    private: 'Private parking', // privately run. Used in AdminPage.jsx, MapPage.jsx, StatsPage.jsx and 1 more
    unknown: 'Free or paid: not known', // 2.5: nobody told us yet. Used in AdminPage.jsx, MapPage.jsx, StatsPage.jsx and 1 more
  }, // } closes the group "zoneType"; the comma separates the groups
  access: { // 2.5: who may park there
    label: 'Who may park', // label in the zone form. Used in AdminPage.jsx, StatusBadge.jsx, ZoneLayer.jsx
    public: 'Everybody', // no limits. Used in AdminPage.jsx, StatusBadge.jsx, ZoneLayer.jsx
    customers: 'Customers only', // e.g. guests of a hotel or a shop. Used in AdminPage.jsx, StatusBadge.jsx, ZoneLayer.jsx
    residents: 'Residents only', // people who live there. Used in AdminPage.jsx, StatusBadge.jsx, ZoneLayer.jsx
  }, // } closes the group "access"; the comma separates the groups
  payment: { // payment methods
    cash: 'Cash', // coins and notes. Used in AdminPage.jsx, format.js
    card: 'Card', // bank card. Used in AdminPage.jsx, format.js
    sms: 'SMS', // pay by text message. Used in AdminPage.jsx, format.js
    ticket_machine: 'Ticket machine', // machine on site. Used in AdminPage.jsx, format.js
    mobile_app: 'Mobile app', // pay in an app. Used in AdminPage.jsx, format.js
    none: 'No payment needed', // free zones. Used in AdminPage.jsx, format.js
  }, // } closes the group "payment"; the comma separates the groups
  time: { // time texts
    justNow: 'just now', // less than a minute ago. Used in format.js
    minutesAgo: '{n} min ago', // e.g. "5 min ago". Used in format.js. {n} = filled in by the code
    hoursAgo: '{n} h ago', // e.g. "2 h ago". Used in format.js. {n} = filled in by the code
    dayAgo: '1 day ago', // exactly one day. Used in format.js
    daysAgo: '{n} days ago', // several days. Used in format.js. {n} = filled in by the code
    noLimit: 'No limit entered', // zone without a limit (2.4: we do not know whether there is one). Used in format.js
    limitMinutes: '{n} min', // e.g. "45 min". Used in format.js. {n} = filled in by the code
    limitHours: '{n} h', // e.g. "2 h". Used in format.js. {n} = filled in by the code
    never: 'no reports yet', // no report at all. Used in format.js
  }, // } closes the group "time"; the comma separates the groups
  price: { // prices
    perHour: '{price} KM / hour', // e.g. "1.00 KM / hour". Used in format.js. {price} = filled in by the code
    free: 'Free', // no fee. Used in format.js
    unknown: 'Price not known', // 2.4: a paid zone whose price nobody has entered. Used in format.js
  }, // } closes the group "price"; the comma separates the groups
  distance: { // 2.1: distances
    meters: '{n} m', // e.g. "350 m". Used in format.js. {n} = filled in by the code
    km: '{n} km', // e.g. "1.2 km". Used in format.js. {n} = filled in by the code
  }, // } closes the group "distance"; the comma separates the groups
  trust: { // trust level names
    new: 'New', // 0-9 points. Used in ProfilePage.jsx, ZonePage.jsx
    reliable: 'Reliable', // 10-29 points. Used in ProfilePage.jsx, ZonePage.jsx
    trusted: 'Trusted', // 30+ points. Used in ProfilePage.jsx, ZonePage.jsx
  }, // } closes the group "trust"; the comma separates the groups
  map: { // map page
    title: 'Parking map', // page heading. Used in MapPage.jsx
    intro: 'Live parking situation in Ilidža. Reports from drivers expire after 30 minutes.', // text under the heading. Used in MapPage.jsx
    mapLabel: 'Map of parking zones', // name of the map region for screen readers. Used in AdminPage.jsx, MapPage.jsx
    filters: 'Filters', // hidden heading of the filter box. Used in MapPage.jsx
    filterType: 'Zone type', // label of the type checkboxes. Used in MapPage.jsx
    filterAccessible: 'Accessible spots only', // accessible filter. Used in MapPage.jsx
    filterFavorites: 'Only my favourites', // 2.1: favourites filter. Used in MapPage.jsx
    filterMaxPrice: 'Maximum price per hour', // price filter. Used in MapPage.jsx
    anyPrice: 'Any price', // no price limit. Used in MapPage.jsx
    priceUnknownHidden: 'Zones whose price is not known are hidden.', // 2.4: hint while a maximum price is chosen. Used in MapPage.jsx
    resetFilters: 'Reset', // reset button. Used in MapPage.jsx
    legend: 'Legend', // legend title. Used in MapPage.jsx
    zoneList: 'All zones', // heading of the zone list. Used in MapPage.jsx
    zoneListHint: 'Select a zone to see details. Your favourites (★) are listed first.', // hint under the heading. Used in MapPage.jsx
    accessibleList: 'Accessible parking spots', // heading of the accessible list. Used in MapPage.jsx
    accessibleHint: 'Zones known to have spots reserved for people with disabilities. Other zones may have some that are not entered yet.', // hint (2.4: we do not know it for every zone). Used in MapPage.jsx
    noZones: 'No zones match these filters.', // empty list. Used in MapPage.jsx, PayPointsAdmin.jsx
    noAccessible: 'No accessible zones match these filters.', // empty accessible list. Used in MapPage.jsx
    results: '{n} zones shown', // number of zones shown. Used in MapPage.jsx. {n} = filled in by the code
    lastRefresh: 'Updated {time}', // time of the last update. Used in AdminDashboard.jsx, MapPage.jsx. {time} = filled in by the code
    refresh: 'Refresh now', // manual refresh button. Used in MapPage.jsx
    nearMe: 'Show notices near me', // "near me" button. Used in MapPage.jsx
    nearMeOn: 'Showing notices within 1 km of you', // confirmation. Used in MapPage.jsx
    nearMeOff: 'Show all notices', // button when "near me" is on. Used in MapPage.jsx
    locationDenied: 'Your location is not available. Showing all notices.', // location error. Used in MapPage.jsx
    youAreHere: 'You are here', // tooltip of the user's position. Used in MapPage.jsx
  }, // } closes the group "map"; the comma separates the groups
  live: { // 2.1: live update indicator
    on: 'Live updates on', // connected to the live stream. Used in MapPage.jsx
    off: 'Refreshes every 30 seconds', // not connected: normal refresh. Used in MapPage.jsx
    offline: 'No connection', // 2.4: the server cannot be reached. Used in MapPage.jsx
  }, // } closes the group "live"; the comma separates the groups
  bestSpot: { // 2.1: "best spot now"
    title: 'Best spot now', // heading of the box. Used in MapPage.jsx
    button: 'Find the best spot now', // the button. Used in MapPage.jsx
    searching: 'Finding your location…', // while waiting for the location. Used in MapPage.jsx
    result: 'Best spot: {zone} - {status}, {distance} from you.', // result with the user's location. Used in MapPage.jsx. {zone}, {status}, {distance} = filled in by the code
    resultFromIus: 'Best spot: {zone} - {status}, {distance} from the university (your location is not available).', // result without location. Used in MapPage.jsx. {zone}, {status}, {distance} = filled in by the code
    none: 'No zone shown on the map is reported free or crowded right now. Try again soon or check zones marked "Unknown".', // nothing found. Used in MapPage.jsx
    rule: 'Free zones come first, then crowded ones; among them the nearest wins. Places only for customers or residents are left out. Your location stays in your browser.', // how it decides. Used in MapPage.jsx
  }, // } closes the group "bestSpot"; the comma separates the groups
  favorites: { // 2.1: favourite zones
    add: 'Add {name} to favourites', // star button (not a favourite yet). Used in FavoriteButton.jsx. {name} = filled in by the code
    remove: 'Remove {name} from favourites', // star button (already a favourite). Used in FavoriteButton.jsx. {name} = filled in by the code
    added: '{name} added to favourites.', // confirmation. Used in FavoriteButton.jsx. {name} = filled in by the code
    removed: '{name} removed from favourites.', // confirmation. Used in FavoriteButton.jsx. {name} = filled in by the code
    none: 'No favourites match. Use the ☆ button next to a zone to add one.', // empty list with the filter on. Used in MapPage.jsx
    hint: 'Favourites are saved in this browser only.', // where they are kept. Used in MapPage.jsx
    legend: 'Favourite', // 2.1: legend entry for the star on markers. Used in MapPage.jsx
  }, // } closes the group "favorites"; the comma separates the groups
  navigate: { // 2.1: directions
    title: 'Directions', // label of the links. Used in NavigateLinks.jsx
    google: 'Google Maps', // link text. Used in NavigateLinks.jsx
    apple: 'Apple Maps', // link text. Used in NavigateLinks.jsx
    newTab: '(opens in a new tab)', // hidden hint for screen readers. Used in NavigateLinks.jsx, PayPointList.jsx
  }, // } closes the group "navigate"; the comma separates the groups
  timer: { // 2.1: parking timer
    title: 'Parking timer', // heading. Used in TimerControls.jsx
    duration: 'How long will you park?', // label of the duration select. Used in TimerControls.jsx
    start: 'Start timer', // start button. Used in TimerControls.jsx
    stop: 'Stop timer', // stop button. Used in TimerControls.jsx
    running: 'Parked: {zone}', // banner text. Used in ParkingBanner.jsx, ParkingDialog.jsx. {zone} = filled in by the code
    left: '{time} left', // countdown, e.g. "42:10 left". Used in ParkingBanner.jsx, TimerControls.jsx. {time} = filled in by the code
    ended: 'Time is up at {zone}!', // when the time has run out. Used in ParkingBanner.jsx, ParkingContext.jsx, TimerControls.jsx. {zone} = filled in by the code
    warning: 'Only {n} minutes left at {zone}.', // reminder before the end. Used in ParkingContext.jsx. {n}, {zone} = filled in by the code
    started: 'Timer started. You will get a reminder 10 minutes before the end.', // confirmation. Used in ParkingContext.jsx
    stopped: 'Timer stopped.', // confirmation. Used in ParkingContext.jsx
    note: 'Works while this page is open in your browser. Saved in this browser only.', // limitation. Used in TimerControls.jsx
    showZone: 'Show zone', // link in the banner. Used in ParkingBanner.jsx
    notificationTitle: 'ImalMjesta parking timer', // title of the browser notification. Used in ParkingContext.jsx
  }, // } closes the group "timer"; the comma separates the groups
  parking: { // 2.7: "I parked here" / "I'm leaving now"
    region: 'Your parking', // name of the banner for screen readers. Used in ParkingBanner.jsx
    button: 'I parked here', // main button of a zone. Used in ParkButton.jsx
    howFull: 'How full is it?', // question after parking. Used in ParkingDialog.jsx
    howFullNow: 'How full is it now?', // question after leaving. Used in ParkingDialog.jsx
    saved: 'Your parking spot is saved only in this browser.', // where the parking spot is stored. Used in ParkingDialog.jsx
    thanks: 'Thank you!', // heading after leaving. Used in ParkingDialog.jsx
    done: 'Done', // closes the dialog after parking. Used in ParkingDialog.jsx
    skip: 'Skip', // closes the dialog without a report. Used in ParkingDialog.jsx
    ended: 'Parking ended.', // guest: confirmation. Used in useZoneActions.js
    endedOffline: 'Parking ended. You are offline, so other drivers were not told.', // confirmation without a connection. Used in useZoneActions.js
    replaces: 'You are marked as parked at {zone}. Parking here replaces that.', // hint while parked in another zone. Used in ParkButton.jsx. {zone} = filled in by the code
  }, // } closes the group "parking"; the comma separates the groups
  typical: { // 2.1: typical occupancy
    title: 'Typical occupancy', // heading. Used in ZonePage.jsx
    now: 'Usually at {hour} on {day}s:', // e.g. "Usually at 08:00 on Mondays:". Used in TypicalNow.jsx. {hour}, {day} = filled in by the code
    basedOn: '{n} reports in the last {weeks} weeks', // how much data. Used in TypicalNow.jsx. {n}, {weeks} = filled in by the code
    noData: 'Not enough past reports for this hour yet.', // too little data. Used in TypicalNow.jsx
    day: 'Day', // label of the weekday select. Used in ZonePage.jsx
    today: '{day} (today)', // marks today in the select. Used in ZonePage.jsx. {day} = filled in by the code
    intro: 'Based on reports from the last {weeks} weeks. Hours with fewer than {min} reports are left out.', // explanation. Used in ZonePage.jsx. {weeks}, {min} = filled in by the code
    hour: 'Hour', // table column. Used in ZonePage.jsx
    usual: 'Usually', // table column. Used in ZonePage.jsx
    reports: 'Reports', // table column. Used in ZonePage.jsx
    empty: 'Not enough data for this day yet.', // no hour has enough data. Used in ZonePage.jsx
    caption: 'Typical occupancy on {day}', // table caption. Used in ZonePage.jsx. {day} = filled in by the code
  }, // } closes the group "typical"; the comma separates the groups
  schedule: { // 2.1: ramp schedule (public)
    title: 'Planned ramp closures', // heading. Used in ZonePage.jsx
    closedNow: 'Closed by schedule until {time}.', // shown while a closure applies. Used in ZoneDetails.jsx. {time} = filled in by the code
    none: 'No planned closures.', // empty list. Used in ZonePage.jsx
    entry: '{day}, {start}–{end}', // e.g. "Sunday, 14:00–18:00". Used in RampScheduleAdmin.jsx, ZonePage.jsx. {day}, {start}, {end} = filled in by the code
  }, // } closes the group "schedule"; the comma separates the groups
  alerts: { // 2.1: announcements banner
    region: 'Announcements', // name of the banner region. Used in AlertBanner.jsx
    dismiss: 'Hide this announcement', // close button. Used in AlertBanner.jsx
    now: 'Now', // active now. Used in AlertBanner.jsx
    upcoming: 'Upcoming', // starts later. Used in AlertBanner.jsx
    period: '{start} – {end}', // time range. Used in AlertBanner.jsx, AlertsAdmin.jsx. {start}, {end} = filled in by the code
    zone: 'Zone: {zone}', // linked zone. Used in AlertBanner.jsx. {zone} = filled in by the code
  }, // } closes the group "alerts"; the comma separates the groups
  leaving: { // "leaving now"
    title: 'Spots being freed now', // heading of the list. Used in MapPage.jsx
    notice: 'Someone is leaving {zone} - {time}', // one notice. Used in MapPage.jsx. {zone}, {time} = filled in by the code
    distance: '{m} m away', // distance of a notice. Used in MapPage.jsx. {m} = filled in by the code
    none: 'No one is leaving a spot right now.', // empty list. Used in MapPage.jsx
    button: "I'm leaving now", // button. Used in ParkButton.jsx, ParkingBanner.jsx, ZoneDetails.jsx
    sent: 'Others will see for 5 minutes that a spot is being freed.', // text of the dialog after leaving. Used in ParkingDialog.jsx
    badge: '{n} leaving', // count in the panel. Used in ZoneDetails.jsx. {n} = filled in by the code
  }, // } closes the group "leaving"; the comma separates the groups
  panel: { // zone details panel
    close: 'Close details', // close button. Used in MapPage.jsx
    status: 'Current status', // label. Used in AdminPage.jsx, ZoneDetails.jsx
    price: 'Price', // label. Used in AdminPage.jsx, ZoneDetails.jsx
    timeLimit: 'Time limit', // label. Used in ZoneDetails.jsx
    payment: 'Payment', // label. Used in ZoneDetails.jsx
    reports: 'Active reports', // label. Used in ZoneDetails.jsx
    lastUpdated: 'Last updated', // label. Used in ZoneDetails.jsx
    accessible: 'Has accessible spots', // tag text. Used in MapPage.jsx, StatusBadge.jsx
    accessibleSpots: 'Accessible spots', // 2.1: label of the spot count. Used in ZoneDetails.jsx
    notEntered: 'Not entered yet', // 2.1: when the count is unknown. Used in AdminPage.jsx, ZoneDetails.jsx, format.js
    ramp: 'This parking has a ramp. When the ramp is down, nobody can park here - report it as "Closed".', // ramp explanation. Used in ZoneDetails.jsx
    reportStatus: 'How is parking here right now?', // legend of the report buttons. Used in QuickReport.jsx, ZoneDetails.jsx
    loginToReport: 'Log in to report the parking situation.', // for guests. Used in ParkingDialog.jsx, QuickReport.jsx, ZoneDetails.jsx
    reportSent: 'Thank you! Your report is active for 30 minutes.', // confirmation. Used in ParkingDialog.jsx, useZoneActions.js
    details: 'Zone details', // link to the zone page. Used in ZoneDetails.jsx
    reportProblem: 'Report a problem here', // link to the problem form. Used in ZoneDetails.jsx, ZonePage.jsx
    openProblems: 'Open problems', // label. Used in ZoneDetails.jsx
  }, // } closes the group "panel"; the comma separates the groups
  zone: { // zone page
    title: 'Zone details', // heading when the name is unknown. Used in ZonePage.jsx
    notFound: 'This zone does not exist.', // 404 text. Used in ZonePage.jsx
    backToMap: 'Back to the map', // link. Used in AboutPage.jsx, NotFoundPage.jsx, ZonePage.jsx
    activeReports: 'Active reports (last 30 minutes)', // heading. Used in ZonePage.jsx
    noReports: 'No active reports. The status is unknown.', // empty list. Used in ZonePage.jsx
    reportedBy: 'Reporter trust level: {level}', // per report. Used in ZonePage.jsx. {level} = filled in by the code
    expiresIn: 'expires in {n} min', // per report. Used in ZonePage.jsx. {n} = filled in by the code
    howStatus: 'The status is calculated from active reports. Reports from users with higher trust count more, and newer reports count more than older ones; if there is a tie, the newest report wins. A planned ramp closure always shows as "Closed".', // explanation. Used in ZonePage.jsx
  }, // } closes the group "zone"; the comma separates the groups
  report: { // problem report form
    title: 'Report a problem', // heading. Used in ReportPage.jsx
    intro: 'Report a problem with the place itself, such as a blocked accessible spot, a broken ticket machine or a missing sign. Reports go to the municipality.', // text under the heading (2.3: places, not people). Used in ReportPage.jsx
    zone: 'Zone', // label. Used in ReportPage.jsx
    chooseZone: 'Choose a zone', // empty option. Used in ReportPage.jsx
    category: 'What is the problem?', // label. Used in ReportPage.jsx
    accessibleGroup: 'Accessible parking', // option group. Used in ReportPage.jsx, StatsPage.jsx
    priceGroup: 'Prices and signs', // option group. Used in ReportPage.jsx, StatsPage.jsx
    otherGroup: 'Other', // option group. Used in ReportPage.jsx
    description: 'Description', // label. Used in ReportPage.jsx
    descriptionHint: 'What happened, and when? 5 to 1000 characters. Please do not include personal data.', // hint. Used in ReportPage.jsx
    submit: 'Send report', // button. Used in ReportPage.jsx
    success: 'Thank you! Your report was sent to the municipality.', // confirmation. Used in ReportPage.jsx
    another: 'Send another report', // button after success. Used in ReportPage.jsx
  }, // } closes the group "report"; the comma separates the groups
  category: { // problem categories
    accessible_blocked: 'Accessible spot blocked', // category. Used in AdminPage.jsx, ProfilePage.jsx, ReportPage.jsx
    broken_meter: 'Broken ticket machine / meter', // category. Used in AdminPage.jsx, ProfilePage.jsx, ReportPage.jsx
    missing_sign: 'Missing or unclear sign', // category. Used in AdminPage.jsx, ProfilePage.jsx, ReportPage.jsx
    unclear_pricing: 'Unclear pricing', // category. Used in AdminPage.jsx, ProfilePage.jsx, ReportPage.jsx
    other: 'Other problem', // category. Used in AdminPage.jsx, ProfilePage.jsx, ReportPage.jsx
  }, // } closes the group "category"; the comma separates the groups
  problemStatus: { // problem handling statuses
    open: 'Open', // not handled yet. Used in AdminPage.jsx, StatsPage.jsx, StatusBadge.jsx
    in_progress: 'In progress', // being handled. Used in AdminPage.jsx, StatusBadge.jsx
    resolved: 'Resolved', // done. Used in AdminPage.jsx, StatusBadge.jsx
  }, // } closes the group "problemStatus"; the comma separates the groups
  profile: { // profile page
    title: 'My profile', // heading. Used in ProfilePage.jsx
    memberSince: 'Member since {date}', // registration date. Used in ProfilePage.jsx. {date} = filled in by the code
    trust: 'Trust', // heading. Used in ProfilePage.jsx
    trustPoints: '{n} trust points', // points. Used in ProfilePage.jsx. {n} = filled in by the code
    trustNext: '{n} more points to reach "{level}"', // progress. Used in ProfilePage.jsx. {n}, {level} = filled in by the code
    trustMax: 'You have reached the highest trust level.', // at the top. Used in ProfilePage.jsx
    trustExplain: 'You get +1 point when a later report from another driver agrees with yours, and −1 when it says the opposite (free vs full). Trusted reports count more on the map.', // explanation. Used in ProfilePage.jsx
    role: 'Role', // label. Used in ProfilePage.jsx
    roleDriver: 'Driver', // role name. Used in ProfilePage.jsx
    roleAdmin: 'Municipality / admin', // role name. Used in ProfilePage.jsx
    myStatusReports: 'My recent status reports', // heading. Used in ProfilePage.jsx
    myProblemReports: 'My problem reports', // heading. Used in ProfilePage.jsx
    noStatusReports: 'You have not reported any parking status yet.', // empty list. Used in ProfilePage.jsx
    noProblemReports: 'You have not reported any problems yet.', // empty list. Used in ProfilePage.jsx
    active: 'active', // report still counts. Used in ProfilePage.jsx
    expired: 'expired', // report no longer counts. Used in ProfilePage.jsx
  }, // } closes the group "profile"; the comma separates the groups
  account: { // 2.9: change password and delete the account (AccountSettings.jsx)
    passwordTitle: 'Change password', // heading of the first box. Used in AccountSettings.jsx
    currentPassword: 'Current password', // label. Used in AccountSettings.jsx
    newPassword: 'New password', // label. Used in AccountSettings.jsx
    passwordButton: 'Change password', // button. Used in AccountSettings.jsx
    passwordChanged: 'Your password has been changed. Other browsers where you were logged in are now logged out.', // message after the change. Used in AccountSettings.jsx
    deleteTitle: 'Delete my account', // heading of the second box. Used in AccountSettings.jsx
    deleteText: 'This deletes your account, your status reports, your problem reports and your "I\'m leaving now" notices. It cannot be undone.', // what happens. Used in AccountSettings.jsx
    deleteLocal: 'Your favourites, your parking spot and your display settings are saved only in this browser, so they stay.', // what stays. Used in AccountSettings.jsx
    deletePassword: 'Your password (to confirm)', // label. Used in AccountSettings.jsx
    deleteButton: 'Delete my account forever', // red button. Used in AccountSettings.jsx
    deleted: 'Your account has been deleted.', // message after the deletion. Used in AccountSettings.jsx
  }, // } closes the group "account"; the comma separates the groups
  stats: { // statistics page
    title: 'Statistics', // heading. Used in StatsPage.jsx
    intro: 'Simple answers from the reports of the last 30 days.', // Final: statistics page. Used in StatsPage.jsx
    busiestHours: 'Busiest hours', // chart title. Used in StatsPage.jsx
    hotspots: 'Where are the problems?', // Final: statistics page. Used in StatsPage.jsx
    hotspotsDesc: 'Places with the most problem reports, such as a broken ticket machine or a missing sign.', // Final: statistics page. Used in StatsPage.jsx
    impact: 'What does reporting save?', // Final: statistics page. Used in StatsPage.jsx
    impactDesc: 'An estimate of the searching, fuel and CO₂ saved when drivers share free places.', // Final: statistics page. Used in StatsPage.jsx
    freeReports: '"Free" reports', // tile label. Used in StatsPage.jsx
    minutesSaved: 'Minutes of circling saved', // tile label. Used in StatsPage.jsx
    fuelSaved: 'Litres of fuel saved', // tile label. Used in StatsPage.jsx
    co2Saved: 'kg of CO₂ avoided', // tile label. Used in StatsPage.jsx
    assumptions: 'Assumptions: each "free" report saves about {min} minutes of searching; a car burns about {fuel} L of fuel per minute while circling; 1 L of fuel produces about {co2} kg CO₂. These are estimates, not measurements.', // explanation. Used in StatsPage.jsx. {min}, {fuel}, {co2} = filled in by the code
    hour: 'Hour', // table column. Used in StatsPage.jsx
    reports: 'Reports', // axis title. Used in StatsPage.jsx
    problems: 'Problem reports', // label. Used in StatsPage.jsx
    noData: 'Not enough data yet.', // empty chart. Used in StatsPage.jsx
    tableView: 'Show data as a table', // expandable table. Used in StatsPage.jsx
    zone: 'Zone', // table column. Used in StatsPage.jsx
    nowTitle: 'How is parking right now?', // Final: statistics page. Used in StatsPage.jsx
    nowDesc: 'The {total} parking places, by what drivers reported in the last 30 minutes.', // Final: statistics page. Used in StatsPage.jsx
    whenTitle: 'When is it easiest to park?', // Final: statistics page. Used in StatsPage.jsx
    whenDesc: 'Based on the reports of the last 30 days. The chart shows the number of reports for every hour.', // Final: statistics page. Used in StatsPage.jsx
    easiest: 'Easiest hour: {percent}% of reports said "free"', // Final: statistics page. Used in StatsPage.jsx
    hardest: 'Hardest hour: {percent}% of reports said "crowded" or "full"', // Final: statistics page. Used in StatsPage.jsx
    costTitle: 'What does parking cost?', // Final: statistics page. Used in StatsPage.jsx
    costDesc: 'How many places are free, paid or not yet known.', // Final: statistics page. Used in StatsPage.jsx
    places_free: 'Free parking places', // Final: statistics page. Used in StatsPage.jsx
    places_paid: 'Paid parking places', // Final: statistics page. Used in StatsPage.jsx
    places_unknown: 'Price not known yet', // Final: statistics page. Used in StatsPage.jsx
    hourPrice: 'Average known price per hour', // Final: statistics page. Used in StatsPage.jsx
  }, // } closes the group "stats"; the comma separates the groups
  admin: { // admin panel
    title: 'Admin panel', // heading. Used in AdminPage.jsx
    forbidden: 'This page is only for the municipality / admin.', // for non-admins. Used in AdminPage.jsx
    zones: 'Zones', // section heading. Used in AdminPage.jsx
    addZone: 'Add zone', // form heading. Used in AdminPage.jsx
    editZone: 'Edit zone', // form heading. Used in AdminPage.jsx
    name: 'Name', // label. Used in AdminPage.jsx
    lat: 'Latitude', // label. Used in AdminPage.jsx, PayPointsAdmin.jsx
    lng: 'Longitude', // label. Used in AdminPage.jsx, PayPointsAdmin.jsx
    type: 'Type', // label. Used in AdminPage.jsx
    pricePerHour: 'Price per hour (KM)', // label. Used in AdminPage.jsx
    priceHint: 'Leave it empty if you do not know the price. Never guess.', // 2.4: hint. Used in AdminPage.jsx
    timeLimit: 'Time limit (minutes, empty = not entered)', // label (2.4: we may not know it). Used in AdminPage.jsx
    paymentMethods: 'Payment methods', // label. Used in AdminPage.jsx
    isAccessible: 'Has accessible spots', // checkbox. Used in AdminPage.jsx
    accessibleSpots: 'Number of accessible spots (empty = not known)', // 2.1: label. Used in AdminPage.jsx
    accessibleSpotsHint: 'Only used when "Has accessible spots" is ticked.', // 2.1: hint. Used in AdminPage.jsx
    hasRamp: 'Has a ramp (can be closed)', // checkbox. Used in AdminPage.jsx
    save: 'Save zone', // button. Used in AdminPage.jsx
    cancel: 'Cancel', // button. Used in AdminPage.jsx
    edit: 'Edit', // button. Used in AdminPage.jsx
    delete: 'Delete', // button. Used in AdminPage.jsx, AlertsAdmin.jsx, PayPointsAdmin.jsx and 1 more
    confirmDelete: 'Delete zone "{name}"? All its reports will be deleted too.', // confirmation dialog. Used in AdminPage.jsx. {name} = filled in by the code
    saved: 'Zone saved.', // confirmation. Used in AdminPage.jsx
    deleted: 'Zone deleted.', // confirmation. Used in AdminPage.jsx
    pickOnMap: 'Tip: click on the map to fill in the coordinates.', // hint. Used in AdminPage.jsx
    problems: 'Problem reports', // section heading. Used in AdminPage.jsx
    filterStatus: 'Show', // label of the filter. Used in AdminPage.jsx
    all: 'All', // filter option. Used in AdminPage.jsx
    date: 'Date', // column. Used in AdminPage.jsx
    zone: 'Zone', // column. Used in AdminPage.jsx, AlertsAdmin.jsx, PayPointsAdmin.jsx and 1 more
    category: 'Category', // column. Used in AdminPage.jsx
    description: 'Description', // column. Used in AdminPage.jsx
    reporter: 'Reporter', // column. Used in AdminPage.jsx
    status: 'Status', // column. Used in AdminPage.jsx
    statusUpdated: 'Status updated.', // confirmation. Used in AdminPage.jsx
    noProblems: 'No problem reports.', // empty table. Used in AdminPage.jsx
    export: 'Monthly municipality report', // section heading. Used in AdminPage.jsx
    exportDesc: 'Download a CSV file (opens in Excel / LibreOffice).', // description. Used in AdminPage.jsx
    month: 'Month', // label. Used in AdminPage.jsx
    exportProblems: 'Download problem reports (CSV)', // button. Used in AdminPage.jsx
    exportZones: 'Download zone statistics (CSV)', // button. Used in AdminPage.jsx
    actions: 'Actions', // column. Used in AdminPage.jsx, AlertsAdmin.jsx
    rampSchedule: 'Ramp schedule', // 2.1: section heading. Used in RampScheduleAdmin.jsx
    scheduleHint: 'Weekly times when a ramp is down (Sarajevo time). While a closure applies, the zone is shown as "Closed" automatically.', // 2.1: explanation. Used in RampScheduleAdmin.jsx
    overnightHint: 'A closure over midnight needs two entries, e.g. 22:00–24:00 and 00:00–06:00.', // 2.1: hint. Used in RampScheduleAdmin.jsx
    rampZone: 'Zone with a ramp', // 2.1: label. Used in RampScheduleAdmin.jsx
    noRampZones: 'No zone has a ramp yet. Tick "Has a ramp" on a zone first.', // 2.1: empty state. Used in RampScheduleAdmin.jsx
    weekday: 'Day', // 2.1: label. Used in RampScheduleAdmin.jsx
    startsAt: 'From', // 2.1: label. Used in RampScheduleAdmin.jsx
    endsAt: 'Until (24:00 = midnight)', // 2.1: label. Used in RampScheduleAdmin.jsx
    note: 'Note (optional)', // 2.1: label. Used in RampScheduleAdmin.jsx
    addEntry: 'Add closure', // 2.1: button. Used in RampScheduleAdmin.jsx
    entryAdded: 'Closure added.', // 2.1: confirmation. Used in RampScheduleAdmin.jsx
    entryDeleted: 'Closure deleted.', // 2.1: confirmation. Used in RampScheduleAdmin.jsx
    noEntries: 'No planned closures for this zone.', // 2.1: empty list. Used in RampScheduleAdmin.jsx
    deleteEntry: 'Delete closure {entry}', // 2.1: accessible button name. Used in RampScheduleAdmin.jsx. {entry} = filled in by the code
    confirmDeleteEntry: 'Delete the closure {entry}?', // 2.1: confirmation dialog. Used in RampScheduleAdmin.jsx. {entry} = filled in by the code
    alerts: 'Announcements', // 2.1: section heading. Used in AlertsAdmin.jsx
    alertHint: 'Shown on every page from 7 days before the start until the end. Write it in the language(s) you want people to read.', // 2.1: explanation. Used in AlertsAdmin.jsx
    alertMessage: 'Message', // 2.1: label. Used in AlertsAdmin.jsx
    alertZone: 'Zone (optional)', // 2.1: label. Used in AlertsAdmin.jsx
    noZone: 'No specific zone', // 2.1: option. Used in AlertsAdmin.jsx
    alertStart: 'Starts', // 2.1: label. Used in AlertsAdmin.jsx
    alertEnd: 'Ends', // 2.1: label. Used in AlertsAdmin.jsx
    addAlert: 'Publish announcement', // 2.1: button. Used in AlertsAdmin.jsx
    alertAdded: 'Announcement published.', // 2.1: confirmation. Used in AlertsAdmin.jsx
    alertDeleted: 'Announcement deleted.', // 2.1: confirmation. Used in AlertsAdmin.jsx
    noAlerts: 'No announcements.', // 2.1: empty table. Used in AlertsAdmin.jsx
    alertPeriod: 'Period', // 2.1: column. Used in AlertsAdmin.jsx
    alertState: 'State', // 2.1: column. Used in AlertsAdmin.jsx
    stateActive: 'Active now', // 2.1: state. Used in AlertsAdmin.jsx
    stateUpcoming: 'Upcoming', // 2.1: state. Used in AlertsAdmin.jsx
    stateEnded: 'Ended', // 2.1: state. Used in AlertsAdmin.jsx
    deleteAlert: 'Delete announcement: {message}', // 2.1: accessible button name. Used in AlertsAdmin.jsx. {message} = filled in by the code
    confirmDeleteAlert: 'Delete this announcement?', // 2.1: confirmation dialog. Used in AlertsAdmin.jsx
  }, // } closes the group "admin"; the comma separates the groups
  auth: { // login / register
    loginTitle: 'Log in', // heading. Used in LoginPage.jsx
    registerTitle: 'Create an account', // heading. Used in RegisterPage.jsx
    name: 'Name', // label. Used in RegisterPage.jsx
    email: 'E-mail', // label. Used in LoginPage.jsx, ProfilePage.jsx, RegisterPage.jsx
    password: 'Password', // label. Used in LoginPage.jsx, RegisterPage.jsx
    passwordHint: 'At least 8 characters.', // hint. Used in RegisterPage.jsx, AccountSettings.jsx (2.9)
    loginButton: 'Log in', // button. Used in LoginPage.jsx
    registerButton: 'Create account', // button. Used in RegisterPage.jsx
    noAccount: 'No account yet?', // text before the register link. Used in LoginPage.jsx
    haveAccount: 'Already have an account?', // text before the login link. Used in RegisterPage.jsx
    demoHint: 'Demo: amra@example.com / Demo1234!', // demo credentials. Used in LoginPage.jsx
  }, // } closes the group "auth"; the comma separates the groups
  about: { // about page
    title: 'About ImalMjesta', // heading. Used in AboutPage.jsx
    lead: 'ImalMjesta ("Is there a spot?") helps drivers find parking in Ilidža, using information shared by other drivers.', // intro. Used in AboutPage.jsx
    whyTitle: 'Why it matters', // heading. Used in AboutPage.jsx
    why1: 'Less circling: when you know where there is a free spot, you drive straight there.', // reason. Used in AboutPage.jsx
    why2: 'Less fuel and CO₂: every minute of searching burns fuel and pollutes the air in the neighbourhood.', // reason. Used in AboutPage.jsx
    why3: 'Fairer prices: prices, time limits and payment methods are visible before you park, and anyone can report unclear prices or missing signs.', // reason. Used in AboutPage.jsx
    why4: 'Better accessibility: spots for people with disabilities are shown separately, and a blocked accessible spot can be reported to the municipality.', // reason. Used in AboutPage.jsx
    howTitle: 'How it works', // heading. Used in AboutPage.jsx
    how1: 'Drivers report if a zone is free, crowded or full. Each report counts for 30 minutes, then it expires.', // step. Used in AboutPage.jsx
    how2: 'If several people report, the app combines their reports. Reports from drivers who are often right count more, and fresh reports count more than older ones.', // step. Used in AboutPage.jsx
    how3: 'When you park, press "I parked here" and say how full it is. When you go, press "I\'m leaving now", so others know that a spot is about to be free.', // 2.7: step. Used in AboutPage.jsx
    how4: 'The municipality sees statistics and problem reports, plans ramp closures, publishes announcements and can download a monthly report.', // step. Used in AboutPage.jsx
    noAccountTitle: 'Useful without an account', // 2.1: heading. Used in AboutPage.jsx
    noAccount1: 'Live map with instant updates, directions, "Best spot now" and the typical occupancy for every hour.', // 2.1: list item. Used in AboutPage.jsx
    noAccount2: 'Favourites, where you parked, and a parking timer with a reminder - saved only in your browser.', // 2.1: list item. Used in AboutPage.jsx
    noAccount3: 'Dark mode and larger text in the "Display" menu.', // 2.1: list item. Used in AboutPage.jsx
    newTitle: 'New in the final version', // Final: About page. Used in AboutPage.jsx
    new1: 'Every parking place is shown as a blue parking sign, with a coloured dot for its status.', // Final: About page. Used in AboutPage.jsx
    new2: 'The statistics page now answers plain questions, such as when it is easiest to park.', // Final: About page. Used in AboutPage.jsx
    new3: 'The text and pages use the whole width of the screen.', // Final: About page. Used in AboutPage.jsx
    sourceTitle: 'Where the zones come from', // 2.4: heading. Used in AboutPage.jsx
    sourceText: 'The zones around IUS come from the project team. The others come from OpenStreetMap (© OpenStreetMap contributors) and were read on 21 December 2026. The project team knows the places in Pejton, Lužani, around the terminal and in Sokolović-kolonija, but has not checked prices and rules everywhere. What we do not know is shown as "not known" or "not entered".', // 2.4: text. Used in AboutPage.jsx
    moreTitle: 'What else it can do', // 2.4: heading for the 2.2 features. Used in AboutPage.jsx
    more1: '"Notify me when free": a message as soon as a watched zone is reported free (while ImalMjesta is open in a tab).', // 2.2: list item. Used in AboutPage.jsx
    more2: 'Arrival forecast: what a zone will probably be like in 10 to 60 minutes, and why.', // 2.2: list item. Used in AboutPage.jsx
    more3: 'Walking time to IUS, how and where to pay, and ticket machines on the map.', // 2.2: list item. Used in AboutPage.jsx
    more4: 'Report from the map in one tap, and confirm "Still free?" with one more.', // 2.2: list item. Used in AboutPage.jsx
    more5: 'Search zones by name or area and keyboard shortcuts on the map (they can be turned off in "Display").', // 2.2: list item. Used in AboutPage.jsx
    more6: 'For the municipality: a dashboard for today and a problem map.', // 2.2: list item (2.3: no photos). Used in AboutPage.jsx
    trustTitle: 'Trust points', // heading. Used in AboutPage.jsx
    trustText: 'You get a point when another driver later confirms your report, and lose one when they report the opposite. This keeps information honest without anyone checking manually.', // text. Used in AboutPage.jsx
    privacyTitle: 'Your data', // heading. Used in AboutPage.jsx
    privacyText: 'Other users never see your name next to your reports - only your trust level. Favourites, the timer and display settings never leave your browser.', // text. Used in AboutPage.jsx
    limitsTitle: 'Limits', // heading. Used in AboutPage.jsx
    limitsText: 'The information comes from people, so it can be wrong or out of date. Always follow the signs on the street.', // text. Used in AboutPage.jsx
  }, // } closes the group "about"; the comma separates the groups
  search: { // 2.2: search zones by name
    label: 'Search zones by name or area', // label of the search field (2.4: + area). Used in MapPage.jsx
    placeholder: 'e.g. IUS or Pejton', // example inside the empty field. Used in MapPage.jsx
    hint: 'Accents are optional: "cengic" finds "Čengić".', // how the search works. Used in MapPage.jsx
  }, // } closes the group "search"; the comma separates the groups
  area: { // 2.4: parts of Ilidža
    label: 'Area', // label of the filter, the details and the table column. Used in AdminPage.jsx, MapPage.jsx, ZoneDetails.jsx
    all: 'All of Ilidža', // no area filter. Used in MapPage.jsx
    formLabel: 'Area of Ilidža (empty = not entered)', // label in the zone form. Used in AdminPage.jsx
    formHint: 'Drivers can filter by it. Use the same name for zones in the same area.', // hint in the zone form. Used in AdminPage.jsx
  }, // } closes the group "area"; the comma separates the groups
  cluster: { // 2.4: numbered circle on the map
    label: '{n} zones here ({list}). Zoom in', // accessible name, e.g. "3 zones here (Free: 1, Unknown: 2). Zoom in". Used in ZoneLayer.jsx. {n}, {list} = filled in by the code
  }, // } closes the group "cluster"; the comma separates the groups
  offline: { // 2.4: no connection
    banner: 'You are offline. The statuses may be out of date.', // message under the header. Used in OfflineBanner.jsx
    old: '(may be old)', // after a status. Used in StatusBadge.jsx, ZoneLayer.jsx
    reporting: 'Reporting needs an internet connection.', // next to the report buttons. Used in OfflineBanner.jsx
    noData: 'The zones could not be loaded. They will appear when the connection is back.', // the app was opened offline. Used in MapPage.jsx
  }, // } closes the group "offline"; the comma separates the groups
  walk: { // 2.2: walking time to the university
    label: 'Walk to IUS', // label in the zone details. Used in ZoneDetails.jsx
    minutes: 'about {n} min', // e.g. "about 4 min". Used in ZoneDetails.jsx. {n} = filled in by the code
    short: '{n} min to IUS', // in the zone list. Used in MapPage.jsx. {n} = filled in by the code
    estimate: '(estimate)', // for screen readers. Used in ZoneDetails.jsx
    hint: 'Walking time to the IUS main entrance is an estimate: the straight-line distance plus 30 %, at 5 km/h.', // how it is estimated. Used in ZoneDetails.jsx
  }, // } closes the group "walk"; the comma separates the groups
  pay: { // 2.2: payment information and places to pay
    howTitle: 'How to pay', // label of the payment note. Used in ZoneDetails.jsx
    whereTitle: 'Where to pay', // heading of the list of places. Used in PayPointList.jsx
    pointDefault: 'Ticket machine {n}', // a place without a note. Used in PayPointList.jsx, PayPointsAdmin.jsx. {n} = filled in by the code
    fromZone: '{distance} from the zone', // distance of a place. Used in PayPointList.jsx. {distance} = filled in by the code
    walkThere: 'Walking directions', // link to Google Maps. Used in PayPointList.jsx
    mapLabel: 'Place to pay ({zone})', // tooltip on the map. Used in ZoneLayer.jsx. {zone} = filled in by the code
    legend: 'Place to pay (ticket machine)', // legend entry. Used in MapPage.jsx
    adminTitle: 'Places to pay', // admin section heading. Used in PayPointsAdmin.jsx
    adminHint: 'Ticket machines, kiosks and other places where drivers can pay. Drivers see them on the map and in the zone details.', // admin explanation. Used in PayPointsAdmin.jsx
    pickHint: 'Click the map to fill in the position. A place to pay must be within 2 km of its zone.', // admin hint. Used in PayPointsAdmin.jsx
    note: 'Note (optional)', // label. Used in PayPointsAdmin.jsx
    notePlaceholder: 'e.g. next to the main entrance', // example. Used in PayPointsAdmin.jsx
    add: 'Add place to pay', // button. Used in PayPointsAdmin.jsx
    added: 'Place to pay added.', // confirmation. Used in PayPointsAdmin.jsx
    deleted: 'Place to pay deleted.', // confirmation. Used in PayPointsAdmin.jsx
    delete: 'Delete place to pay: {name}', // accessible button name. Used in PayPointsAdmin.jsx. {name} = filled in by the code
    confirmDelete: 'Delete the place to pay "{name}"?', // confirmation dialog. Used in PayPointsAdmin.jsx. {name} = filled in by the code
    listTitle: 'Places to pay: {zone}', // heading of the admin list. Used in PayPointsAdmin.jsx. {zone} = filled in by the code
    none: 'No places to pay entered yet.', // empty list. Used in PayPointsAdmin.jsx
    mapRegion: 'Map for placing places to pay', // name of the admin map region. Used in PayPointsAdmin.jsx
    noteLabel: 'How to pay (optional)', // label in the zone form. Used in AdminPage.jsx
    noteHint: 'Shown to drivers, e.g. "1 KM per hour, cash or card at the machine by the entrance". Max 300 characters.', // hint in the zone form. Used in AdminPage.jsx
  }, // } closes the group "pay"; the comma separates the groups
  forecast: { // 2.2: arrival forecast
    label: 'I will arrive in', // label of the select. Used in ArrivalForecast.jsx
    minutes: '{n} minutes', // an option. Used in ArrivalForecast.jsx. {n} = filled in by the code
    result: 'In {n} minutes it will probably be:', // text before the badge. Used in ArrivalForecast.jsx. {n} = filled in by the code
    unknown: 'We cannot say yet what it will be like in {n} minutes.', // no forecast. Used in ArrivalForecast.jsx. {n} = filled in by the code
    basisSchedule: 'A planned ramp closure applies at that time (until {time}).', // why: schedule. Used in ArrivalForecast.jsx. {time} = filled in by the code
    basisCurrent: 'Based on the current reports.', // why: current status. Used in ArrivalForecast.jsx
    basisTypical: 'Based on {n} past reports on {day} around {hour} (last {weeks} weeks).', // why: typical. Used in ArrivalForecast.jsx. {n}, {day}, {hour}, {weeks} = filled in by the code
    basisNone: 'Not enough reports for a forecast. Check again closer to your arrival.', // why: nothing. Used in ArrivalForecast.jsx
    failed: 'The forecast is not available right now.', // request failed. Used in ArrivalForecast.jsx
  }, // } closes the group "forecast"; the comma separates the groups
  watch: { // 2.2: notify me when free
    button: 'Notify me when free', // the toggle button. Used in WatchButton.jsx
    hint: 'Works while ImalMjesta is open in a tab. No account needed.', // when it works. Used in WatchButton.jsx
    activeHint: 'On: you will get a message here (and a system notification if you allowed it) as soon as this zone is reported free. It works while ImalMjesta is open in a tab.', // when on. Used in WatchButton.jsx
    blocked: 'System notifications are blocked in this browser, so you will only see the message on the page.', // permission denied. Used in WatchButton.jsx
    started: 'We will tell you when {name} is reported free.', // confirmation. Used in WatchButton.jsx. {name} = filled in by the code
    stopped: 'No more notification for {name}.', // switched off. Used in WatchButton.jsx. {name} = filled in by the code
    alreadyFree: '{name} is reported free right now.', // nothing to wait for. Used in WatchButton.jsx. {name} = filled in by the code
    limit: 'You can watch at most {n} zones at a time.', // limit reached. Used in WatchButton.jsx. {n} = filled in by the code
    nowFree: '{name} is now reported free.', // the notification text. Used in WatchContext.jsx. {name} = filled in by the code
  }, // } closes the group "watch"; the comma separates the groups
  confirm: { // 2.2: one-tap confirmation of the current status
    free: 'Still free? Confirm', // free zone. Used in ZoneDetails.jsx
    crowded: 'Still crowded? Confirm', // crowded zone. Used in ZoneDetails.jsx
    full: 'Still full? Confirm', // full zone. Used in ZoneDetails.jsx
    closed: 'Still closed? Confirm', // closed zone. Used in ZoneDetails.jsx
  }, // } closes the group "confirm"; the comma separates the groups
  quick: { // 2.2: quick-report popup on the map
    details: 'All details', // opens the side panel. Used in QuickReport.jsx
  }, // } closes the group "quick"; the comma separates the groups
  shortcuts: { // 2.2: keyboard shortcuts on the map
    button: 'Keyboard shortcuts', // button that opens the list. Used in MapPage.jsx
    title: 'Keyboard shortcuts', // dialog heading. Used in ShortcutHelp.jsx
    intro: 'They work on the map page when you are not typing in a field. You can turn them off in the "Display" menu.', // when they work. Used in ShortcutHelp.jsx
    search: 'Search zones by name or area', // "/". Used in ShortcutHelp.jsx
    best: 'Find the best spot now', // "b". Used in ShortcutHelp.jsx
    favorites: 'Only my favourites on / off', // "f". Used in ShortcutHelp.jsx
    nearMe: 'Notices near me on / off', // "n". Used in ShortcutHelp.jsx
    refresh: 'Refresh now', // "r". Used in ShortcutHelp.jsx
    help: 'Show this list', // "?". Used in ShortcutHelp.jsx
    close: 'Close', // close button. Used in ShortcutHelp.jsx
  }, // } closes the group "shortcuts"; the comma separates the groups
  guide: { // 2.2: first-visit guide
    progress: 'Step {n} of {total}', // e.g. "Step 1 of 3". Used in GuideContext.jsx. {n}, {total} = filled in by the code
    step1Title: 'Find a free spot', // screen 1 heading. Used in GuideContext.jsx
    step1Text: 'The map shows how full each zone is, reported by drivers in the last 30 minutes. Select a marker to see the zone and, when logged in, report what you see with one tap.', // screen 1 text. Used in GuideContext.jsx
    step2Title: 'Plan your arrival', // screen 2 heading. Used in GuideContext.jsx
    step2Text: 'In the zone details you see how and where to pay, how long the walk to IUS takes (for zones near it), and what the zone will probably be like when you arrive. "Notify me when free" tells you when a full zone frees up.', // screen 2 text. Used in GuideContext.jsx
    step3Title: 'Useful without an account', // screen 3 heading. Used in GuideContext.jsx
    step3Text: 'Favourites, the parking timer, dark mode and larger text work without an account and stay in this browser. Create an account to report the situation and problems.', // screen 3 text. Used in GuideContext.jsx
    skip: 'Skip', // close the guide. Used in GuideContext.jsx
    back: 'Back', // previous screen. Used in GuideContext.jsx
    next: 'Next', // next screen. Used in GuideContext.jsx
    finish: 'Start using ImalMjesta', // last screen. Used in GuideContext.jsx
    reopen: 'How ImalMjesta works (short guide)', // link in the footer and on the About page. Used in AboutPage.jsx, Layout.jsx
  }, // } closes the group "guide"; the comma separates the groups
  dashboard: { // 2.2: admin dashboard
    title: 'Today at a glance', // heading. Used in AdminDashboard.jsx
    intro: 'Since midnight (Sarajevo time). Updates by itself.', // explanation. Used in AdminDashboard.jsx
    reportsToday: 'Status reports today', // tile. Used in AdminDashboard.jsx
    reportersToday: 'Drivers who reported today', // tile. Used in AdminDashboard.jsx
    activeReports: 'Active reports now', // tile. Used in AdminDashboard.jsx
    openProblems: 'Open problems', // tile. Used in AdminDashboard.jsx
    inProgress: 'Problems in progress', // tile. Used in AdminDashboard.jsx
    problemsToday: 'Problems reported today', // tile. Used in AdminDashboard.jsx
    leavingToday: '"Leaving now" notices today', // tile. Used in AdminDashboard.jsx
    activeAlerts: 'Active and upcoming announcements', // tile. Used in AdminDashboard.jsx
    busiest: 'Busiest zone today', // heading. Used in AdminDashboard.jsx
    busiestCount: '({n} reports)', // number of reports. Used in AdminDashboard.jsx. {n} = filled in by the code
    noReportsToday: 'No reports yet today.', // nobody reported. Used in AdminDashboard.jsx
    byStatus: 'Zones by status right now', // heading. Used in AdminDashboard.jsx
    avoid: 'Full or closed right now', // heading. Used in AdminDashboard.jsx
    noneAvoid: 'None at the moment.', // empty list. Used in AdminDashboard.jsx
    toProblems: 'Go to the problem reports', // link. Used in AdminDashboard.jsx
    showRest: 'Show {n} more', // 2.4: folded part of a long list. Used in AdminDashboard.jsx. {n} = filled in by the code
  }, // } closes the group "dashboard"; the comma separates the groups
  problemMap: { // 2.2: problem map (admin)
    title: 'Problem map', // heading. Used in ProblemMapAdmin.jsx
    intro: 'Where problems are reported. Use it to see where accessible spots are often blocked or where signs and ticket machines need attention.', // explanation. Used in ProblemMapAdmin.jsx
    group: 'Problems', // label. Used in ProblemMapAdmin.jsx
    group_accessible: 'Accessible spots', // option. Used in ProblemMapAdmin.jsx
    group_pricing: 'Prices, signs and ticket machines', // option. Used in ProblemMapAdmin.jsx
    group_all: 'All problems', // option. Used in ProblemMapAdmin.jsx
    period: 'Period', // label. Used in ProblemMapAdmin.jsx
    lastDays: 'Last {n} days', // option. Used in ProblemMapAdmin.jsx. {n} = filled in by the code
    mapLabel: 'Map of problem reports', // name of the map region. Used in ProblemMapAdmin.jsx
    legend: 'Bigger circle = more reports. Red = some are not resolved yet; grey = all resolved.', // how to read it. Used in ProblemMapAdmin.jsx
    caption: '{group}, last {n} days', // table caption. Used in ProblemMapAdmin.jsx. {group}, {n} = filled in by the code
    total: 'Reports', // column. Used in ProblemMapAdmin.jsx
    unresolved: 'Not resolved', // column. Used in ProblemMapAdmin.jsx
    summary: '{zone}: {total} reports, {open} not resolved', // tooltip. Used in ProblemMapAdmin.jsx. {zone}, {total}, {open} = filled in by the code
    none: 'No reports in this period.', // empty table. Used in ProblemMapAdmin.jsx
  }, // } closes the group "problemMap"; the comma separates the groups
  form: { // field error reasons (keys match the API's reasons)
    required: 'This field is required.', // empty required field. Used in FormErrors.jsx
    too_short: 'This is too short.', // text too short. Used in FormErrors.jsx
    too_long: 'This is too long.', // text too long. Used in FormErrors.jsx
    invalid_email: 'Please enter a valid e-mail address.', // bad e-mail. Used in FormErrors.jsx
    not_a_number: 'Please enter a number.', // not a number. Used in FormErrors.jsx
    not_an_integer: 'Please enter a whole number.', // decimals not allowed. Used in FormErrors.jsx
    too_small: 'This value is too small.', // below the minimum. Used in FormErrors.jsx
    too_large: 'This value is too large.', // above the maximum. Used in FormErrors.jsx
    invalid_choice: 'Please choose a valid option.', // not in the list. Used in FormErrors.jsx
    invalid: 'This value is not valid.', // generic. Used in FormErrors.jsx
    free_zone_has_price: 'A free zone cannot have a price.', // price on a free zone. Used in FormErrors.jsx
    unknown_zone_has_price: 'If you know the price, choose "Paid parking" as the type.', // 2.5: price on a zone with an unknown type. Used in FormErrors.jsx
    closed_not_allowed: 'Only parkings with a ramp can be reported as closed.', // closed without a ramp. Used in FormErrors.jsx
    invalid_time: 'Please enter a time like 14:00.', // 2.1: bad time. Used in FormErrors.jsx
    invalid_date: 'Please enter a valid date and time.', // 2.1: bad date. Used in FormErrors.jsx
    end_before_start: 'The end must be after the start.', // 2.1: reversed period. Used in FormErrors.jsx
    in_the_past: 'The end is already in the past.', // 2.1: period already over. Used in FormErrors.jsx
    too_long_period: 'An announcement can last at most 90 days.', // 2.1: period too long. Used in FormErrors.jsx
    too_far: 'This position is more than 2 km from the zone.', // 2.2: place to pay too far away. Used in FormErrors.jsx
    wrong_password: 'The password is wrong.', // 2.9: wrong current password. Used in FormErrors.jsx
    same_as_old: 'The new password must be different from the current one.', // 2.9: the same password again. Used in FormErrors.jsx
    errorSummary: 'Please correct the highlighted fields.', // summary at the top of a form. Used in FormErrors.jsx
  }, // } closes the group "form"; the comma separates the groups
  errors: { // error codes from the API
    UNAUTHORIZED: 'Please log in first.', // 401. Used in format.js
    FORBIDDEN: 'You are not allowed to do this.', // 403. Used in format.js
    NOT_FOUND: 'Not found.', // 404. Used in format.js
    VALIDATION_ERROR: 'Some fields are invalid.', // 400. Used in format.js
    BAD_REQUEST: 'The request was not valid.', // 400 from Express. Used in format.js
    INVALID_JSON: 'The request was not valid.', // 400 bad JSON. Used in format.js
    INVALID_REFERENCE: 'A referenced record does not exist.', // 400 foreign key. Used in format.js
    ALREADY_EXISTS: 'This record already exists.', // 409. Used in format.js
    PAYLOAD_TOO_LARGE: 'The request is too large.', // 413. Used in format.js
    EMAIL_TAKEN: 'This e-mail is already registered.', // 409. Used in format.js
    WRONG_CREDENTIALS: 'Wrong e-mail or password.', // 401. Used in format.js
    REPORT_COOLDOWN: 'You already reported this zone. You can report it again in 5 minutes.', // 429. Used in format.js
    TOO_MANY_REQUESTS: 'Too many requests. Please wait a moment.', // 429. Used in format.js
    TOO_MANY_LOGIN_ATTEMPTS: 'Too many wrong attempts for this account. Try again in 15 minutes.', // 2.6: 429 on the login page (2.9: also for wrong passwords on the profile page). Used in format.js
    ADMIN_CANNOT_DELETE: 'An admin account cannot be deleted here.', // 2.9: 403. Used in AccountSettings.jsx, format.js
    TOO_MANY_LISTENERS: 'Live updates are busy right now. The map still refreshes every 30 seconds.', // 2.1: 503. Used in format.js
    NO_RAMP: 'This zone has no ramp.', // 2.1: 400. Used in format.js
    TOO_MANY_ENTRIES: 'This zone already has the maximum number of entries.', // 2.1: 400 (2.2: also places to pay). Used in format.js
    NETWORK: 'Cannot reach the server. Check your connection.', // no connection. Used in format.js
    SERVER_ERROR: 'Something went wrong. Please try again.', // 500. Used in format.js
    generic: 'Something went wrong.', // anything else. Used in format.js
  }, // } closes the group "errors"; the comma separates the groups
  notFound: { // 404 page
    title: 'Page not found', // heading. Used in NotFoundPage.jsx
    text: 'The page you are looking for does not exist or has been moved.', // text. Used in NotFoundPage.jsx
  }, // } closes the group "notFound"; the comma separates the groups
}; // end of en

export default en; // used by I18nContext.jsx
