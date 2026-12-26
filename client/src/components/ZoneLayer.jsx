/**
 * ZoneLayer.jsx - 2.4 everything the map page draws for the zones: one marker
 * per zone (moved here from MapPage.jsx), a numbered circle for zones that
 * would cover each other, and the places to pay.
 *
 * The grouping itself is in utils/cluster.js. It is our own small code
 * instead of a library, so nothing had to be added to the project.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'; // React hooks
import { Marker, Popup, Tooltip, useMap } from 'react-leaflet'; // React wrappers for Leaflet
import L from 'leaflet'; // Leaflet itself (for bounds)
import { useI18n } from '../i18n/I18nContext.jsx'; // translations
import { useFavorites } from '../context/FavoritesContext.jsx'; // 2.1: favourites
import { useOnline } from '../context/ConnectionContext.jsx'; // 2.4: is there a connection?
import useFormat from '../hooks/useFormat.js'; // formatting
import QuickReport from './QuickReport.jsx'; // 2.2: popup on the marker
import { zoneIcon, clusterIcon, PAY_POINT_ICON } from './mapConfig.js'; // the icons
import { clusterZones, CLUSTER_MAX_ZOOM } from '../utils/cluster.js'; // 2.4: grouping
import { whenStill } from '../utils/whenStill.js'; // 2.4: wait for a running zoom animation

const STATUS_ORDER = ['free', 'crowded', 'full', 'closed', 'unknown']; // order in the text of a circle

/**
 * One zone marker. The icon is memoised on what it shows, so polling does
 * not replace the marker element (that would drop keyboard focus).
 * After every render we (re)apply the accessible name and Enter/Space.
 * 2.2: a click (or Enter / Space) opens a quick-report popup; its "All
 * details" button opens the side panel.
 * @param {object} props zone, label, isFavorite, isOld (2.4: no connection), onOpen, registerMarker, user, busy, onQuickReport
 */
function ZoneMarker({ zone, label, isFavorite, isOld, onOpen, registerMarker, user, busy, onQuickReport }) { // used by ZoneLayer below
  const markerRef = useRef(null); // the Leaflet marker
  const icon = useMemo( // build the icon ...
    () => zoneIcon(zone, isFavorite, isOld), // ... with the status symbol (2.1: and the star, 2.4: faded without a connection)
    [zone.status, zone.isAccessible, zone.leavingCount > 0, isFavorite, isOld], // deliberately limited: rebuild only when the look changes
  ); // end of useMemo

  useEffect(() => { // after every render
    const marker = markerRef.current; // the Leaflet marker
    const node = marker?.getElement(); // its HTML element
    if (!node) return; // not drawn yet
    registerMarker(zone.id, marker); // let the page find it (to return focus)
    node.setAttribute('role', 'button'); // screen readers: it is a button
    node.setAttribute('aria-label', label); // e.g. "IUS: Free, 1,00 KM / h"
    node.setAttribute('aria-haspopup', 'dialog'); // 2.2: it opens a popup
    node.setAttribute('title', zone.name); // tooltip for mouse users
    node.onkeydown = (e) => { // keyboard support
      if (e.key === 'Enter' || e.key === ' ') { // Enter or Space
        e.preventDefault(); // Space would scroll the page (and Leaflet would also treat Enter as a click)
        marker.openPopup(); // 2.2: open the quick-report popup
      } // end of the key check
    }; // end of onkeydown
  }); // no dependency list: runs after every render

  /** 2.2: close the popup and give focus back to the marker. */
  const closePopup = useCallback(() => { // used by Escape and after a report
    markerRef.current?.closePopup(); // close it
    markerRef.current?.getElement()?.focus(); // the marker element may have been replaced: use the current one
  }, []); // never changes

  /** 2.2: "All details" - close the popup and open the side panel. */
  const openDetails = useCallback(() => { // used by the popup
    const node = markerRef.current?.getElement() ?? null; // the marker element (focus returns here when the panel closes)
    markerRef.current?.closePopup(); // close the popup
    onOpen(zone.id, node); // open the panel
  }, [onOpen, zone.id]); // rebuilt when these change

  /**
   * 2.2: a report from the popup; closes the popup when it was sent.
   * @param {object} z the zone
   * @param {string} status the reported status
   */
  const reportFromPopup = useCallback(async (z, status) => { // used by the popup
    const ok = await onQuickReport(z, status); // send it (the page shows the toast)
    if (ok) closePopup(); // success: close and return focus
  }, [onQuickReport, closePopup]); // rebuilt when these change

  useEffect(() => () => registerMarker(zone.id, null), [zone.id, registerMarker]); // forget the marker when it disappears

  return ( // the marker
    <Marker // react-leaflet marker
      ref={markerRef} // gives access to the Leaflet object
      position={[zone.lat, zone.lng]} // where
      icon={icon} // the round status icon
      keyboard // reachable with Tab
      riseOnHover // comes to the front on hover
    >{/* end of the opening tag (2.2: a click opens the popup below) */}
      <Popup className="quick-report-popup" minWidth={220} maxWidth={300} autoPanPadding={[24, 24]}>{/* the quick-report popup */}
        <QuickReport // its content (only drawn while open)
          zone={zone} // the zone
          user={user} // the user (or null)
          busy={busy} // a report is being sent
          onReport={reportFromPopup} // a status button
          onDetails={openDetails} // "All details"
          onClose={closePopup} // Escape
        />{/* end of the content */}
      </Popup>{/* end of the popup */}
    </Marker> // end of the marker
  ); // end of return
} // end of ZoneMarker

