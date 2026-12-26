/**
 * bs.js - all Bosnian text of the app (the default language).
 *
 * In 2.0 this was bs.json. JSON cannot contain comments, so 2.1 uses a
 * JavaScript file instead. It has exactly the same keys as en.js.
 * {name} parts are filled in by t(key, { name }).
 */
const bs = { // the Bosnian dictionary
  app: { // general texts
    name: 'ImalMjesta', // the app's name
    skipToContent: 'Preskoči na glavni sadržaj', // link for keyboard users that jumps over the menu
    loading: 'Učitavanje…', // shown while data loads
    footer: 'ImalMjesta v2.7 · studentski projekat · podaci karte © OpenStreetMap saradnici', // footer line
  }, // end of app
  nav: { // navigation menu
    label: 'Glavna navigacija', // name of the menu for screen readers
    menu: 'Meni', // mobile menu button
    quick: 'Brza navigacija', // 2.4: name of the bottom bar on phones
    reportShort: 'Problem', // 2.4: short text in the bottom bar
    map: 'Karta', // link to the map
    report: 'Prijavi problem', // link to the problem form
    stats: 'Statistika', // link to statistics
    about: 'O aplikaciji', // link to the about page
    admin: 'Administracija', // link to the admin panel
    profile: 'Profil', // link to the profile
    login: 'Prijava', // link to log in
    register: 'Registracija', // link to register
    logout: 'Odjava', // log out button
    language: 'Jezik', // label of the language switch
    display: 'Prikaz', // 2.1: button that opens the display settings
  }, // end of nav
  settings: { // 2.1: display settings (theme and text size)
    title: 'Postavke prikaza', // heading of the settings box
    theme: 'Tema', // label of the theme select
    themeSystem: 'Kao na mom uređaju', // follow the operating system's light/dark mode
    themeLight: 'Svijetla', // always light
    themeDark: 'Tamna', // always dark
    textSize: 'Veličina teksta', // label of the text size select
    textNormal: 'Normalna', // normal text
    textLarge: 'Velika', // bigger text
    savedHint: 'Sačuvano samo u ovom pregledniku.', // explains where the choice is kept
    shortcuts: 'Prečice na tastaturi na karti', // 2.2: checkbox (single-key shortcuts can be turned off)
  }, // end of settings
  status: { // zone statuses
    free: 'Slobodno', // spots available
    crowded: 'Gužva', // few spots left
    full: 'Puno', // no spots
    closed: 'Zatvoreno (rampa spuštena)', // the ramp blocks the lot
    unknown: 'Nepoznato', // no recent reports
  }, // end of status
  zoneType: { // kinds of parking
    free: 'Besplatan parking', // no fee
    paid: 'Naplatni parking', // fee per hour
    private: 'Privatni parking', // privately run
    unknown: 'Nije poznato da li se plaća', // 2.5: nobody told us yet
  }, // end of zoneType
  access: { // 2.5: who may park there
    label: 'Ko smije parkirati', // label in the zone form
    public: 'Svi', // no limits
    customers: 'Samo za goste i kupce', // e.g. guests of a hotel or a shop
    residents: 'Samo za stanare', // people who live there
  }, // end of access
  payment: { // payment methods
    cash: 'Gotovina', // coins and notes
    card: 'Kartica', // bank card
    sms: 'SMS', // pay by text message
    ticket_machine: 'Automat za karte', // machine on site
    mobile_app: 'Mobilna aplikacija', // pay in an app
    none: 'Plaćanje nije potrebno', // free zones
  }, // end of payment
  time: { // time texts
    justNow: 'upravo sada', // less than a minute ago
    minutesAgo: 'prije {n} min', // e.g. "prije 5 min"
    hoursAgo: 'prije {n} h', // e.g. "prije 2 h"
    dayAgo: 'prije 1 dan', // exactly one day
    daysAgo: 'prije {n} dana', // several days
    noLimit: 'Ograničenje nije uneseno', // zone without a limit (2.4: we do not know whether there is one)
    limitMinutes: '{n} min', // e.g. "45 min"
    limitHours: '{n} h', // e.g. "2 h"
    never: 'još nema prijava', // no report at all
  }, // end of time
  price: { // prices
    perHour: '{price} KM / sat', // e.g. "1,00 KM / sat"
    free: 'Besplatno', // no fee
    unknown: 'Cijena nije poznata', // 2.4: a paid zone whose price nobody has entered
  }, // end of price
  distance: { // 2.1: distances
    meters: '{n} m', // e.g. "350 m"
    km: '{n} km', // e.g. "1,2 km"
  }, // end of distance
  trust: { // trust level names
    new: 'Novi', // 0-9 points
    reliable: 'Pouzdan', // 10-29 points
    trusted: 'Provjeren', // 30+ points
  }, // end of trust
  map: { // map page
    title: 'Karta parkinga', // page heading
    intro: 'Trenutno stanje parkinga na Ilidži. Prijave vozača ističu nakon 30 minuta.', // text under the heading
    mapLabel: 'Karta parking zona', // name of the map region for screen readers
    filters: 'Filteri', // hidden heading of the filter box
    filterType: 'Vrsta zone', // label of the type checkboxes
    filterAccessible: 'Samo mjesta za osobe s invaliditetom', // accessible filter
    filterFavorites: 'Samo moji favoriti', // 2.1: favourites filter
    filterMaxPrice: 'Najviša cijena po satu', // price filter
    anyPrice: 'Bilo koja cijena', // no price limit
    priceUnknownHidden: 'Zone čija cijena nije poznata su sakrivene.', // 2.4: hint while a maximum price is chosen
    resetFilters: 'Poništi', // reset button
    legend: 'Legenda', // legend title
    zoneList: 'Sve zone', // heading of the zone list
    zoneListHint: 'Odaberite zonu da vidite detalje. Vaši favoriti (★) su prvi na listi.', // hint under the heading
    accessibleList: 'Parking mjesta za osobe s invaliditetom', // heading of the accessible list
    accessibleHint: 'Zone za koje znamo da imaju mjesta rezervisana za osobe s invaliditetom. I druge zone ih možda imaju, ali još nisu unesena.', // hint (2.4: we do not know it for every zone)
    noZones: 'Nijedna zona ne odgovara filterima.', // empty list
    noAccessible: 'Nijedna pristupačna zona ne odgovara filterima.', // empty accessible list
    results: 'Prikazano zona: {n}', // number of zones shown
    lastRefresh: 'Ažurirano {time}', // time of the last update
    refresh: 'Osvježi sada', // manual refresh button
    nearMe: 'Prikaži obavijesti blizu mene', // "near me" button
    nearMeOn: 'Prikazane obavijesti u krugu od 1 km', // confirmation
    nearMeOff: 'Prikaži sve obavijesti', // button when "near me" is on
    locationDenied: 'Vaša lokacija nije dostupna. Prikazane su sve obavijesti.', // location error
    youAreHere: 'Vi ste ovdje', // tooltip of the user's position
  }, // end of map
  live: { // 2.1: live update indicator
    on: 'Ažuriranja uživo uključena', // connected to the live stream
    off: 'Osvježava se svakih 30 sekundi', // not connected: normal refresh
    offline: 'Nema veze', // 2.4: the server cannot be reached
  }, // end of live
  bestSpot: { // 2.1: "best spot now"
    title: 'Najbolje mjesto sada', // heading of the box
    button: 'Pronađi najbolje mjesto sada', // the button
    searching: 'Tražim vašu lokaciju…', // while waiting for the location
    result: 'Najbolje mjesto: {zone} - {status}, {distance} od vas.', // result with the user's location
    resultFromIus: 'Najbolje mjesto: {zone} - {status}, {distance} od univerziteta (vaša lokacija nije dostupna).', // result without location
    none: 'Nijedna zona na karti trenutno nije prijavljena kao slobodna ili s gužvom. Pokušajte uskoro ponovo ili pogledajte zone označene kao "Nepoznato".', // nothing found
    rule: 'Prvo slobodne zone, zatim zone s gužvom; među njima pobjeđuje najbliža. Mjesta samo za goste, kupce ili stanare se ne predlažu. Vaša lokacija ostaje u vašem pregledniku.', // how it decides
  }, // end of bestSpot
  favorites: { // 2.1: favourite zones
    add: 'Dodaj {name} u favorite', // star button (not a favourite yet)
    remove: 'Ukloni {name} iz favorita', // star button (already a favourite)
    added: '{name} je dodan u favorite.', // confirmation
    removed: '{name} je uklonjen iz favorita.', // confirmation
    none: 'Nema favorita koji odgovaraju. Koristite dugme ☆ pored zone da je dodate.', // empty list with the filter on
    hint: 'Favoriti se čuvaju samo u ovom pregledniku.', // where they are kept
    legend: 'Favorit', // 2.1: legend entry for the star on markers
  }, // end of favorites
  navigate: { // 2.1: directions
    title: 'Upute za vožnju', // label of the links
    google: 'Google Maps', // link text
    apple: 'Apple Maps', // link text
    newTab: '(otvara se u novoj kartici)', // hidden hint for screen readers
  }, // end of navigate
  timer: { // 2.1: parking timer
    title: 'Parking tajmer', // heading
    duration: 'Koliko dugo ćete parkirati?', // label of the duration select
    start: 'Pokreni tajmer', // start button
    stop: 'Zaustavi tajmer', // stop button
    running: 'Parkirani ste: {zone}', // banner text
    left: 'Preostalo {time}', // countdown, e.g. "Preostalo 42:10"
    ended: 'Vrijeme je isteklo: {zone}!', // when the time has run out
    warning: 'Još samo {n} minuta: {zone}.', // reminder before the end
    started: 'Tajmer je pokrenut. Podsjetnik stiže 10 minuta prije isteka.', // confirmation
    stopped: 'Tajmer je zaustavljen.', // confirmation
    note: 'Radi dok je ova stranica otvorena u pregledniku. Čuva se samo u ovom pregledniku.', // limitation
    showZone: 'Prikaži zonu', // link in the banner
    notificationTitle: 'ImalMjesta parking tajmer', // title of the browser notification
  }, // end of timer
  parking: { // 2.7: "I parked here" / "I'm leaving now"
    region: 'Vaš parking', // name of the banner for screen readers
    button: 'Parkiram ovdje', // main button of a zone
    howFull: 'Koliko je puno?', // question after parking
    howFullNow: 'Koliko je puno sada?', // question after leaving
    saved: 'Vaše parking mjesto se čuva samo u ovom pregledniku.', // where the parking spot is stored
    thanks: 'Hvala!', // heading after leaving
    done: 'Gotovo', // closes the dialog after parking
    skip: 'Preskoči', // closes the dialog without a report
    ended: 'Parkiranje je završeno.', // guest: confirmation
    endedOffline: 'Parkiranje je završeno. Niste na mreži, pa drugi vozači nisu obaviješteni.', // confirmation without a connection
    replaces: 'Već ste označeni kao parkirani: {zone}. Novi parking to zamjenjuje.', // hint while parked in another zone
  }, // end of parking
  typical: { // 2.1: typical occupancy
    title: 'Uobičajena zauzetost', // heading
    now: 'Obično u {hour} ({day}):', // e.g. "Obično u 08:00 (ponedjeljak):"
    basedOn: '{n} prijava u zadnjih {weeks} sedmica', // how much data
    noData: 'Još nema dovoljno ranijih prijava za ovaj sat.', // too little data
    day: 'Dan', // label of the weekday select
    today: '{day} (danas)', // marks today in the select
    intro: 'Na osnovu prijava iz zadnjih {weeks} sedmica. Sati s manje od {min} prijave nisu prikazani.', // explanation
    hour: 'Sat', // table column
    usual: 'Obično', // table column
    reports: 'Prijave', // table column
    empty: 'Još nema dovoljno podataka za ovaj dan.', // no hour has enough data
    caption: 'Uobičajena zauzetost ({day})', // table caption
  }, // end of typical
  schedule: { // 2.1: ramp schedule (public)
    title: 'Planirana zatvaranja rampe', // heading
    closedNow: 'Zatvoreno po rasporedu do {time}.', // shown while a closure applies
    none: 'Nema planiranih zatvaranja.', // empty list
    entry: '{day}, {start}–{end}', // e.g. "nedjelja, 14:00–18:00"
  }, // end of schedule
  alerts: { // 2.1: announcements banner
    region: 'Obavještenja', // name of the banner region
    dismiss: 'Sakrij ovo obavještenje', // close button
    now: 'Sada', // active now
    upcoming: 'Uskoro', // starts later
    period: '{start} – {end}', // time range
    zone: 'Zona: {zone}', // linked zone
  }, // end of alerts
  leaving: { // "leaving now"
    title: 'Mjesta koja se upravo oslobađaju', // heading of the list
    notice: 'Neko odlazi iz zone {zone} - {time}', // one notice
    distance: 'udaljeno {m} m', // distance of a notice
    none: 'Trenutno niko ne oslobađa mjesto.', // empty list
    button: 'Upravo odlazim', // button
    sent: 'Drugi će 5 minuta vidjeti da se mjesto oslobađa.', // text of the dialog after leaving
    badge: '{n} odlazi', // count in the panel
  }, // end of leaving
  panel: { // zone details panel
    close: 'Zatvori detalje', // close button
    status: 'Trenutno stanje', // label
    price: 'Cijena', // label
    timeLimit: 'Vremensko ograničenje', // label
    payment: 'Plaćanje', // label
    reports: 'Aktivne prijave', // label
    lastUpdated: 'Zadnje ažuriranje', // label
    accessible: 'Ima mjesta za osobe s invaliditetom', // tag text
    accessibleSpots: 'Mjesta za osobe s invaliditetom', // 2.1: label of the spot count
    notEntered: 'Još nije uneseno', // 2.1: when the count is unknown
    ramp: 'Ovaj parking ima rampu. Kada je rampa spuštena, niko ne može parkirati - prijavite to kao "Zatvoreno".', // ramp explanation
    reportStatus: 'Kakvo je stanje parkinga ovdje sada?', // legend of the report buttons
    loginToReport: 'Prijavite se da biste prijavili stanje parkinga.', // for guests
    reportSent: 'Hvala! Vaša prijava je aktivna 30 minuta.', // confirmation
    details: 'Detalji zone', // link to the zone page
    reportProblem: 'Prijavi problem ovdje', // link to the problem form
    openProblems: 'Otvoreni problemi', // label
  }, // end of panel
  zone: { // zone page
    title: 'Detalji zone', // heading when the name is unknown
    notFound: 'Ova zona ne postoji.', // 404 text
    backToMap: 'Nazad na kartu', // link
    activeReports: 'Aktivne prijave (zadnjih 30 minuta)', // heading
    noReports: 'Nema aktivnih prijava. Stanje je nepoznato.', // empty list
    reportedBy: 'Nivo povjerenja prijavitelja: {level}', // per report
    expiresIn: 'ističe za {n} min', // per report
    howStatus: 'Stanje se računa iz aktivnih prijava. Prijave korisnika s većim povjerenjem vrijede više, a novije prijave vrijede više od starijih; kod izjednačenja odlučuje najnovija prijava. Planirano zatvaranje rampe uvijek se prikazuje kao "Zatvoreno".', // explanation
  }, // end of zone
  report: { // problem report form
    title: 'Prijavi problem', // heading
    intro: 'Prijavite problem sa samim mjestom, npr. blokirano mjesto za osobe s invaliditetom, pokvaren automat ili znak koji nedostaje. Prijave idu općini.', // text under the heading (2.3: places, not people)
    zone: 'Zona', // label
    chooseZone: 'Odaberite zonu', // empty option
    category: 'Koji je problem?', // label
    accessibleGroup: 'Mjesta za osobe s invaliditetom', // option group
    priceGroup: 'Cijene i znakovi', // option group
    otherGroup: 'Ostalo', // option group
    description: 'Opis', // label
    descriptionHint: 'Šta se desilo i kada? Od 5 do 1000 znakova. Molimo ne unosite lične podatke.', // hint
    submit: 'Pošalji prijavu', // button
    success: 'Hvala! Vaša prijava je poslana općini.', // confirmation
    another: 'Pošalji još jednu prijavu', // button after success
  }, // end of report
  category: { // problem categories
    accessible_blocked: 'Mjesto za osobe s invaliditetom blokirano', // category
    broken_meter: 'Pokvaren automat / parking sat', // category
    missing_sign: 'Nedostaje ili nejasan znak', // category
    unclear_pricing: 'Nejasne cijene', // category
    other: 'Drugi problem', // category
  }, // end of category
  problemStatus: { // problem handling statuses
    open: 'Otvoreno', // not handled yet
    in_progress: 'U obradi', // being handled
    resolved: 'Riješeno', // done
  }, // end of problemStatus
  profile: { // profile page
    title: 'Moj profil', // heading
    memberSince: 'Član od {date}', // registration date
    trust: 'Povjerenje', // heading
    trustPoints: 'Bodova povjerenja: {n}', // points
    trustNext: 'Još {n} bodova do nivoa "{level}"', // progress
    trustMax: 'Dostigli ste najviši nivo povjerenja.', // at the top
    trustExplain: 'Dobijate +1 bod kada se kasnija prijava drugog vozača slaže s vašom, a −1 kada kaže suprotno (slobodno naspram puno). Prijave s više povjerenja vrijede više na karti.', // explanation
    role: 'Uloga', // label
    roleDriver: 'Vozač', // role name
    roleAdmin: 'Općina / administrator', // role name
    myStatusReports: 'Moje nedavne prijave stanja', // heading
    myProblemReports: 'Moje prijave problema', // heading
    noStatusReports: 'Još niste prijavili stanje parkinga.', // empty list
    noProblemReports: 'Još niste prijavili nijedan problem.', // empty list
    active: 'aktivna', // report still counts
    expired: 'istekla', // report no longer counts
  }, // end of profile
  stats: { // statistics page
    title: 'Statistika', // heading
    intro: 'Na osnovu prijava iz zadnjih 30 dana. Otvoreni podaci za općinu i sve građane.', // text
    busiestHours: 'Najprometniji sati', // chart title
    busiestHoursDesc: 'Broj prijava po satu u danu, prema stanju.', // chart description
    avgPrice: 'Prosječna cijena po vrsti zone', // chart title
    avgPriceDesc: 'Prosječna cijena po satu u KM. Besplatne zone su uvijek 0. Zone čija cijena nije poznata nisu uračunate.', // chart description (2.4: unknown prices)
    hotspots: 'Lokacije s najviše prijavljenih problema', // chart title
    hotspotsDesc: 'Zone s najviše prijava problema (ukupno). Grafikon prikazuje prvih 10, a tabela sve.', // chart description (2.4: top 10 + full table)
    impact: 'Procijenjeni učinak', // heading
    impactDesc: 'Koliko je kruženja, goriva i CO₂ zajednica uštedjela dijeleći slobodna mjesta.', // description
    freeReports: 'Prijave "slobodno"', // tile label
    minutesSaved: 'Ušteđenih minuta kruženja', // tile label
    fuelSaved: 'Ušteđenih litara goriva', // tile label
    co2Saved: 'kg izbjegnutog CO₂', // tile label
    assumptions: 'Pretpostavke: svaka prijava "slobodno" štedi oko {min} minuta traženja; auto troši oko {fuel} L goriva po minuti kruženja; 1 L goriva proizvede oko {co2} kg CO₂. Ovo su procjene, ne mjerenja.', // explanation
    hour: 'Sat', // table column
    reports: 'Prijave', // axis title
    priceKm: 'KM / sat', // axis title
    problems: 'Prijave problema', // label
    noData: 'Još nema dovoljno podataka.', // empty chart
    tableView: 'Prikaži podatke u tabeli', // expandable table
    zone: 'Zona', // table column
    type: 'Vrsta', // table column
    zones: 'Zone', // 2.4: table column
    pricedZones: 'S poznatom cijenom', // 2.4: table column
  }, // end of stats
  admin: { // admin panel
    title: 'Administracija', // heading
    forbidden: 'Ova stranica je samo za općinu / administratora.', // for non-admins
    zones: 'Zone', // section heading
    addZone: 'Dodaj zonu', // form heading
    editZone: 'Uredi zonu', // form heading
    name: 'Naziv', // label
    lat: 'Geografska širina', // label
    lng: 'Geografska dužina', // label
    type: 'Vrsta', // label
    pricePerHour: 'Cijena po satu (KM)', // label
    priceHint: 'Ostavite prazno ako ne znate cijenu. Nikada ne nagađajte.', // 2.4: hint
    timeLimit: 'Vremensko ograničenje (minute, prazno = nije uneseno)', // label (2.4: we may not know it)
    paymentMethods: 'Načini plaćanja', // label
    isAccessible: 'Ima mjesta za osobe s invaliditetom', // checkbox
    accessibleSpots: 'Broj mjesta za osobe s invaliditetom (prazno = nepoznato)', // 2.1: label
    accessibleSpotsHint: 'Koristi se samo kada je označeno "Ima mjesta za osobe s invaliditetom".', // 2.1: hint
    hasRamp: 'Ima rampu (može biti zatvoren)', // checkbox
    save: 'Sačuvaj zonu', // button
    cancel: 'Otkaži', // button
    edit: 'Uredi', // button
    delete: 'Obriši', // button
    confirmDelete: 'Obrisati zonu "{name}"? Sve njene prijave će također biti obrisane.', // confirmation dialog
    saved: 'Zona je sačuvana.', // confirmation
    deleted: 'Zona je obrisana.', // confirmation
    pickOnMap: 'Savjet: kliknite na kartu da popunite koordinate.', // hint
    problems: 'Prijave problema', // section heading
    filterStatus: 'Prikaži', // label of the filter
    all: 'Sve', // filter option
    date: 'Datum', // column
    zone: 'Zona', // column
    category: 'Kategorija', // column
    description: 'Opis', // column
    reporter: 'Prijavitelj', // column
    status: 'Status', // column
    statusUpdated: 'Status je ažuriran.', // confirmation
    noProblems: 'Nema prijava problema.', // empty table
    export: 'Mjesečni izvještaj za općinu', // section heading
    exportDesc: 'Preuzmite CSV datoteku (otvara se u Excelu / LibreOfficeu).', // description
    month: 'Mjesec', // label
    exportProblems: 'Preuzmi prijave problema (CSV)', // button
    exportZones: 'Preuzmi statistiku zona (CSV)', // button
    actions: 'Akcije', // column
    rampSchedule: 'Raspored rampe', // 2.1: section heading
    scheduleHint: 'Sedmični termini kada je rampa spuštena (vrijeme u Sarajevu). Dok termin traje, zona se automatski prikazuje kao "Zatvoreno".', // 2.1: explanation
    overnightHint: 'Zatvaranje preko ponoći treba dva unosa, npr. 22:00–24:00 i 00:00–06:00.', // 2.1: hint
    rampZone: 'Zona s rampom', // 2.1: label
    noRampZones: 'Nijedna zona još nema rampu. Prvo označite "Ima rampu" kod neke zone.', // 2.1: empty state
    weekday: 'Dan', // 2.1: label
    startsAt: 'Od', // 2.1: label
    endsAt: 'Do (24:00 = ponoć)', // 2.1: label
    note: 'Napomena (nije obavezna)', // 2.1: label
    addEntry: 'Dodaj zatvaranje', // 2.1: button
    entryAdded: 'Zatvaranje je dodano.', // 2.1: confirmation
    entryDeleted: 'Zatvaranje je obrisano.', // 2.1: confirmation
    noEntries: 'Nema planiranih zatvaranja za ovu zonu.', // 2.1: empty list
    deleteEntry: 'Obriši zatvaranje {entry}', // 2.1: accessible button name
    confirmDeleteEntry: 'Obrisati zatvaranje {entry}?', // 2.1: confirmation dialog
    alerts: 'Obavještenja', // 2.1: section heading
    alertHint: 'Prikazuje se na svakoj stranici od 7 dana prije početka do kraja. Napišite ga na jeziku (jezicima) na kojem želite da ga ljudi čitaju.', // 2.1: explanation
    alertMessage: 'Poruka', // 2.1: label
    alertZone: 'Zona (nije obavezna)', // 2.1: label
    noZone: 'Bez određene zone', // 2.1: option
    alertStart: 'Početak', // 2.1: label
    alertEnd: 'Kraj', // 2.1: label
    addAlert: 'Objavi obavještenje', // 2.1: button
    alertAdded: 'Obavještenje je objavljeno.', // 2.1: confirmation
    alertDeleted: 'Obavještenje je obrisano.', // 2.1: confirmation
    noAlerts: 'Nema obavještenja.', // 2.1: empty table
    alertPeriod: 'Period', // 2.1: column
    alertState: 'Stanje', // 2.1: column
    stateActive: 'Aktivno sada', // 2.1: state
    stateUpcoming: 'Uskoro', // 2.1: state
    stateEnded: 'Završeno', // 2.1: state
    deleteAlert: 'Obriši obavještenje: {message}', // 2.1: accessible button name
    confirmDeleteAlert: 'Obrisati ovo obavještenje?', // 2.1: confirmation dialog
  }, // end of admin
  auth: { // login / register
    loginTitle: 'Prijava', // heading
    registerTitle: 'Napravi račun', // heading
    name: 'Ime', // label
    email: 'E-mail', // label
    password: 'Lozinka', // label
    passwordHint: 'Najmanje 8 znakova.', // hint
    loginButton: 'Prijavi se', // button
    registerButton: 'Napravi račun', // button
    noAccount: 'Nemate račun?', // text before the register link
    haveAccount: 'Već imate račun?', // text before the login link
    demoHint: 'Demo: amra@example.com / Demo1234!', // demo credentials
  }, // end of auth
  about: { // about page
    title: 'O aplikaciji ImalMjesta', // heading
    lead: 'ImalMjesta pomaže vozačima da pronađu parking na Ilidži, koristeći informacije koje dijele drugi vozači.', // intro
    whyTitle: 'Zašto je to važno', // heading
    why1: 'Manje kruženja: kada znate gdje ima slobodno mjesto, vozite pravo tamo.', // reason
    why2: 'Manje goriva i CO₂: svaka minuta traženja troši gorivo i zagađuje zrak u naselju.', // reason
    why3: 'Pravednije cijene: cijene, vremenska ograničenja i načini plaćanja vidljivi su prije parkiranja, a svako može prijaviti nejasne cijene ili znakove koji nedostaju.', // reason
    why4: 'Bolja pristupačnost: mjesta za osobe s invaliditetom prikazana su posebno, a blokirano mjesto za osobe s invaliditetom može se prijaviti općini.', // reason
    howTitle: 'Kako radi', // heading
    how1: 'Vozači prijavljuju da li je zona slobodna, s gužvom ili puna. Svaka prijava vrijedi 30 minuta, a zatim istekne.', // step
    how2: 'Ako više ljudi prijavi, aplikacija kombinuje njihove prijave. Prijave vozača koji su često u pravu vrijede više, a svježe prijave vrijede više od starijih.', // step
    how3: 'Kada parkirate, pritisnite "Parkiram ovdje" i recite koliko je puno. Kada odlazite, pritisnite "Upravo odlazim", da drugi znaju da će se mjesto osloboditi.', // 2.7: step
    how4: 'Općina vidi statistiku i prijave problema, planira zatvaranja rampe, objavljuje obavještenja i može preuzeti mjesečni izvještaj.', // step
    noAccountTitle: 'Korisno i bez računa', // 2.1: heading
    noAccount1: 'Karta uživo s trenutnim ažuriranjima, upute za vožnju, "Najbolje mjesto sada" i uobičajena zauzetost za svaki sat.', // 2.1: list item
    noAccount2: 'Favoriti, gdje ste parkirali i parking tajmer s podsjetnikom - čuvaju se samo u vašem pregledniku.', // 2.1: list item
    noAccount3: 'Tamni način i veći tekst u meniju "Prikaz".', // 2.1: list item
    newTitle: 'Novo u verziji 2.7', // 2.7: heading
    new1: '"Parkiram ovdje": jedno dugme čuva gdje ste parkirali i pita koliko je puno. Dovoljan je jedan dodir.', // 2.7: list item
    new2: '"Upravo odlazim": javlja drugima da se mjesto oslobađa i završava vaše parkiranje i tajmer.', // 2.7: list item
    new3: 'Što više vozača koristi ova dva dugmeta, to manje mjesta pokazuje "Nepoznato".', // 2.7: list item
    sourceTitle: 'Odakle dolaze zone', // 2.4: heading
    sourceText: 'Zone oko IUS-a unio je projektni tim. Ostale dolaze s OpenStreetMapa (© OpenStreetMap saradnici), a podaci su preuzeti 21. decembra 2026. Projektni tim poznaje mjesta na Pejtonu, Lužanima, oko terminala i u Sokolović-koloniji, ali nije svugdje provjerio cijene i pravila. Ono što ne znamo prikazano je kao "nije poznato" ili "nije uneseno".', // 2.4: text
    moreTitle: 'Šta još može', // 2.4: heading for the 2.2 features
    more1: '"Obavijesti me kad bude slobodno": poruka čim praćena zona bude prijavljena kao slobodna (dok je ImalMjesta otvorena u kartici).', // 2.2: list item
    more2: 'Prognoza dolaska: kakvo će stanje vjerovatno biti za 10 do 60 minuta, i zašto.', // 2.2: list item
    more3: 'Vrijeme hoda do IUS-a, kako i gdje platiti, i automati na karti.', // 2.2: list item
    more4: 'Prijava s karte jednim dodirom, i potvrda "I dalje slobodno?" još jednim.', // 2.2: list item
    more5: 'Pretraga zona po nazivu ili području i prečice na tastaturi na karti (mogu se isključiti u meniju "Prikaz").', // 2.2: list item
    more6: 'Za općinu: današnji pregled i karta problema.', // 2.2: list item (2.3: no photos)
    trustTitle: 'Bodovi povjerenja', // heading
    trustText: 'Dobijate bod kada drugi vozač kasnije potvrdi vašu prijavu, a gubite ga kada prijavi suprotno. Tako informacije ostaju poštene bez ručne provjere.', // text
    privacyTitle: 'Vaši podaci', // heading
    privacyText: 'Drugi korisnici nikada ne vide vaše ime uz prijave - samo vaš nivo povjerenja. Favoriti, tajmer i postavke prikaza nikada ne napuštaju vaš preglednik.', // text
    limitsTitle: 'Ograničenja', // heading
    limitsText: 'Informacije dolaze od ljudi, pa mogu biti netačne ili zastarjele. Uvijek poštujte saobraćajne znakove.', // text
  }, // end of about
  search: { // 2.2: search zones by name
    label: 'Pretraži zone po nazivu ili području', // label of the search field (2.4: + area)
    placeholder: 'npr. IUS ili Pejton', // example inside the empty field
    hint: 'Kvačice nisu obavezne: "cengic" pronalazi "Čengić".', // how the search works
  }, // end of search
  area: { // 2.4: parts of Ilidža
    label: 'Područje', // label of the filter, the details and the table column
    all: 'Cijela Ilidža', // no area filter
    formLabel: 'Područje Ilidže (prazno = nije uneseno)', // label in the zone form
    formHint: 'Vozači mogu filtrirati po njemu. Koristite isti naziv za zone u istom području.', // hint in the zone form
  }, // end of area
  cluster: { // 2.4: numbered circle on the map
    label: 'Broj zona ovdje: {n} ({list}). Uvećaj', // accessible name, e.g. "Broj zona ovdje: 3 (Slobodno: 1, Nepoznato: 2). Uvećaj"
  }, // end of cluster
  offline: { // 2.4: no connection
    banner: 'Niste povezani s internetom. Prikazano stanje može biti zastarjelo.', // message under the header
    old: '(možda zastarjelo)', // after a status
    reporting: 'Za prijavljivanje je potrebna internetska veza.', // next to the report buttons
    noData: 'Zone se ne mogu učitati. Prikazat će se kada se veza vrati.', // the app was opened offline
  }, // end of offline
  walk: { // 2.2: walking time to the university
    label: 'Pješice do IUS-a', // label in the zone details
    minutes: 'oko {n} min', // e.g. "about 4 min"
    short: '{n} min do IUS-a', // in the zone list
    estimate: '(procjena)', // for screen readers
    hint: 'Vrijeme hoda do glavnog ulaza IUS-a je procjena: udaljenost zračnom linijom plus 30 %, brzinom 5 km/h.', // how it is estimated
  }, // end of walk
  pay: { // 2.2: payment information and places to pay
    howTitle: 'Kako platiti', // label of the payment note
    whereTitle: 'Gdje platiti', // heading of the list of places
    pointDefault: 'Automat {n}', // a place without a note
    fromZone: '{distance} od zone', // distance of a place
    walkThere: 'Upute za hodanje', // link to Google Maps
    mapLabel: 'Mjesto plaćanja ({zone})', // tooltip on the map
    legend: 'Mjesto plaćanja (automat)', // legend entry
    adminTitle: 'Mjesta plaćanja', // admin section heading
    adminHint: 'Automati, kiosci i druga mjesta gdje vozači mogu platiti. Vozači ih vide na karti i u detaljima zone.', // admin explanation
    pickHint: 'Kliknite na kartu da popunite poziciju. Mjesto plaćanja mora biti najviše 2 km od svoje zone.', // admin hint
    note: 'Napomena (neobavezno)', // label
    notePlaceholder: 'npr. pored glavnog ulaza', // example
    add: 'Dodaj mjesto plaćanja', // button
    added: 'Mjesto plaćanja dodano.', // confirmation
    deleted: 'Mjesto plaćanja obrisano.', // confirmation
    delete: 'Obriši mjesto plaćanja: {name}', // accessible button name
    confirmDelete: 'Obrisati mjesto plaćanja "{name}"?', // confirmation dialog
    listTitle: 'Mjesta plaćanja: {zone}', // heading of the admin list
    none: 'Još nema unesenih mjesta plaćanja.', // empty list
    mapRegion: 'Karta za postavljanje mjesta plaćanja', // name of the admin map region
    noteLabel: 'Kako platiti (neobavezno)', // label in the zone form
    noteHint: 'Prikazuje se vozačima, npr. "1 KM po satu, gotovinom ili karticom na automatu kod ulaza". Najviše 300 znakova.', // hint in the zone form
  }, // end of pay
  forecast: { // 2.2: arrival forecast
    label: 'Stići ću za', // label of the select
    minutes: '{n} minuta', // an option
    result: 'Za {n} minuta će vjerovatno biti:', // text before the badge
    unknown: 'Još ne možemo reći kakvo će stanje biti za {n} minuta.', // no forecast
    basisSchedule: 'U to vrijeme važi planirano zatvaranje rampe (do {time}).', // why: schedule
    basisCurrent: 'Na osnovu trenutnih prijava.', // why: current status
    basisTypical: 'Na osnovu {n} ranijih prijava ({day}, oko {hour}, posljednjih {weeks} sedmica).', // why: typical
    basisNone: 'Nema dovoljno prijava za prognozu. Provjerite ponovo bliže dolasku.', // why: nothing
    failed: 'Prognoza trenutno nije dostupna.', // request failed
  }, // end of forecast
  watch: { // 2.2: notify me when free
    button: 'Obavijesti me kad bude slobodno', // the toggle button
    hint: 'Radi dok je ImalMjesta otvorena u nekoj kartici. Račun nije potreban.', // when it works
    activeHint: 'Uključeno: dobit ćete poruku ovdje (i sistemsku obavijest ako ste je dozvolili) čim neko prijavi da je zona slobodna. Radi dok je ImalMjesta otvorena u nekoj kartici.', // when on
    blocked: 'Sistemske obavijesti su blokirane u ovom pregledniku, pa ćete vidjeti samo poruku na stranici.', // permission denied
    started: 'Javit ćemo vam kada {name} bude prijavljena kao slobodna.', // confirmation
    stopped: 'Nema više obavijesti za {name}.', // switched off
    alreadyFree: '{name} je upravo prijavljena kao slobodna.', // nothing to wait for
    limit: 'Možete pratiti najviše {n} zona istovremeno.', // limit reached
    nowFree: '{name} je sada prijavljena kao slobodna.', // the notification text
  }, // end of watch
  confirm: { // 2.2: one-tap confirmation of the current status
    free: 'I dalje slobodno? Potvrdi', // free zone
    crowded: 'I dalje gužva? Potvrdi', // crowded zone
    full: 'I dalje puno? Potvrdi', // full zone
    closed: 'I dalje zatvoreno? Potvrdi', // closed zone
  }, // end of confirm
  quick: { // 2.2: quick-report popup on the map
    details: 'Svi detalji', // opens the side panel
  }, // end of quick
  shortcuts: { // 2.2: keyboard shortcuts on the map
    button: 'Prečice na tastaturi', // button that opens the list
    title: 'Prečice na tastaturi', // dialog heading
    intro: 'Rade na stranici s kartom kada ne pišete u neko polje. Možete ih isključiti u meniju "Prikaz".', // when they work
    search: 'Pretraži zone po nazivu ili području', // "/"
    best: 'Pronađi najbolje mjesto sada', // "b"
    favorites: 'Samo moji favoriti uključeno / isključeno', // "f"
    nearMe: 'Obavještenja u blizini uključeno / isključeno', // "n"
    refresh: 'Osvježi sada', // "r"
    help: 'Prikaži ovaj spisak', // "?"
    close: 'Zatvori', // close button
  }, // end of shortcuts
  guide: { // 2.2: first-visit guide
    progress: 'Korak {n} od {total}', // e.g. "Step 1 of 3"
    step1Title: 'Pronađite slobodno mjesto', // screen 1 heading
    step1Text: 'Karta pokazuje koliko je svaka zona puna, prema prijavama vozača u posljednjih 30 minuta. Odaberite oznaku da vidite zonu i, kada ste prijavljeni, jednim dodirom prijavite šta vidite.', // screen 1 text
    step2Title: 'Isplanirajte dolazak', // screen 2 heading
    step2Text: 'U detaljima zone vidite kako i gdje se plaća, koliko traje hod do IUS-a (za zone u blizini) i kakvo će stanje vjerovatno biti kada stignete. "Obavijesti me kad bude slobodno" javlja kada se puna zona oslobodi.', // screen 2 text
    step3Title: 'Korisno i bez računa', // screen 3 heading
    step3Text: 'Favoriti, parking tajmer, tamni način i veći tekst rade bez računa i ostaju u ovom pregledniku. Napravite račun da biste prijavljivali stanje i probleme.', // screen 3 text
    skip: 'Preskoči', // close the guide
    back: 'Nazad', // previous screen
    next: 'Dalje', // next screen
    finish: 'Počnite koristiti ImalMjesta', // last screen
    reopen: 'Kako radi ImalMjesta (kratki vodič)', // link in the footer and on the About page
  }, // end of guide
  dashboard: { // 2.2: admin dashboard
    title: 'Današnji pregled', // heading
    intro: 'Od ponoći (sarajevsko vrijeme). Ažurira se samo.', // explanation
    reportsToday: 'Prijave stanja danas', // tile
    reportersToday: 'Vozači koji su danas prijavili', // tile
    activeReports: 'Aktivne prijave sada', // tile
    openProblems: 'Otvoreni problemi', // tile
    inProgress: 'Problemi u obradi', // tile
    problemsToday: 'Problemi prijavljeni danas', // tile
    leavingToday: 'Obavještenja "Upravo odlazim" danas', // tile
    activeAlerts: 'Aktivna i predstojeća obavještenja', // tile
    busiest: 'Najprometnija zona danas', // heading
    busiestCount: '(prijava: {n})', // number of reports
    noReportsToday: 'Danas još nema prijava.', // nobody reported
    byStatus: 'Zone po stanju trenutno', // heading
    avoid: 'Trenutno pune ili zatvorene', // heading
    noneAvoid: 'Trenutno nijedna.', // empty list
    toProblems: 'Idi na prijave problema', // link
    showRest: 'Prikaži još {n}', // 2.4: folded part of a long list
  }, // end of dashboard
  problemMap: { // 2.2: problem map (admin)
    title: 'Karta problema', // heading
    intro: 'Gdje se prijavljuju problemi. Pomaže da se vidi gdje su mjesta za osobe s invaliditetom često blokirana ili gdje znakovi i automati trebaju pažnju.', // explanation
    group: 'Problemi', // label
    group_accessible: 'Mjesta za osobe s invaliditetom', // option
    group_pricing: 'Cijene, znakovi i automati', // option
    group_all: 'Svi problemi', // option
    period: 'Period', // label
    lastDays: 'Posljednjih {n} dana', // option
    mapLabel: 'Karta prijava problema', // name of the map region
    legend: 'Veći krug = više prijava. Crveno = neke još nisu riješene; sivo = sve su riješene.', // how to read it
    caption: '{group}, posljednjih {n} dana', // table caption
    total: 'Prijave', // column
    unresolved: 'Neriješene', // column
    summary: '{zone}: prijava {total}, neriješenih {open}', // tooltip
    none: 'Nema prijava u ovom periodu.', // empty table
  }, // end of problemMap
  form: { // field error reasons (keys match the API's reasons)
    required: 'Ovo polje je obavezno.', // empty required field
    too_short: 'Ovo je prekratko.', // text too short
    too_long: 'Ovo je predugo.', // text too long
    invalid_email: 'Unesite ispravnu e-mail adresu.', // bad e-mail
    not_a_number: 'Unesite broj.', // not a number
    not_an_integer: 'Unesite cijeli broj.', // decimals not allowed
    too_small: 'Vrijednost je premala.', // below the minimum
    too_large: 'Vrijednost je prevelika.', // above the maximum
    invalid_choice: 'Odaberite ispravnu opciju.', // not in the list
    invalid: 'Vrijednost nije ispravna.', // generic
    free_zone_has_price: 'Besplatna zona ne može imati cijenu.', // price on a free zone
    unknown_zone_has_price: 'Ako znate cijenu, odaberite vrstu "Naplatni parking".', // 2.5: price on a zone with an unknown type
    closed_not_allowed: 'Samo parkinzi s rampom mogu biti prijavljeni kao zatvoreni.', // closed without a ramp
    invalid_time: 'Unesite vrijeme u obliku 14:00.', // 2.1: bad time
    invalid_date: 'Unesite ispravan datum i vrijeme.', // 2.1: bad date
    end_before_start: 'Kraj mora biti nakon početka.', // 2.1: reversed period
    in_the_past: 'Kraj je već prošao.', // 2.1: period already over
    too_long_period: 'Obavještenje može trajati najviše 90 dana.', // 2.1: period too long
    too_far: 'Ova pozicija je više od 2 km od zone.', // 2.2: place to pay too far away
    errorSummary: 'Molimo ispravite označena polja.', // summary at the top of a form
  }, // end of form
  errors: { // error codes from the API
    UNAUTHORIZED: 'Prvo se prijavite.', // 401
    FORBIDDEN: 'Nemate dozvolu za ovo.', // 403
    NOT_FOUND: 'Nije pronađeno.', // 404
    VALIDATION_ERROR: 'Neka polja nisu ispravna.', // 400
    BAD_REQUEST: 'Zahtjev nije ispravan.', // 400 from Express
    INVALID_JSON: 'Zahtjev nije ispravan.', // 400 bad JSON
    INVALID_REFERENCE: 'Povezani zapis ne postoji.', // 400 foreign key
    ALREADY_EXISTS: 'Ovaj zapis već postoji.', // 409
    PAYLOAD_TOO_LARGE: 'Zahtjev je prevelik.', // 413
    EMAIL_TAKEN: 'Ovaj e-mail je već registrovan.', // 409
    WRONG_CREDENTIALS: 'Pogrešan e-mail ili lozinka.', // 401
    REPORT_COOLDOWN: 'Već ste prijavili ovu zonu. Ponovo možete za 5 minuta.', // 429
    TOO_MANY_REQUESTS: 'Previše zahtjeva. Sačekajte trenutak.', // 429
    TOO_MANY_LOGIN_ATTEMPTS: 'Previše pogrešnih pokušaja za ovaj račun. Pokušajte ponovo za 15 minuta.', // 2.6: 429 on the login page
    TOO_MANY_LISTENERS: 'Ažuriranja uživo su trenutno zauzeta. Karta se i dalje osvježava svakih 30 sekundi.', // 2.1: 503
    NO_RAMP: 'Ova zona nema rampu.', // 2.1: 400
    TOO_MANY_ENTRIES: 'Ova zona već ima najveći broj unosa.', // 2.1: 400 (2.2: also places to pay)
    NETWORK: 'Server nije dostupan. Provjerite vezu.', // no connection
    SERVER_ERROR: 'Nešto nije u redu. Pokušajte ponovo.', // 500
    generic: 'Nešto nije u redu.', // anything else
  }, // end of errors
  notFound: { // 404 page
    title: 'Stranica nije pronađena', // heading
    text: 'Stranica koju tražite ne postoji ili je premještena.', // text
  }, // end of notFound
}; // end of bs

export default bs; // used by I18nContext.jsx
