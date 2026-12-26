/**
 * MapPage.jsx - the map page ("/"): filters, 2.1 "Best spot now", the
 * Leaflet map, the zone panel, "leaving now" notices, accessible zones and
 * the full zone list.
 *
 * Data: reloads instantly when the server announces a change (2.1 live
 * updates) and also every 30 seconds as a fallback.
 * 2.1 also adds favourites (filter, star buttons, listed first, star on the
 * marker) and the live-updates indicator.
 * 2.2 adds: search by name, places to pay on the map, a quick-report popup
 * on every marker, the walking time in the lists, and keyboard shortcuts
 * (/ b f n r ?) that can be switched off in the "Display" menu.
 * 2.4 adds: the area filter, all of Ilidža at the start, grouped markers
 * (components/ZoneLayer.jsx), a phone layout (full-height map first, buttons
 * under it, details as a bottom sheet) and honest statuses while offline.
 *
 * Uses: client/src/components/FavoriteButton.jsx, client/src/components/ShortcutHelp.jsx,
 *    client/src/components/StatusBadge.jsx, client/src/components/ZoneDetails.jsx,
 *    client/src/components/ZoneLayer.jsx, client/src/components/mapConfig.js,
 *    client/src/context/AuthContext.jsx, client/src/context/ConnectionContext.jsx,
 *    client/src/context/FavoritesContext.jsx, client/src/context/LiveUpdatesContext.jsx,
 *    client/src/context/SettingsContext.jsx, client/src/context/ToastContext.jsx,
 *    client/src/hooks/useFormat.js, client/src/hooks/useMediaQuery.js,
 *    client/src/hooks/usePageTitle.js, client/src/hooks/usePolling.js,
 *    client/src/hooks/useZoneActions.js, client/src/i18n/I18nContext.jsx,
 *    client/src/services/api.js, client/src/utils/bestSpot.js, client/src/utils/cluster.js,
 *    client/src/utils/offline.js, client/src/utils/search.js, client/src/utils/walking.js,
 *    client/src/utils/whenStill.js
 * Used by: client/src/App.jsx
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'; // tools of React for components. useCallback = remembers a function, useEffect = does something after drawing, useMemo = remembers a calculated result, useRef = a box that keeps its content, useState = keeps a value between two drawings
import { MapContainer, TileLayer, CircleMarker, Tooltip, useMap } from 'react-leaflet'; // React wrappers for Leaflet. MapContainer = the map, TileLayer = the pictures of the map, CircleMarker = a circle on the map, Tooltip = a small text at the mouse, useMap = the map object of Leaflet
import L from 'leaflet'; // Leaflet itself (for bounds). without { } = the main thing ("export default") of that file
import { zones as zonesApi, leaving as leavingApi, payPoints as payPointsApi } from '../services/api.js'; // the API (2.2: + places to pay). "a as b" = use it here under the name b. import { a } from file = take the part with the name a out of that file
import { useI18n } from '../i18n/I18nContext.jsx'; // the texts in Bosnian and English
import { useAuth } from '../context/AuthContext.jsx'; // who is logged in
import { useToast } from '../context/ToastContext.jsx'; // small messages at the bottom of the screen
import { useFavorites } from '../context/FavoritesContext.jsx'; // 2.1: favourites
import { useLiveConnected, useLiveEvent } from '../context/LiveUpdatesContext.jsx'; // 2.1: live updates
import { useSettings } from '../context/SettingsContext.jsx'; // 2.2: are keyboard shortcuts on?
import useFormat from '../hooks/useFormat.js'; // functions that write times, prices, distances and errors as text (client/src/hooks/useFormat.js)
import usePageTitle from '../hooks/usePageTitle.js'; // writes the title of the browser tab
import usePolling from '../hooks/usePolling.js'; // loads the data again regularly, in case the live connection is down
import useMediaQuery, { PHONE_QUERY } from '../hooks/useMediaQuery.js'; // 2.4: phone or wide screen
import { useOnline, useOnReconnect } from '../context/ConnectionContext.jsx'; // 2.4: online / offline
import useZoneActions from '../hooks/useZoneActions.js'; // sends reports and notices
import ZoneDetails from '../components/ZoneDetails.jsx'; // the panel content
import FavoriteButton from '../components/FavoriteButton.jsx'; // 2.1: star button
import { StatusBadge, AccessTag } from '../components/StatusBadge.jsx'; // status pill
import ZoneLayer from '../components/ZoneLayer.jsx'; // 2.4: markers, groups and places to pay
import ShortcutHelp from '../components/ShortcutHelp.jsx'; // 2.2: list of keyboard shortcuts
import { ILIDZA_CENTER, ILIDZA_ZOOM, IUS_CENTER, TILE_URL, TILE_ATTRIBUTION } from '../components/mapConfig.js'; // map settings (2.4: + the start position)
import { findBestSpot } from '../utils/bestSpot.js'; // 2.1: "best spot now"
import { matchesSearch } from '../utils/search.js'; // 2.2: search by name
import { walkToIus } from '../utils/walking.js'; // 2.2: walking time to the university (2.4: only near it)
import { zoomToSeparate } from '../utils/cluster.js'; // 2.4: zoom in until a zone has its own marker
import { whenStill } from '../utils/whenStill.js'; // 2.4: wait for a running zoom animation
import { withoutExpiredStatus } from '../utils/offline.js'; // 2.4: old reports do not count

const POLL_INTERVAL_MS = 30_000; // 30_000 milliseconds; only needed if the live connection is down. const = a name whose value is set once
const LIVE_DEBOUNCE_MS = 400; // milliseconds
const ALL_TYPES = ['free', 'paid', 'private', 'unknown']; // the checkboxes of the filter are made of them
const DEFAULT_FILTERS = { types: ALL_TYPES, accessible: false, maxPrice: '', area: '', favorites: false, search: '' }; // the same as "Reset"
const PRICE_OPTIONS = [ // value = what is sent to the server, label = what the user sees
  { value: '0', label: '0 KM' }, // 0 = costs nothing
  { value: '0.5', label: '0,50 KM' }, // half a mark
  { value: '1', label: '1,00 KM' }, // one mark
  { value: '1.5', label: '1,50 KM' }, // one and a half
  { value: '2', label: '2,00 KM' }, // two marks
  { value: '3', label: '3,00 KM' }, // three marks
]; // end of PRICE_OPTIONS: ] ends the list, the semicolon ends the command
const IUS_ORIGIN = { lat: IUS_CENTER[0], lng: IUS_CENTER[1] }; // mapConfig.js has the two numbers as a list, bestSpot.js needs them as an object
const LEGEND = [['free', '✓'], ['crowded', '◐'], ['full', '✕'], ['closed', '⊘'], ['unknown', '?']]; // pairs, drawn at the bottom of the page

// ---------------------------------------------------------------------------
// Map helpers
// ---------------------------------------------------------------------------

/**
 * On first load, zoom so that every zone is visible (also on small phones).
 * 2.4: do it again when another area was chosen.
 * @param {{zones: object[], area: string}} props the zones, and the area filter they were loaded with
 */
function FitToZones({ zones, area }) { // draws nothing, it only moves the map. ({ a, b }) = the function gets one object and takes these parts out of it
  const map = useMap(); // useMap() works only inside a <MapContainer>
  const fitted = useRef(null); // a box that remembers something without drawing again. useRef = a box whose content (.current) stays the same between two drawings
  useEffect(() => { // an effect, because it works with the real map. useEffect runs this function after drawing; the list at its end says when to run it again. (x) => y = a short function: it gets x and gives back y
    if (fitted.current === area || zones.length === 0) return; // otherwise the map would jump back every 30 seconds, while the user is looking at something. || = or. === = is exactly the same
    fitted.current = area; // remembered before the move
    whenStill(map, () => { // client/src/utils/whenStill.js: Leaflet ignores a move while it is still zooming
      map.fitBounds(L.latLngBounds(zones.map((z) => [z.lat, z.lng])), { padding: [40, 40], maxZoom: 17 }); // the smallest rectangle around all zones, with 40 pixels of space, but not closer than zoom 17. .map() makes a new list by doing something with every element
    }); // end of whenStill: } ends the function, ) ends whenStill(, the semicolon ends the command
  }, [zones, area, map]); // runs when one of these changes
  return null; // null draws nothing. return = the result of the function
} // end of FitToZones: } ends the function FitToZones

