/**
 * en.js - all English text of the app.
 *
 * In 2.0 this was en.json. JSON cannot contain comments, so 2.1 uses a
 * JavaScript file instead (same keys, same structure). bs.js has exactly
 * the same keys in Bosnian. {name} parts are filled in by t(key, { name }).
 */
const en = { // the English dictionary
  app: { // general texts
    name: 'ImalMjesta', // the app's name
    skipToContent: 'Skip to main content', // link for keyboard users that jumps over the menu
    loading: 'Loading…', // shown while data loads
    footer: 'ImalMjesta v2.7 · student project · map data © OpenStreetMap contributors', // footer line
  }, // end of app
  nav: { // navigation menu
    label: 'Main navigation', // name of the menu for screen readers
    menu: 'Menu', // mobile menu button
    quick: 'Quick navigation', // 2.4: name of the bottom bar on phones
    reportShort: 'Report', // 2.4: short text in the bottom bar
    map: 'Map', // link to the map
    report: 'Report a problem', // link to the problem form
    stats: 'Statistics', // link to statistics
    about: 'About', // link to the about page
    admin: 'Admin', // link to the admin panel
    profile: 'Profile', // link to the profile
    login: 'Log in', // link to log in
    register: 'Register', // link to register
    logout: 'Log out', // log out button
    language: 'Language', // label of the language switch
    display: 'Display', // 2.1: button that opens the display settings
  }, // end of nav
  settings: { // 2.1: display settings (theme and text size)
    title: 'Display settings', // heading of the settings box
    theme: 'Theme', // label of the theme select
    themeSystem: 'Same as my device', // follow the operating system's light/dark mode
    themeLight: 'Light', // always light
    themeDark: 'Dark', // always dark
    textSize: 'Text size', // label of the text size select
    textNormal: 'Normal', // normal text
    textLarge: 'Large', // bigger text
    savedHint: 'Saved in this browser only.', // explains where the choice is kept
    shortcuts: 'Keyboard shortcuts on the map', // 2.2: checkbox (single-key shortcuts can be turned off)
  }, // end of settings
  status: { // zone statuses
    free: 'Free', // spots available
    crowded: 'Crowded', // few spots left
    full: 'Full', // no spots
    closed: 'Closed (ramp down)', // the ramp blocks the lot
    unknown: 'Unknown', // no recent reports
  }, // end of status
  zoneType: { // kinds of parking
    free: 'Free parking', // no fee
    paid: 'Paid parking', // fee per hour
    private: 'Private parking', // privately run
    unknown: 'Free or paid: not known', // 2.5: nobody told us yet
  }, // end of zoneType
  access: { // 2.5: who may park there
    label: 'Who may park', // label in the zone form
    public: 'Everybody', // no limits
    customers: 'Customers only', // e.g. guests of a hotel or a shop
    residents: 'Residents only', // people who live there
  }, // end of access
  payment: { // payment methods
    cash: 'Cash', // coins and notes
    card: 'Card', // bank card
    sms: 'SMS', // pay by text message
    ticket_machine: 'Ticket machine', // machine on site
    mobile_app: 'Mobile app', // pay in an app
    none: 'No payment needed', // free zones
  }, // end of payment
  time: { // time texts
    justNow: 'just now', // less than a minute ago
    minutesAgo: '{n} min ago', // e.g. "5 min ago"
    hoursAgo: '{n} h ago', // e.g. "2 h ago"
    dayAgo: '1 day ago', // exactly one day
    daysAgo: '{n} days ago', // several days
    noLimit: 'No limit entered', // zone without a limit (2.4: we do not know whether there is one)
    limitMinutes: '{n} min', // e.g. "45 min"
    limitHours: '{n} h', // e.g. "2 h"
    never: 'no reports yet', // no report at all
  }, // end of time
  price: { // prices
    perHour: '{price} KM / hour', // e.g. "1.00 KM / hour"
    free: 'Free', // no fee
    unknown: 'Price not known', // 2.4: a paid zone whose price nobody has entered
  }, // end of price
  distance: { // 2.1: distances
    meters: '{n} m', // e.g. "350 m"
    km: '{n} km', // e.g. "1.2 km"
  }, // end of distance
  trust: { // trust level names
    new: 'New', // 0-9 points
    reliable: 'Reliable', // 10-29 points
    trusted: 'Trusted', // 30+ points
  }, // end of trust
  map: { // map page
    title: 'Parking map', // page heading
    intro: 'Live parking situation in Ilidža. Reports from drivers expire after 30 minutes.', // text under the heading
    mapLabel: 'Map of parking zones', // name of the map region for screen readers
    filters: 'Filters', // hidden heading of the filter box
    filterType: 'Zone type', // label of the type checkboxes
    filterAccessible: 'Accessible spots only', // accessible filter
    filterFavorites: 'Only my favourites', // 2.1: favourites filter
    filterMaxPrice: 'Maximum price per hour', // price filter
    anyPrice: 'Any price', // no price limit
    priceUnknownHidden: 'Zones whose price is not known are hidden.', // 2.4: hint while a maximum price is chosen
    resetFilters: 'Reset', // reset button
    legend: 'Legend', // legend title
    zoneList: 'All zones', // heading of the zone list
    zoneListHint: 'Select a zone to see details. Your favourites (★) are listed first.', // hint under the heading
    accessibleList: 'Accessible parking spots', // heading of the accessible list
    accessibleHint: 'Zones known to have spots reserved for people with disabilities. Other zones may have some that are not entered yet.', // hint (2.4: we do not know it for every zone)
    noZones: 'No zones match these filters.', // empty list
    noAccessible: 'No accessible zones match these filters.', // empty accessible list
    results: '{n} zones shown', // number of zones shown
    lastRefresh: 'Updated {time}', // time of the last update
    refresh: 'Refresh now', // manual refresh button
    nearMe: 'Show notices near me', // "near me" button
    nearMeOn: 'Showing notices within 1 km of you', // confirmation
    nearMeOff: 'Show all notices', // button when "near me" is on
    locationDenied: 'Your location is not available. Showing all notices.', // location error
    youAreHere: 'You are here', // tooltip of the user's position
  }, // end of map
  live: { // 2.1: live update indicator
    on: 'Live updates on', // connected to the live stream
    off: 'Refreshes every 30 seconds', // not connected: normal refresh
    offline: 'No connection', // 2.4: the server cannot be reached
  }, // end of live
  bestSpot: { // 2.1: "best spot now"
    title: 'Best spot now', // heading of the box
    button: 'Find the best spot now', // the button
    searching: 'Finding your location…', // while waiting for the location
    result: 'Best spot: {zone} - {status}, {distance} from you.', // result with the user's location
    resultFromIus: 'Best spot: {zone} - {status}, {distance} from the university (your location is not available).', // result without location
    none: 'No zone shown on the map is reported free or crowded right now. Try again soon or check zones marked "Unknown".', // nothing found
    rule: 'Free zones come first, then crowded ones; among them the nearest wins. Places only for customers or residents are left out. Your location stays in your browser.', // how it decides
  }, // end of bestSpot
  favorites: { // 2.1: favourite zones
    add: 'Add {name} to favourites', // star button (not a favourite yet)
    remove: 'Remove {name} from favourites', // star button (already a favourite)
    added: '{name} added to favourites.', // confirmation
    removed: '{name} removed from favourites.', // confirmation
    none: 'No favourites match. Use the ☆ button next to a zone to add one.', // empty list with the filter on
    hint: 'Favourites are saved in this browser only.', // where they are kept
    legend: 'Favourite', // 2.1: legend entry for the star on markers
  }, // end of favorites
  navigate: { // 2.1: directions
    title: 'Directions', // label of the links
    google: 'Google Maps', // link text
    apple: 'Apple Maps', // link text
    newTab: '(opens in a new tab)', // hidden hint for screen readers
  }, // end of navigate
  timer: { // 2.1: parking timer
    title: 'Parking timer', // heading
    duration: 'How long will you park?', // label of the duration select
    start: 'Start timer', // start button
    stop: 'Stop timer', // stop button
    running: 'Parked: {zone}', // banner text
    left: '{time} left', // countdown, e.g. "42:10 left"
    ended: 'Time is up at {zone}!', // when the time has run out
    warning: 'Only {n} minutes left at {zone}.', // reminder before the end
    started: 'Timer started. You will get a reminder 10 minutes before the end.', // confirmation
    stopped: 'Timer stopped.', // confirmation
    note: 'Works while this page is open in your browser. Saved in this browser only.', // limitation
    showZone: 'Show zone', // link in the banner
    notificationTitle: 'ImalMjesta parking timer', // title of the browser notification
  }, // end of timer
  parking: { // 2.7: "I parked here" / "I'm leaving now"
    region: 'Your parking', // name of the banner for screen readers
    button: 'I parked here', // main button of a zone
    howFull: 'How full is it?', // question after parking
    howFullNow: 'How full is it now?', // question after leaving
    saved: 'Your parking spot is saved only in this browser.', // where the parking spot is stored
    thanks: 'Thank you!', // heading after leaving
    done: 'Done', // closes the dialog after parking
    skip: 'Skip', // closes the dialog without a report
    ended: 'Parking ended.', // guest: confirmation
    endedOffline: 'Parking ended. You are offline, so other drivers were not told.', // confirmation without a connection
    replaces: 'You are marked as parked at {zone}. Parking here replaces that.', // hint while parked in another zone
  }, // end of parking
  typical: { // 2.1: typical occupancy
    title: 'Typical occupancy', // heading
    now: 'Usually at {hour} on {day}s:', // e.g. "Usually at 08:00 on Mondays:"
    basedOn: '{n} reports in the last {weeks} weeks', // how much data
    noData: 'Not enough past reports for this hour yet.', // too little data
    day: 'Day', // label of the weekday select
    today: '{day} (today)', // marks today in the select
    intro: 'Based on reports from the last {weeks} weeks. Hours with fewer than {min} reports are left out.', // explanation
    hour: 'Hour', // table column
    usual: 'Usually', // table column
    reports: 'Reports', // table column
    empty: 'Not enough data for this day yet.', // no hour has enough data
    caption: 'Typical occupancy on {day}', // table caption
  }, // end of typical
  schedule: { // 2.1: ramp schedule (public)
    title: 'Planned ramp closures', // heading
    closedNow: 'Closed by schedule until {time}.', // shown while a closure applies
    none: 'No planned closures.', // empty list
    entry: '{day}, {start}–{end}', // e.g. "Sunday, 14:00–18:00"
  }, // end of schedule
  alerts: { // 2.1: announcements banner
    region: 'Announcements', // name of the banner region
    dismiss: 'Hide this announcement', // close button
    now: 'Now', // active now
    upcoming: 'Upcoming', // starts later
    period: '{start} – {end}', // time range
    zone: 'Zone: {zone}', // linked zone
  }, // end of alerts
  leaving: { // "leaving now"
    title: 'Spots being freed now', // heading of the list
    notice: 'Someone is leaving {zone} - {time}', // one notice
    distance: '{m} m away', // distance of a notice
    none: 'No one is leaving a spot right now.', // empty list
    button: "I'm leaving now", // button
    sent: 'Others will see for 5 minutes that a spot is being freed.', // text of the dialog after leaving
    badge: '{n} leaving', // count in the panel
  }, // end of leaving
  panel: { // zone details panel
    close: 'Close details', // close button
    status: 'Current status', // label
    price: 'Price', // label
    timeLimit: 'Time limit', // label
    payment: 'Payment', // label
    reports: 'Active reports', // label
    lastUpdated: 'Last updated', // label
    accessible: 'Has accessible spots', // tag text
    accessibleSpots: 'Accessible spots', // 2.1: label of the spot count
    notEntered: 'Not entered yet', // 2.1: when the count is unknown
    ramp: 'This parking has a ramp. When the ramp is down, nobody can park here - report it as "Closed".', // ramp explanation
    reportStatus: 'How is parking here right now?', // legend of the report buttons
    loginToReport: 'Log in to report the parking situation.', // for guests
    reportSent: 'Thank you! Your report is active for 30 minutes.', // confirmation
    details: 'Zone details', // link to the zone page
    reportProblem: 'Report a problem here', // link to the problem form
    openProblems: 'Open problems', // label
  }, // end of panel
  zone: { // zone page
    title: 'Zone details', // heading when the name is unknown
    notFound: 'This zone does not exist.', // 404 text
    backToMap: 'Back to the map', // link
    activeReports: 'Active reports (last 30 minutes)', // heading
    noReports: 'No active reports. The status is unknown.', // empty list
    reportedBy: 'Reporter trust level: {level}', // per report
    expiresIn: 'expires in {n} min', // per report
    howStatus: 'The status is calculated from active reports. Reports from users with higher trust count more, and newer reports count more than older ones; if there is a tie, the newest report wins. A planned ramp closure always shows as "Closed".', // explanation
  }, // end of zone
  report: { // problem report form
    title: 'Report a problem', // heading
    intro: 'Report a problem with the place itself, such as a blocked accessible spot, a broken ticket machine or a missing sign. Reports go to the municipality.', // text under the heading (2.3: places, not people)
    zone: 'Zone', // label
    chooseZone: 'Choose a zone', // empty option
    category: 'What is the problem?', // label
    accessibleGroup: 'Accessible parking', // option group
    priceGroup: 'Prices and signs', // option group
    otherGroup: 'Other', // option group
    description: 'Description', // label
    descriptionHint: 'What happened, and when? 5 to 1000 characters. Please do not include personal data.', // hint
    submit: 'Send report', // button
    success: 'Thank you! Your report was sent to the municipality.', // confirmation
    another: 'Send another report', // button after success
  }, // end of report
  category: { // problem categories
    accessible_blocked: 'Accessible spot blocked', // category
    broken_meter: 'Broken ticket machine / meter', // category
    missing_sign: 'Missing or unclear sign', // category
    unclear_pricing: 'Unclear pricing', // category
    other: 'Other problem', // category
  }, // end of category
  problemStatus: { // problem handling statuses
    open: 'Open', // not handled yet
    in_progress: 'In progress', // being handled
    resolved: 'Resolved', // done
  }, // end of problemStatus
  profile: { // profile page
    title: 'My profile', // heading
    memberSince: 'Member since {date}', // registration date
    trust: 'Trust', // heading
    trustPoints: '{n} trust points', // points
    trustNext: '{n} more points to reach "{level}"', // progress
    trustMax: 'You have reached the highest trust level.', // at the top
    trustExplain: 'You get +1 point when a later report from another driver agrees with yours, and −1 when it says the opposite (free vs full). Trusted reports count more on the map.', // explanation
    role: 'Role', // label
    roleDriver: 'Driver', // role name
    roleAdmin: 'Municipality / admin', // role name
    myStatusReports: 'My recent status reports', // heading
    myProblemReports: 'My problem reports', // heading
    noStatusReports: 'You have not reported any parking status yet.', // empty list
    noProblemReports: 'You have not reported any problems yet.', // empty list
    active: 'active', // report still counts
    expired: 'expired', // report no longer counts
  }, // end of profile
  stats: { // statistics page
    title: 'Statistics', // heading
    intro: 'Based on reports from the last 30 days. Open data for the municipality and everyone.', // text
    busiestHours: 'Busiest hours', // chart title
    busiestHoursDesc: 'Number of reports per hour of the day, by status.', // chart description
    avgPrice: 'Average price by zone type', // chart title
    avgPriceDesc: 'Average price per hour in KM. Free zones are always 0. Zones whose price is not known are left out.', // chart description (2.4: unknown prices)
    hotspots: 'Most reported problem locations', // chart title
    hotspotsDesc: 'Zones with the most problem reports (all time). The chart shows the first 10, the table shows all.', // chart description (2.4: top 10 + full table)
    impact: 'Estimated impact', // heading
    impactDesc: 'How much circling, fuel and CO₂ the community saved by sharing free spots.', // description
    freeReports: '"Free" reports', // tile label
    minutesSaved: 'Minutes of circling saved', // tile label
    fuelSaved: 'Litres of fuel saved', // tile label
    co2Saved: 'kg of CO₂ avoided', // tile label
    assumptions: 'Assumptions: each "free" report saves about {min} minutes of searching; a car burns about {fuel} L of fuel per minute while circling; 1 L of fuel produces about {co2} kg CO₂. These are estimates, not measurements.', // explanation
    hour: 'Hour', // table column
    reports: 'Reports', // axis title
    priceKm: 'KM / hour', // axis title
    problems: 'Problem reports', // label
    noData: 'Not enough data yet.', // empty chart
    tableView: 'Show data as a table', // expandable table
    zone: 'Zone', // table column
    type: 'Type', // table column
    zones: 'Zones', // 2.4: table column
    pricedZones: 'With a known price', // 2.4: table column
  }, // end of stats
  admin: { // admin panel
    title: 'Admin panel', // heading
    forbidden: 'This page is only for the municipality / admin.', // for non-admins
    zones: 'Zones', // section heading
    addZone: 'Add zone', // form heading
    editZone: 'Edit zone', // form heading
    name: 'Name', // label
    lat: 'Latitude', // label
    lng: 'Longitude', // label
    type: 'Type', // label
    pricePerHour: 'Price per hour (KM)', // label
    priceHint: 'Leave it empty if you do not know the price. Never guess.', // 2.4: hint
    timeLimit: 'Time limit (minutes, empty = not entered)', // label (2.4: we may not know it)
    paymentMethods: 'Payment methods', // label
    isAccessible: 'Has accessible spots', // checkbox
    accessibleSpots: 'Number of accessible spots (empty = not known)', // 2.1: label
    accessibleSpotsHint: 'Only used when "Has accessible spots" is ticked.', // 2.1: hint
    hasRamp: 'Has a ramp (can be closed)', // checkbox
    save: 'Save zone', // button
    cancel: 'Cancel', // button
    edit: 'Edit', // button
    delete: 'Delete', // button
    confirmDelete: 'Delete zone "{name}"? All its reports will be deleted too.', // confirmation dialog
    saved: 'Zone saved.', // confirmation
    deleted: 'Zone deleted.', // confirmation
    pickOnMap: 'Tip: click on the map to fill in the coordinates.', // hint
    problems: 'Problem reports', // section heading
    filterStatus: 'Show', // label of the filter
    all: 'All', // filter option
    date: 'Date', // column
    zone: 'Zone', // column
    category: 'Category', // column
    description: 'Description', // column
    reporter: 'Reporter', // column
    status: 'Status', // column
    statusUpdated: 'Status updated.', // confirmation
    noProblems: 'No problem reports.', // empty table
    export: 'Monthly municipality report', // section heading
    exportDesc: 'Download a CSV file (opens in Excel / LibreOffice).', // description
    month: 'Month', // label
    exportProblems: 'Download problem reports (CSV)', // button
    exportZones: 'Download zone statistics (CSV)', // button
    actions: 'Actions', // column
    rampSchedule: 'Ramp schedule', // 2.1: section heading
    scheduleHint: 'Weekly times when a ramp is down (Sarajevo time). While a closure applies, the zone is shown as "Closed" automatically.', // 2.1: explanation
    overnightHint: 'A closure over midnight needs two entries, e.g. 22:00–24:00 and 00:00–06:00.', // 2.1: hint
    rampZone: 'Zone with a ramp', // 2.1: label
    noRampZones: 'No zone has a ramp yet. Tick "Has a ramp" on a zone first.', // 2.1: empty state
    weekday: 'Day', // 2.1: label
    startsAt: 'From', // 2.1: label
    endsAt: 'Until (24:00 = midnight)', // 2.1: label
    note: 'Note (optional)', // 2.1: label
    addEntry: 'Add closure', // 2.1: button
    entryAdded: 'Closure added.', // 2.1: confirmation
    entryDeleted: 'Closure deleted.', // 2.1: confirmation
    noEntries: 'No planned closures for this zone.', // 2.1: empty list
    deleteEntry: 'Delete closure {entry}', // 2.1: accessible button name
    confirmDeleteEntry: 'Delete the closure {entry}?', // 2.1: confirmation dialog
    alerts: 'Announcements', // 2.1: section heading
    alertHint: 'Shown on every page from 7 days before the start until the end. Write it in the language(s) you want people to read.', // 2.1: explanation
    alertMessage: 'Message', // 2.1: label
    alertZone: 'Zone (optional)', // 2.1: label
    noZone: 'No specific zone', // 2.1: option
    alertStart: 'Starts', // 2.1: label
    alertEnd: 'Ends', // 2.1: label
    addAlert: 'Publish announcement', // 2.1: button
    alertAdded: 'Announcement published.', // 2.1: confirmation
    alertDeleted: 'Announcement deleted.', // 2.1: confirmation
    noAlerts: 'No announcements.', // 2.1: empty table
    alertPeriod: 'Period', // 2.1: column
    alertState: 'State', // 2.1: column
    stateActive: 'Active now', // 2.1: state
    stateUpcoming: 'Upcoming', // 2.1: state
    stateEnded: 'Ended', // 2.1: state
    deleteAlert: 'Delete announcement: {message}', // 2.1: accessible button name
    confirmDeleteAlert: 'Delete this announcement?', // 2.1: confirmation dialog
  }, // end of admin
  auth: { // login / register
    loginTitle: 'Log in', // heading
    registerTitle: 'Create an account', // heading
    name: 'Name', // label
    email: 'E-mail', // label
    password: 'Password', // label
    passwordHint: 'At least 8 characters.', // hint
    loginButton: 'Log in', // button
    registerButton: 'Create account', // button
    noAccount: 'No account yet?', // text before the register link
    haveAccount: 'Already have an account?', // text before the login link
    demoHint: 'Demo: amra@example.com / Demo1234!', // demo credentials
  }, // end of auth
  about: { // about page
    title: 'About ImalMjesta', // heading
    lead: 'ImalMjesta ("Is there a spot?") helps drivers find parking in Ilidža, using information shared by other drivers.', // intro
    whyTitle: 'Why it matters', // heading
    why1: 'Less circling: when you know where there is a free spot, you drive straight there.', // reason
    why2: 'Less fuel and CO₂: every minute of searching burns fuel and pollutes the air in the neighbourhood.', // reason
    why3: 'Fairer prices: prices, time limits and payment methods are visible before you park, and anyone can report unclear prices or missing signs.', // reason
    why4: 'Better accessibility: spots for people with disabilities are shown separately, and a blocked accessible spot can be reported to the municipality.', // reason
    howTitle: 'How it works', // heading
    how1: 'Drivers report if a zone is free, crowded or full. Each report counts for 30 minutes, then it expires.', // step
    how2: 'If several people report, the app combines their reports. Reports from drivers who are often right count more, and fresh reports count more than older ones.', // step
    how3: 'When you park, press "I parked here" and say how full it is. When you go, press "I\'m leaving now", so others know that a spot is about to be free.', // 2.7: step
    how4: 'The municipality sees statistics and problem reports, plans ramp closures, publishes announcements and can download a monthly report.', // step
    noAccountTitle: 'Useful without an account', // 2.1: heading
    noAccount1: 'Live map with instant updates, directions, "Best spot now" and the typical occupancy for every hour.', // 2.1: list item
    noAccount2: 'Favourites, where you parked, and a parking timer with a reminder - saved only in your browser.', // 2.1: list item
    noAccount3: 'Dark mode and larger text in the "Display" menu.', // 2.1: list item
    newTitle: 'New in version 2.7', // 2.7: heading
    new1: '"I parked here": one button saves where you parked and asks how full it is. One tap is enough.', // 2.7: list item
    new2: '"I\'m leaving now": tells others that a spot is being freed, and ends your parking and the timer.', // 2.7: list item
    new3: 'The more drivers use the two buttons, the fewer places show "Unknown".', // 2.7: list item
    sourceTitle: 'Where the zones come from', // 2.4: heading
    sourceText: 'The zones around IUS come from the project team. The others come from OpenStreetMap (© OpenStreetMap contributors) and were read on 21 December 2026. The project team knows the places in Pejton, Lužani, around the terminal and in Sokolović-kolonija, but has not checked prices and rules everywhere. What we do not know is shown as "not known" or "not entered".', // 2.4: text
    moreTitle: 'What else it can do', // 2.4: heading for the 2.2 features
    more1: '"Notify me when free": a message as soon as a watched zone is reported free (while ImalMjesta is open in a tab).', // 2.2: list item
    more2: 'Arrival forecast: what a zone will probably be like in 10 to 60 minutes, and why.', // 2.2: list item
    more3: 'Walking time to IUS, how and where to pay, and ticket machines on the map.', // 2.2: list item
    more4: 'Report from the map in one tap, and confirm "Still free?" with one more.', // 2.2: list item
    more5: 'Search zones by name or area and keyboard shortcuts on the map (they can be turned off in "Display").', // 2.2: list item
    more6: 'For the municipality: a dashboard for today and a problem map.', // 2.2: list item (2.3: no photos)
    trustTitle: 'Trust points', // heading
    trustText: 'You get a point when another driver later confirms your report, and lose one when they report the opposite. This keeps information honest without anyone checking manually.', // text
    privacyTitle: 'Your data', // heading
    privacyText: 'Other users never see your name next to your reports - only your trust level. Favourites, the timer and display settings never leave your browser.', // text
    limitsTitle: 'Limits', // heading
    limitsText: 'The information comes from people, so it can be wrong or out of date. Always follow the signs on the street.', // text
  }, // end of about
  search: { // 2.2: search zones by name
    label: 'Search zones by name or area', // label of the search field (2.4: + area)
    placeholder: 'e.g. IUS or Pejton', // example inside the empty field
    hint: 'Accents are optional: "cengic" finds "Čengić".', // how the search works
  }, // end of search
  area: { // 2.4: parts of Ilidža
    label: 'Area', // label of the filter, the details and the table column
    all: 'All of Ilidža', // no area filter
    formLabel: 'Area of Ilidža (empty = not entered)', // label in the zone form
    formHint: 'Drivers can filter by it. Use the same name for zones in the same area.', // hint in the zone form
  }, // end of area
  cluster: { // 2.4: numbered circle on the map
    label: '{n} zones here ({list}). Zoom in', // accessible name, e.g. "3 zones here (Free: 1, Unknown: 2). Zoom in"
  }, // end of cluster
  offline: { // 2.4: no connection
    banner: 'You are offline. The statuses may be out of date.', // message under the header
    old: '(may be old)', // after a status
    reporting: 'Reporting needs an internet connection.', // next to the report buttons
    noData: 'The zones could not be loaded. They will appear when the connection is back.', // the app was opened offline
  }, // end of offline
  walk: { // 2.2: walking time to the university
    label: 'Walk to IUS', // label in the zone details
    minutes: 'about {n} min', // e.g. "about 4 min"
    short: '{n} min to IUS', // in the zone list
    estimate: '(estimate)', // for screen readers
    hint: 'Walking time to the IUS main entrance is an estimate: the straight-line distance plus 30 %, at 5 km/h.', // how it is estimated
  }, // end of walk
  pay: { // 2.2: payment information and places to pay
    howTitle: 'How to pay', // label of the payment note
    whereTitle: 'Where to pay', // heading of the list of places
    pointDefault: 'Ticket machine {n}', // a place without a note
    fromZone: '{distance} from the zone', // distance of a place
    walkThere: 'Walking directions', // link to Google Maps
    mapLabel: 'Place to pay ({zone})', // tooltip on the map
    legend: 'Place to pay (ticket machine)', // legend entry
    adminTitle: 'Places to pay', // admin section heading
    adminHint: 'Ticket machines, kiosks and other places where drivers can pay. Drivers see them on the map and in the zone details.', // admin explanation
    pickHint: 'Click the map to fill in the position. A place to pay must be within 2 km of its zone.', // admin hint
    note: 'Note (optional)', // label
    notePlaceholder: 'e.g. next to the main entrance', // example
    add: 'Add place to pay', // button
    added: 'Place to pay added.', // confirmation
    deleted: 'Place to pay deleted.', // confirmation
    delete: 'Delete place to pay: {name}', // accessible button name
    confirmDelete: 'Delete the place to pay "{name}"?', // confirmation dialog
    listTitle: 'Places to pay: {zone}', // heading of the admin list
    none: 'No places to pay entered yet.', // empty list
    mapRegion: 'Map for placing places to pay', // name of the admin map region
    noteLabel: 'How to pay (optional)', // label in the zone form
    noteHint: 'Shown to drivers, e.g. "1 KM per hour, cash or card at the machine by the entrance". Max 300 characters.', // hint in the zone form
  }, // end of pay
  forecast: { // 2.2: arrival forecast
    label: 'I will arrive in', // label of the select
    minutes: '{n} minutes', // an option
    result: 'In {n} minutes it will probably be:', // text before the badge
    unknown: 'We cannot say yet what it will be like in {n} minutes.', // no forecast
    basisSchedule: 'A planned ramp closure applies at that time (until {time}).', // why: schedule
    basisCurrent: 'Based on the current reports.', // why: current status
    basisTypical: 'Based on {n} past reports on {day} around {hour} (last {weeks} weeks).', // why: typical
    basisNone: 'Not enough reports for a forecast. Check again closer to your arrival.', // why: nothing
    failed: 'The forecast is not available right now.', // request failed
  }, // end of forecast
  watch: { // 2.2: notify me when free
    button: 'Notify me when free', // the toggle button
    hint: 'Works while ImalMjesta is open in a tab. No account needed.', // when it works
    activeHint: 'On: you will get a message here (and a system notification if you allowed it) as soon as this zone is reported free. It works while ImalMjesta is open in a tab.', // when on
    blocked: 'System notifications are blocked in this browser, so you will only see the message on the page.', // permission denied
    started: 'We will tell you when {name} is reported free.', // confirmation
    stopped: 'No more notification for {name}.', // switched off
    alreadyFree: '{name} is reported free right now.', // nothing to wait for
    limit: 'You can watch at most {n} zones at a time.', // limit reached
    nowFree: '{name} is now reported free.', // the notification text
  }, // end of watch
  confirm: { // 2.2: one-tap confirmation of the current status
    free: 'Still free? Confirm', // free zone
    crowded: 'Still crowded? Confirm', // crowded zone
    full: 'Still full? Confirm', // full zone
    closed: 'Still closed? Confirm', // closed zone
  }, // end of confirm
  quick: { // 2.2: quick-report popup on the map
    details: 'All details', // opens the side panel
  }, // end of quick
  shortcuts: { // 2.2: keyboard shortcuts on the map
    button: 'Keyboard shortcuts', // button that opens the list
    title: 'Keyboard shortcuts', // dialog heading
    intro: 'They work on the map page when you are not typing in a field. You can turn them off in the "Display" menu.', // when they work
    search: 'Search zones by name or area', // "/"
    best: 'Find the best spot now', // "b"
    favorites: 'Only my favourites on / off', // "f"
    nearMe: 'Notices near me on / off', // "n"
    refresh: 'Refresh now', // "r"
    help: 'Show this list', // "?"
    close: 'Close', // close button
  }, // end of shortcuts
  guide: { // 2.2: first-visit guide
    progress: 'Step {n} of {total}', // e.g. "Step 1 of 3"
    step1Title: 'Find a free spot', // screen 1 heading
    step1Text: 'The map shows how full each zone is, reported by drivers in the last 30 minutes. Select a marker to see the zone and, when logged in, report what you see with one tap.', // screen 1 text
    step2Title: 'Plan your arrival', // screen 2 heading
    step2Text: 'In the zone details you see how and where to pay, how long the walk to IUS takes (for zones near it), and what the zone will probably be like when you arrive. "Notify me when free" tells you when a full zone frees up.', // screen 2 text
    step3Title: 'Useful without an account', // screen 3 heading
    step3Text: 'Favourites, the parking timer, dark mode and larger text work without an account and stay in this browser. Create an account to report the situation and problems.', // screen 3 text
    skip: 'Skip', // close the guide
    back: 'Back', // previous screen
    next: 'Next', // next screen
    finish: 'Start using ImalMjesta', // last screen
    reopen: 'How ImalMjesta works (short guide)', // link in the footer and on the About page
  }, // end of guide
  dashboard: { // 2.2: admin dashboard
    title: 'Today at a glance', // heading
    intro: 'Since midnight (Sarajevo time). Updates by itself.', // explanation
    reportsToday: 'Status reports today', // tile
    reportersToday: 'Drivers who reported today', // tile
    activeReports: 'Active reports now', // tile
    openProblems: 'Open problems', // tile
    inProgress: 'Problems in progress', // tile
    problemsToday: 'Problems reported today', // tile
    leavingToday: '"Leaving now" notices today', // tile
    activeAlerts: 'Active and upcoming announcements', // tile
    busiest: 'Busiest zone today', // heading
    busiestCount: '({n} reports)', // number of reports
    noReportsToday: 'No reports yet today.', // nobody reported
    byStatus: 'Zones by status right now', // heading
    avoid: 'Full or closed right now', // heading
    noneAvoid: 'None at the moment.', // empty list
    toProblems: 'Go to the problem reports', // link
    showRest: 'Show {n} more', // 2.4: folded part of a long list
  }, // end of dashboard
  problemMap: { // 2.2: problem map (admin)
    title: 'Problem map', // heading
    intro: 'Where problems are reported. Use it to see where accessible spots are often blocked or where signs and ticket machines need attention.', // explanation
    group: 'Problems', // label
    group_accessible: 'Accessible spots', // option
    group_pricing: 'Prices, signs and ticket machines', // option
    group_all: 'All problems', // option
    period: 'Period', // label
    lastDays: 'Last {n} days', // option
    mapLabel: 'Map of problem reports', // name of the map region
    legend: 'Bigger circle = more reports. Red = some are not resolved yet; grey = all resolved.', // how to read it
    caption: '{group}, last {n} days', // table caption
    total: 'Reports', // column
    unresolved: 'Not resolved', // column
    summary: '{zone}: {total} reports, {open} not resolved', // tooltip
    none: 'No reports in this period.', // empty table
  }, // end of problemMap
  form: { // field error reasons (keys match the API's reasons)
    required: 'This field is required.', // empty required field
    too_short: 'This is too short.', // text too short
    too_long: 'This is too long.', // text too long
    invalid_email: 'Please enter a valid e-mail address.', // bad e-mail
    not_a_number: 'Please enter a number.', // not a number
    not_an_integer: 'Please enter a whole number.', // decimals not allowed
    too_small: 'This value is too small.', // below the minimum
    too_large: 'This value is too large.', // above the maximum
    invalid_choice: 'Please choose a valid option.', // not in the list
    invalid: 'This value is not valid.', // generic
    free_zone_has_price: 'A free zone cannot have a price.', // price on a free zone
    unknown_zone_has_price: 'If you know the price, choose "Paid parking" as the type.', // 2.5: price on a zone with an unknown type
    closed_not_allowed: 'Only parkings with a ramp can be reported as closed.', // closed without a ramp
    invalid_time: 'Please enter a time like 14:00.', // 2.1: bad time
    invalid_date: 'Please enter a valid date and time.', // 2.1: bad date
    end_before_start: 'The end must be after the start.', // 2.1: reversed period
    in_the_past: 'The end is already in the past.', // 2.1: period already over
    too_long_period: 'An announcement can last at most 90 days.', // 2.1: period too long
    too_far: 'This position is more than 2 km from the zone.', // 2.2: place to pay too far away
    errorSummary: 'Please correct the highlighted fields.', // summary at the top of a form
  }, // end of form
  errors: { // error codes from the API
    UNAUTHORIZED: 'Please log in first.', // 401
    FORBIDDEN: 'You are not allowed to do this.', // 403
    NOT_FOUND: 'Not found.', // 404
    VALIDATION_ERROR: 'Some fields are invalid.', // 400
    BAD_REQUEST: 'The request was not valid.', // 400 from Express
    INVALID_JSON: 'The request was not valid.', // 400 bad JSON
    INVALID_REFERENCE: 'A referenced record does not exist.', // 400 foreign key
    ALREADY_EXISTS: 'This record already exists.', // 409
    PAYLOAD_TOO_LARGE: 'The request is too large.', // 413
    EMAIL_TAKEN: 'This e-mail is already registered.', // 409
    WRONG_CREDENTIALS: 'Wrong e-mail or password.', // 401
    REPORT_COOLDOWN: 'You already reported this zone. You can report it again in 5 minutes.', // 429
    TOO_MANY_REQUESTS: 'Too many requests. Please wait a moment.', // 429
    TOO_MANY_LOGIN_ATTEMPTS: 'Too many wrong attempts for this account. Try again in 15 minutes.', // 2.6: 429 on the login page
    TOO_MANY_LISTENERS: 'Live updates are busy right now. The map still refreshes every 30 seconds.', // 2.1: 503
    NO_RAMP: 'This zone has no ramp.', // 2.1: 400
    TOO_MANY_ENTRIES: 'This zone already has the maximum number of entries.', // 2.1: 400 (2.2: also places to pay)
    NETWORK: 'Cannot reach the server. Check your connection.', // no connection
    SERVER_ERROR: 'Something went wrong. Please try again.', // 500
    generic: 'Something went wrong.', // anything else
  }, // end of errors
  notFound: { // 404 page
    title: 'Page not found', // heading
    text: 'The page you are looking for does not exist or has been moved.', // text
  }, // end of notFound
}; // end of en

export default en; // used by I18nContext.jsx
