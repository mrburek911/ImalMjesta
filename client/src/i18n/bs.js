/**
 * bs.js - all Bosnian text of the app (the default language).
 *
 * In 2.0 this was bs.json. JSON cannot contain comments, so 2.1 uses a
 * JavaScript file instead. It has exactly the same keys as en.js.
 * {name} parts are filled in by t(key, { name }).
 *
 * Uses: no other file of the project
 * Used by: client/src/i18n/I18nContext.jsx
 */
const bs = { // the Bosnian dictionary
  app: { // general texts
    name: 'ImalMjesta', // the app's name. Used in Layout.jsx, WatchContext.jsx, usePageTitle.js
    skipToContent: 'Preskoči na glavni sadržaj', // link for keyboard users that jumps over the menu. Used in Layout.jsx
    loading: 'Učitavanje…', // shown while data loads. Used in AdminDashboard.jsx, ArrivalForecast.jsx, Loading.jsx and 3 more
    footer: 'ImalMjesta Final · studentski projekat · podaci karte © OpenStreetMap saradnici', // footer line. Used in Layout.jsx
  }, // } closes the group "app"; the comma separates the groups
  nav: { // navigation menu
    label: 'Glavna navigacija', // name of the menu for screen readers. Used in Layout.jsx
    menu: 'Meni', // mobile menu button. Used in BottomNav.jsx
    quick: 'Brza navigacija', // 2.4: name of the bottom bar on phones. Used in BottomNav.jsx
    reportShort: 'Problem', // 2.4: short text in the bottom bar. Used in BottomNav.jsx
    map: 'Karta', // link to the map. Used in BottomNav.jsx, Layout.jsx
    report: 'Prijavi problem', // link to the problem form. Used in BottomNav.jsx, Layout.jsx
    stats: 'Statistika', // link to statistics. Used in BottomNav.jsx, Layout.jsx
    about: 'O aplikaciji', // link to the about page. Used in Layout.jsx
    admin: 'Administracija', // link to the admin panel. Used in Layout.jsx
    profile: 'Profil', // link to the profile. Used in BottomNav.jsx, Layout.jsx
    login: 'Prijava', // link to log in. Used in BottomNav.jsx, Layout.jsx, ParkingDialog.jsx and 3 more
    register: 'Registracija', // link to register. Used in Layout.jsx, LoginPage.jsx
    logout: 'Odjava', // log out button. Used in Layout.jsx
    language: 'Jezik', // label of the language switch. Used in Layout.jsx
    display: 'Prikaz', // 2.1: button that opens the display settings. Used in DisplaySettings.jsx
  }, // } closes the group "nav"; the comma separates the groups
  settings: { // 2.1: display settings (theme and text size)
    title: 'Postavke prikaza', // heading of the settings box. Used in DisplaySettings.jsx
    theme: 'Tema', // label of the theme select. Used in DisplaySettings.jsx
    themeSystem: 'Kao na mom uređaju', // follow the operating system's light/dark mode. Used in DisplaySettings.jsx
    themeLight: 'Svijetla', // always light. Used in DisplaySettings.jsx
    themeDark: 'Tamna', // always dark. Used in DisplaySettings.jsx
    textSize: 'Veličina teksta', // label of the text size select. Used in DisplaySettings.jsx
    textNormal: 'Normalna', // normal text. Used in DisplaySettings.jsx
    textLarge: 'Velika', // bigger text. Used in DisplaySettings.jsx
    savedHint: 'Sačuvano samo u ovom pregledniku.', // explains where the choice is kept. Used in DisplaySettings.jsx
    shortcuts: 'Prečice na tastaturi na karti', // 2.2: checkbox (single-key shortcuts can be turned off). Used in DisplaySettings.jsx
  }, // } closes the group "settings"; the comma separates the groups
  status: { // zone statuses
    free: 'Slobodno', // spots available. Used in MapPage.jsx, ParkingDialog.jsx, QuickReport.jsx and 4 more
    crowded: 'Gužva', // few spots left. Used in MapPage.jsx, ParkingDialog.jsx, QuickReport.jsx and 4 more
    full: 'Puno', // no spots. Used in MapPage.jsx, ParkingDialog.jsx, QuickReport.jsx and 4 more
    closed: 'Zatvoreno (rampa spuštena)', // the ramp blocks the lot. Used in MapPage.jsx, ParkingDialog.jsx, QuickReport.jsx and 4 more
    unknown: 'Nepoznato', // no recent reports. Used in MapPage.jsx, ParkingDialog.jsx, QuickReport.jsx and 4 more
  }, // } closes the group "status"; the comma separates the groups
  zoneType: { // kinds of parking
    free: 'Besplatan parking', // no fee. Used in AdminPage.jsx, MapPage.jsx, StatsPage.jsx and 1 more
    paid: 'Naplatni parking', // fee per hour. Used in AdminPage.jsx, MapPage.jsx, StatsPage.jsx and 1 more
    private: 'Privatni parking', // privately run. Used in AdminPage.jsx, MapPage.jsx, StatsPage.jsx and 1 more
    unknown: 'Nije poznato da li se plaća', // 2.5: nobody told us yet. Used in AdminPage.jsx, MapPage.jsx, StatsPage.jsx and 1 more
  }, // } closes the group "zoneType"; the comma separates the groups
  access: { // 2.5: who may park there
    label: 'Ko smije parkirati', // label in the zone form. Used in AdminPage.jsx, StatusBadge.jsx, ZoneLayer.jsx
    public: 'Svi', // no limits. Used in AdminPage.jsx, StatusBadge.jsx, ZoneLayer.jsx
    customers: 'Samo za goste i kupce', // e.g. guests of a hotel or a shop. Used in AdminPage.jsx, StatusBadge.jsx, ZoneLayer.jsx
    residents: 'Samo za stanare', // people who live there. Used in AdminPage.jsx, StatusBadge.jsx, ZoneLayer.jsx
  }, // } closes the group "access"; the comma separates the groups
  payment: { // payment methods
    cash: 'Gotovina', // coins and notes. Used in AdminPage.jsx, format.js
    card: 'Kartica', // bank card. Used in AdminPage.jsx, format.js
    sms: 'SMS', // pay by text message. Used in AdminPage.jsx, format.js
    ticket_machine: 'Automat za karte', // machine on site. Used in AdminPage.jsx, format.js
    mobile_app: 'Mobilna aplikacija', // pay in an app. Used in AdminPage.jsx, format.js
    none: 'Plaćanje nije potrebno', // free zones. Used in AdminPage.jsx, format.js
  }, // } closes the group "payment"; the comma separates the groups
  time: { // time texts
    justNow: 'upravo sada', // less than a minute ago. Used in format.js
    minutesAgo: 'prije {n} min', // e.g. "prije 5 min". Used in format.js. {n} = filled in by the code
    hoursAgo: 'prije {n} h', // e.g. "prije 2 h". Used in format.js. {n} = filled in by the code
    dayAgo: 'prije 1 dan', // exactly one day. Used in format.js
    daysAgo: 'prije {n} dana', // several days. Used in format.js. {n} = filled in by the code
    noLimit: 'Ograničenje nije uneseno', // zone without a limit (2.4: we do not know whether there is one). Used in format.js
    limitMinutes: '{n} min', // e.g. "45 min". Used in format.js. {n} = filled in by the code
    limitHours: '{n} h', // e.g. "2 h". Used in format.js. {n} = filled in by the code
    never: 'još nema prijava', // no report at all. Used in format.js
  }, // } closes the group "time"; the comma separates the groups
  price: { // prices
    perHour: '{price} KM / sat', // e.g. "1,00 KM / sat". Used in format.js. {price} = filled in by the code
    free: 'Besplatno', // no fee. Used in format.js
    unknown: 'Cijena nije poznata', // 2.4: a paid zone whose price nobody has entered. Used in format.js
  }, // } closes the group "price"; the comma separates the groups
  distance: { // 2.1: distances
    meters: '{n} m', // e.g. "350 m". Used in format.js. {n} = filled in by the code
    km: '{n} km', // e.g. "1,2 km". Used in format.js. {n} = filled in by the code
  }, // } closes the group "distance"; the comma separates the groups
  trust: { // trust level names
    new: 'Novi', // 0-9 points. Used in ProfilePage.jsx, ZonePage.jsx
    reliable: 'Pouzdan', // 10-29 points. Used in ProfilePage.jsx, ZonePage.jsx
    trusted: 'Provjeren', // 30+ points. Used in ProfilePage.jsx, ZonePage.jsx
  }, // } closes the group "trust"; the comma separates the groups
  map: { // map page
    title: 'Karta parkinga', // page heading. Used in MapPage.jsx
    intro: 'Trenutno stanje parkinga na Ilidži. Prijave vozača ističu nakon 30 minuta.', // text under the heading. Used in MapPage.jsx
    mapLabel: 'Karta parking zona', // name of the map region for screen readers. Used in AdminPage.jsx, MapPage.jsx
    filters: 'Filteri', // hidden heading of the filter box. Used in MapPage.jsx
    filterType: 'Vrsta zone', // label of the type checkboxes. Used in MapPage.jsx
    filterAccessible: 'Samo mjesta za osobe s invaliditetom', // accessible filter. Used in MapPage.jsx
    filterFavorites: 'Samo moji favoriti', // 2.1: favourites filter. Used in MapPage.jsx
    filterMaxPrice: 'Najviša cijena po satu', // price filter. Used in MapPage.jsx
    anyPrice: 'Bilo koja cijena', // no price limit. Used in MapPage.jsx
    priceUnknownHidden: 'Zone čija cijena nije poznata su sakrivene.', // 2.4: hint while a maximum price is chosen. Used in MapPage.jsx
    resetFilters: 'Poništi', // reset button. Used in MapPage.jsx
    legend: 'Legenda', // legend title. Used in MapPage.jsx
    zoneList: 'Sve zone', // heading of the zone list. Used in MapPage.jsx
    zoneListHint: 'Odaberite zonu da vidite detalje. Vaši favoriti (★) su prvi na listi.', // hint under the heading. Used in MapPage.jsx
    accessibleList: 'Parking mjesta za osobe s invaliditetom', // heading of the accessible list. Used in MapPage.jsx
    accessibleHint: 'Zone za koje znamo da imaju mjesta rezervisana za osobe s invaliditetom. I druge zone ih možda imaju, ali još nisu unesena.', // hint (2.4: we do not know it for every zone). Used in MapPage.jsx
    noZones: 'Nijedna zona ne odgovara filterima.', // empty list. Used in MapPage.jsx, PayPointsAdmin.jsx
    noAccessible: 'Nijedna pristupačna zona ne odgovara filterima.', // empty accessible list. Used in MapPage.jsx
    results: 'Prikazano zona: {n}', // number of zones shown. Used in MapPage.jsx. {n} = filled in by the code
    lastRefresh: 'Ažurirano {time}', // time of the last update. Used in AdminDashboard.jsx, MapPage.jsx. {time} = filled in by the code
    refresh: 'Osvježi sada', // manual refresh button. Used in MapPage.jsx
    nearMe: 'Prikaži obavijesti blizu mene', // "near me" button. Used in MapPage.jsx
    nearMeOn: 'Prikazane obavijesti u krugu od 1 km', // confirmation. Used in MapPage.jsx
    nearMeOff: 'Prikaži sve obavijesti', // button when "near me" is on. Used in MapPage.jsx
    locationDenied: 'Vaša lokacija nije dostupna. Prikazane su sve obavijesti.', // location error. Used in MapPage.jsx
    youAreHere: 'Vi ste ovdje', // tooltip of the user's position. Used in MapPage.jsx
  }, // } closes the group "map"; the comma separates the groups
  live: { // 2.1: live update indicator
    on: 'Ažuriranja uživo uključena', // connected to the live stream. Used in MapPage.jsx
    off: 'Osvježava se svakih 30 sekundi', // not connected: normal refresh. Used in MapPage.jsx
    offline: 'Nema veze', // 2.4: the server cannot be reached. Used in MapPage.jsx
  }, // } closes the group "live"; the comma separates the groups
  bestSpot: { // 2.1: "best spot now"
    title: 'Najbolje mjesto sada', // heading of the box. Used in MapPage.jsx
    button: 'Pronađi najbolje mjesto sada', // the button. Used in MapPage.jsx
    searching: 'Tražim vašu lokaciju…', // while waiting for the location. Used in MapPage.jsx
    result: 'Najbolje mjesto: {zone} - {status}, {distance} od vas.', // result with the user's location. Used in MapPage.jsx. {zone}, {status}, {distance} = filled in by the code
    resultFromIus: 'Najbolje mjesto: {zone} - {status}, {distance} od univerziteta (vaša lokacija nije dostupna).', // result without location. Used in MapPage.jsx. {zone}, {status}, {distance} = filled in by the code
    none: 'Nijedna zona na karti trenutno nije prijavljena kao slobodna ili s gužvom. Pokušajte uskoro ponovo ili pogledajte zone označene kao "Nepoznato".', // nothing found. Used in MapPage.jsx
    rule: 'Prvo slobodne zone, zatim zone s gužvom; među njima pobjeđuje najbliža. Mjesta samo za goste, kupce ili stanare se ne predlažu. Vaša lokacija ostaje u vašem pregledniku.', // how it decides. Used in MapPage.jsx
  }, // } closes the group "bestSpot"; the comma separates the groups
  favorites: { // 2.1: favourite zones
    add: 'Dodaj {name} u favorite', // star button (not a favourite yet). Used in FavoriteButton.jsx. {name} = filled in by the code
    remove: 'Ukloni {name} iz favorita', // star button (already a favourite). Used in FavoriteButton.jsx. {name} = filled in by the code
    added: '{name} je dodan u favorite.', // confirmation. Used in FavoriteButton.jsx. {name} = filled in by the code
    removed: '{name} je uklonjen iz favorita.', // confirmation. Used in FavoriteButton.jsx. {name} = filled in by the code
    none: 'Nema favorita koji odgovaraju. Koristite dugme ☆ pored zone da je dodate.', // empty list with the filter on. Used in MapPage.jsx
    hint: 'Favoriti se čuvaju samo u ovom pregledniku.', // where they are kept. Used in MapPage.jsx
    legend: 'Favorit', // 2.1: legend entry for the star on markers. Used in MapPage.jsx
  }, // } closes the group "favorites"; the comma separates the groups
  navigate: { // 2.1: directions
    title: 'Upute za vožnju', // label of the links. Used in NavigateLinks.jsx
    google: 'Google Maps', // link text. Used in NavigateLinks.jsx
    apple: 'Apple Maps', // link text. Used in NavigateLinks.jsx
    newTab: '(otvara se u novoj kartici)', // hidden hint for screen readers. Used in NavigateLinks.jsx, PayPointList.jsx
  }, // } closes the group "navigate"; the comma separates the groups
  timer: { // 2.1: parking timer
    title: 'Parking tajmer', // heading. Used in TimerControls.jsx
    duration: 'Koliko dugo ćete parkirati?', // label of the duration select. Used in TimerControls.jsx
    start: 'Pokreni tajmer', // start button. Used in TimerControls.jsx
    stop: 'Zaustavi tajmer', // stop button. Used in TimerControls.jsx
    running: 'Parkirani ste: {zone}', // banner text. Used in ParkingBanner.jsx, ParkingDialog.jsx. {zone} = filled in by the code
    left: 'Preostalo {time}', // countdown, e.g. "Preostalo 42:10". Used in ParkingBanner.jsx, TimerControls.jsx. {time} = filled in by the code
    ended: 'Vrijeme je isteklo: {zone}!', // when the time has run out. Used in ParkingBanner.jsx, ParkingContext.jsx, TimerControls.jsx. {zone} = filled in by the code
    warning: 'Još samo {n} minuta: {zone}.', // reminder before the end. Used in ParkingContext.jsx. {n}, {zone} = filled in by the code
    started: 'Tajmer je pokrenut. Podsjetnik stiže 10 minuta prije isteka.', // confirmation. Used in ParkingContext.jsx
    stopped: 'Tajmer je zaustavljen.', // confirmation. Used in ParkingContext.jsx
    note: 'Radi dok je ova stranica otvorena u pregledniku. Čuva se samo u ovom pregledniku.', // limitation. Used in TimerControls.jsx
    showZone: 'Prikaži zonu', // link in the banner. Used in ParkingBanner.jsx
    notificationTitle: 'ImalMjesta parking tajmer', // title of the browser notification. Used in ParkingContext.jsx
  }, // } closes the group "timer"; the comma separates the groups
  parking: { // 2.7: "I parked here" / "I'm leaving now"
    region: 'Vaš parking', // name of the banner for screen readers. Used in ParkingBanner.jsx
    button: 'Parkiram ovdje', // main button of a zone. Used in ParkButton.jsx
    howFull: 'Koliko je puno?', // question after parking. Used in ParkingDialog.jsx
    howFullNow: 'Koliko je puno sada?', // question after leaving. Used in ParkingDialog.jsx
    saved: 'Vaše parking mjesto se čuva samo u ovom pregledniku.', // where the parking spot is stored. Used in ParkingDialog.jsx
    thanks: 'Hvala!', // heading after leaving. Used in ParkingDialog.jsx
    done: 'Gotovo', // closes the dialog after parking. Used in ParkingDialog.jsx
    skip: 'Preskoči', // closes the dialog without a report. Used in ParkingDialog.jsx
    ended: 'Parkiranje je završeno.', // guest: confirmation. Used in useZoneActions.js
    endedOffline: 'Parkiranje je završeno. Niste na mreži, pa drugi vozači nisu obaviješteni.', // confirmation without a connection. Used in useZoneActions.js
    replaces: 'Već ste označeni kao parkirani: {zone}. Novi parking to zamjenjuje.', // hint while parked in another zone. Used in ParkButton.jsx. {zone} = filled in by the code
  }, // } closes the group "parking"; the comma separates the groups
  typical: { // 2.1: typical occupancy
    title: 'Uobičajena zauzetost', // heading. Used in ZonePage.jsx
    now: 'Obično u {hour} ({day}):', // e.g. "Obično u 08:00 (ponedjeljak):". Used in TypicalNow.jsx. {hour}, {day} = filled in by the code
    basedOn: '{n} prijava u zadnjih {weeks} sedmica', // how much data. Used in TypicalNow.jsx. {n}, {weeks} = filled in by the code
    noData: 'Još nema dovoljno ranijih prijava za ovaj sat.', // too little data. Used in TypicalNow.jsx
    day: 'Dan', // label of the weekday select. Used in ZonePage.jsx
    today: '{day} (danas)', // marks today in the select. Used in ZonePage.jsx. {day} = filled in by the code
    intro: 'Na osnovu prijava iz zadnjih {weeks} sedmica. Sati s manje od {min} prijave nisu prikazani.', // explanation. Used in ZonePage.jsx. {weeks}, {min} = filled in by the code
    hour: 'Sat', // table column. Used in ZonePage.jsx
    usual: 'Obično', // table column. Used in ZonePage.jsx
    reports: 'Prijave', // table column. Used in ZonePage.jsx
    empty: 'Još nema dovoljno podataka za ovaj dan.', // no hour has enough data. Used in ZonePage.jsx
    caption: 'Uobičajena zauzetost ({day})', // table caption. Used in ZonePage.jsx. {day} = filled in by the code
  }, // } closes the group "typical"; the comma separates the groups
  schedule: { // 2.1: ramp schedule (public)
    title: 'Planirana zatvaranja rampe', // heading. Used in ZonePage.jsx
    closedNow: 'Zatvoreno po rasporedu do {time}.', // shown while a closure applies. Used in ZoneDetails.jsx. {time} = filled in by the code
    none: 'Nema planiranih zatvaranja.', // empty list. Used in ZonePage.jsx
    entry: '{day}, {start}–{end}', // e.g. "nedjelja, 14:00–18:00". Used in RampScheduleAdmin.jsx, ZonePage.jsx. {day}, {start}, {end} = filled in by the code
  }, // } closes the group "schedule"; the comma separates the groups
  alerts: { // 2.1: announcements banner
    region: 'Obavještenja', // name of the banner region. Used in AlertBanner.jsx
    dismiss: 'Sakrij ovo obavještenje', // close button. Used in AlertBanner.jsx
    now: 'Sada', // active now. Used in AlertBanner.jsx
    upcoming: 'Uskoro', // starts later. Used in AlertBanner.jsx
    period: '{start} – {end}', // time range. Used in AlertBanner.jsx, AlertsAdmin.jsx. {start}, {end} = filled in by the code
    zone: 'Zona: {zone}', // linked zone. Used in AlertBanner.jsx. {zone} = filled in by the code
  }, // } closes the group "alerts"; the comma separates the groups
  leaving: { // "leaving now"
    title: 'Mjesta koja se upravo oslobađaju', // heading of the list. Used in MapPage.jsx
    notice: 'Neko odlazi iz zone {zone} - {time}', // one notice. Used in MapPage.jsx. {zone}, {time} = filled in by the code
    distance: 'udaljeno {m} m', // distance of a notice. Used in MapPage.jsx. {m} = filled in by the code
    none: 'Trenutno niko ne oslobađa mjesto.', // empty list. Used in MapPage.jsx
    button: 'Upravo odlazim', // button. Used in ParkButton.jsx, ParkingBanner.jsx, ZoneDetails.jsx
    sent: 'Drugi će 5 minuta vidjeti da se mjesto oslobađa.', // text of the dialog after leaving. Used in ParkingDialog.jsx
    badge: '{n} odlazi', // count in the panel. Used in ZoneDetails.jsx. {n} = filled in by the code
  }, // } closes the group "leaving"; the comma separates the groups
  panel: { // zone details panel
    close: 'Zatvori detalje', // close button. Used in MapPage.jsx
    status: 'Trenutno stanje', // label. Used in AdminPage.jsx, ZoneDetails.jsx
    price: 'Cijena', // label. Used in AdminPage.jsx, ZoneDetails.jsx
    timeLimit: 'Vremensko ograničenje', // label. Used in ZoneDetails.jsx
    payment: 'Plaćanje', // label. Used in ZoneDetails.jsx
    reports: 'Aktivne prijave', // label. Used in ZoneDetails.jsx
    lastUpdated: 'Zadnje ažuriranje', // label. Used in ZoneDetails.jsx
    accessible: 'Ima mjesta za osobe s invaliditetom', // tag text. Used in MapPage.jsx, StatusBadge.jsx
    accessibleSpots: 'Mjesta za osobe s invaliditetom', // 2.1: label of the spot count. Used in ZoneDetails.jsx
    notEntered: 'Još nije uneseno', // 2.1: when the count is unknown. Used in AdminPage.jsx, ZoneDetails.jsx, format.js
    ramp: 'Ovaj parking ima rampu. Kada je rampa spuštena, niko ne može parkirati - prijavite to kao "Zatvoreno".', // ramp explanation. Used in ZoneDetails.jsx
    reportStatus: 'Kakvo je stanje parkinga ovdje sada?', // legend of the report buttons. Used in QuickReport.jsx, ZoneDetails.jsx
    loginToReport: 'Prijavite se da biste prijavili stanje parkinga.', // for guests. Used in ParkingDialog.jsx, QuickReport.jsx, ZoneDetails.jsx
    reportSent: 'Hvala! Vaša prijava je aktivna 30 minuta.', // confirmation. Used in ParkingDialog.jsx, useZoneActions.js
    details: 'Detalji zone', // link to the zone page. Used in ZoneDetails.jsx
    reportProblem: 'Prijavi problem ovdje', // link to the problem form. Used in ZoneDetails.jsx, ZonePage.jsx
    openProblems: 'Otvoreni problemi', // label. Used in ZoneDetails.jsx
  }, // } closes the group "panel"; the comma separates the groups
  zone: { // zone page
    title: 'Detalji zone', // heading when the name is unknown. Used in ZonePage.jsx
    notFound: 'Ova zona ne postoji.', // 404 text. Used in ZonePage.jsx
    backToMap: 'Nazad na kartu', // link. Used in AboutPage.jsx, NotFoundPage.jsx, ZonePage.jsx
    activeReports: 'Aktivne prijave (zadnjih 30 minuta)', // heading. Used in ZonePage.jsx
    noReports: 'Nema aktivnih prijava. Stanje je nepoznato.', // empty list. Used in ZonePage.jsx
    reportedBy: 'Nivo povjerenja prijavitelja: {level}', // per report. Used in ZonePage.jsx. {level} = filled in by the code
    expiresIn: 'ističe za {n} min', // per report. Used in ZonePage.jsx. {n} = filled in by the code
    howStatus: 'Stanje se računa iz aktivnih prijava. Prijave korisnika s većim povjerenjem vrijede više, a novije prijave vrijede više od starijih; kod izjednačenja odlučuje najnovija prijava. Planirano zatvaranje rampe uvijek se prikazuje kao "Zatvoreno".', // explanation. Used in ZonePage.jsx
  }, // } closes the group "zone"; the comma separates the groups
  report: { // problem report form
    title: 'Prijavi problem', // heading. Used in ReportPage.jsx
    intro: 'Prijavite problem sa samim mjestom, npr. blokirano mjesto za osobe s invaliditetom, pokvaren automat ili znak koji nedostaje. Prijave idu općini.', // text under the heading (2.3: places, not people). Used in ReportPage.jsx
    zone: 'Zona', // label. Used in ReportPage.jsx
    chooseZone: 'Odaberite zonu', // empty option. Used in ReportPage.jsx
    category: 'Koji je problem?', // label. Used in ReportPage.jsx
    accessibleGroup: 'Mjesta za osobe s invaliditetom', // option group. Used in ReportPage.jsx, StatsPage.jsx
    priceGroup: 'Cijene i znakovi', // option group. Used in ReportPage.jsx, StatsPage.jsx
    otherGroup: 'Ostalo', // option group. Used in ReportPage.jsx
    description: 'Opis', // label. Used in ReportPage.jsx
    descriptionHint: 'Šta se desilo i kada? Od 5 do 1000 znakova. Molimo ne unosite lične podatke.', // hint. Used in ReportPage.jsx
    submit: 'Pošalji prijavu', // button. Used in ReportPage.jsx
    success: 'Hvala! Vaša prijava je poslana općini.', // confirmation. Used in ReportPage.jsx
    another: 'Pošalji još jednu prijavu', // button after success. Used in ReportPage.jsx
  }, // } closes the group "report"; the comma separates the groups
  category: { // problem categories
    accessible_blocked: 'Mjesto za osobe s invaliditetom blokirano', // category. Used in AdminPage.jsx, ProfilePage.jsx, ReportPage.jsx
    broken_meter: 'Pokvaren automat / parking sat', // category. Used in AdminPage.jsx, ProfilePage.jsx, ReportPage.jsx
    missing_sign: 'Nedostaje ili nejasan znak', // category. Used in AdminPage.jsx, ProfilePage.jsx, ReportPage.jsx
    unclear_pricing: 'Nejasne cijene', // category. Used in AdminPage.jsx, ProfilePage.jsx, ReportPage.jsx
    other: 'Drugi problem', // category. Used in AdminPage.jsx, ProfilePage.jsx, ReportPage.jsx
  }, // } closes the group "category"; the comma separates the groups
  problemStatus: { // problem handling statuses
    open: 'Otvoreno', // not handled yet. Used in AdminPage.jsx, StatsPage.jsx, StatusBadge.jsx
    in_progress: 'U obradi', // being handled. Used in AdminPage.jsx, StatusBadge.jsx
    resolved: 'Riješeno', // done. Used in AdminPage.jsx, StatusBadge.jsx
  }, // } closes the group "problemStatus"; the comma separates the groups
  profile: { // profile page
    title: 'Moj profil', // heading. Used in ProfilePage.jsx
    memberSince: 'Član od {date}', // registration date. Used in ProfilePage.jsx. {date} = filled in by the code
    trust: 'Povjerenje', // heading. Used in ProfilePage.jsx
    trustPoints: 'Bodova povjerenja: {n}', // points. Used in ProfilePage.jsx. {n} = filled in by the code
    trustNext: 'Još {n} bodova do nivoa "{level}"', // progress. Used in ProfilePage.jsx. {n}, {level} = filled in by the code
    trustMax: 'Dostigli ste najviši nivo povjerenja.', // at the top. Used in ProfilePage.jsx
    trustExplain: 'Dobijate +1 bod kada se kasnija prijava drugog vozača slaže s vašom, a −1 kada kaže suprotno (slobodno naspram puno). Prijave s više povjerenja vrijede više na karti.', // explanation. Used in ProfilePage.jsx
    role: 'Uloga', // label. Used in ProfilePage.jsx
    roleDriver: 'Vozač', // role name. Used in ProfilePage.jsx
    roleAdmin: 'Općina / administrator', // role name. Used in ProfilePage.jsx
    myStatusReports: 'Moje nedavne prijave stanja', // heading. Used in ProfilePage.jsx
    myProblemReports: 'Moje prijave problema', // heading. Used in ProfilePage.jsx
    noStatusReports: 'Još niste prijavili stanje parkinga.', // empty list. Used in ProfilePage.jsx
    noProblemReports: 'Još niste prijavili nijedan problem.', // empty list. Used in ProfilePage.jsx
    active: 'aktivna', // report still counts. Used in ProfilePage.jsx
    expired: 'istekla', // report no longer counts. Used in ProfilePage.jsx
  }, // } closes the group "profile"; the comma separates the groups
  account: { // 2.9: change password and delete the account (AccountSettings.jsx)
    passwordTitle: 'Promjena lozinke', // heading of the first box. Used in AccountSettings.jsx
    currentPassword: 'Trenutna lozinka', // label. Used in AccountSettings.jsx
    newPassword: 'Nova lozinka', // label. Used in AccountSettings.jsx
    passwordButton: 'Promijeni lozinku', // button. Used in AccountSettings.jsx
    passwordChanged: 'Lozinka je promijenjena. U drugim preglednicima u kojima ste bili prijavljeni sada ste odjavljeni.', // message after the change. Used in AccountSettings.jsx
    deleteTitle: 'Izbriši moj račun', // heading of the second box. Used in AccountSettings.jsx
    deleteText: 'Ovim se brišu vaš račun, vaše prijave stanja, vaše prijave problema i vaše obavijesti "Upravo odlazim". To se ne može poništiti.', // what happens. Used in AccountSettings.jsx
    deleteLocal: 'Vaši favoriti, vaše parking mjesto i postavke prikaza čuvaju se samo u ovom pregledniku, pa ostaju.', // what stays. Used in AccountSettings.jsx
    deletePassword: 'Vaša lozinka (za potvrdu)', // label. Used in AccountSettings.jsx
    deleteButton: 'Trajno izbriši moj račun', // red button. Used in AccountSettings.jsx
    deleted: 'Vaš račun je izbrisan.', // message after the deletion. Used in AccountSettings.jsx
  }, // } closes the group "account"; the comma separates the groups
  stats: { // statistics page
    title: 'Statistika', // heading. Used in StatsPage.jsx
    intro: 'Jednostavni odgovori iz prijava u zadnjih 30 dana.', // Final: statistics page. Used in StatsPage.jsx
    busiestHours: 'Najprometniji sati', // chart title. Used in StatsPage.jsx
    hotspots: 'Gdje su problemi?', // Final: statistics page. Used in StatsPage.jsx
    hotspotsDesc: 'Mjesta s najviše prijavljenih problema, npr. pokvaren automat ili nedostaje znak.', // Final: statistics page. Used in StatsPage.jsx
    impact: 'Šta prijave štede?', // Final: statistics page. Used in StatsPage.jsx
    impactDesc: 'Procjena uštede traženja, goriva i CO₂ kada vozači dijele slobodna mjesta.', // Final: statistics page. Used in StatsPage.jsx
    freeReports: 'Prijave "slobodno"', // tile label. Used in StatsPage.jsx
    minutesSaved: 'Ušteđenih minuta kruženja', // tile label. Used in StatsPage.jsx
    fuelSaved: 'Ušteđenih litara goriva', // tile label. Used in StatsPage.jsx
    co2Saved: 'kg izbjegnutog CO₂', // tile label. Used in StatsPage.jsx
    assumptions: 'Pretpostavke: svaka prijava "slobodno" štedi oko {min} minuta traženja; auto troši oko {fuel} L goriva po minuti kruženja; 1 L goriva proizvede oko {co2} kg CO₂. Ovo su procjene, ne mjerenja.', // explanation. Used in StatsPage.jsx. {min}, {fuel}, {co2} = filled in by the code
    hour: 'Sat', // table column. Used in StatsPage.jsx
    reports: 'Prijave', // axis title. Used in StatsPage.jsx
    problems: 'Prijave problema', // label. Used in StatsPage.jsx
    noData: 'Još nema dovoljno podataka.', // empty chart. Used in StatsPage.jsx
    tableView: 'Prikaži podatke u tabeli', // expandable table. Used in StatsPage.jsx
    zone: 'Zona', // table column. Used in StatsPage.jsx
    nowTitle: 'Kakvo je stanje parkinga sada?', // Final: statistics page. Used in StatsPage.jsx
    nowDesc: '{total} parkinga prema prijavama vozača u zadnjih 30 minuta.', // Final: statistics page. Used in StatsPage.jsx
    whenTitle: 'Kada je najlakše parkirati?', // Final: statistics page. Used in StatsPage.jsx
    whenDesc: 'Na osnovu prijava u zadnjih 30 dana. Grafikon prikazuje broj prijava po satima.', // Final: statistics page. Used in StatsPage.jsx
    easiest: 'Najlakši sat: {percent}% prijava bilo je "slobodno"', // Final: statistics page. Used in StatsPage.jsx
    hardest: 'Najteži sat: {percent}% prijava bilo je "gužva" ili "puno"', // Final: statistics page. Used in StatsPage.jsx
    costTitle: 'Koliko košta parking?', // Final: statistics page. Used in StatsPage.jsx
    costDesc: 'Koliko je parkinga besplatno, koliko se plaća, a za koliko to još ne znamo.', // Final: statistics page. Used in StatsPage.jsx
    places_free: 'Besplatnih parkinga', // Final: statistics page. Used in StatsPage.jsx
    places_paid: 'Parkinga s naplatom', // Final: statistics page. Used in StatsPage.jsx
    places_unknown: 'Cijena još nije poznata', // Final: statistics page. Used in StatsPage.jsx
    hourPrice: 'Prosječna poznata cijena po satu', // Final: statistics page. Used in StatsPage.jsx
  }, // } closes the group "stats"; the comma separates the groups
  admin: { // admin panel
    title: 'Administracija', // heading. Used in AdminPage.jsx
    forbidden: 'Ova stranica je samo za općinu / administratora.', // for non-admins. Used in AdminPage.jsx
    zones: 'Zone', // section heading. Used in AdminPage.jsx
    addZone: 'Dodaj zonu', // form heading. Used in AdminPage.jsx
    editZone: 'Uredi zonu', // form heading. Used in AdminPage.jsx
    name: 'Naziv', // label. Used in AdminPage.jsx
    lat: 'Geografska širina', // label. Used in AdminPage.jsx, PayPointsAdmin.jsx
    lng: 'Geografska dužina', // label. Used in AdminPage.jsx, PayPointsAdmin.jsx
    type: 'Vrsta', // label. Used in AdminPage.jsx
    pricePerHour: 'Cijena po satu (KM)', // label. Used in AdminPage.jsx
    priceHint: 'Ostavite prazno ako ne znate cijenu. Nikada ne nagađajte.', // 2.4: hint. Used in AdminPage.jsx
    timeLimit: 'Vremensko ograničenje (minute, prazno = nije uneseno)', // label (2.4: we may not know it). Used in AdminPage.jsx
    paymentMethods: 'Načini plaćanja', // label. Used in AdminPage.jsx
    isAccessible: 'Ima mjesta za osobe s invaliditetom', // checkbox. Used in AdminPage.jsx
    accessibleSpots: 'Broj mjesta za osobe s invaliditetom (prazno = nepoznato)', // 2.1: label. Used in AdminPage.jsx
    accessibleSpotsHint: 'Koristi se samo kada je označeno "Ima mjesta za osobe s invaliditetom".', // 2.1: hint. Used in AdminPage.jsx
    hasRamp: 'Ima rampu (može biti zatvoren)', // checkbox. Used in AdminPage.jsx
    save: 'Sačuvaj zonu', // button. Used in AdminPage.jsx
    cancel: 'Otkaži', // button. Used in AdminPage.jsx
    edit: 'Uredi', // button. Used in AdminPage.jsx
    delete: 'Obriši', // button. Used in AdminPage.jsx, AlertsAdmin.jsx, PayPointsAdmin.jsx and 1 more
    confirmDelete: 'Obrisati zonu "{name}"? Sve njene prijave će također biti obrisane.', // confirmation dialog. Used in AdminPage.jsx. {name} = filled in by the code
    saved: 'Zona je sačuvana.', // confirmation. Used in AdminPage.jsx
    deleted: 'Zona je obrisana.', // confirmation. Used in AdminPage.jsx
    pickOnMap: 'Savjet: kliknite na kartu da popunite koordinate.', // hint. Used in AdminPage.jsx
    problems: 'Prijave problema', // section heading. Used in AdminPage.jsx
    filterStatus: 'Prikaži', // label of the filter. Used in AdminPage.jsx
    all: 'Sve', // filter option. Used in AdminPage.jsx
    date: 'Datum', // column. Used in AdminPage.jsx
    zone: 'Zona', // column. Used in AdminPage.jsx, AlertsAdmin.jsx, PayPointsAdmin.jsx and 1 more
    category: 'Kategorija', // column. Used in AdminPage.jsx
    description: 'Opis', // column. Used in AdminPage.jsx
    reporter: 'Prijavitelj', // column. Used in AdminPage.jsx
    status: 'Status', // column. Used in AdminPage.jsx
    statusUpdated: 'Status je ažuriran.', // confirmation. Used in AdminPage.jsx
    noProblems: 'Nema prijava problema.', // empty table. Used in AdminPage.jsx
    export: 'Mjesečni izvještaj za općinu', // section heading. Used in AdminPage.jsx
    exportDesc: 'Preuzmite CSV datoteku (otvara se u Excelu / LibreOfficeu).', // description. Used in AdminPage.jsx
    month: 'Mjesec', // label. Used in AdminPage.jsx
    exportProblems: 'Preuzmi prijave problema (CSV)', // button. Used in AdminPage.jsx
    exportZones: 'Preuzmi statistiku zona (CSV)', // button. Used in AdminPage.jsx
    actions: 'Akcije', // column. Used in AdminPage.jsx, AlertsAdmin.jsx
    rampSchedule: 'Raspored rampe', // 2.1: section heading. Used in RampScheduleAdmin.jsx
    scheduleHint: 'Sedmični termini kada je rampa spuštena (vrijeme u Sarajevu). Dok termin traje, zona se automatski prikazuje kao "Zatvoreno".', // 2.1: explanation. Used in RampScheduleAdmin.jsx
    overnightHint: 'Zatvaranje preko ponoći treba dva unosa, npr. 22:00–24:00 i 00:00–06:00.', // 2.1: hint. Used in RampScheduleAdmin.jsx
    rampZone: 'Zona s rampom', // 2.1: label. Used in RampScheduleAdmin.jsx
    noRampZones: 'Nijedna zona još nema rampu. Prvo označite "Ima rampu" kod neke zone.', // 2.1: empty state. Used in RampScheduleAdmin.jsx
    weekday: 'Dan', // 2.1: label. Used in RampScheduleAdmin.jsx
    startsAt: 'Od', // 2.1: label. Used in RampScheduleAdmin.jsx
    endsAt: 'Do (24:00 = ponoć)', // 2.1: label. Used in RampScheduleAdmin.jsx
    note: 'Napomena (nije obavezna)', // 2.1: label. Used in RampScheduleAdmin.jsx
    addEntry: 'Dodaj zatvaranje', // 2.1: button. Used in RampScheduleAdmin.jsx
    entryAdded: 'Zatvaranje je dodano.', // 2.1: confirmation. Used in RampScheduleAdmin.jsx
    entryDeleted: 'Zatvaranje je obrisano.', // 2.1: confirmation. Used in RampScheduleAdmin.jsx
    noEntries: 'Nema planiranih zatvaranja za ovu zonu.', // 2.1: empty list. Used in RampScheduleAdmin.jsx
    deleteEntry: 'Obriši zatvaranje {entry}', // 2.1: accessible button name. Used in RampScheduleAdmin.jsx. {entry} = filled in by the code
    confirmDeleteEntry: 'Obrisati zatvaranje {entry}?', // 2.1: confirmation dialog. Used in RampScheduleAdmin.jsx. {entry} = filled in by the code
    alerts: 'Obavještenja', // 2.1: section heading. Used in AlertsAdmin.jsx
    alertHint: 'Prikazuje se na svakoj stranici od 7 dana prije početka do kraja. Napišite ga na jeziku (jezicima) na kojem želite da ga ljudi čitaju.', // 2.1: explanation. Used in AlertsAdmin.jsx
    alertMessage: 'Poruka', // 2.1: label. Used in AlertsAdmin.jsx
    alertZone: 'Zona (nije obavezna)', // 2.1: label. Used in AlertsAdmin.jsx
    noZone: 'Bez određene zone', // 2.1: option. Used in AlertsAdmin.jsx
    alertStart: 'Početak', // 2.1: label. Used in AlertsAdmin.jsx
    alertEnd: 'Kraj', // 2.1: label. Used in AlertsAdmin.jsx
    addAlert: 'Objavi obavještenje', // 2.1: button. Used in AlertsAdmin.jsx
    alertAdded: 'Obavještenje je objavljeno.', // 2.1: confirmation. Used in AlertsAdmin.jsx
    alertDeleted: 'Obavještenje je obrisano.', // 2.1: confirmation. Used in AlertsAdmin.jsx
    noAlerts: 'Nema obavještenja.', // 2.1: empty table. Used in AlertsAdmin.jsx
    alertPeriod: 'Period', // 2.1: column. Used in AlertsAdmin.jsx
    alertState: 'Stanje', // 2.1: column. Used in AlertsAdmin.jsx
    stateActive: 'Aktivno sada', // 2.1: state. Used in AlertsAdmin.jsx
    stateUpcoming: 'Uskoro', // 2.1: state. Used in AlertsAdmin.jsx
    stateEnded: 'Završeno', // 2.1: state. Used in AlertsAdmin.jsx
    deleteAlert: 'Obriši obavještenje: {message}', // 2.1: accessible button name. Used in AlertsAdmin.jsx. {message} = filled in by the code
    confirmDeleteAlert: 'Obrisati ovo obavještenje?', // 2.1: confirmation dialog. Used in AlertsAdmin.jsx
  }, // } closes the group "admin"; the comma separates the groups
  auth: { // login / register
    loginTitle: 'Prijava', // heading. Used in LoginPage.jsx
    registerTitle: 'Napravi račun', // heading. Used in RegisterPage.jsx
    name: 'Ime', // label. Used in RegisterPage.jsx
    email: 'E-mail', // label. Used in LoginPage.jsx, ProfilePage.jsx, RegisterPage.jsx
    password: 'Lozinka', // label. Used in LoginPage.jsx, RegisterPage.jsx
    passwordHint: 'Najmanje 8 znakova.', // hint. Used in RegisterPage.jsx, AccountSettings.jsx (2.9)
    loginButton: 'Prijavi se', // button. Used in LoginPage.jsx
    registerButton: 'Napravi račun', // button. Used in RegisterPage.jsx
    noAccount: 'Nemate račun?', // text before the register link. Used in LoginPage.jsx
    haveAccount: 'Već imate račun?', // text before the login link. Used in RegisterPage.jsx
    demoHint: 'Demo: amra@example.com / Demo1234!', // demo credentials. Used in LoginPage.jsx
  }, // } closes the group "auth"; the comma separates the groups
  about: { // about page
    title: 'O aplikaciji ImalMjesta', // heading. Used in AboutPage.jsx
    lead: 'ImalMjesta pomaže vozačima da pronađu parking na Ilidži, koristeći informacije koje dijele drugi vozači.', // intro. Used in AboutPage.jsx
    whyTitle: 'Zašto je to važno', // heading. Used in AboutPage.jsx
    why1: 'Manje kruženja: kada znate gdje ima slobodno mjesto, vozite pravo tamo.', // reason. Used in AboutPage.jsx
    why2: 'Manje goriva i CO₂: svaka minuta traženja troši gorivo i zagađuje zrak u naselju.', // reason. Used in AboutPage.jsx
    why3: 'Pravednije cijene: cijene, vremenska ograničenja i načini plaćanja vidljivi su prije parkiranja, a svako može prijaviti nejasne cijene ili znakove koji nedostaju.', // reason. Used in AboutPage.jsx
    why4: 'Bolja pristupačnost: mjesta za osobe s invaliditetom prikazana su posebno, a blokirano mjesto za osobe s invaliditetom može se prijaviti općini.', // reason. Used in AboutPage.jsx
    howTitle: 'Kako radi', // heading. Used in AboutPage.jsx
    how1: 'Vozači prijavljuju da li je zona slobodna, s gužvom ili puna. Svaka prijava vrijedi 30 minuta, a zatim istekne.', // step. Used in AboutPage.jsx
    how2: 'Ako više ljudi prijavi, aplikacija kombinuje njihove prijave. Prijave vozača koji su često u pravu vrijede više, a svježe prijave vrijede više od starijih.', // step. Used in AboutPage.jsx
    how3: 'Kada parkirate, pritisnite "Parkiram ovdje" i recite koliko je puno. Kada odlazite, pritisnite "Upravo odlazim", da drugi znaju da će se mjesto osloboditi.', // 2.7: step. Used in AboutPage.jsx
    how4: 'Općina vidi statistiku i prijave problema, planira zatvaranja rampe, objavljuje obavještenja i može preuzeti mjesečni izvještaj.', // step. Used in AboutPage.jsx
    noAccountTitle: 'Korisno i bez računa', // 2.1: heading. Used in AboutPage.jsx
    noAccount1: 'Karta uživo s trenutnim ažuriranjima, upute za vožnju, "Najbolje mjesto sada" i uobičajena zauzetost za svaki sat.', // 2.1: list item. Used in AboutPage.jsx
    noAccount2: 'Favoriti, gdje ste parkirali i parking tajmer s podsjetnikom - čuvaju se samo u vašem pregledniku.', // 2.1: list item. Used in AboutPage.jsx
    noAccount3: 'Tamni način i veći tekst u meniju "Prikaz".', // 2.1: list item. Used in AboutPage.jsx
    newTitle: 'Novo u konačnoj verziji', // Final: About page. Used in AboutPage.jsx
    new1: 'Svaki parking je prikazan plavim znakom, s tačkom u boji koja pokazuje stanje.', // Final: About page. Used in AboutPage.jsx
    new2: 'Stranica statistike sada odgovara na jednostavna pitanja, npr. kada je najlakše parkirati.', // Final: About page. Used in AboutPage.jsx
    new3: 'Tekst i stranice koriste cijelu širinu ekrana.', // Final: About page. Used in AboutPage.jsx
    sourceTitle: 'Odakle dolaze zone', // 2.4: heading. Used in AboutPage.jsx
    sourceText: 'Zone oko IUS-a unio je projektni tim. Ostale dolaze s OpenStreetMapa (© OpenStreetMap saradnici), a podaci su preuzeti 21. decembra 2026. Projektni tim poznaje mjesta na Pejtonu, Lužanima, oko terminala i u Sokolović-koloniji, ali nije svugdje provjerio cijene i pravila. Ono što ne znamo prikazano je kao "nije poznato" ili "nije uneseno".', // 2.4: text. Used in AboutPage.jsx
    moreTitle: 'Šta još može', // 2.4: heading for the 2.2 features. Used in AboutPage.jsx
    more1: '"Obavijesti me kad bude slobodno": poruka čim praćena zona bude prijavljena kao slobodna (dok je ImalMjesta otvorena u kartici).', // 2.2: list item. Used in AboutPage.jsx
    more2: 'Prognoza dolaska: kakvo će stanje vjerovatno biti za 10 do 60 minuta, i zašto.', // 2.2: list item. Used in AboutPage.jsx
    more3: 'Vrijeme hoda do IUS-a, kako i gdje platiti, i automati na karti.', // 2.2: list item. Used in AboutPage.jsx
    more4: 'Prijava s karte jednim dodirom, i potvrda "I dalje slobodno?" još jednim.', // 2.2: list item. Used in AboutPage.jsx
    more5: 'Pretraga zona po nazivu ili području i prečice na tastaturi na karti (mogu se isključiti u meniju "Prikaz").', // 2.2: list item. Used in AboutPage.jsx
    more6: 'Za općinu: današnji pregled i karta problema.', // 2.2: list item (2.3: no photos). Used in AboutPage.jsx
    trustTitle: 'Bodovi povjerenja', // heading. Used in AboutPage.jsx
    trustText: 'Dobijate bod kada drugi vozač kasnije potvrdi vašu prijavu, a gubite ga kada prijavi suprotno. Tako informacije ostaju poštene bez ručne provjere.', // text. Used in AboutPage.jsx
    privacyTitle: 'Vaši podaci', // heading. Used in AboutPage.jsx
    privacyText: 'Drugi korisnici nikada ne vide vaše ime uz prijave - samo vaš nivo povjerenja. Favoriti, tajmer i postavke prikaza nikada ne napuštaju vaš preglednik.', // text. Used in AboutPage.jsx
    limitsTitle: 'Ograničenja', // heading. Used in AboutPage.jsx
    limitsText: 'Informacije dolaze od ljudi, pa mogu biti netačne ili zastarjele. Uvijek poštujte saobraćajne znakove.', // text. Used in AboutPage.jsx
  }, // } closes the group "about"; the comma separates the groups
  search: { // 2.2: search zones by name
    label: 'Pretraži zone po nazivu ili području', // label of the search field (2.4: + area). Used in MapPage.jsx
    placeholder: 'npr. IUS ili Pejton', // example inside the empty field. Used in MapPage.jsx
    hint: 'Kvačice nisu obavezne: "cengic" pronalazi "Čengić".', // how the search works. Used in MapPage.jsx
  }, // } closes the group "search"; the comma separates the groups
  area: { // 2.4: parts of Ilidža
    label: 'Područje', // label of the filter, the details and the table column. Used in AdminPage.jsx, MapPage.jsx, ZoneDetails.jsx
    all: 'Cijela Ilidža', // no area filter. Used in MapPage.jsx
    formLabel: 'Područje Ilidže (prazno = nije uneseno)', // label in the zone form. Used in AdminPage.jsx
    formHint: 'Vozači mogu filtrirati po njemu. Koristite isti naziv za zone u istom području.', // hint in the zone form. Used in AdminPage.jsx
  }, // } closes the group "area"; the comma separates the groups
  cluster: { // 2.4: numbered circle on the map
    label: 'Broj zona ovdje: {n} ({list}). Uvećaj', // accessible name, e.g. "Broj zona ovdje: 3 (Slobodno: 1, Nepoznato: 2). Uvećaj". Used in ZoneLayer.jsx. {n}, {list} = filled in by the code
  }, // } closes the group "cluster"; the comma separates the groups
  offline: { // 2.4: no connection
    banner: 'Niste povezani s internetom. Prikazano stanje može biti zastarjelo.', // message under the header. Used in OfflineBanner.jsx
    old: '(možda zastarjelo)', // after a status. Used in StatusBadge.jsx, ZoneLayer.jsx
    reporting: 'Za prijavljivanje je potrebna internetska veza.', // next to the report buttons. Used in OfflineBanner.jsx
    noData: 'Zone se ne mogu učitati. Prikazat će se kada se veza vrati.', // the app was opened offline. Used in MapPage.jsx
  }, // } closes the group "offline"; the comma separates the groups
  walk: { // 2.2: walking time to the university
    label: 'Pješice do IUS-a', // label in the zone details. Used in ZoneDetails.jsx
    minutes: 'oko {n} min', // e.g. "about 4 min". Used in ZoneDetails.jsx. {n} = filled in by the code
    short: '{n} min do IUS-a', // in the zone list. Used in MapPage.jsx. {n} = filled in by the code
    estimate: '(procjena)', // for screen readers. Used in ZoneDetails.jsx
    hint: 'Vrijeme hoda do glavnog ulaza IUS-a je procjena: udaljenost zračnom linijom plus 30 %, brzinom 5 km/h.', // how it is estimated. Used in ZoneDetails.jsx
  }, // } closes the group "walk"; the comma separates the groups
  pay: { // 2.2: payment information and places to pay
    howTitle: 'Kako platiti', // label of the payment note. Used in ZoneDetails.jsx
    whereTitle: 'Gdje platiti', // heading of the list of places. Used in PayPointList.jsx
    pointDefault: 'Automat {n}', // a place without a note. Used in PayPointList.jsx, PayPointsAdmin.jsx. {n} = filled in by the code
    fromZone: '{distance} od zone', // distance of a place. Used in PayPointList.jsx. {distance} = filled in by the code
    walkThere: 'Upute za hodanje', // link to Google Maps. Used in PayPointList.jsx
    mapLabel: 'Mjesto plaćanja ({zone})', // tooltip on the map. Used in ZoneLayer.jsx. {zone} = filled in by the code
    legend: 'Mjesto plaćanja (automat)', // legend entry. Used in MapPage.jsx
    adminTitle: 'Mjesta plaćanja', // admin section heading. Used in PayPointsAdmin.jsx
    adminHint: 'Automati, kiosci i druga mjesta gdje vozači mogu platiti. Vozači ih vide na karti i u detaljima zone.', // admin explanation. Used in PayPointsAdmin.jsx
    pickHint: 'Kliknite na kartu da popunite poziciju. Mjesto plaćanja mora biti najviše 2 km od svoje zone.', // admin hint. Used in PayPointsAdmin.jsx
    note: 'Napomena (neobavezno)', // label. Used in PayPointsAdmin.jsx
    notePlaceholder: 'npr. pored glavnog ulaza', // example. Used in PayPointsAdmin.jsx
    add: 'Dodaj mjesto plaćanja', // button. Used in PayPointsAdmin.jsx
    added: 'Mjesto plaćanja dodano.', // confirmation. Used in PayPointsAdmin.jsx
    deleted: 'Mjesto plaćanja obrisano.', // confirmation. Used in PayPointsAdmin.jsx
    delete: 'Obriši mjesto plaćanja: {name}', // accessible button name. Used in PayPointsAdmin.jsx. {name} = filled in by the code
    confirmDelete: 'Obrisati mjesto plaćanja "{name}"?', // confirmation dialog. Used in PayPointsAdmin.jsx. {name} = filled in by the code
    listTitle: 'Mjesta plaćanja: {zone}', // heading of the admin list. Used in PayPointsAdmin.jsx. {zone} = filled in by the code
    none: 'Još nema unesenih mjesta plaćanja.', // empty list. Used in PayPointsAdmin.jsx
    mapRegion: 'Karta za postavljanje mjesta plaćanja', // name of the admin map region. Used in PayPointsAdmin.jsx
    noteLabel: 'Kako platiti (neobavezno)', // label in the zone form. Used in AdminPage.jsx
    noteHint: 'Prikazuje se vozačima, npr. "1 KM po satu, gotovinom ili karticom na automatu kod ulaza". Najviše 300 znakova.', // hint in the zone form. Used in AdminPage.jsx
  }, // } closes the group "pay"; the comma separates the groups
  forecast: { // 2.2: arrival forecast
    label: 'Stići ću za', // label of the select. Used in ArrivalForecast.jsx
    minutes: '{n} minuta', // an option. Used in ArrivalForecast.jsx. {n} = filled in by the code
    result: 'Za {n} minuta će vjerovatno biti:', // text before the badge. Used in ArrivalForecast.jsx. {n} = filled in by the code
    unknown: 'Još ne možemo reći kakvo će stanje biti za {n} minuta.', // no forecast. Used in ArrivalForecast.jsx. {n} = filled in by the code
    basisSchedule: 'U to vrijeme važi planirano zatvaranje rampe (do {time}).', // why: schedule. Used in ArrivalForecast.jsx. {time} = filled in by the code
    basisCurrent: 'Na osnovu trenutnih prijava.', // why: current status. Used in ArrivalForecast.jsx
    basisTypical: 'Na osnovu {n} ranijih prijava ({day}, oko {hour}, posljednjih {weeks} sedmica).', // why: typical. Used in ArrivalForecast.jsx. {n}, {day}, {hour}, {weeks} = filled in by the code
    basisNone: 'Nema dovoljno prijava za prognozu. Provjerite ponovo bliže dolasku.', // why: nothing. Used in ArrivalForecast.jsx
    failed: 'Prognoza trenutno nije dostupna.', // request failed. Used in ArrivalForecast.jsx
  }, // } closes the group "forecast"; the comma separates the groups
  watch: { // 2.2: notify me when free
    button: 'Obavijesti me kad bude slobodno', // the toggle button. Used in WatchButton.jsx
    hint: 'Radi dok je ImalMjesta otvorena u nekoj kartici. Račun nije potreban.', // when it works. Used in WatchButton.jsx
    activeHint: 'Uključeno: dobit ćete poruku ovdje (i sistemsku obavijest ako ste je dozvolili) čim neko prijavi da je zona slobodna. Radi dok je ImalMjesta otvorena u nekoj kartici.', // when on. Used in WatchButton.jsx
    blocked: 'Sistemske obavijesti su blokirane u ovom pregledniku, pa ćete vidjeti samo poruku na stranici.', // permission denied. Used in WatchButton.jsx
    started: 'Javit ćemo vam kada {name} bude prijavljena kao slobodna.', // confirmation. Used in WatchButton.jsx. {name} = filled in by the code
    stopped: 'Nema više obavijesti za {name}.', // switched off. Used in WatchButton.jsx. {name} = filled in by the code
    alreadyFree: '{name} je upravo prijavljena kao slobodna.', // nothing to wait for. Used in WatchButton.jsx. {name} = filled in by the code
    limit: 'Možete pratiti najviše {n} zona istovremeno.', // limit reached. Used in WatchButton.jsx. {n} = filled in by the code
    nowFree: '{name} je sada prijavljena kao slobodna.', // the notification text. Used in WatchContext.jsx. {name} = filled in by the code
  }, // } closes the group "watch"; the comma separates the groups
  confirm: { // 2.2: one-tap confirmation of the current status
    free: 'I dalje slobodno? Potvrdi', // free zone. Used in ZoneDetails.jsx
    crowded: 'I dalje gužva? Potvrdi', // crowded zone. Used in ZoneDetails.jsx
    full: 'I dalje puno? Potvrdi', // full zone. Used in ZoneDetails.jsx
    closed: 'I dalje zatvoreno? Potvrdi', // closed zone. Used in ZoneDetails.jsx
  }, // } closes the group "confirm"; the comma separates the groups
  quick: { // 2.2: quick-report popup on the map
    details: 'Svi detalji', // opens the side panel. Used in QuickReport.jsx
  }, // } closes the group "quick"; the comma separates the groups
  shortcuts: { // 2.2: keyboard shortcuts on the map
    button: 'Prečice na tastaturi', // button that opens the list. Used in MapPage.jsx
    title: 'Prečice na tastaturi', // dialog heading. Used in ShortcutHelp.jsx
    intro: 'Rade na stranici s kartom kada ne pišete u neko polje. Možete ih isključiti u meniju "Prikaz".', // when they work. Used in ShortcutHelp.jsx
    search: 'Pretraži zone po nazivu ili području', // "/". Used in ShortcutHelp.jsx
    best: 'Pronađi najbolje mjesto sada', // "b". Used in ShortcutHelp.jsx
    favorites: 'Samo moji favoriti uključeno / isključeno', // "f". Used in ShortcutHelp.jsx
    nearMe: 'Obavještenja u blizini uključeno / isključeno', // "n". Used in ShortcutHelp.jsx
    refresh: 'Osvježi sada', // "r". Used in ShortcutHelp.jsx
    help: 'Prikaži ovaj spisak', // "?". Used in ShortcutHelp.jsx
    close: 'Zatvori', // close button. Used in ShortcutHelp.jsx
  }, // } closes the group "shortcuts"; the comma separates the groups
  guide: { // 2.2: first-visit guide
    progress: 'Korak {n} od {total}', // e.g. "Step 1 of 3". Used in GuideContext.jsx. {n}, {total} = filled in by the code
    step1Title: 'Pronađite slobodno mjesto', // screen 1 heading. Used in GuideContext.jsx
    step1Text: 'Karta pokazuje koliko je svaka zona puna, prema prijavama vozača u posljednjih 30 minuta. Odaberite oznaku da vidite zonu i, kada ste prijavljeni, jednim dodirom prijavite šta vidite.', // screen 1 text. Used in GuideContext.jsx
    step2Title: 'Isplanirajte dolazak', // screen 2 heading. Used in GuideContext.jsx
    step2Text: 'U detaljima zone vidite kako i gdje se plaća, koliko traje hod do IUS-a (za zone u blizini) i kakvo će stanje vjerovatno biti kada stignete. "Obavijesti me kad bude slobodno" javlja kada se puna zona oslobodi.', // screen 2 text. Used in GuideContext.jsx
    step3Title: 'Korisno i bez računa', // screen 3 heading. Used in GuideContext.jsx
    step3Text: 'Favoriti, parking tajmer, tamni način i veći tekst rade bez računa i ostaju u ovom pregledniku. Napravite račun da biste prijavljivali stanje i probleme.', // screen 3 text. Used in GuideContext.jsx
    skip: 'Preskoči', // close the guide. Used in GuideContext.jsx
    back: 'Nazad', // previous screen. Used in GuideContext.jsx
    next: 'Dalje', // next screen. Used in GuideContext.jsx
    finish: 'Počnite koristiti ImalMjesta', // last screen. Used in GuideContext.jsx
    reopen: 'Kako radi ImalMjesta (kratki vodič)', // link in the footer and on the About page. Used in AboutPage.jsx, Layout.jsx
  }, // } closes the group "guide"; the comma separates the groups
  dashboard: { // 2.2: admin dashboard
    title: 'Današnji pregled', // heading. Used in AdminDashboard.jsx
    intro: 'Od ponoći (sarajevsko vrijeme). Ažurira se samo.', // explanation. Used in AdminDashboard.jsx
    reportsToday: 'Prijave stanja danas', // tile. Used in AdminDashboard.jsx
    reportersToday: 'Vozači koji su danas prijavili', // tile. Used in AdminDashboard.jsx
    activeReports: 'Aktivne prijave sada', // tile. Used in AdminDashboard.jsx
    openProblems: 'Otvoreni problemi', // tile. Used in AdminDashboard.jsx
    inProgress: 'Problemi u obradi', // tile. Used in AdminDashboard.jsx
    problemsToday: 'Problemi prijavljeni danas', // tile. Used in AdminDashboard.jsx
    leavingToday: 'Obavještenja "Upravo odlazim" danas', // tile. Used in AdminDashboard.jsx
    activeAlerts: 'Aktivna i predstojeća obavještenja', // tile. Used in AdminDashboard.jsx
    busiest: 'Najprometnija zona danas', // heading. Used in AdminDashboard.jsx
    busiestCount: '(prijava: {n})', // number of reports. Used in AdminDashboard.jsx. {n} = filled in by the code
    noReportsToday: 'Danas još nema prijava.', // nobody reported. Used in AdminDashboard.jsx
    byStatus: 'Zone po stanju trenutno', // heading. Used in AdminDashboard.jsx
    avoid: 'Trenutno pune ili zatvorene', // heading. Used in AdminDashboard.jsx
    noneAvoid: 'Trenutno nijedna.', // empty list. Used in AdminDashboard.jsx
    toProblems: 'Idi na prijave problema', // link. Used in AdminDashboard.jsx
    showRest: 'Prikaži još {n}', // 2.4: folded part of a long list. Used in AdminDashboard.jsx. {n} = filled in by the code
  }, // } closes the group "dashboard"; the comma separates the groups
  problemMap: { // 2.2: problem map (admin)
    title: 'Karta problema', // heading. Used in ProblemMapAdmin.jsx
    intro: 'Gdje se prijavljuju problemi. Pomaže da se vidi gdje su mjesta za osobe s invaliditetom često blokirana ili gdje znakovi i automati trebaju pažnju.', // explanation. Used in ProblemMapAdmin.jsx
    group: 'Problemi', // label. Used in ProblemMapAdmin.jsx
    group_accessible: 'Mjesta za osobe s invaliditetom', // option. Used in ProblemMapAdmin.jsx
    group_pricing: 'Cijene, znakovi i automati', // option. Used in ProblemMapAdmin.jsx
    group_all: 'Svi problemi', // option. Used in ProblemMapAdmin.jsx
    period: 'Period', // label. Used in ProblemMapAdmin.jsx
    lastDays: 'Posljednjih {n} dana', // option. Used in ProblemMapAdmin.jsx. {n} = filled in by the code
    mapLabel: 'Karta prijava problema', // name of the map region. Used in ProblemMapAdmin.jsx
    legend: 'Veći krug = više prijava. Crveno = neke još nisu riješene; sivo = sve su riješene.', // how to read it. Used in ProblemMapAdmin.jsx
    caption: '{group}, posljednjih {n} dana', // table caption. Used in ProblemMapAdmin.jsx. {group}, {n} = filled in by the code
    total: 'Prijave', // column. Used in ProblemMapAdmin.jsx
    unresolved: 'Neriješene', // column. Used in ProblemMapAdmin.jsx
    summary: '{zone}: prijava {total}, neriješenih {open}', // tooltip. Used in ProblemMapAdmin.jsx. {zone}, {total}, {open} = filled in by the code
    none: 'Nema prijava u ovom periodu.', // empty table. Used in ProblemMapAdmin.jsx
  }, // } closes the group "problemMap"; the comma separates the groups
  form: { // field error reasons (keys match the API's reasons)
    required: 'Ovo polje je obavezno.', // empty required field. Used in FormErrors.jsx
    too_short: 'Ovo je prekratko.', // text too short. Used in FormErrors.jsx
    too_long: 'Ovo je predugo.', // text too long. Used in FormErrors.jsx
    invalid_email: 'Unesite ispravnu e-mail adresu.', // bad e-mail. Used in FormErrors.jsx
    not_a_number: 'Unesite broj.', // not a number. Used in FormErrors.jsx
    not_an_integer: 'Unesite cijeli broj.', // decimals not allowed. Used in FormErrors.jsx
    too_small: 'Vrijednost je premala.', // below the minimum. Used in FormErrors.jsx
    too_large: 'Vrijednost je prevelika.', // above the maximum. Used in FormErrors.jsx
    invalid_choice: 'Odaberite ispravnu opciju.', // not in the list. Used in FormErrors.jsx
    invalid: 'Vrijednost nije ispravna.', // generic. Used in FormErrors.jsx
    free_zone_has_price: 'Besplatna zona ne može imati cijenu.', // price on a free zone. Used in FormErrors.jsx
    unknown_zone_has_price: 'Ako znate cijenu, odaberite vrstu "Naplatni parking".', // 2.5: price on a zone with an unknown type. Used in FormErrors.jsx
    closed_not_allowed: 'Samo parkinzi s rampom mogu biti prijavljeni kao zatvoreni.', // closed without a ramp. Used in FormErrors.jsx
    invalid_time: 'Unesite vrijeme u obliku 14:00.', // 2.1: bad time. Used in FormErrors.jsx
    invalid_date: 'Unesite ispravan datum i vrijeme.', // 2.1: bad date. Used in FormErrors.jsx
    end_before_start: 'Kraj mora biti nakon početka.', // 2.1: reversed period. Used in FormErrors.jsx
    in_the_past: 'Kraj je već prošao.', // 2.1: period already over. Used in FormErrors.jsx
    too_long_period: 'Obavještenje može trajati najviše 90 dana.', // 2.1: period too long. Used in FormErrors.jsx
    too_far: 'Ova pozicija je više od 2 km od zone.', // 2.2: place to pay too far away. Used in FormErrors.jsx
    wrong_password: 'Lozinka nije tačna.', // 2.9: wrong current password. Used in FormErrors.jsx
    same_as_old: 'Nova lozinka mora biti drugačija od trenutne.', // 2.9: the same password again. Used in FormErrors.jsx
    errorSummary: 'Molimo ispravite označena polja.', // summary at the top of a form. Used in FormErrors.jsx
  }, // } closes the group "form"; the comma separates the groups
  errors: { // error codes from the API
    UNAUTHORIZED: 'Prvo se prijavite.', // 401. Used in format.js
    FORBIDDEN: 'Nemate dozvolu za ovo.', // 403. Used in format.js
    NOT_FOUND: 'Nije pronađeno.', // 404. Used in format.js
    VALIDATION_ERROR: 'Neka polja nisu ispravna.', // 400. Used in format.js
    BAD_REQUEST: 'Zahtjev nije ispravan.', // 400 from Express. Used in format.js
    INVALID_JSON: 'Zahtjev nije ispravan.', // 400 bad JSON. Used in format.js
    INVALID_REFERENCE: 'Povezani zapis ne postoji.', // 400 foreign key. Used in format.js
    ALREADY_EXISTS: 'Ovaj zapis već postoji.', // 409. Used in format.js
    PAYLOAD_TOO_LARGE: 'Zahtjev je prevelik.', // 413. Used in format.js
    EMAIL_TAKEN: 'Ovaj e-mail je već registrovan.', // 409. Used in format.js
    WRONG_CREDENTIALS: 'Pogrešan e-mail ili lozinka.', // 401. Used in format.js
    REPORT_COOLDOWN: 'Već ste prijavili ovu zonu. Ponovo možete za 5 minuta.', // 429. Used in format.js
    TOO_MANY_REQUESTS: 'Previše zahtjeva. Sačekajte trenutak.', // 429. Used in format.js
    TOO_MANY_LOGIN_ATTEMPTS: 'Previše pogrešnih pokušaja za ovaj račun. Pokušajte ponovo za 15 minuta.', // 2.6: 429 on the login page (2.9: also for wrong passwords on the profile page). Used in format.js
    ADMIN_CANNOT_DELETE: 'Administratorski račun se ne može izbrisati ovdje.', // 2.9: 403. Used in AccountSettings.jsx, format.js
    TOO_MANY_LISTENERS: 'Ažuriranja uživo su trenutno zauzeta. Karta se i dalje osvježava svakih 30 sekundi.', // 2.1: 503. Used in format.js
    NO_RAMP: 'Ova zona nema rampu.', // 2.1: 400. Used in format.js
    TOO_MANY_ENTRIES: 'Ova zona već ima najveći broj unosa.', // 2.1: 400 (2.2: also places to pay). Used in format.js
    NETWORK: 'Server nije dostupan. Provjerite vezu.', // no connection. Used in format.js
    SERVER_ERROR: 'Nešto nije u redu. Pokušajte ponovo.', // 500. Used in format.js
    generic: 'Nešto nije u redu.', // anything else. Used in format.js
  }, // } closes the group "errors"; the comma separates the groups
  notFound: { // 404 page
    title: 'Stranica nije pronađena', // heading. Used in NotFoundPage.jsx
    text: 'Stranica koju tražite ne postoji ili je premještena.', // text. Used in NotFoundPage.jsx
  }, // } closes the group "notFound"; the comma separates the groups
}; // end of bs

export default bs; // used by I18nContext.jsx