/**
 * Keep the selected zone in view. 2.4: zoom in if its marker is inside a
 * group, and on phones keep it above the bottom sheet.
 * @param {{zone: object|null, zones: object[], isPhone: boolean}} props the selected zone, all zones shown, phone layout?
 */
function PanToZone({ zone, zones, isPhone }) { // draws nothing, it only moves the map
  const map = useMap(); // useMap() works only inside a <MapContainer>
  const id = zone?.id; // undefined if no zone is chosen. ?. = stop without an error if the part before it is missing
  useEffect(() => { // an effect, because it works with the real map
    if (!zone) return undefined; // undefined = there is nothing to clean up. ! = not. if (condition) = do it only when the condition is true
    return whenStill(map, () => { // whenStill gives back a function that takes the wish back; React calls it when another zone is chosen
      map.invalidateSize(); // Leaflet has to measure its size again
      const zoom = zoomToSeparate(zones, zone.id, map.getZoom()); // client/src/utils/cluster.js calculates the smallest zoom at which the zone is not in a circle
      let hidden = 0; // stays 0 on wide screens, where the panel stands next to the map. let = a name whose value may change later
      const sheet = isPhone ? document.querySelector('.zone-panel') : null; // querySelector finds an element of the page by its CSS class. a ? b : c = if a is true take b, otherwise c
      if (sheet) { // null if there is no such element
        map.getContainer().scrollIntoView({ block: 'start' }); // block: 'start' = to the upper edge of the screen
        const box = map.getContainer().getBoundingClientRect(); // the position in pixels, measured from the upper left corner of the window
        const top = window.innerHeight - sheet.offsetHeight; // the height of the window minus the height of the sheet
        hidden = Math.min(box.height * 0.8, Math.max(0, box.bottom - top)); // Math.max = never negative, Math.min = at most 80 percent of the map
      } // end of the sheet check: } ends the "if" part
      const target = map.project([zone.lat, zone.lng], zoom).add([0, hidden / 2]); // project turns degrees into pixels, so half of the hidden height can be added
      map.setView(map.unproject(target, zoom), zoom); // unproject turns the pixels back into degrees
    }); // end of whenStill: } ends the function, ) ends whenStill(, the semicolon ends the command
  }, [id, map]); // on purpose not "zone" and "zones": they are new after every reload, and the map would jump
  return null; // null draws nothing
} // end of PanToZone: } ends the function PanToZone

/**
 * Leaflet only notices window resizes. Opening or closing the side panel
 * changes the map's width without one, so watch the container itself.
 */
function KeepMapSized() { // draws nothing, it only watches
  const map = useMap(); // useMap() works only inside a <MapContainer>
  useEffect(() => { // an effect, because it works with the real map
    if (typeof ResizeObserver === 'undefined') return undefined; // the browser does not have this tool; undefined = nothing to clean up. typeof = which kind of value is it?
    const observer = new ResizeObserver(() => map.invalidateSize()); // Leaflet measures its size again. new = make a new object of this kind
    observer.observe(map.getContainer()); // the <div> that contains the map
    return () => observer.disconnect(); // React calls this function when the map disappears
  }, [map]); // only for another map
  return null; // null draws nothing
} // end of KeepMapSized: } ends the function KeepMapSized

// ---------------------------------------------------------------------------
// Lists
// ---------------------------------------------------------------------------

/**
 * One zone in a list: a button that opens the panel, and (2.1) a star
 * button next to it. They are siblings, because a button may not contain
 * another button.
 * @param {{zone: object, onOpen: Function}} props the zone and the open function
 */
function ZoneListItem({ zone, onOpen }) { // used for the accessible zones and for "All zones"
  const { t } = useI18n(); // 2.2: translate function. const { a, b } = x takes the parts a and b out of the object x
  const { timeAgo, formatPrice } = useFormat(); // functions that write times, prices, distances and errors as text (client/src/hooks/useFormat.js)
  const walkMin = walkToIus(zone); // client/src/utils/walking.js
  return ( // the list item
    <li className="zone-list__row">{/* button + star side by side. <li> = one line of a list. className = the name(s) under which the CSS files describe the look: .zone-list__row is in components.css */}
      <button type="button" className="zone-list__item" onClick={(e) => onOpen(zone.id, e.currentTarget)}>{/* e.currentTarget is the button itself; it gets the focus back when the panel closes. <button> = something to press; type="button" keeps it from sending a form. onClick = the function that runs after a click */}
        <span className="zone-list__name">{/* name line. <span> = a small piece inside a line */}
          {zone.isAccessible && <span aria-hidden="true">♿ </span>}{/* wheelchair symbol. condition && something = draw it only if the condition is true. aria-hidden = screen readers skip it */}
          {zone.name}{/* the name. { } inside the tags = here JavaScript begins, and its result is shown */}
        </span>{/* end of the name: </...> closes the tag with the same name */}
        <span className="zone-list__meta">{/* details line */}
          <StatusBadge status={zone.status} current />{/* status (2.4: marked as old while offline). <StatusBadge> is our own component from StatusBadge.jsx; the names after it are the values it gets */}
          <span>{formatPrice(zone.pricePerHour)}</span>{/* price */}
          <AccessTag access={zone.access} />{/* 2.5: "Customers only" (nothing for public zones). <AccessTag> is our own component from StatusBadge.jsx; the names after it are the values it gets */}
          <span className="muted">{timeAgo(zone.lastUpdated)}</span>{/* last report */}
          {zone.area && ( // 2.4: the part of Ilidža
            <span className="muted">{/* area */}
              <span aria-hidden="true">📍 </span>{/* pin (decoration) */}
              {zone.area}{/* e.g. "Pejton" */}
            </span> // end of the area
          )}{/* end of the area check: ) ends the group, } ends the JavaScript part */}
          {walkMin !== null && ( // 2.2: walking time (2.4: only near IUS). !== = is not the same
            <span className="muted">{/* walking time */}
              <span aria-hidden="true">🚶 </span>{/* walking person (decoration) */}
              {t('walk.short', { n: walkMin })}{/* "4 min to IUS". t('name') takes the text from en.js or bs.js */}
            </span> // end of the walking time
          )}{/* end of the distance check: ) ends the group, } ends the JavaScript part */}
        </span>{/* end of the details */}
      </button>{/* end of the button */}
      <FavoriteButton zone={zone} />{/* 2.1: ☆ / ★. <FavoriteButton> is our own component from FavoriteButton.jsx; the names after it are the values it gets */}
    </li> // end of the item
  ); // end of return: ) ends what return gives back, the semicolon ends the command
} // end of ZoneListItem: } ends the function ZoneListItem

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