/**
 * 2.4: the numbered circle for several zones. A click (or Enter / Space)
 * zooms in until the group splits up.
 * @param {object} props group, label, registerCluster, onOpen
 */
function ClusterMarker({ group, label, registerCluster, onOpen }) { // used by ZoneLayer below
  const markerRef = useRef(null); // the Leaflet marker
  const count = group.zones.length; // how many zones
  const icon = useMemo(() => clusterIcon(count), [count]); // rebuilt only when the number changes

  useEffect(() => { // after every render
    const node = markerRef.current?.getElement(); // its HTML element
    if (!node) return; // not drawn yet
    registerCluster(group, node); // let the layer find it (to give it focus)
    node.setAttribute('role', 'button'); // screen readers: it is a button
    node.setAttribute('aria-label', label); // e.g. "3 zones here (Free: 1, Unknown: 2). Zoom in"
    node.setAttribute('title', label); // the same text for mouse users
    node.onkeydown = (e) => { // keyboard support
      if (e.key === 'Enter' || e.key === ' ') { // Enter or Space
        e.preventDefault(); // Space would scroll the page (and Leaflet would also treat Enter as a click)
        onOpen(group); // zoom in
      } // end of the key check
    }; // end of onkeydown
  }); // no dependency list: runs after every render
  useEffect(() => () => registerCluster(group, null), [group.key, registerCluster]); // forget the circle when it disappears

  return ( // the circle
    <Marker // react-leaflet marker
      ref={markerRef} // gives access to the Leaflet object
      position={[group.lat, group.lng]} // the middle of its zones
      icon={icon} // the dark circle
      keyboard // reachable with Tab
      eventHandlers={{ click: () => onOpen(group) }} // mouse and touch
    /> // end of the marker
  ); // end of return
} // end of ClusterMarker

/**
 * All zones on the map.
 * @param {object} props
 *   zones           the zones to show
 *   payPoints       places to pay (all zones)
 *   user, busy      for the popup's report buttons
 *   onOpen          called with (zoneId, element) for "All details"
 *   onQuickReport   called with (zone, status)
 *   registerElement called with (zoneId, element or null): where focus can return to
 */
