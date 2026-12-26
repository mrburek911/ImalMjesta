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
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'; // React hooks
import { MapContainer, TileLayer, CircleMarker, Tooltip, useMap } from 'react-leaflet'; // React wrappers for Leaflet
import L from 'leaflet'; // Leaflet itself (for bounds)
import { zones as zonesApi, leaving as leavingApi, payPoints as payPointsApi } from '../services/api.js'; // the API (2.2: + places to pay)
import { useI18n } from '../i18n/I18nContext.jsx'; // translations
import { useAuth } from '../context/AuthContext.jsx'; // the logged-in user
import { useToast } from '../context/ToastContext.jsx'; // on-page messages
import { useFavorites } from '../context/FavoritesContext.jsx'; // 2.1: favourites
import { useLiveConnected, useLiveEvent } from '../context/LiveUpdatesContext.jsx'; // 2.1: live updates
import { useSettings } from '../context/SettingsContext.jsx'; // 2.2: are keyboard shortcuts on?
import useFormat from '../hooks/useFormat.js'; // formatting
import usePageTitle from '../hooks/usePageTitle.js'; // tab title
import usePolling from '../hooks/usePolling.js'; // fallback refresh
import useMediaQuery, { PHONE_QUERY } from '../hooks/useMediaQuery.js'; // 2.4: phone or wide screen
import { useOnline, useOnReconnect } from '../context/ConnectionContext.jsx'; // 2.4: online / offline
import useZoneActions from '../hooks/useZoneActions.js'; // report / leaving actions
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

const POLL_INTERVAL_MS = 30_000; // fallback refresh every 30 seconds
const LIVE_DEBOUNCE_MS = 400; // 2.1: several live events in a row cause only one reload
const ALL_TYPES = ['free', 'paid', 'private', 'unknown']; // the zone types (2.5: + free or paid not known)
const DEFAULT_FILTERS = { types: ALL_TYPES, accessible: false, maxPrice: '', area: '', favorites: false, search: '' }; // no filtering (2.1: + favourites, 2.2: + search, 2.4: + area)
const PRICE_OPTIONS = [ // choices of the price filter
  { value: '0', label: '0 KM' }, // free only
  { value: '0.5', label: '0,50 KM' }, // up to 0.50
  { value: '1', label: '1,00 KM' }, // up to 1.00
  { value: '1.5', label: '1,50 KM' }, // up to 1.50
  { value: '2', label: '2,00 KM' }, // up to 2.00
  { value: '3', label: '3,00 KM' }, // up to 3.00
]; // end of PRICE_OPTIONS
const IUS_ORIGIN = { lat: IUS_CENTER[0], lng: IUS_CENTER[1] }; // 2.1: fallback origin for "best spot now"
const LEGEND = [['free', '✓'], ['crowded', '◐'], ['full', '✕'], ['closed', '⊘'], ['unknown', '?']]; // legend entries: status + symbol

// ---------------------------------------------------------------------------
// Map helpers
// ---------------------------------------------------------------------------

/**
 * On first load, zoom so that every zone is visible (also on small phones).
 * 2.4: do it again when another area was chosen.
 * @param {{zones: object[], area: string}} props the zones, and the area filter they were loaded with
 */
function FitToZones({ zones, area }) { // renders nothing
  const map = useMap(); // the Leaflet map
  const fitted = useRef(null); // the area the map was fitted to last (null = not yet)
  useEffect(() => { // when zones arrive
    if (fitted.current === area || zones.length === 0) return; // already done or nothing to fit
    fitted.current = area; // do not do it again for this area
    whenStill(map, () => { // 2.4: not while the map is still zooming
      map.fitBounds(L.latLngBounds(zones.map((z) => [z.lat, z.lng])), { padding: [40, 40], maxZoom: 17 }); // zoom to all zones
    }); // end of whenStill
  }, [zones, area, map]); // when these change
  return null; // nothing to draw
} // end of FitToZones

/**
 * Keep the selected zone in view. 2.4: zoom in if its marker is inside a
 * group, and on phones keep it above the bottom sheet.
 * @param {{zone: object|null, zones: object[], isPhone: boolean}} props the selected zone, all zones shown, phone layout?
 */
function PanToZone({ zone, zones, isPhone }) { // renders nothing
  const map = useMap(); // the Leaflet map
  const id = zone?.id; // the selected id
  useEffect(() => { // when another zone is selected
    if (!zone) return undefined; // nothing selected
    return whenStill(map, () => { // not while the map is still zooming (Leaflet would ignore the move); cancelled when the selection changes
      map.invalidateSize(); // the side panel may have just made the map narrower
      const zoom = zoomToSeparate(zones, zone.id, map.getZoom()); // 2.4: the zone must have its own marker
      let hidden = 0; // 2.4: how many pixels of the map the bottom sheet covers
      const sheet = isPhone ? document.querySelector('.zone-panel') : null; // the sheet (phones only)
      if (sheet) { // it lies over the lower part of the screen
        map.getContainer().scrollIntoView({ block: 'start' }); // the map right under the header (the CSS keeps clear of it)
        const box = map.getContainer().getBoundingClientRect(); // where the map is on the screen
        const top = window.innerHeight - sheet.offsetHeight; // where the sheet starts
        hidden = Math.min(box.height * 0.8, Math.max(0, box.bottom - top)); // the covered part (never the whole map)
      } // end of the sheet check
      const target = map.project([zone.lat, zone.lng], zoom).add([0, hidden / 2]); // move the centre down, so the zone moves up
      map.setView(map.unproject(target, zoom), zoom); // move (and zoom) the map
    }); // end of whenStill
  }, [id, map]); // deliberately limited: only when another zone is selected
  return null; // nothing to draw
} // end of PanToZone