export default function MapPage() { // App.jsx shows it at the address /. export default = the main thing of this file; it is imported without { }
  const { t } = useI18n(); // t('name') gives a text in the chosen language (client/src/i18n/I18nContext.jsx)
  const { user } = useAuth(); // the user (or null)
  const showToast = useToast(); // showToast(text, type) shows a small message at the bottom of the screen (client/src/context/ToastContext.jsx)
  const { isFavorite } = useFavorites(); // a function: isFavorite(3) is true or false
  const liveConnected = useLiveConnected(); // true or false, for the small dot "Live updates on"
  const { timeAgo, formatClock, formatDistance, errorMessage } = useFormat(); // functions that write times, prices, distances and errors as text (client/src/hooks/useFormat.js)
  const { report, leave, busy } = useZoneActions(); // from client/src/hooks/useZoneActions.js; busy is true while something is being sent
  const { shortcuts } = useSettings(); // the checkbox in the menu "Display"
  const online = useOnline(); // from ConnectionContext.jsx
  const isPhone = useMediaQuery(PHONE_QUERY); // PHONE_QUERY is "(max-width: 899px)", the same limit as in the CSS
  usePageTitle(t('map.title')); // usePageTitle writes it into the tab of the browser

  const [filters, setFilters] = useState(DEFAULT_FILTERS); // one object for all filters. useState keeps a value between two drawings: [the value, the function that changes it]; changing it draws the component again. [a, b] = takes the first and the second element out of a list
  const [loadedZones, setZones] = useState([]); // exactly as the server has sent them
  const [areas, setAreas] = useState([]); // the server sends the list together with the zones
  const [loadedArea, setLoadedArea] = useState(''); // so FitToZones knows when to move the map again
  const [, setOfflineTick] = useState(0); // the number itself is not needed, only the new drawing; therefore the first part of the pair is left out
  const [notices, setNotices] = useState([]); // for the list "Spots being freed now"
  const [selectedId, setSelectedId] = useState(null); // null = the panel is closed
  const [position, setPosition] = useState(null); // null = "near me" is off
  const [lastRefresh, setLastRefresh] = useState(null); // for "Updated 14:05" and for the age of the statuses
  const [focusToken, setFocusToken] = useState(0); // every new number is a wish: "put the focus on the heading"
  const [best, setBest] = useState(null); // null = nothing was searched for yet
  const [searching, setSearching] = useState(false); // true changes the text of the button
  const [payPoints, setPayPoints] = useState([]); // for the "KM" squares on the map

  const requestId = useRef(0); // a box; changing it does not draw the page again. useRef = a box whose content (.current) stays the same between two drawings
  const triggerRef = useRef(null); // a button of a list or a marker
  const markersRef = useRef(new Map()); // a Map: number of the zone -> element. new Map() = a list of pairs: key and value
  const headingRef = useRef(null); // ZoneDetails.jsx connects it with its heading
  const liveTimer = useRef(null); // the number of the waiting timer
  const filtersTitleRef = useRef(null); // connected with ref={filtersTitleRef} below
  const listTitleRef = useRef(null); // connected with ref={listTitleRef} below
  const searchRef = useRef(null); // connected with the search field below
  const bestButtonRef = useRef(null); // connected with the button below
  const favoritesRef = useRef(null); // connected with the checkbox below
  const nearMeRef = useRef(null); // connected with the button below
  const refreshRef = useRef(null); // connected with the button below
  const helpRef = useRef(null); // ShortcutHelp.jsx gives an object with the function open()

  // ----- data loading ------------------------------------------------------
  const refresh = useCallback(async () => { // called at the start, for every filter, every 30 seconds and after live messages. useCallback keeps the same function until something in the list at its end changes. (x) => y = a short function: it gets x and gives back y
    const id = ++requestId.current; // ++ in front of the name: make it one bigger first, then take it
    try { // the requests may fail. try = if something goes wrong in here, catch takes over
      const [zoneResult, noticeResult, payResult] = await Promise.all([ // Promise.all sends the three requests together and waits for all of them. await = wait for the answer before going on
        filters.types.length === 0 // no box is ticked: the server is not asked, because "no type" would mean "all types" there. a ? b : c = if a is true take b, otherwise c. === = is exactly the same
          ? Promise.resolve({ zones: [] }) // a promise that is finished already, with an empty list
          : zonesApi.list({ type: filters.types, accessible: filters.accessible, maxPrice: filters.maxPrice, area: filters.area }), // GET /api/zones?type=...; api.js leaves out empty filters
        leavingApi.list(position), // GET /api/leaving, with a place only if "near me" is on
        payPointsApi.list(), // GET /api/pay-points
      ]); // end of Promise.all: ] ends the list, ) ends Promise.all(, the semicolon ends the command
      if (id !== requestId.current) return; // answers can overtake each other; only the newest one may be shown
      setZones(zoneResult.zones); // React draws the map and the lists again
      if (zoneResult.areas) setAreas(zoneResult.areas); // without a request there is no list, so the old one stays
      setLoadedArea(filters.area); // FitToZones waits for this value
      setNotices(noticeResult.notices); // the list "Spots being freed now"
      setPayPoints(payResult.payPoints); // the "KM" squares
      setLastRefresh(new Date()); // the time of this computer. new Date() = a moment in time
    } catch (err) { // err = the error, with a code and a message (client/src/services/api.js)
      if (err.code === 'NETWORK') setOfflineTick((n) => n + 1); // api.js gives the code NETWORK if the server cannot be reached; OfflineBanner.jsx already says so
      else if (id === requestId.current) showToast(errorMessage(err), 'error'); // every other error is explained, but only once
    } // end of try/catch: } ends the "catch" part
  }, [filters.types, filters.accessible, filters.maxPrice, filters.area, position, showToast, errorMessage]); // the function uses these values; with new filters it is a new function, and the effect below loads again

  useEffect(() => { // an effect, because loading data is not part of drawing. useEffect runs this function after drawing; the list at its end says when to run it again
    refresh(); // the request
  }, [refresh]); // refresh changes together with the filters
  usePolling(refresh, POLL_INTERVAL_MS); // client/src/hooks/usePolling.js
  useOnReconnect(refresh); // from ConnectionContext.jsx

  useLiveEvent('zones', () => { // from LiveUpdatesContext.jsx
    clearTimeout(liveTimer.current); // the reload that was waiting is not needed any more. clearTimeout = the waiting function does not run any more
    liveTimer.current = setTimeout(refresh, LIVE_DEBOUNCE_MS); // so ten messages in a moment lead to one request. setTimeout = do it once, later
  }); // end of useLiveEvent: } ends the function, ) ends useLiveEvent(, the semicolon ends the command
  useEffect(() => () => clearTimeout(liveTimer.current), []); // two arrows: the effect does nothing, but gives back a function that cleans up

  // ----- zones shown -------------------------------------------------------
  const expired = !online && !!lastRefresh && withoutExpiredStatus({}, online, lastRefresh).status === 'unknown'; // the function is asked with an empty zone: if even that becomes "unknown", the 30 minutes are over. && = and. ! = not
  const zones = useMemo( // useMemo keeps the result until one of the values below changes
    () => (expired ? loadedZones.map((z) => withoutExpiredStatus(z, false, lastRefresh)) : loadedZones), // the rule is in client/src/utils/offline.js. .map() makes a new list by doing something with every element
    [loadedZones, expired, lastRefresh], // the values that lead to a new calculation
  ); // end of useMemo: ) ends useMemo(, the semicolon ends the command
  const shownZones = useMemo( // useMemo keeps the result until one of the values below changes
    () => zones.filter((z) => (!filters.favorites || isFavorite(z.id)) && matchesSearch(`${z.name} ${z.area ?? ''}`, filters.search)), // !filters.favorites || ... = either the filter is off, or the zone must be a favourite; && = and it must fit the search. ?? = take the value on the right if the left one is missing (null or undefined). `text ${value}` = a text with values put into it
    [zones, filters.favorites, filters.search, isFavorite], // the values that lead to a new calculation
  ); // end of useMemo: ) ends useMemo(, the semicolon ends the command
  const sortedZones = useMemo( // useMemo keeps the result until one of the values below changes
    () => [...shownZones].sort((a, b) => Number(isFavorite(b.id)) - Number(isFavorite(a.id))), // Number(true) is 1 and Number(false) is 0, so favourites come first; [...list] copies the list, because sort() would change the original. .sort() puts a list in order. ... = copy all parts into here
    [shownZones, isFavorite], // the values that lead to a new calculation
  ); // end of useMemo: ) ends useMemo(, the semicolon ends the command
  const accessibleZones = sortedZones.filter((z) => z.isAccessible); // for the separate list at the bottom

  // ----- panel -------------------------------------------------------------
  const selectedZone = zones.find((z) => z.id === selectedId) ?? null; // find() gives undefined if the zone is not in the list any more; ?? makes null of it. .find() gives the first element that fits, or undefined
  const selectedPayPoints = selectedZone ? payPoints.filter((p) => p.zoneId === selectedZone.id) : []; // filter keeps the points of this zone

  const openPanel = useCallback((zoneId, trigger) => { // used by the markers, the lists and "Best spot now"
    triggerRef.current = trigger ?? null; // null = there is nothing to go back to
    setSelectedId(zoneId); // React draws the panel
    setFocusToken((n) => n + 1); // the effect below notices the new number
  }, []); // [] = always the same function

  const closePanel = useCallback(() => { // used by the button × and by Escape
    const closedId = selectedId; // needed below, because selectedId is empty by then
    setSelectedId(null); // null = no panel
    let target = triggerRef.current; // the button or marker from openPanel. let = a name whose value may change later
    if (target && !target.isConnected) target = markersRef.current.get(closedId) ?? null; // isConnected = is the element still on the page? Otherwise the Map knows its successor
    target?.focus(); // so the keyboard user goes on where they were. ?. = stop without an error if the part before it is missing. .focus() puts the keyboard on this element
  }, [selectedId]); // the function uses this value

  const registerElement = useCallback((zoneId, element) => { // ZoneLayer.jsx calls it for every marker and every circle
    if (element) markersRef.current.set(zoneId, element); // set(key, value) of a Map
    else markersRef.current.delete(zoneId); // null means that the element is gone
  }, []); // [] = always the same function

  useEffect(() => { // an effect, because the panel has to be drawn first. (x) => y = a short function: it gets x and gives back y
    if (focusToken > 0 && selectedZone) headingRef.current?.focus(); // 0 = nobody has asked yet, for example right after loading the page
  }, [focusToken]); // on purpose not "selectedZone": it is new after every reload, and the focus would jump

  useEffect(() => { // the listener exists only while the panel is open
    if (!selectedZone) return undefined; // undefined = there is nothing to clean up
    const onKey = (e) => { // the function for all keys. const = a name whose value is set once
      if (e.key === 'Escape') closePanel(); // the same as the button ×. === = is exactly the same
    }; // end of onKey: } ends the function, the semicolon ends the command
    document.addEventListener('keydown', onKey); // "document" = the whole page. addEventListener = call this function whenever the event happens
    return () => document.removeEventListener('keydown', onKey); // React calls this function when the panel closes. removeEventListener = stop calling the function
  }, [selectedZone, closePanel]); // runs when the zone or closePanel changes

  /**
   * Put an updated zone into the list.
   * @param {object} updated the zone from the API
   */
  function updateZone(updated) { // used by the two functions below
    setZones((list) => list.map((z) => (z.id === updated.id ? { ...z, ...updated } : z))); // { ...z, ...updated } = the old zone, over which the new values are written; all other zones stay as they are. a ? b : c = if a is true take b, otherwise c
    setFocusToken((n) => n + 1); // the pressed button may have been switched off
  } // end of updateZone: } ends the function updateZone

  async function handleReport(zone, status) { // ZoneDetails.jsx calls it. async = a function that may wait with await; it gives back a promise
    const updated = await report(zone, status); // report() shows the message and gives back the new zone, or null after an error. await = wait for the answer before going on
    if (updated) updateZone(updated); // the marker and the lists change at once, without another request
  } // end of handleReport: } ends the function handleReport

  /**
   * 2.2: a report from the marker popup. Like handleReport, but does not
   * move focus to the side panel (the popup returns focus to the marker).
   * @param {object} zone the zone
   * @param {string} status the reported status
   * @returns {Promise<boolean>} true when the report was sent
   */
  const handleQuickReport = useCallback(async (zone, status) => { // ZoneLayer.jsx calls it for the popup. useCallback keeps the same function until something in the list at its end changes
    const updated = await report(zone, status); // the same function as in the panel
    if (!updated) return false; // false = the popup stays open. ! = not
    setZones((list) => list.map((z) => (z.id === updated.id ? { ...z, ...updated } : z))); // { ...z, ...updated } = the old zone, over which the new values are written. .map() makes a new list by doing something with every element
    return true; // true = the popup closes
  }, [report]); // the function uses this value

  async function handleLeaving(zone) { // ZoneDetails.jsx calls it
    const updated = await leave(zone); // leave() shows the message and gives back the new zone, or null after an error
    if (updated) { // null counts as "no"
      updateZone(updated); // the zone now says "1 leaving" or more
      refresh(); // and loads the list "Spots being freed now"
    } // end of the success case: } ends the "if" part
  } // end of handleLeaving: } ends the function handleLeaving

  // ----- filters -----------------------------------------------------------
  function toggleType(type, checked) { // checked = is the box ticked now?
    setFilters((f) => ({ // the function gets the old filters and gives back the new ones
      ...f, // "..." copies all other filters. ... = copy all parts into here
      types: checked ? ALL_TYPES.filter((x) => x === type || f.types.includes(x)) : f.types.filter((x) => x !== type), // ticked: go through ALL_TYPES, so the order never changes; not ticked: everything except this type. .filter() keeps only the elements for which the condition is true. || = or
    })); // end of setFilters: } ends the object, ) ends the result of the short function, ) ends setFilters(, the semicolon ends the command
  } // end of toggleType: } ends the function toggleType

  // ----- location ----------------------------------------------------------
  /**
   * Ask the browser for the location.
   * @returns {Promise<{lat: number, lng: number}>} the position (rejects when not available)
   */
  function getLocation() { // a normal function; the browser asks the user for permission
    return new Promise((resolve, reject) => { // the browser's function is old and works with two functions; the promise makes it usable with await. new Promise = a result that comes later; resolve gives it, reject reports an error. return = the result of the function
      if (!navigator.geolocation) { // a very old browser, or the page was opened without https. if (condition) = do it only when the condition is true
        reject(new Error('no geolocation')); // reject = the promise has failed. new = make a new object of this kind
        return; // leaves the function
      } // end of the support check: } ends the "if" part
      navigator.geolocation.getCurrentPosition( // the first function is called after success, the second after an error
        (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }), // only the two numbers are kept
        reject, // short for: (error) => reject(error)
        { enableHighAccuracy: false, timeout: 10_000, maximumAge: 60_000 }, // a rough place is enough for parking; 10_000 = 10 seconds, 60_000 = one minute
      ); // end of getCurrentPosition: ) ends .getCurrentPosition(, the semicolon ends the command
    }); // end of the promise: } ends the function, ) ends new Promise(, the semicolon ends the command
  } // end of getLocation: } ends the function getLocation

  async function toggleNearMe() { // one button for on and off
    if (position) { // the place is known, so "near me" is on
      setPosition(null); // null = off; refresh() changes with it and loads all notices
      return; // leaves the function
    } // end of the off case: } ends the "if" part
    try { // catch below handles a "no". try = if something goes wrong in here, catch takes over
      setPosition(await getLocation()); // the place is stored, and refresh() loads the notices again
      showToast(t('map.nearMeOn')); // the grey message at the bottom. t('name') takes the text from en.js or bs.js
    } catch { // the reason does not matter
      showToast(t('map.locationDenied'), 'error'); // the red message at the bottom
    } // end of try/catch: } ends the "catch" part
  } // end of toggleNearMe: } ends the function toggleNearMe

  // ----- 2.1: best spot now ------------------------------------------------
  async function handleBestSpot(event) { // the button at the top, the one under the map on phones, or the key "b"
    const button = event.currentTarget; // has to be read now, because it is empty after the first await
    setSearching(true); // the button shows another text and is switched off
    setBest(null); // the old sentence disappears
    let origin = IUS_ORIGIN; // "let", because it may be replaced below. let = a name whose value may change later
    let fromIus = true; // decides which sentence is shown at the end
    try { // the location may be unavailable
      origin = position ?? (await getLocation()); // if "near me" is on, the place is known already. await = wait for the answer before going on. ?? = take the value on the right if the left one is missing (null or undefined)
      fromIus = false; // the sentence then speaks about "you"
    } catch { // without a place it still works, just from the university
      /* an empty block would look like a mistake, so this sentence stands here */
    } // end of try/catch: } ends the "catch" part
    setSearching(false); // the button works again
    const found = findBestSpot(shownZones, origin); // client/src/utils/bestSpot.js; only zones that the filters show
    if (!found) { // null = no zone is free or crowded
      setBest({ text: t('bestSpot.none') }); // "No zone shown on the map is reported free or crowded right now ..." appears in the box
      if (isPhone) showToast(t('bestSpot.none')); // the box is further down on phones, so the message comes in addition
      return; // leaves the function
    } // end of the empty case: } ends the "if" part
    setBest({ // stored as a finished sentence, because the statuses may change a moment later
      text: t(fromIus ? 'bestSpot.resultFromIus' : 'bestSpot.result', { // two sentences: from the university, or from the user's place. a ? b : c = if a is true take b, otherwise c
        zone: found.zone.name, // fills the gap {zone}
        status: t(`status.${found.zone.status}`), // fills the gap {status}. `text ${value}` = a text with values put into it
        distance: formatDistance(found.distanceMeters), // fills the gap {distance}
      }), // end of t: } ends the object, ) ends t(, the comma says that something follows
    }); // end of setBest: } ends the object, ) ends setBest(, the semicolon ends the command
    openPanel(found.zone.id, button); // the panel opens, and the map moves to the zone
  } // end of handleBestSpot: } ends the function handleBestSpot

  // ----- 2.2: keyboard shortcuts ------------------------------------------
  useEffect(() => { // an effect, because it listens to the whole page. useEffect runs this function after drawing; the list at its end says when to run it again. (x) => y = a short function: it gets x and gives back y
    if (!shortcuts) return undefined; // undefined = there is nothing to clean up. ! = not
    const onKey = (event) => { // the function for all keys
      if (event.defaultPrevented || event.ctrlKey || event.altKey || event.metaKey) return; // for example Ctrl+R; defaultPrevented = somebody else has already used this key. || = or
      const el = event.target; // the element that has the focus
      const typing = el instanceof HTMLElement && ( // instanceof asks what kind of object it is. && = and
        el.isContentEditable || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || // || = or: one of these is enough. === = is exactly the same
        (el.tagName === 'INPUT' && !['checkbox', 'radio', 'button', 'submit', 'reset'].includes(el.type)) // letters are typed into an <input>, except for boxes and buttons. .includes() = is it in there?
      ); // end of the check: ) ends the group, the semicolon ends the command
      if (typing) return; // otherwise a search for "bosna" would press the button "b"
      if (document.querySelector('dialog[open]')) return; // querySelector finds an open window
      switch (event.key) { // switch compares event.key with every "case"
        case '/': // the key /
          event.preventDefault(); // otherwise the character would appear in the field. preventDefault() stops what the browser would normally do
          searchRef.current?.focus(); // the cursor jumps into the field. ?. = stop without an error if the part before it is missing. .focus() puts the keyboard on this element
          break; // without "break" the next case would run too
        case 'b': bestButtonRef.current?.click(); break; // click() does the same as a real click
        case 'f': favoritesRef.current?.click(); break; // click() ticks the box or takes the tick away
        case 'n': nearMeRef.current?.click(); break; // click() does the same as a real click
        case 'r': refreshRef.current?.click(); break; // click() does the same as a real click
        case '?': helpRef.current?.open(); break; // opens the window of ShortcutHelp.jsx
        default: break; // all other keys belong to the browser
      } // end of switch: } ends the switch
    }; // end of onKey: } ends the function, the semicolon ends the command
    document.addEventListener('keydown', onKey); // "document" = the whole page. addEventListener = call this function whenever the event happens
    return () => document.removeEventListener('keydown', onKey); // React calls this function when the setting changes or the page is left. removeEventListener = stop calling the function
  }, [shortcuts]); // runs when the setting changes

  const keys = (key) => (shortcuts ? key : undefined); // undefined = React leaves the attribute out

  /**
   * 2.4: jump to a part of the page (the buttons under the map on phones).
   * @param {{current: HTMLElement|null}} ref the heading of that part
   */
  function jumpTo(ref) { // the buttons "Filters" and "All zones"
    ref.current?.closest('section')?.scrollIntoView({ block: 'start' }); // closest('section') goes up to the box around the heading
    ref.current?.focus({ preventScroll: true }); // preventScroll, because the line above has already scrolled
  } // end of jumpTo: } ends the function jumpTo

  const filtersBlock = ( // JSX can be stored in a variable and used later
    <section key="filters" className="card filters" aria-labelledby="filters-title">{/* filters: every change reloads at once. <section> = a part of the page with its own heading. key = a different value for each element of a list, so React can tell them apart */}
      <h2 id="filters-title" ref={filtersTitleRef} tabIndex={-1} className="visually-hidden">{/* heading for screen readers only. <h2> = a heading one level below <h1>. id = a name that exists only once on the page */}
        {t('map.filters')}{/* "Filters". t('name') takes the text from en.js or bs.js. { } inside the tags = here JavaScript begins, and its result is shown */}
      </h2>{/* end of the heading */}
      <form className="filters__form" onSubmit={(e) => e.preventDefault()}>{/* Enter must not reload the page. <form> groups fields; its button or the Enter key triggers onSubmit. className = the name(s) under which the CSS files describe the look: .filters__form is in components.css */}
        <div className="filters__group filters__search">{/* 2.2: search by name. <div> = a plain box that groups other elements */}
          <label htmlFor="zone-search" className="field-label">{t('search.label')}</label>{/* "Search zones by name". <label> = the text of a field; htmlFor names the id of that field */}
          <input // the search field. <input> = a field; "type" says which kind
            ref={searchRef} // "/" focuses it. ref = connects the element with a box made by useRef
            id="zone-search" // linked to the label
            type="search" // a search field (has a clear button in most browsers)
            name="search" // the name of this value in the form
            autoComplete="off" // no old entries. autoComplete = tells the browser what it may fill in
            maxLength={60} // zone names are short. maxLength = the most letters one can type
            placeholder={t('search.placeholder')} // e.g. "e.g. IUS". placeholder = grey example text in an empty field
            aria-describedby="zone-search-hint" // the hint below. aria-describedby = the id of a text that explains more
            aria-keyshortcuts={keys('/')} // announced shortcut. aria-keyshortcuts = tells screen readers the key
            value={filters.search} // current text. value = what is shown or chosen now
            onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))} // filter as the user types. ... = copy all parts into here. onChange = the function that runs when the value changes
            onKeyDown={(e) => { if (e.key === 'Escape' && filters.search) { e.stopPropagation(); setFilters((f) => ({ ...f, search: '' })); } }} // two things in one line: it empties the field, and stopPropagation keeps the panel open. onKeyDown = the function that runs when a key is pressed
          />{/* end of the input: /> ends <input ...; the / says that nothing stands inside it */}
          <span id="zone-search-hint" className="hint">{t('search.hint')}</span>{/* "Accents are optional: cengic finds Čengić.". <span> = a small piece inside a line */}
        </div>{/* end of the search */}
        <div className="filters__group">{/* 2.4: area */}
          <label htmlFor="zone-area" className="field-label">{t('area.label')}</label>{/* "Area" */}
          <select // the area select. <select> = a list from which one entry is chosen
            id="zone-area" // linked to the label
            name="area" // the name of this value in the form
            value={filters.area} // the field always shows what is stored in the state
            onChange={(e) => setFilters((f) => ({ ...f, area: e.target.value }))} // update (the map moves there)
          >{/* end of the opening tag: > ends the first tag of <select>; what follows stands inside it */}
            <option value="">{t('area.all')}</option>{/* "All of Ilidža". <option> = one entry; value is what the program gets */}
            {areas.map((area) => ( // one option per area. .map() makes a new list by doing something with every element. (x) => y = a short function: it gets x and gives back y
              <option key={area} value={area}>{area}</option> // e.g. "Pejton"
            ))}{/* end of the options: ) ends the result of the short function, ) ends areas.map(, } ends the JavaScript part */}
          </select>{/* end of the select */}
        </div>{/* end of the area */}
        <fieldset className="filters__group">{/* type checkboxes. <fieldset> = fields that belong together */}
          <legend>{t('map.filterType')}</legend>{/* "Zone type". <legend> = the title of a <fieldset> */}
          {ALL_TYPES.map((type) => ( // one checkbox per type
            <label key={type} className="check">{/* clicking the text ticks the box */}
              <input // the checkbox
                type="checkbox" // a checkbox
                name="type" // the name of this value in the form
                value={type} // e.g. "paid"
                checked={filters.types.includes(type)} // ticked when in the filter. .includes() = is it in there?. checked = is the box ticked?
                onChange={(e) => toggleType(type, e.target.checked)} // calls toggleType above
              />{' '}{/* a space: /> ends <input ...; the / says that nothing stands inside it, } ends the JavaScript part, {' '} = a real space */}
              <span>{t(`zoneType.${type}`)}</span>{/* e.g. "Paid". `text ${value}` = a text with values put into it */}
            </label> // end of the checkbox
          ))}{/* end of the checkboxes: ) ends the result of the short function, ) ends ALL_TYPES.map(, } ends the JavaScript part */}
        </fieldset>{/* end of the types */}
        <div className="filters__group">{/* other filters */}
          <label className="check">{/* accessible filter */}
            <input // the checkbox
              type="checkbox" // a checkbox
              name="accessible" // the name of this value in the form
              checked={filters.accessible} // the field always shows what is stored in the state
              onChange={(e) => setFilters((f) => ({ ...f, accessible: e.target.checked }))} // update
            />{' '}{/* a space: /> ends <input ...; the / says that nothing stands inside it, } ends the JavaScript part, {' '} = a real space */}
            <span aria-hidden="true">♿</span> <span>{t('map.filterAccessible')}</span>{/* "Accessible spots only". aria-hidden = screen readers skip it */}
          </label>{/* end of the checkbox */}
          <label className="check">{/* 2.1: favourites filter */}
            <input // the checkbox
              ref={favoritesRef} // 2.2: "f" clicks it
              aria-keyshortcuts={keys('f')} // 2.2: announced shortcut
              type="checkbox" // a checkbox
              name="favorites" // the name of this value in the form
              checked={filters.favorites} // the field always shows what is stored in the state
              onChange={(e) => setFilters((f) => ({ ...f, favorites: e.target.checked }))} // update (no reload needed)
            />{' '}{/* a space: /> ends <input ...; the / says that nothing stands inside it, } ends the JavaScript part, {' '} = a real space */}
            <span aria-hidden="true">★</span> <span>{t('map.filterFavorites')}</span>{/* "Only my favourites" */}
          </label>{/* end of the checkbox */}
          <label htmlFor="max-price" className="field-label">{/* price label */}
            {t('map.filterMaxPrice')}{/* "Maximum price per hour". t('name') takes the text from en.js or bs.js */}
          </label>{/* end of the label */}
          <select // the price select
            id="max-price" // linked to the label. id = a name that exists only once on the page
            name="maxPrice" // the name of this value in the form
            value={filters.maxPrice} // the field always shows what is stored in the state
            onChange={(e) => setFilters((f) => ({ ...f, maxPrice: e.target.value }))} // update
          >{/* end of the opening tag: > ends the first tag of <select>; what follows stands inside it */}
            <option value="">{t('map.anyPrice')}</option>{/* "Any price" */}
            {PRICE_OPTIONS.map((o) => ( // one option per price
              <option key={o.value} value={o.value}>{/* the value. key = a different value for each element of a list, so React can tell them apart */}
                {o.label}{/* e.g. "1,00 KM" */}
              </option> // end of the option
            ))}{/* end of the options: ) ends the result of the short function, ) ends PRICE_OPTIONS.map(, } ends the JavaScript part */}
          </select>{/* end of the select */}
          {filters.maxPrice !== '' && <span className="hint">{t('map.priceUnknownHidden')}</span>}{/* 2.4: "Zones whose price is not known are hidden.". condition && something = draw it only if the condition is true. className = the name(s) under which the CSS files describe the look: .hint is in base.css and components.css */}
        </div>{/* end of the other filters */}
        <div className="filters__actions">{/* buttons. <div> = a plain box that groups other elements */}
          <button type="button" className="btn btn--ghost" onClick={() => setFilters(DEFAULT_FILTERS)}>{/* reset. <button> = something to press; type="button" keeps it from sending a form. onClick = the function that runs after a click */}
            {t('map.resetFilters')}{/* "Reset" */}
          </button>{/* end of the button */}
          <button type="button" className="btn btn--ghost" ref={refreshRef} aria-keyshortcuts={keys('r')} onClick={refresh}>{/* reload now (2.2: "r"). ref = connects the element with a box made by useRef. aria-keyshortcuts = tells screen readers the key */}
            {t('map.refresh')}{/* "Refresh now" */}
          </button>{/* end of the button */}
          {shortcuts && ( // 2.2: only while shortcuts are on
            <button type="button" className="btn btn--ghost" aria-keyshortcuts="?" onClick={() => helpRef.current?.open()}>{/* opens the list. ?. = stop without an error if the part before it is missing */}
              {t('shortcuts.button')}{/* "Keyboard shortcuts" */}
            </button> // end of the button
          )}{/* end of the shortcuts check: ) ends the group, } ends the JavaScript part */}
        </div>{/* end of the buttons */}
      </form>{/* end of the form */}
      <p className="filters__meta">{/* counters and status. <p> = a paragraph */}
        <span aria-live="polite">{t('map.results', { n: shownZones.length })}</span>{/* "6 zones shown" (announced on change). <span> = a small piece inside a line. aria-live="polite" = screen readers say it when the text changes */}
        <span className="muted">{lastRefresh ? t('map.lastRefresh', { time: formatClock(lastRefresh) }) : ''}</span>{/* "Updated 14:05". a ? b : c = if a is true take b, otherwise c */}
        <span className={`live-indicator${online && liveConnected ? ' is-on' : ''}`}>{/* 2.1: live status. && = and */}
          <span className="live-indicator__dot" aria-hidden="true" />{/* green or grey dot */}
          {t(!online ? 'live.offline' : liveConnected ? 'live.on' : 'live.off')}{/* 2.4: "No connection" / "Live updates on" / "Refreshes every 30 seconds". ! = not */}
        </span>{/* end of the indicator */}
      </p>{/* end of the meta line */}
      {filters.favorites && shownZones.length === 0 && zones.length > 0 && <p className="muted">{t('favorites.none')}</p>}{/* 2.1: no favourites match. === = is exactly the same */}
    </section> // end of the filters
  ); // end of filtersBlock: ) ends the group, the semicolon ends the command

  const bestSpotBlock = ( // JSX can be stored in a variable and used later. const = a name whose value is set once
    <section key="best-spot" className="card best-spot" aria-labelledby="best-spot-title">{/* 2.1: best spot now. <section> = a part of the page with its own heading. aria-labelledby = the id of the text that gives this part its name */}
      <h2 id="best-spot-title">{t('bestSpot.title')}</h2>{/* "Best spot now". <h2> = a heading one level below <h1> */}
      <p className="muted">{t('bestSpot.rule')}</p>{/* how it decides */}
      <button type="button" className="btn btn--primary" ref={bestButtonRef} aria-keyshortcuts={keys('b')} onClick={handleBestSpot} disabled={searching}>{/* find it (2.2: "b"). disabled = grey and not usable while the condition is true */}
        {searching ? t('bestSpot.searching') : t('bestSpot.button')}{/* "Finding your location…" / "Find the best spot now" */}
      </button>{/* end of the button */}
      <p className="best-spot__result" role="status">{/* the result is read out by screen readers. role = tells screen readers what this is */}
        {best?.text ?? ''}{/* the result text, or nothing */}
      </p>{/* end of the result */}
    </section> // end of best spot
  ); // end of bestSpotBlock: ) ends the group, the semicolon ends the command

  const mapBlock = ( // JSX can be stored in a variable and used later
    <div key="map" className={`map-layout${selectedZone ? ' map-layout--with-panel' : ''}`}>{/* map + panel. `text ${value}` = a text with values put into it */}
      <div role="region" aria-label={t('map.mapLabel')} className="map-region">{/* named map region. aria-label = the name that screen readers say */}
        <MapContainer center={ILIDZA_CENTER} zoom={ILIDZA_ZOOM} className="map" scrollWheelZoom>{/* the Leaflet map (2.4: starts with all of Ilidža). MapContainer (react-leaflet) = the map itself. center = [latitude, longitude] of the middle */}
          <TileLayer url={TILE_URL} attribution={TILE_ATTRIBUTION} maxZoom={19} />{/* the pictures of the map come from OpenStreetMap; {z}/{x}/{y} is filled in by Leaflet. TileLayer = the pictures of the map */}
          <FitToZones zones={shownZones} area={loadedArea} />{/* zoom to the zones once (2.4: and after choosing an area). <FitToZones> is written further up in this file */}
          <PanToZone zone={selectedZone} zones={shownZones} isPhone={isPhone} />{/* follow the selection. <PanToZone> is written further up in this file */}
          <KeepMapSized />{/* react to panel opening. <KeepMapSized> is written further up in this file */}
          <ZoneLayer // 2.4: markers, numbered circles and places to pay. <ZoneLayer> is our own component from ZoneLayer.jsx; the names after it are the values it gets
            zones={shownZones} // the zones shown
            payPoints={payPoints} // 2.2: places to pay
            user={user} // 2.2: for the popup's report buttons
            busy={busy} // 2.2: a report is being sent
            onOpen={openPanel} // open the panel
            onQuickReport={handleQuickReport} // 2.2: report from the popup
            registerElement={registerElement} // where focus can return to
          />{/* end of the zones: /> ends <ZoneLayer ...; the / says that nothing stands inside it */}
          {position && ( // "near me" is on: show the user's position
            <CircleMarker center={[position.lat, position.lng]} radius={8} className="user-marker">{/* blue dot. CircleMarker = a circle whose size is given in pixels */}
              <Tooltip>{t('map.youAreHere')}</Tooltip>{/* "You are here". Tooltip = a small text next to the mouse. t('name') takes the text from en.js or bs.js */}
            </CircleMarker> // end of the dot
          )}{/* end of the position check: ) ends the group, } ends the JavaScript part */}
        </MapContainer>{/* end of the map */}
        {isPhone && ( // 2.4: buttons under the map, within reach of the thumb
          <div className="map-tools">{/* three buttons side by side */}
            <button type="button" className="btn btn--primary btn--small" onClick={handleBestSpot} disabled={searching}>{/* the same as in the box below */}
              {searching ? t('bestSpot.searching') : t('bestSpot.title')}{/* "Best spot now" */}
            </button>{/* end of the button */}
            <button type="button" className="btn btn--secondary btn--small" onClick={() => jumpTo(filtersTitleRef)}>{/* down to the filters. (x) => y = a short function: it gets x and gives back y */}
              {t('map.filters')}{/* "Filters" */}
            </button>{/* end of the button */}
            <button type="button" className="btn btn--secondary btn--small" onClick={() => jumpTo(listTitleRef)}>{/* down to the list. className = the name(s) under which the CSS files describe the look: .btn is in base.css and components.css */}
              {t('map.zoneList')}{/* "All zones" */}
            </button>{/* end of the button */}
          </div> // end of the buttons
        )}{/* end of the phone check: ) ends the group, } ends the JavaScript part */}
      </div>{/* end of the map region */}

      {selectedZone && ( // side panel (bottom sheet on phones) with the selected zone. condition && something = draw it only if the condition is true
        <aside className="zone-panel" aria-labelledby="zone-panel-title">{/* named by the zone heading. <aside> = something next to the main content */}
          <button // close button. <button> = something to press; type="button" keeps it from sending a form
            type="button" // without type="button" a button inside a form would send the form
            className="icon-button zone-panel__close" // round button in the corner
            aria-label={t('panel.close')} // "Close details"
            title={t('panel.close')} // tooltip
            onClick={closePanel} // close. onClick = the function that runs after a click
          >{/* end of the opening tag: > ends the first tag of <button>; what follows stands inside it */}
            <span aria-hidden="true">×</span>{/* the visible cross. <span> = a small piece inside a line. aria-hidden = screen readers skip it */}
          </button>{/* end of the button */}
          <ZoneDetails // the zone information. <ZoneDetails> is our own component from ZoneDetails.jsx; the names after it are the values it gets
            zone={selectedZone} // the zone
            user={user} // who is logged in, or null for a guest
            busy={busy} // true while something is being sent; the buttons are grey then
            onReport={handleReport} // status buttons
            onLeaving={handleLeaving} // "I'm leaving now"
            headingId="zone-panel-title" // heading id
            headingRef={headingRef} // heading ref (focus)
            idPrefix="panel" // unique ids
            payPoints={selectedPayPoints} // 2.2: its places to pay
          />{/* end of the details: /> ends <ZoneDetails ...; the / says that nothing stands inside it */}
        </aside> // end of the panel
      )}{/* end of the panel check: ) ends the group, } ends the JavaScript part */}
    </div> // end of map + panel
  ); // end of mapBlock: ) ends the group, the semicolon ends the command

  return ( // everything inside the brackets appears on the screen. return = the result of the function
    <div className="container map-page">{/* keeps the page from becoming too wide on big screens. <div> = a plain box that groups other elements */}
      <div className="page-intro">{/* heading + intro */}
        <h1>{t('map.title')}</h1>{/* "Parking map". <h1> = the most important heading; every page has exactly one */}
        <p>{t('map.intro')}</p>{/* "Live parking situation in Ilidža. Reports from drivers ...". <p> = a paragraph */}
      </div>{/* end of the intro */}

      {/* 2.4: on phones the map comes first. The keys let React move the blocks instead of rebuilding them. */}
      {isPhone ? [mapBlock, filtersBlock, bestSpotBlock] : [filtersBlock, bestSpotBlock, mapBlock]}{/* the same three blocks in two orders; the "key" of each block tells React that it only has to move them. a ? b : c = if a is true take b, otherwise c */}

      <ul className="legend" aria-labelledby="legend-title">{/* the legend. <ul> = a list without numbers. aria-labelledby = the id of the text that gives this part its name */}
        <li id="legend-title" className="legend__title">{/* its title. <li> = one line of a list. id = a name that exists only once on the page */}
          {t('map.legend')}{/* "Legend" */}
        </li>{/* end of the title */}
        {LEGEND.map(([status, symbol]) => ( // one entry per status. .map() makes a new list by doing something with every element. [a, b] = takes the first and the second element out of a list
          <li key={status}>{/* entry. key = a different value for each element of a list, so React can tell them apart */}
            <span className={`legend__marker zone-marker zone-marker--${status}`} aria-hidden="true">{/* a small marker. `text ${value}` = a text with values put into it */}
              {symbol}{/* its symbol */}
            </span>{' '}{/* a space: </span> ends <span>, } ends the JavaScript part, {' '} = a real space */}
            <span>{t(`status.${status}`)}</span>{/* the status name */}
          </li> // end of the entry
        ))}{/* end of the statuses: ) ends the result of the short function, ) ends LEGEND.map(, } ends the JavaScript part */}
        <li>{/* accessible entry */}
          <span className="legend__marker zone-marker zone-marker--unknown zone-marker--accessible" aria-hidden="true">{/* marker with a blue ring */}
            ?{/* the "?" of a zone without reports, only as an example; what matters here is the blue ring */}
          </span>{' '}{/* a space: </span> ends <span>, } ends the JavaScript part, {' '} = a real space */}
          <span>{t('panel.accessible')}</span>{/* "Has accessible spots". t('name') takes the text from en.js or bs.js */}
        </li>{/* end of the entry */}
        <li>{/* 2.1: favourite entry */}
          <span className="legend__marker zone-marker zone-marker--unknown zone-marker--favorite" aria-hidden="true">{/* marker with a star */}
            ?{/* the "?" of a zone without reports, only as an example; what matters here is the star */}
          </span>{' '}{/* a space: </span> ends <span>, } ends the JavaScript part, {' '} = a real space */}
          <span>{t('favorites.legend')}</span>{/* "Favourite" */}
        </li>{/* end of the entry */}
        <li>{/* 2.2: place to pay entry */}
          <span className="legend__marker pay-marker pay-marker--inline" aria-hidden="true">{/* the square */}
            KM{/* its text */}
          </span>{' '}{/* a space: </span> ends <span>, } ends the JavaScript part, {' '} = a real space */}
          <span>{t('pay.legend')}</span>{/* "Place to pay" */}
        </li>{/* end of the entry */}
      </ul>{/* end of the legend */}

      <ShortcutHelp ref={helpRef} />{/* 2.2: the shortcut list (a dialog, hidden until opened). <ShortcutHelp> is our own component from ShortcutHelp.jsx; the names after it are the values it gets. ref = connects the element with a box made by useRef */}

      <div className="map-lists">{/* the lists under the map. className = the name(s) under which the CSS files describe the look: .map-lists is in components.css */}
        <section className="card" aria-labelledby="leaving-title">{/* "leaving now" notices. <section> = a part of the page with its own heading */}
          <h2 id="leaving-title">{t('leaving.title')}</h2>{/* "Spots being freed now". <h2> = a heading one level below <h1> */}
          <button type="button" className="btn btn--ghost btn--small" ref={nearMeRef} aria-keyshortcuts={keys('n')} aria-pressed={!!position} onClick={toggleNearMe}>{/* toggle button (2.2: "n"). <button> = something to press; type="button" keeps it from sending a form. aria-keyshortcuts = tells screen readers the key */}
            {position ? t('map.nearMeOff') : t('map.nearMe')}{/* "Show all notices" / "Show notices near me" */}
          </button>{/* end of the button */}
          <ul className="plain-list" aria-live="polite">{/* new notices are announced. aria-live="polite" = screen readers say it when the text changes */}
            {notices.length === 0 && <li className="muted">{t('leaving.none')}</li>}{/* a sentence instead of an empty list. condition && something = draw it only if the condition is true. === = is exactly the same */}
            {notices.map((n) => ( // one item per notice. (x) => y = a short function: it gets x and gives back y
              <li key={n.id} className="leaving-item">{/* the notice */}
                <span aria-hidden="true">🚗 </span>{/* car symbol. <span> = a small piece inside a line. aria-hidden = screen readers skip it */}
                <button type="button" className="link-button" onClick={(e) => openPanel(n.zoneId, e.currentTarget)}>{/* opens the zone. onClick = the function that runs after a click */}
                  {t('leaving.notice', { zone: n.zoneName, time: timeAgo(n.createdAt) })}{/* "Someone is leaving X - 2 min ago" */}
                </button>{/* end of the button */}
                {n.distanceMeters !== null && ( // distance known ("near me" on). !== = is not the same. { } inside the tags = here JavaScript begins, and its result is shown
                  <span className="muted"> · {t('leaving.distance', { m: n.distanceMeters })}</span> // "350 m away"
                )}{/* end of the distance check: ) ends the group, } ends the JavaScript part */}
              </li> // end of the notice
            ))}{/* end of the notices: ) ends the result of the short function, ) ends notices.map(, } ends the JavaScript part */}
          </ul>{/* end of the list */}
        </section>{/* end of the notices card */}

        <section className="card card--accessible" aria-labelledby="accessible-title">{/* accessible spots shown separately */}
          <h2 id="accessible-title">{/* heading */}
            <span aria-hidden="true">♿ </span>{/* only the sign; the word stands next to it */}
            {t('map.accessibleList')}{/* "Accessible parking spots" */}
          </h2>{/* end of the heading */}
          <p className="muted">{t('map.accessibleHint')}</p>{/* "Zones known to have spots reserved for people with ..." */}
          <ul className="zone-list">{/* the zones */}
            {accessibleZones.length === 0 && <li className="muted">{t('map.noAccessible')}</li>}{/* a sentence instead of an empty list */}
            {accessibleZones.map((zone) => ( // one item per zone
              <ZoneListItem key={zone.id} zone={zone} onOpen={openPanel} /> // the item. <ZoneListItem> is written further up in this file
            ))}{/* end of the zones: ) ends the result of the short function, ) ends accessibleZones.map(, } ends the JavaScript part */}
          </ul>{/* end of the list */}
        </section>{/* end of the accessible card */}

        <section className="card" aria-labelledby="zone-list-title">{/* same zones as the map, as a keyboard / screen-reader friendly list. aria-labelledby = the id of the text that gives this part its name */}
          <h2 id="zone-list-title" ref={listTitleRef} tabIndex={-1}>{t('map.zoneList')}</h2>{/* "All zones". id = a name that exists only once on the page. tabIndex={-1} = can get the focus from code, but not with the Tab key */}
          <p className="muted">{t('map.zoneListHint')}</p>{/* explanation (favourites first). <p> = a paragraph */}
          <p className="hint">{t('favorites.hint')}</p>{/* 2.1: "Favourites are saved in this browser only." */}
          <ul className="zone-list">{/* the zones. <ul> = a list without numbers */}
            {sortedZones.length === 0 && <li className="muted">{t(!online && !lastRefresh ? 'offline.noData' : 'map.noZones')}</li>}{/* empty list (2.4: or never loaded because there is no connection). a ? b : c = if a is true take b, otherwise c. <li> = one line of a list */}
            {sortedZones.map((zone) => ( // one item per zone. .map() makes a new list by doing something with every element
              <ZoneListItem key={zone.id} zone={zone} onOpen={openPanel} /> // the item. key = a different value for each element of a list, so React can tell them apart
            ))}{/* end of the zones: ) ends the result of the short function, ) ends sortedZones.map(, } ends the JavaScript part */}
          </ul>{/* end of the list */}
        </section>{/* end of the zone list card */}
      </div>{/* end of the lists */}
    </div> // end of the page
  ); // end of return: ) ends what return gives back, the semicolon ends the command
} // end of MapPage: } ends the function MapPage