export default function ZoneLayer({ zones, payPoints, user, busy, onOpen, onQuickReport, registerElement }) { // used by the map page
  const { t } = useI18n(); // translate function
  const { formatPrice } = useFormat(); // formatting
  const { isFavorite } = useFavorites(); // 2.1: favourites
  const online = useOnline(); // is the server reachable?
  const map = useMap(); // the Leaflet map
  const [zoom, setZoom] = useState(() => map.getZoom()); // the current zoom level
  const focusZone = useRef(null); // zone that gets focus after a circle was opened
  const elements = useRef(new Map()); // zone id -> the element that shows it (its marker, or the circle it is in)
  useEffect(() => { // regroup after zooming
    const update = () => setZoom(map.getZoom()); // take over the new zoom level
    update(); // the map may have moved before we started to listen
    map.on('zoomend', update); // one listener that stays (useMapEvents renews its listener at every render and can miss a jump)
    return () => map.off('zoomend', update); // stop listening on unmount
  }, [map]); // when the map changes (never)

  const groups = useMemo(() => clusterZones(zones, zoom), [zones, zoom]); // the zones, grouped where they are too close
  const alone = new Set(groups.filter((g) => g.zones.length === 1).map((g) => g.zones[0].id)); // zones with their own marker

  const remember = useCallback((zoneId, element) => { // keep our list and the page's list up to date
    if (element) elements.current.set(zoneId, element); // add
    else elements.current.delete(zoneId); // remove
    registerElement(zoneId, element); // tell the page
  }, [registerElement]); // never changes in practice
  const registerMarker = useCallback((zoneId, marker) => remember(zoneId, marker?.getElement() ?? null), [remember]); // a zone marker registers itself
  const registerCluster = useCallback((group, element) => { // a circle registers itself for all its zones
    group.zones.forEach((zone) => { // each zone in it
      if (element || !elements.current.get(zone.id)?.isConnected) remember(zone.id, element); // when it disappears, keep zones that already have a new element
    }); // end of forEach
  }, [remember]); // never changes in practice

  /** Zoom in so far that the group splits up; its first zone gets the focus. */
  const openCluster = useCallback((group) => { // used by the circles
    whenStill(map, () => { // not while the map is still zooming
      const bounds = L.latLngBounds(group.zones.map((z) => [z.lat, z.lng])); // the area of its zones
      const fits = map.getBoundsZoom(bounds, false, L.point(120, 120)); // the zoom at which they fill the map
      focusZone.current = group.zones[0].id; // give focus to it after zooming
      map.setView(bounds.getCenter(), Math.min(CLUSTER_MAX_ZOOM, Math.max(fits, map.getZoom() + 1))); // always at least one step closer
    }); // end of whenStill
  }, [map]); // never changes in practice

  useEffect(() => { // after regrouping: the opened circle is gone, so move the focus
    if (focusZone.current === null) return; // no circle was opened
    elements.current.get(focusZone.current)?.focus({ preventScroll: true }); // the zone's marker (or a smaller circle)
    focusZone.current = null; // done
  }, [zoom]); // only after zooming

  const statusText = (zone) => `${t(`status.${zone.status}`)}${!online && zone.status !== 'unknown' ? ` ${t('offline.old')}` : ''}`; // "Free", or "Free (may be old)" without a connection
  const zoneLabel = (zone) => `${zone.name}: ${statusText(zone)}, ${formatPrice(zone.pricePerHour)}${zone.access === 'public' ? '' : `, ${t(`access.${zone.access}`)}`}`; // accessible marker name (2.5: + "Customers only")
  const clusterLabel = (group) => t('cluster.label', { // accessible name of a circle
    n: group.zones.length, // how many zones
    list: STATUS_ORDER // how many of each status
      .map((status) => [status, group.zones.filter((z) => z.status === status).length]) // count them
      .filter(([, count]) => count > 0) // leave out zeros
      .map(([status, count]) => `${t(`status.${status}`)}: ${count}`) // "Free: 1"
      .join(', '), // "Free: 1, Unknown: 2"
  }); // end of t

  return ( // what this component draws
    <>{/* markers only */}
      {groups.map((group) => (group.zones.length > 1 ? ( // several zones: a circle
        <ClusterMarker key={`group-${group.key}`} group={group} label={clusterLabel(group)} registerCluster={registerCluster} onOpen={openCluster} /> // the circle
      ) : ( // one zone: its own marker
        <ZoneMarker // the marker
          key={group.zones[0].id} // React key
          zone={group.zones[0]} // the zone
          label={zoneLabel(group.zones[0])} // its accessible name
          isFavorite={isFavorite(group.zones[0].id)} // 2.1: star on favourites
          isOld={!online} // 2.4: faded without a connection
          onOpen={onOpen} // open the panel
          registerMarker={registerMarker} // register for focus return
          user={user} // 2.2: for the popup's report buttons
          busy={busy} // 2.2: a report is being sent
          onQuickReport={onQuickReport} // 2.2: report from the popup
        /> // end of the marker
      )))}{/* end of the groups */}
      {payPoints.filter((p) => alone.has(p.zoneId)).map((p) => ( // 2.2: one square per place to pay (2.4: only next to zones with their own marker)
        <Marker key={`pay-${p.id}`} position={[p.lat, p.lng]} icon={PAY_POINT_ICON} keyboard={false}>{/* not in the Tab order: the same list is in the zone details */}
          <Tooltip>{`${t('pay.mapLabel', { zone: p.zoneName })}${p.note ? ` - ${p.note}` : ''}`}</Tooltip>{/* "Place to pay (IUS Parking A) - next to the entrance"; React escapes the note */}
        </Marker> // end of the marker
      ))}{/* end of the places to pay */}
    </> // end of the markers
  ); // end of return
} // end of ZoneLayer
