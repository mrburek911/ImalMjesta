/**
 * ZoneLayer.jsx - 2.4 everything the map page draws for the zones: one marker
 * per zone (moved here from MapPage.jsx), a numbered circle for zones that
 * would cover each other, and the places to pay.
 *
 * The grouping itself is in utils/cluster.js. It is our own small code
 * instead of a library, so nothing had to be added to the project.
 *
 * Uses: client/src/components/QuickReport.jsx, client/src/components/mapConfig.js,
 *    client/src/context/ConnectionContext.jsx, client/src/context/FavoritesContext.jsx,
 *    client/src/hooks/useFormat.js, client/src/i18n/I18nContext.jsx, client/src/utils/cluster.js,
 *    client/src/utils/whenStill.js
 * Used by: client/src/pages/MapPage.jsx
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'; // tools of React for components. useCallback = remembers a function, useEffect = does something after drawing, useMemo = remembers a calculated result, useRef = a box that keeps its content, useState = keeps a value between two drawings
import { Marker, Popup, Tooltip, useMap } from 'react-leaflet'; // React wrappers for Leaflet. Marker = a sign on the map, Popup = the window of a marker, Tooltip = a small text at the mouse, useMap = the map object of Leaflet. import { a } from file = take the part with the name a out of that file
import L from 'leaflet'; // Leaflet itself (for bounds). without { } = the main thing ("export default") of that file
import { useI18n } from '../i18n/I18nContext.jsx'; // the texts in Bosnian and English
import { useFavorites } from '../context/FavoritesContext.jsx'; // 2.1: favourites
import { useOnline } from '../context/ConnectionContext.jsx'; // 2.4: is there a connection?
import useFormat from '../hooks/useFormat.js'; // functions that write times, prices, distances and errors as text (client/src/hooks/useFormat.js)
import QuickReport from './QuickReport.jsx'; // 2.2: popup on the marker
import { zoneIcon, clusterIcon, PAY_POINT_ICON } from './mapConfig.js'; // the icons
import { clusterZones, CLUSTER_MAX_ZOOM } from '../utils/cluster.js'; // 2.4: grouping
import { whenStill } from '../utils/whenStill.js'; // 2.4: wait for a running zoom animation

const STATUS_ORDER = ['free', 'crowded', 'full', 'closed', 'unknown']; // the texts of the numbered circles always list the statuses in this order. const = a name whose value is set once

/**
 * One zone marker. The icon is memoised on what it shows, so polling does
 * not replace the marker element (that would drop keyboard focus).
 * After every render we (re)apply the accessible name and Enter/Space.
 * 2.2: a click (or Enter / Space) opens a quick-report popup; its "All
 * details" button opens the side panel.
 * @param {object} props zone, label, isFavorite, isOld (2.4: no connection), onOpen, registerMarker, user, busy, onQuickReport
 */