/**
 * Leaflet only notices window resizes. Opening or closing the side panel
 * changes the map's width without one, so watch the container itself.
 */
function KeepMapSized() { // renders nothing
  const map = useMap(); // the Leaflet map
  useEffect(() => { // set up once
    if (typeof ResizeObserver === 'undefined') return undefined; // very old browsers
    const observer = new ResizeObserver(() => map.invalidateSize()); // recalculate on size change
    observer.observe(map.getContainer()); // watch the map's box
    return () => observer.disconnect(); // stop watching on unmount
  }, [map]); // when the map changes (never)
  return null; // nothing to draw
} // end of KeepMapSized

// ---------------------------------------------------------------------------
// Lists
// ---------------------------------------------------------------------------

/**
 * One zone in a list: a button that opens the panel, and (2.1) a star
 * button next to it. They are siblings, because a button may not contain
 * another button.
 * @param {{zone: object, onOpen: Function}} props the zone and the open function
 */
function ZoneListItem({ zone, onOpen }) { // used by the lists below
  const { t } = useI18n(); // 2.2: translate function
  const { timeAgo, formatPrice } = useFormat(); // formatting
  const walkMin = walkToIus(zone); // 2.4: minutes, or null when the zone is far from IUS
  return ( // the list item
    <li className="zone-list__row">{/* button + star side by side */}
      <button type="button" className="zone-list__item" onClick={(e) => onOpen(zone.id, e.currentTarget)}>{/* opens the panel */}
        <span className="zone-list__name">{/* name line */}
          {zone.isAccessible && <span aria-hidden="true">♿ </span>}{/* wheelchair symbol */}
          {zone.name}{/* the name */}
        </span>{/* end of the name */}
        <span className="zone-list__meta">{/* details line */}
          <StatusBadge status={zone.status} current />{/* status (2.4: marked as old while offline) */}
          <span>{formatPrice(zone.pricePerHour)}</span>{/* price */}
          <AccessTag access={zone.access} />{/* 2.5: "Customers only" (nothing for public zones) */}
          <span className="muted">{timeAgo(zone.lastUpdated)}</span>{/* last report */}
          {zone.area && ( // 2.4: the part of Ilidža
            <span className="muted">{/* area */}
              <span aria-hidden="true">📍 </span>{/* pin (decoration) */}
              {zone.area}{/* e.g. "Pejton" */}
            </span> // end of the area
          )}{/* end of the area check */}
          {walkMin !== null && ( // 2.2: walking time (2.4: only near IUS)
            <span className="muted">{/* walking time */}
              <span aria-hidden="true">🚶 </span>{/* walking person (decoration) */}
              {t('walk.short', { n: walkMin })}{/* "4 min to IUS" */}
            </span> // end of the walking time
          )}{/* end of the distance check */}
        </span>{/* end of the details */}
      </button>{/* end of the button */}
      <FavoriteButton zone={zone} />{/* 2.1: ☆ / ★ */}
    </li> // end of the item
  ); // end of return
} // end of ZoneListItem

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