function ZoneMarker({ zone, label, isFavorite, isOld, onOpen, registerMarker, user, busy, onQuickReport }) { // only used in this file. ({ a, b }) = the function gets one object and takes these parts out of it
  const markerRef = useRef(null); // .current will be the marker object of Leaflet. useRef = a box whose content (.current) stays the same between two drawings
  const icon = useMemo( // useMemo builds it again only if one of the values below has changed
    () => zoneIcon(zone, isFavorite, isOld), // zoneIcon is in mapConfig.js. (x) => y = a short function: it gets x and gives back y
    [zone.status, zone.isAccessible, zone.leavingCount > 0, isFavorite, isOld], // everything that can be seen on the icon; the rest of the zone does not matter
  ); // end of useMemo: ) ends useMemo(, the semicolon ends the command

  useEffect(() => { // no list behind this effect, so it runs after every drawing: Leaflet may have made a new element. useEffect runs this function after drawing; the list at its end says when to run it again
    const marker = markerRef.current; // null before the first drawing
    const node = marker?.getElement(); // the <div> of the marker on the page. ?. = stop without an error if the part before it is missing
    if (!node) return; // nothing to describe yet. ! = not. return = leave the function here
    registerMarker(zone.id, marker); // "remember" below puts it into two lists
    node.setAttribute('role', 'button'); // a <div> says nothing to a screen reader, so we tell it what this is
    node.setAttribute('aria-label', label); // the name that is read out
    node.setAttribute('aria-haspopup', 'dialog'); // tells screen readers that a window will open
    node.setAttribute('title', zone.name); // the small text that appears when the mouse rests on it
    node.onkeydown = (e) => { // replaces the old function, so there is always exactly one
      if (e.key === 'Enter' || e.key === ' ') { // ' ' is the space bar. || = or. === = is exactly the same
        e.preventDefault(); // preventDefault stops what the browser would normally do
        marker.openPopup(); // the popup contains QuickReport.jsx
      } // end of the key check: } ends the "if" part
    }; // end of onkeydown: } ends the function, the semicolon ends the command
  }); // no dependency list: runs after every render: } ends the function, ) ends useEffect(, the semicolon ends the command

  /** 2.2: close the popup and give focus back to the marker. */
  const closePopup = useCallback(() => { // used by the popup and after a report. useCallback keeps the same function until something in the list at its end changes
    markerRef.current?.closePopup(); // ?. in case the marker has just disappeared
    markerRef.current?.getElement()?.focus(); // without this the keyboard would start at the top of the page again. .focus() puts the keyboard on this element
  }, []); // [] = always the same function

  /** 2.2: "All details" - close the popup and open the side panel. */
  const openDetails = useCallback(() => { // the button "All details"
    const node = markerRef.current?.getElement() ?? null; // remembered before the popup closes. ?? = take the value on the right if the left one is missing (null or undefined)
    markerRef.current?.closePopup(); // popup and panel together would be too much
    onOpen(zone.id, node); // openPanel of MapPage.jsx
  }, [onOpen, zone.id]); // the function uses these two values, so it is built again when they change

  /**
   * 2.2: a report from the popup; closes the popup when it was sent.
   * @param {object} z the zone
   * @param {string} status the reported status
   */
  const reportFromPopup = useCallback(async (z, status) => { // async, because the answer of the server is awaited
    const ok = await onQuickReport(z, status); // handleQuickReport of MapPage.jsx; true = it was accepted. await = wait for the answer before going on
    if (ok) closePopup(); // after an error the popup stays open, so the user can try again. if (condition) = do it only when the condition is true
  }, [onQuickReport, closePopup]); // the function uses these two values

  useEffect(() => () => registerMarker(zone.id, null), [zone.id, registerMarker]); // two arrows: the effect does nothing, but gives back a function that React calls when the marker disappears

  return ( // the marker
    <Marker // react-leaflet marker. Marker (react-leaflet) = a sign on the map
      ref={markerRef} // gives access to the Leaflet object. ref = connects the element with a box made by useRef. { } inside the tags = here JavaScript begins, and its result is shown
      position={[zone.lat, zone.lng]} // where. position = [latitude, longitude]
      icon={icon} // the round status icon. icon = how it looks
      keyboard // reachable with Tab
      riseOnHover // comes to the front on hover
    >{/* end of the opening tag (2.2: a click opens the popup below): > ends the first tag of <Marker>; what follows stands inside it */}
      <Popup className="quick-report-popup" minWidth={220} maxWidth={300} autoPanPadding={[24, 24]}>{/* the quick-report popup. Popup = the small window of a marker. className = the name(s) under which the CSS files describe the look: .quick-report-popup is in components.css */}
        <QuickReport // its content (only drawn while open). <QuickReport> is our own component from QuickReport.jsx; the names after it are the values it gets
          zone={zone} // the zone
          user={user} // the user (or null)
          busy={busy} // a report is being sent
          onReport={reportFromPopup} // a status button
          onDetails={openDetails} // "All details"
          onClose={closePopup} // Escape. onClose = the function that runs when it is closed
        />{/* end of the content: /> ends <QuickReport ...; the / says that nothing stands inside it */}
      </Popup>{/* end of the popup: </...> closes the tag with the same name */}
    </Marker> // end of the marker
  ); // end of return: ) ends what return gives back, the semicolon ends the command
} // end of ZoneMarker: } ends the function ZoneMarker

/**
 * 2.4: the numbered circle for several zones. A click (or Enter / Space)
 * zooms in until the group splits up.
 * @param {object} props group, label, registerCluster, onOpen
 */