export default function MapPage() { // the route "/"
  const { t } = useI18n(); // translate function
  const { user } = useAuth(); // the user (or null)
  const showToast = useToast(); // show messages
  const { isFavorite } = useFavorites(); // 2.1: favourites
  const liveConnected = useLiveConnected(); // 2.1: is the live stream open?
  const { timeAgo, formatClock, formatDistance, errorMessage } = useFormat(); // formatting
  const { report, leave, busy } = useZoneActions(); // report actions
  const { shortcuts } = useSettings(); // 2.2: keyboard shortcuts on?
  const online = useOnline(); // 2.4: is the server reachable?
  const isPhone = useMediaQuery(PHONE_QUERY); // 2.4: phone layout?
  usePageTitle(t('map.title')); // tab title

  const [filters, setFilters] = useState(DEFAULT_FILTERS); // the filter choices
  const [loadedZones, setZones] = useState([]); // zones from the API
  const [areas, setAreas] = useState([]); // 2.4: all area names, for the filter
  const [loadedArea, setLoadedArea] = useState(''); // 2.4: the area filter that `loadedZones` belongs to
  const [, setOfflineTick] = useState(0); // 2.4: redraws the page while offline ("5 min ago" must go on)
  const [notices, setNotices] = useState([]); // "leaving now" notices
  const [selectedId, setSelectedId] = useState(null); // the zone in the panel
  const [position, setPosition] = useState(null); // { lat, lng } when "near me" is on
  const [lastRefresh, setLastRefresh] = useState(null); // time of the last successful load
  const [focusToken, setFocusToken] = useState(0); // bump to focus the panel heading
  const [best, setBest] = useState(null); // 2.1: "best spot" result: { text } or null
  const [searching, setSearching] = useState(false); // 2.1: waiting for the location
  const [payPoints, setPayPoints] = useState([]); // 2.2: places to pay (all zones)

  const requestId = useRef(0); // number of the newest request
  const triggerRef = useRef(null); // element to focus again when the panel closes
  const markersRef = useRef(new Map()); // zoneId -> the element on the map that shows it (2.4: its marker, or the circle it is in)
  const headingRef = useRef(null); // the panel heading
  const liveTimer = useRef(null); // 2.1: debounce timer for live events
  const filtersTitleRef = useRef(null); // 2.4: heading of the filters (the phone button jumps to it)
  const listTitleRef = useRef(null); // 2.4: heading of the zone list (the phone button jumps to it)
  const searchRef = useRef(null); // 2.2: the search input ("/" focuses it)
  const bestButtonRef = useRef(null); // 2.2: "Find the best spot now" ("b")
  const favoritesRef = useRef(null); // 2.2: the favourites checkbox ("f")
  const nearMeRef = useRef(null); // 2.2: the "near me" button ("n")
  const refreshRef = useRef(null); // 2.2: the "Refresh now" button ("r")
  const helpRef = useRef(null); // 2.2: the shortcut help dialog ("?")

  // ----- data loading ------------------------------------------------------
  const refresh = useCallback(async () => { // load zones and notices
    const id = ++requestId.current; // this request's number
    try { // the requests may fail
      const [zoneResult, noticeResult, payResult] = await Promise.all([ // all at the same time
        filters.types.length === 0 // no type ticked ...
          ? Promise.resolve({ zones: [] }) // ... nothing to show
          : zonesApi.list({ type: filters.types, accessible: filters.accessible, maxPrice: filters.maxPrice, area: filters.area }), // the filtered zones (2.4: + area)
        leavingApi.list(position), // the notices (near me or all)
        payPointsApi.list(), // 2.2: the places to pay
      ]); // end of Promise.all
      if (id !== requestId.current) return; // a newer request has started: ignore this answer
      setZones(zoneResult.zones); // show the zones
      if (zoneResult.areas) setAreas(zoneResult.areas); // 2.4: the choices of the area filter (kept when no type is ticked)
      setLoadedArea(filters.area); // 2.4: these zones belong to this area
      setNotices(noticeResult.notices); // show the notices
      setPayPoints(payResult.payPoints); // 2.2: show the places to pay
      setLastRefresh(new Date()); // remember the time
    } catch (err) { // failed
      if (err.code === 'NETWORK') setOfflineTick((n) => n + 1); // 2.4: the offline message is already on the page: only redraw
      else if (id === requestId.current) showToast(errorMessage(err), 'error'); // explain (only for the newest request)
    } // end of try/catch
  }, [filters.types, filters.accessible, filters.maxPrice, filters.area, position, showToast, errorMessage]); // rebuilt when the server-side filters or the position change (2.2: not for search / favourites, which work in the browser)

  useEffect(() => { // load at the start and after every filter change
    refresh(); // load
  }, [refresh]); // when refresh changes
  usePolling(refresh, POLL_INTERVAL_MS); // fallback: every 30 seconds
  useOnReconnect(refresh); // 2.4: load at once when the connection is back

  useLiveEvent('zones', () => { // 2.1: the server says zones changed
    clearTimeout(liveTimer.current); // cancel a pending reload
    liveTimer.current = setTimeout(refresh, LIVE_DEBOUNCE_MS); // reload a moment later (once for a burst)
  }); // end of useLiveEvent
  useEffect(() => () => clearTimeout(liveTimer.current), []); // cancel a pending reload on unmount

  // ----- zones shown -------------------------------------------------------
  const expired = !online && !!lastRefresh && withoutExpiredStatus({}, online, lastRefresh).status === 'unknown'; // 2.4: offline for so long that no report counts any more?
  const zones = useMemo( // 2.4: the zones as they may be shown now
    () => (expired ? loadedZones.map((z) => withoutExpiredStatus(z, false, lastRefresh)) : loadedZones), // statuses become "unknown" when all reports have expired
    [loadedZones, expired, lastRefresh], // recalculate when these change
  ); // end of useMemo
  const shownZones = useMemo( // 2.1: the favourites filter works in the browser (favourites are not on the server); 2.2: so does the search
    () => zones.filter((z) => (!filters.favorites || isFavorite(z.id)) && matchesSearch(`${z.name} ${z.area ?? ''}`, filters.search)), // favourites only (if ticked) and matching the search (2.4: name or area)
    [zones, filters.favorites, filters.search, isFavorite], // recalculate when these change
  ); // end of useMemo
  const sortedZones = useMemo( // 2.1: favourites first, otherwise the API's alphabetical order
    () => [...shownZones].sort((a, b) => Number(isFavorite(b.id)) - Number(isFavorite(a.id))), // sort() keeps the order of equal items
    [shownZones, isFavorite], // recalculate when these change
  ); // end of useMemo
  const accessibleZones = sortedZones.filter((z) => z.isAccessible); // zones with accessible spots

  // ----- panel -------------------------------------------------------------
  const selectedZone = zones.find((z) => z.id === selectedId) ?? null; // the zone in the panel (or none)
  const selectedPayPoints = selectedZone ? payPoints.filter((p) => p.zoneId === selectedZone.id) : []; // 2.2: its places to pay

  const openPanel = useCallback((zoneId, trigger) => { // open a zone
    triggerRef.current = trigger ?? null; // remember what to focus when it closes
    setSelectedId(zoneId); // select it
    setFocusToken((n) => n + 1); // ask for focus on the heading
  }, []); // never changes

  const closePanel = useCallback(() => { // close the panel
    const closedId = selectedId; // the zone being closed
    setSelectedId(null); // nothing selected
    let target = triggerRef.current; // the element that opened it
    if (target && !target.isConnected) target = markersRef.current.get(closedId) ?? null; // a marker may have been replaced since: use the current one (2.4: or the circle it is in)
    target?.focus(); // give focus back
  }, [selectedId]); // rebuilt when the selection changes

  const registerElement = useCallback((zoneId, element) => { // markers and circles register themselves
    if (element) markersRef.current.set(zoneId, element); // add
    else markersRef.current.delete(zoneId); // remove
  }, []); // never changes

  useEffect(() => { // move focus to the panel heading when it opens or after an action
    if (focusToken > 0 && selectedZone) headingRef.current?.focus(); // focus the heading
  }, [focusToken]); // deliberately limited: only on explicit focus requests

  useEffect(() => { // Escape closes the panel
    if (!selectedZone) return undefined; // nothing open
    const onKey = (e) => { // a key was pressed
      if (e.key === 'Escape') closePanel(); // Escape: close
    }; // end of onKey
    document.addEventListener('keydown', onKey); // listen
    return () => document.removeEventListener('keydown', onKey); // stop listening
  }, [selectedZone, closePanel]); // when these change

  /**
   * Put an updated zone into the list.
   * @param {object} updated the zone from the API
   */
  function updateZone(updated) { // after a report
    setZones((list) => list.map((z) => (z.id === updated.id ? { ...z, ...updated } : z))); // replace it
    setFocusToken((n) => n + 1); // keep focus in the panel
  } // end of updateZone

  async function handleReport(zone, status) { // a status button was pressed
    const updated = await report(zone, status); // send the report
    if (updated) updateZone(updated); // show the new status
  } // end of handleReport

  /**
   * 2.2: a report from the marker popup. Like handleReport, but does not
   * move focus to the side panel (the popup returns focus to the marker).
   * @param {object} zone the zone
   * @param {string} status the reported status
   * @returns {Promise<boolean>} true when the report was sent
   */
  const handleQuickReport = useCallback(async (zone, status) => { // used by the markers
    const updated = await report(zone, status); // send the report (shows the toast)
    if (!updated) return false; // failed (the toast explained why)
    setZones((list) => list.map((z) => (z.id === updated.id ? { ...z, ...updated } : z))); // show the new status
    return true; // success
  }, [report]); // rebuilt when report changes

  async function handleLeaving(zone) { // "I'm leaving now" was pressed
    const updated = await leave(zone); // send the notice
    if (updated) { // success
      updateZone(updated); // show the new count
      refresh(); // show the new notice in the list
    } // end of the success case
  } // end of handleLeaving

  // ----- filters -----------------------------------------------------------
  function toggleType(type, checked) { // a type checkbox changed
    setFilters((f) => ({ // new filters
      ...f, // keep the rest
      types: checked ? ALL_TYPES.filter((x) => x === type || f.types.includes(x)) : f.types.filter((x) => x !== type), // add or remove (keeps a fixed order)
    })); // end of setFilters
  } // end of toggleType

  // ----- location ----------------------------------------------------------
  /**
   * Ask the browser for the location.
   * @returns {Promise<{lat: number, lng: number}>} the position (rejects when not available)
   */
  function getLocation() { // used by "near me" and "best spot"
    return new Promise((resolve, reject) => { // wrap the callback API in a promise
      if (!navigator.geolocation) { // not supported
        reject(new Error('no geolocation')); // fail
        return; // stop
      } // end of the support check
      navigator.geolocation.getCurrentPosition( // ask (the browser shows a permission prompt)
        (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }), // success
        reject, // denied / timeout / error
        { enableHighAccuracy: false, timeout: 10_000, maximumAge: 60_000 }, // fast, max 10 s, a 1-minute-old position is fine
      ); // end of getCurrentPosition
    }); // end of the promise
  } // end of getLocation

  async function toggleNearMe() { // "Show notices near me"
    if (position) { // already on
      setPosition(null); // switch off
      return; // done
    } // end of the off case
    try { // the location may be unavailable
      setPosition(await getLocation()); // switch on (reloads the notices)
      showToast(t('map.nearMeOn')); // confirmation
    } catch { // denied or failed
      showToast(t('map.locationDenied'), 'error'); // explain
    } // end of try/catch
  } // end of toggleNearMe

  // ----- 2.1: best spot now ------------------------------------------------
  async function handleBestSpot(event) { // "Find the best spot now"
    const button = event.currentTarget; // focus returns here when the panel closes
    setSearching(true); // show "Finding your location…"
    setBest(null); // clear the old result
    let origin = IUS_ORIGIN; // fallback: the university
    let fromIus = true; // remember which origin was used
    try { // the location may be unavailable
      origin = position ?? (await getLocation()); // "near me" position, or ask now
      fromIus = false; // the user's own location
    } catch { // denied / failed
      /* keep the university as the origin */
    } // end of try/catch
    setSearching(false); // done waiting
    const found = findBestSpot(shownZones, origin); // free first, then nearest
    if (!found) { // nothing free or crowded
      setBest({ text: t('bestSpot.none') }); // explain
      if (isPhone) showToast(t('bestSpot.none')); // 2.4: on phones the result text may be off screen
      return; // stop
    } // end of the empty case
    setBest({ // the result text (kept as text: it describes that moment)
      text: t(fromIus ? 'bestSpot.resultFromIus' : 'bestSpot.result', { // with or without the user's location
        zone: found.zone.name, // the zone name
        status: t(`status.${found.zone.status}`), // "Free" / "Crowded"
        distance: formatDistance(found.distanceMeters), // "350 m"
      }), // end of t
    }); // end of setBest
    openPanel(found.zone.id, button); // show the zone's details
  } // end of handleBestSpot

  // ----- 2.2: keyboard shortcuts ------------------------------------------
  useEffect(() => { // listen for single-key shortcuts while they are switched on
    if (!shortcuts) return undefined; // switched off in the "Display" menu
    const onKey = (event) => { // a key was pressed anywhere on the page
      if (event.defaultPrevented || event.ctrlKey || event.altKey || event.metaKey) return; // combinations belong to the browser
      const el = event.target; // where the user is typing
      const typing = el instanceof HTMLElement && ( // is the user typing in a field?
        el.isContentEditable || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || // editable areas and selects
        (el.tagName === 'INPUT' && !['checkbox', 'radio', 'button', 'submit', 'reset'].includes(el.type)) // text-like inputs (not checkboxes)
      ); // end of the check
      if (typing) return; // typing in a field: never a shortcut
      if (document.querySelector('dialog[open]')) return; // a dialog is open: leave the keys to it
      switch (event.key) { // which key
        case '/': // focus the search
          event.preventDefault(); // do not type "/" into the field
          searchRef.current?.focus(); // jump to the search
          break; // done
        case 'b': bestButtonRef.current?.click(); break; // find the best spot
        case 'f': favoritesRef.current?.click(); break; // favourites filter on / off
        case 'n': nearMeRef.current?.click(); break; // "near me" on / off
        case 'r': refreshRef.current?.click(); break; // refresh now
        case '?': helpRef.current?.open(); break; // show the list of shortcuts
        default: break; // any other key: nothing
      } // end of switch
    }; // end of onKey
    document.addEventListener('keydown', onKey); // listen
    return () => document.removeEventListener('keydown', onKey); // stop listening
  }, [shortcuts]); // when the setting changes

  const keys = (key) => (shortcuts ? key : undefined); // 2.2: aria-keyshortcuts only while shortcuts are on

  /**
   * 2.4: jump to a part of the page (the buttons under the map on phones).
   * @param {{current: HTMLElement|null}} ref the heading of that part
   */
  function jumpTo(ref) { // used by "Filters" and "All zones"
    ref.current?.closest('section')?.scrollIntoView({ block: 'start' }); // scroll there (the CSS keeps clear of the header)
    ref.current?.focus({ preventScroll: true }); // and move the keyboard / screen reader there
  } // end of jumpTo

  const filtersBlock = ( // 2.4: a separate block, because the order is different on phones
    <section key="filters" className="card filters" aria-labelledby="filters-title">{/* filters: every change reloads at once */}
      <h2 id="filters-title" ref={filtersTitleRef} tabIndex={-1} className="visually-hidden">{/* heading for screen readers only */}
        {t('map.filters')}{/* "Filters" */}
      </h2>{/* end of the heading */}
      <form className="filters__form" onSubmit={(e) => e.preventDefault()}>{/* Enter must not reload the page */}
        <div className="filters__group filters__search">{/* 2.2: search by name */}
          <label htmlFor="zone-search" className="field-label">{t('search.label')}</label>{/* "Search zones by name" */}
          <input // the search field
            ref={searchRef} // "/" focuses it
            id="zone-search" // linked to the label
            type="search" // a search field (has a clear button in most browsers)
            name="search" // form name
            autoComplete="off" // no old entries
            maxLength={60} // zone names are short
            placeholder={t('search.placeholder')} // e.g. "e.g. IUS"
            aria-describedby="zone-search-hint" // the hint below
            aria-keyshortcuts={keys('/')} // announced shortcut
            value={filters.search} // current text
            onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))} // filter as the user types
            onKeyDown={(e) => { if (e.key === 'Escape' && filters.search) { e.stopPropagation(); setFilters((f) => ({ ...f, search: '' })); } }} // Escape clears the search (and does not close the panel)
          />{/* end of the input */}
          <span id="zone-search-hint" className="hint">{t('search.hint')}</span>{/* "Accents are optional: cengic finds Čengić." */}
        </div>{/* end of the search */}
        <div className="filters__group">{/* 2.4: area */}
          <label htmlFor="zone-area" className="field-label">{t('area.label')}</label>{/* "Area" */}
          <select // the area select
            id="zone-area" // linked to the label
            name="area" // form name
            value={filters.area} // current value
            onChange={(e) => setFilters((f) => ({ ...f, area: e.target.value }))} // update (the map moves there)
          >{/* end of the opening tag */}
            <option value="">{t('area.all')}</option>{/* "All of Ilidža" */}
            {areas.map((area) => ( // one option per area
              <option key={area} value={area}>{area}</option> // e.g. "Pejton"
            ))}{/* end of the options */}
          </select>{/* end of the select */}
        </div>{/* end of the area */}
        <fieldset className="filters__group">{/* type checkboxes */}
          <legend>{t('map.filterType')}</legend>{/* "Zone type" */}
          {ALL_TYPES.map((type) => ( // one checkbox per type
            <label key={type} className="check">{/* clicking the text ticks the box */}
              <input // the checkbox
                type="checkbox" // a checkbox
                name="type" // form name
                value={type} // e.g. "paid"
                checked={filters.types.includes(type)} // ticked when in the filter
                onChange={(e) => toggleType(type, e.target.checked)} // update the filter
              />{' '}{/* a space */}
              <span>{t(`zoneType.${type}`)}</span>{/* e.g. "Paid" */}
            </label> // end of the checkbox
          ))}{/* end of the checkboxes */}
        </fieldset>{/* end of the types */}
        <div className="filters__group">{/* other filters */}
          <label className="check">{/* accessible filter */}
            <input // the checkbox
              type="checkbox" // a checkbox
              name="accessible" // form name
              checked={filters.accessible} // current value
              onChange={(e) => setFilters((f) => ({ ...f, accessible: e.target.checked }))} // update
            />{' '}{/* a space */}
            <span aria-hidden="true">♿</span> <span>{t('map.filterAccessible')}</span>{/* "Accessible spots only" */}
          </label>{/* end of the checkbox */}
          <label className="check">{/* 2.1: favourites filter */}
            <input // the checkbox
              ref={favoritesRef} // 2.2: "f" clicks it
              aria-keyshortcuts={keys('f')} // 2.2: announced shortcut
              type="checkbox" // a checkbox
              name="favorites" // form name
              checked={filters.favorites} // current value
              onChange={(e) => setFilters((f) => ({ ...f, favorites: e.target.checked }))} // update (no reload needed)
            />{' '}{/* a space */}
            <span aria-hidden="true">★</span> <span>{t('map.filterFavorites')}</span>{/* "Only my favourites" */}
          </label>{/* end of the checkbox */}
          <label htmlFor="max-price" className="field-label">{/* price label */}
            {t('map.filterMaxPrice')}{/* "Maximum price per hour" */}
          </label>{/* end of the label */}
          <select // the price select
            id="max-price" // linked to the label
            name="maxPrice" // form name
            value={filters.maxPrice} // current value
            onChange={(e) => setFilters((f) => ({ ...f, maxPrice: e.target.value }))} // update
          >{/* end of the opening tag */}
            <option value="">{t('map.anyPrice')}</option>{/* "Any price" */}
            {PRICE_OPTIONS.map((o) => ( // one option per price
              <option key={o.value} value={o.value}>{/* the value */}
                {o.label}{/* e.g. "1,00 KM" */}
              </option> // end of the option
            ))}{/* end of the options */}
          </select>{/* end of the select */}
          {filters.maxPrice !== '' && <span className="hint">{t('map.priceUnknownHidden')}</span>}{/* 2.4: "Zones whose price is not known are hidden." */}
        </div>{/* end of the other filters */}
        <div className="filters__actions">{/* buttons */}
          <button type="button" className="btn btn--ghost" onClick={() => setFilters(DEFAULT_FILTERS)}>{/* reset */}
            {t('map.resetFilters')}{/* "Reset" */}
          </button>{/* end of the button */}
          <button type="button" className="btn btn--ghost" ref={refreshRef} aria-keyshortcuts={keys('r')} onClick={refresh}>{/* reload now (2.2: "r") */}
            {t('map.refresh')}{/* "Refresh now" */}
          </button>{/* end of the button */}
          {shortcuts && ( // 2.2: only while shortcuts are on
            <button type="button" className="btn btn--ghost" aria-keyshortcuts="?" onClick={() => helpRef.current?.open()}>{/* opens the list */}
              {t('shortcuts.button')}{/* "Keyboard shortcuts" */}
            </button> // end of the button
          )}{/* end of the shortcuts check */}
        </div>{/* end of the buttons */}
      </form>{/* end of the form */}
      <p className="filters__meta">{/* counters and status */}
        <span aria-live="polite">{t('map.results', { n: shownZones.length })}</span>{/* "6 zones shown" (announced on change) */}
        <span className="muted">{lastRefresh ? t('map.lastRefresh', { time: formatClock(lastRefresh) }) : ''}</span>{/* "Updated 14:05" */}
        <span className={`live-indicator${online && liveConnected ? ' is-on' : ''}`}>{/* 2.1: live status */}
          <span className="live-indicator__dot" aria-hidden="true" />{/* green or grey dot */}
          {t(!online ? 'live.offline' : liveConnected ? 'live.on' : 'live.off')}{/* 2.4: "No connection" / "Live updates on" / "Refreshes every 30 seconds" */}
        </span>{/* end of the indicator */}
      </p>{/* end of the meta line */}
      {filters.favorites && shownZones.length === 0 && zones.length > 0 && <p className="muted">{t('favorites.none')}</p>}{/* 2.1: no favourites match */}
    </section> // end of the filters
  ); // end of filtersBlock

  const bestSpotBlock = ( // 2.4: a separate block, because the order is different on phones
    <section key="best-spot" className="card best-spot" aria-labelledby="best-spot-title">{/* 2.1: best spot now */}
      <h2 id="best-spot-title">{t('bestSpot.title')}</h2>{/* "Best spot now" */}
      <p className="muted">{t('bestSpot.rule')}</p>{/* how it decides */}
      <button type="button" className="btn btn--primary" ref={bestButtonRef} aria-keyshortcuts={keys('b')} onClick={handleBestSpot} disabled={searching}>{/* find it (2.2: "b") */}
        {searching ? t('bestSpot.searching') : t('bestSpot.button')}{/* "Finding your location…" / "Find the best spot now" */}
      </button>{/* end of the button */}
      <p className="best-spot__result" role="status">{/* the result is read out by screen readers */}
        {best?.text ?? ''}{/* the result text, or nothing */}
      </p>{/* end of the result */}
    </section> // end of best spot
  ); // end of bestSpotBlock

  const mapBlock = ( // 2.4: a separate block, because the order is different on phones
    <div key="map" className={`map-layout${selectedZone ? ' map-layout--with-panel' : ''}`}>{/* map + panel */}
      <div role="region" aria-label={t('map.mapLabel')} className="map-region">{/* named map region */}
        <MapContainer center={ILIDZA_CENTER} zoom={ILIDZA_ZOOM} className="map" scrollWheelZoom>{/* the Leaflet map (2.4: starts with all of Ilidža) */}
          <TileLayer url={TILE_URL} attribution={TILE_ATTRIBUTION} maxZoom={19} />{/* OpenStreetMap images */}
          <FitToZones zones={shownZones} area={loadedArea} />{/* zoom to the zones once (2.4: and after choosing an area) */}
          <PanToZone zone={selectedZone} zones={shownZones} isPhone={isPhone} />{/* follow the selection */}
          <KeepMapSized />{/* react to panel opening */}
          <ZoneLayer // 2.4: markers, numbered circles and places to pay
            zones={shownZones} // the zones shown
            payPoints={payPoints} // 2.2: places to pay
            user={user} // 2.2: for the popup's report buttons
            busy={busy} // 2.2: a report is being sent
            onOpen={openPanel} // open the panel
            onQuickReport={handleQuickReport} // 2.2: report from the popup
            registerElement={registerElement} // where focus can return to
          />{/* end of the zones */}
          {position && ( // "near me" is on: show the user's position
            <CircleMarker center={[position.lat, position.lng]} radius={8} className="user-marker">{/* blue dot */}
              <Tooltip>{t('map.youAreHere')}</Tooltip>{/* "You are here" */}
            </CircleMarker> // end of the dot
          )}{/* end of the position check */}
        </MapContainer>{/* end of the map */}
        {isPhone && ( // 2.4: buttons under the map, within reach of the thumb
          <div className="map-tools">{/* three buttons side by side */}
            <button type="button" className="btn btn--primary btn--small" onClick={handleBestSpot} disabled={searching}>{/* the same as in the box below */}
              {searching ? t('bestSpot.searching') : t('bestSpot.title')}{/* "Best spot now" */}
            </button>{/* end of the button */}
            <button type="button" className="btn btn--secondary btn--small" onClick={() => jumpTo(filtersTitleRef)}>{/* down to the filters */}
              {t('map.filters')}{/* "Filters" */}
            </button>{/* end of the button */}
            <button type="button" className="btn btn--secondary btn--small" onClick={() => jumpTo(listTitleRef)}>{/* down to the list */}
              {t('map.zoneList')}{/* "All zones" */}
            </button>{/* end of the button */}
          </div> // end of the buttons
        )}{/* end of the phone check */}
      </div>{/* end of the map region */}

      {selectedZone && ( // side panel (bottom sheet on phones) with the selected zone
        <aside className="zone-panel" aria-labelledby="zone-panel-title">{/* named by the zone heading */}
          <button // close button
            type="button" // not a form submit
            className="icon-button zone-panel__close" // round button in the corner
            aria-label={t('panel.close')} // "Close details"
            title={t('panel.close')} // tooltip
            onClick={closePanel} // close
          >{/* end of the opening tag */}
            <span aria-hidden="true">×</span>{/* the visible cross */}
          </button>{/* end of the button */}
          <ZoneDetails // the zone information
            zone={selectedZone} // the zone
            user={user} // the user
            busy={busy} // a request is running
            onReport={handleReport} // status buttons
            onLeaving={handleLeaving} // "I'm leaving now"
            headingId="zone-panel-title" // heading id
            headingRef={headingRef} // heading ref (focus)
            idPrefix="panel" // unique ids
            payPoints={selectedPayPoints} // 2.2: its places to pay
          />{/* end of the details */}
        </aside> // end of the panel
      )}{/* end of the panel check */}
    </div> // end of map + panel
  ); // end of mapBlock

  return ( // what the page draws
    <div className="container map-page">{/* page width */}
      <div className="page-intro">{/* heading + intro */}
        <h1>{t('map.title')}</h1>{/* "Parking map" */}
        <p>{t('map.intro')}</p>{/* explanation */}
      </div>{/* end of the intro */}

      {/* 2.4: on phones the map comes first. The keys let React move the blocks instead of rebuilding them. */}
      {isPhone ? [mapBlock, filtersBlock, bestSpotBlock] : [filtersBlock, bestSpotBlock, mapBlock]}{/* map, filters and "best spot now" */}

      <ul className="legend" aria-labelledby="legend-title">{/* the legend */}
        <li id="legend-title" className="legend__title">{/* its title */}
          {t('map.legend')}{/* "Legend" */}
        </li>{/* end of the title */}
        {LEGEND.map(([status, symbol]) => ( // one entry per status
          <li key={status}>{/* entry */}
            <span className={`legend__marker zone-marker zone-marker--${status}`} aria-hidden="true">{/* a small marker */}
              {symbol}{/* its symbol */}
            </span>{' '}{/* a space */}
            <span>{t(`status.${status}`)}</span>{/* the status name */}
          </li> // end of the entry
        ))}{/* end of the statuses */}
        <li>{/* accessible entry */}
          <span className="legend__marker zone-marker zone-marker--unknown zone-marker--accessible" aria-hidden="true">{/* marker with a blue ring */}
            ?{/* symbol */}
          </span>{' '}{/* a space */}
          <span>{t('panel.accessible')}</span>{/* "Has accessible spots" */}
        </li>{/* end of the entry */}
        <li>{/* 2.1: favourite entry */}
          <span className="legend__marker zone-marker zone-marker--unknown zone-marker--favorite" aria-hidden="true">{/* marker with a star */}
            ?{/* symbol */}
          </span>{' '}{/* a space */}
          <span>{t('favorites.legend')}</span>{/* "Favourite" */}
        </li>{/* end of the entry */}
        <li>{/* 2.2: place to pay entry */}
          <span className="legend__marker pay-marker pay-marker--inline" aria-hidden="true">{/* the square */}
            KM{/* its text */}
          </span>{' '}{/* a space */}
          <span>{t('pay.legend')}</span>{/* "Place to pay" */}
        </li>{/* end of the entry */}
      </ul>{/* end of the legend */}

      <ShortcutHelp ref={helpRef} />{/* 2.2: the shortcut list (a dialog, hidden until opened) */}

      <div className="map-lists">{/* the lists under the map */}
        <section className="card" aria-labelledby="leaving-title">{/* "leaving now" notices */}
          <h2 id="leaving-title">{t('leaving.title')}</h2>{/* "Spots being freed now" */}
          <button type="button" className="btn btn--ghost btn--small" ref={nearMeRef} aria-keyshortcuts={keys('n')} aria-pressed={!!position} onClick={toggleNearMe}>{/* toggle button (2.2: "n") */}
            {position ? t('map.nearMeOff') : t('map.nearMe')}{/* "Show all notices" / "Show notices near me" */}
          </button>{/* end of the button */}
          <ul className="plain-list" aria-live="polite">{/* new notices are announced */}
            {notices.length === 0 && <li className="muted">{t('leaving.none')}</li>}{/* empty list */}
            {notices.map((n) => ( // one item per notice
              <li key={n.id} className="leaving-item">{/* the notice */}
                <span aria-hidden="true">🚗 </span>{/* car symbol */}
                <button type="button" className="link-button" onClick={(e) => openPanel(n.zoneId, e.currentTarget)}>{/* opens the zone */}
                  {t('leaving.notice', { zone: n.zoneName, time: timeAgo(n.createdAt) })}{/* "Someone is leaving X - 2 min ago" */}
                </button>{/* end of the button */}
                {n.distanceMeters !== null && ( // distance known ("near me" on)
                  <span className="muted"> · {t('leaving.distance', { m: n.distanceMeters })}</span> // "350 m away"
                )}{/* end of the distance check */}
              </li> // end of the notice
            ))}{/* end of the notices */}
          </ul>{/* end of the list */}
        </section>{/* end of the notices card */}

        <section className="card card--accessible" aria-labelledby="accessible-title">{/* accessible spots shown separately */}
          <h2 id="accessible-title">{/* heading */}
            <span aria-hidden="true">♿ </span>{/* symbol */}
            {t('map.accessibleList')}{/* "Accessible parking spots" */}
          </h2>{/* end of the heading */}
          <p className="muted">{t('map.accessibleHint')}</p>{/* explanation */}
          <ul className="zone-list">{/* the zones */}
            {accessibleZones.length === 0 && <li className="muted">{t('map.noAccessible')}</li>}{/* empty list */}
            {accessibleZones.map((zone) => ( // one item per zone
              <ZoneListItem key={zone.id} zone={zone} onOpen={openPanel} /> // the item
            ))}{/* end of the zones */}
          </ul>{/* end of the list */}
        </section>{/* end of the accessible card */}

        <section className="card" aria-labelledby="zone-list-title">{/* same zones as the map, as a keyboard / screen-reader friendly list */}
          <h2 id="zone-list-title" ref={listTitleRef} tabIndex={-1}>{t('map.zoneList')}</h2>{/* "All zones" */}
          <p className="muted">{t('map.zoneListHint')}</p>{/* explanation (favourites first) */}
          <p className="hint">{t('favorites.hint')}</p>{/* 2.1: "Favourites are saved in this browser only." */}
          <ul className="zone-list">{/* the zones */}
            {sortedZones.length === 0 && <li className="muted">{t(!online && !lastRefresh ? 'offline.noData' : 'map.noZones')}</li>}{/* empty list (2.4: or never loaded because there is no connection) */}
            {sortedZones.map((zone) => ( // one item per zone
              <ZoneListItem key={zone.id} zone={zone} onOpen={openPanel} /> // the item
            ))}{/* end of the zones */}
          </ul>{/* end of the list */}
        </section>{/* end of the zone list card */}
      </div>{/* end of the lists */}
    </div> // end of the page
  ); // end of return
} // end of MapPage