function ClusterMarker({ group, label, registerCluster, onOpen }) { // only used in this file. ({ a, b }) = the function gets one object and takes these parts out of it
  const markerRef = useRef(null); // the Leaflet marker. useRef = a box whose content (.current) stays the same between two drawings
  const count = group.zones.length; // the number inside the circle
  const icon = useMemo(() => clusterIcon(count), [count]); // clusterIcon is in mapConfig.js. useMemo calculates again only when something in the list at its end changes. (x) => y = a short function: it gets x and gives back y

  useEffect(() => { // no list behind this effect, so it runs after every drawing. useEffect runs this function after drawing; the list at its end says when to run it again
    const node = markerRef.current?.getElement(); // the <div> of the circle on the page. ?. = stop without an error if the part before it is missing
    if (!node) return; // nothing to describe yet. ! = not
    registerCluster(group, node); // registerCluster below remembers this element for every zone in the circle
    node.setAttribute('role', 'button'); // a <div> says nothing to a screen reader, so we tell it what this is
    node.setAttribute('aria-label', label); // the name that is read out
    node.setAttribute('title', label); // the small text that appears when the mouse rests on it
    node.onkeydown = (e) => { // replaces the old function, so there is always exactly one
      if (e.key === 'Enter' || e.key === ' ') { // ' ' is the space bar. || = or. === = is exactly the same
        e.preventDefault(); // preventDefault stops what the browser would normally do
        onOpen(group); // openCluster below
      } // end of the key check: } ends the "if" part
    }; // end of onkeydown: } ends the function, the semicolon ends the command
  }); // no dependency list: runs after every render: } ends the function, ) ends useEffect(, the semicolon ends the command
  useEffect(() => () => registerCluster(group, null), [group.key, registerCluster]); // group.key changes when other zones are in the circle

  return ( // the circle
    <Marker // react-leaflet marker
      ref={markerRef} // gives access to the Leaflet object
      position={[group.lat, group.lng]} // the middle of its zones
      icon={icon} // the dark circle
      keyboard // reachable with Tab
      eventHandlers={{ click: () => onOpen(group) }} // mouse and touch
    /> // end of the marker: /> ends <Marker ...; the / says that nothing stands inside it
  ); // end of return: ) ends what return gives back, the semicolon ends the command
} // end of ClusterMarker: } ends the function ClusterMarker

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
export default function ZoneLayer({ zones, payPoints, user, busy, onOpen, onQuickReport, registerElement }) { // MapPage.jsx draws it inside its map. export default = the main thing of this file; it is imported without { }
  const { t } = useI18n(); // t('name') gives a text in the chosen language (client/src/i18n/I18nContext.jsx). const { a, b } = x takes the parts a and b out of the object x
  const { formatPrice } = useFormat(); // functions that write times, prices, distances and errors as text (client/src/hooks/useFormat.js)
  const { isFavorite } = useFavorites(); // 2.1: favourites
  const online = useOnline(); // without a connection the markers become pale
  const map = useMap(); // useMap() works only inside a <MapContainer>
  const [zoom, setZoom] = useState(() => map.getZoom()); // () => ... = asked only once, at the start. useState keeps a value between two drawings: [the value, the function that changes it]; changing it draws the component again. [a, b] = takes the first and the second element out of a list
  const focusZone = useRef(null); // the number of a zone, or null
  const elements = useRef(new Map()); // a Map: number of the zone -> element on the page. new Map() = a list of pairs: key and value
  useEffect(() => { // an effect, because it works with the real map
    const update = () => setZoom(map.getZoom()); // the new number draws the layer again and groups the zones anew
    update(); // "update" is called once by hand
    map.on('zoomend', update); // on() = call this function whenever a zoom has ended
    return () => map.off('zoomend', update); // React calls this function when the map disappears
  }, [map]); // only for another map

  const groups = useMemo(() => clusterZones(zones, zoom), [zones, zoom]); // the calculation is in client/src/utils/cluster.js
  const alone = new Set(groups.filter((g) => g.zones.length === 1).map((g) => g.zones[0].id)); // filter keeps groups with exactly one zone, map takes its number, and a Set can answer "is it in there?" quickly. new Set() = a list in which every value exists only once. .map() makes a new list by doing something with every element

  const remember = useCallback((zoneId, element) => { // used by the two functions below. useCallback keeps the same function until something in the list at its end changes
    if (element) elements.current.set(zoneId, element); // set(key, value) of a Map
    else elements.current.delete(zoneId); // null means that the element is gone
    registerElement(zoneId, element); // registerElement of MapPage.jsx, which needs the element to give the focus back
  }, [registerElement]); // the function uses this value
  const registerMarker = useCallback((zoneId, marker) => remember(zoneId, marker?.getElement() ?? null), [remember]); // ?? null, because a missing marker gives undefined
  const registerCluster = useCallback((group, element) => { // a circle stands for several zones, so all of them point to the same element
    group.zones.forEach((zone) => { // for each zone in the circle. .forEach() does something with every element
      if (element || !elements.current.get(zone.id)?.isConnected) remember(zone.id, element); // isConnected = is the element still on the page? If the zone already has a new element, the old circle must not delete it
    }); // end of forEach: } ends the function, ) ends .forEach(, the semicolon ends the command
  }, [remember]); // the function uses this value

  /** Zoom in so far that the group splits up; its first zone gets the focus. */
  const openCluster = useCallback((group) => { // called by a click or the Enter key. (x) => y = a short function: it gets x and gives back y
    whenStill(map, () => { // client/src/utils/whenStill.js: Leaflet ignores a move while it is still zooming
      const bounds = L.latLngBounds(group.zones.map((z) => [z.lat, z.lng])); // the smallest rectangle that contains all zones of the group
      const fits = map.getBoundsZoom(bounds, false, L.point(120, 120)); // 120 pixels stay free around them
      focusZone.current = group.zones[0].id; // the effect below gives the focus to this zone
      map.setView(bounds.getCenter(), Math.min(CLUSTER_MAX_ZOOM, Math.max(fits, map.getZoom() + 1))); // Math.max = at least one step closer, Math.min = never beyond the limit
    }); // end of whenStill: } ends the function, ) ends whenStill(, the semicolon ends the command
  }, [map]); // only for another map

  useEffect(() => { // the circle no longer exists, so the keyboard needs a new place. useEffect runs this function after drawing; the list at its end says when to run it again
    if (focusZone.current === null) return; // null = the zoom was not started by a circle. === = is exactly the same
    elements.current.get(focusZone.current)?.focus({ preventScroll: true }); // preventScroll, so the page does not jump. ?. = stop without an error if the part before it is missing. .focus() puts the keyboard on this element
    focusZone.current = null; // the wish is fulfilled
  }, [zoom]); // runs when the zoom has changed and the new markers are there

  const statusText = (zone) => `${t(`status.${zone.status}`)}${!online && zone.status !== 'unknown' ? ` ${t('offline.old')}` : ''}`; // the text of the status; without a connection "(may be old)" is added. ` ${...}` puts values into a text. t('name') takes the text from en.js or bs.js. a ? b : c = if a is true take b, otherwise c
  const zoneLabel = (zone) => `${zone.name}: ${statusText(zone)}, ${formatPrice(zone.pricePerHour)}${zone.access === 'public' ? '' : `, ${t(`access.${zone.access}`)}`}`; // name, status and price in one sentence; who may park is added only if it is not everybody. `text ${value}` = a text with values put into it
  const clusterLabel = (group) => t('cluster.label', { // the text cluster.label with two gaps
    n: group.zones.length, // fills the gap {n}
    list: STATUS_ORDER // fills the gap {list}; it is built step by step below
      .map((status) => [status, group.zones.filter((z) => z.status === status).length]) // a pair of the status and the number of zones with it. .filter() keeps only the elements for which the condition is true
      .filter(([, count]) => count > 0) // ([, count]) = the first part of the pair is not needed here
      .map(([status, count]) => `${t(`status.${status}`)}: ${count}`) // `...` puts both values into a text
      .join(', '), // one text with commas in between. .join() makes one text of a list
  }); // end of t: } ends the object, ) ends t(, the semicolon ends the command

  return ( // everything inside the brackets appears on the screen
    <>{/* markers only. <> </> = a wrapper that leaves nothing on the page */}
      {groups.map((group) => (group.zones.length > 1 ? ( // more than one zone in the group ? circle : marker
        <ClusterMarker key={`group-${group.key}`} group={group} label={clusterLabel(group)} registerCluster={registerCluster} onOpen={openCluster} /> // the circle. <ClusterMarker> is written further up in this file. key = a different value for each element of a list, so React can tell them apart
      ) : ( // one zone: its own marker
        <ZoneMarker // the marker. <ZoneMarker> is written further up in this file
          key={group.zones[0].id} // React key
          zone={group.zones[0]} // the zone
          label={zoneLabel(group.zones[0])} // its accessible name
          isFavorite={isFavorite(group.zones[0].id)} // 2.1: star on favourites
          isOld={!online} // 2.4: faded without a connection. ! = not
          onOpen={onOpen} // open the panel
          registerMarker={registerMarker} // register for focus return
          user={user} // 2.2: for the popup's report buttons
          busy={busy} // 2.2: a report is being sent
          onQuickReport={onQuickReport} // 2.2: report from the popup
        /> // end of the marker: /> ends <ZoneMarker ...; the / says that nothing stands inside it
      )))}{/* end of the groups: ) ends the group, ) ends the result of the short function, ) ends groups.map(, } ends the JavaScript part */}
      {payPoints.filter((p) => alone.has(p.zoneId)).map((p) => ( // filter keeps the points whose zone is visible on its own; has() asks the Set. .has() = is it in the Set or Map?
        <Marker key={`pay-${p.id}`} position={[p.lat, p.lng]} icon={PAY_POINT_ICON} keyboard={false}>{/* not in the Tab order: the same list is in the zone details. Marker (react-leaflet) = a sign on the map. position = [latitude, longitude] */}
          <Tooltip>{`${t('pay.mapLabel', { zone: p.zoneName })}${p.note ? ` - ${p.note}` : ''}`}</Tooltip>{/* "Place to pay (IUS Parking A) - next to the entrance"; React escapes the note. Tooltip = a small text next to the mouse */}
        </Marker> // end of the marker
      ))}{/* end of the places to pay: ) ends the result of the short function, ) ends map(, } ends the JavaScript part */}
    </> // end of the markers
  ); // end of return: ) ends what return gives back, the semicolon ends the command
} // end of ZoneLayer: } ends the function ZoneLayer
