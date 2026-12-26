/**
 * Map page: filters, Leaflet map, zone panel, "leaving now" notices,
 * accessible zones and the full zone list. Polls the API every 30 seconds.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MapContainer, TileLayer, Marker, CircleMarker, Tooltip, useMap } from 'react-leaflet';
import L from 'leaflet';
import { zones as zonesApi, leaving as leavingApi } from '../services/api.js';
import { useI18n } from '../i18n/I18nContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import useFormat from '../hooks/useFormat.js';
import usePageTitle from '../hooks/usePageTitle.js';
import usePolling from '../hooks/usePolling.js';
import useZoneActions from '../hooks/useZoneActions.js';
import ZoneDetails from '../components/ZoneDetails.jsx';
import { StatusBadge } from '../components/StatusBadge.jsx';
import { IUS_CENTER, TILE_URL, TILE_ATTRIBUTION, zoneIcon } from '../components/mapConfig.js';

const POLL_INTERVAL_MS = 30_000;
const ALL_TYPES = ['free', 'paid', 'private'];
const DEFAULT_FILTERS = { types: ALL_TYPES, accessible: false, maxPrice: '' };
const PRICE_OPTIONS = [
  { value: '0', label: '0 KM' },
  { value: '0.5', label: '0,50 KM' },
  { value: '1', label: '1,00 KM' },
  { value: '1.5', label: '1,50 KM' },
  { value: '2', label: '2,00 KM' },
  { value: '3', label: '3,00 KM' },
];

// ---------------------------------------------------------------------------
// Map helpers
// ---------------------------------------------------------------------------

/**
 * One zone marker. The icon is memoised on what it shows, so polling does
 * not replace the marker element (that would drop keyboard focus).
 * After every icon change we (re)apply the accessible name and Enter/Space.
 */
function ZoneMarker({ zone, label, onOpen, registerMarker }) {
  const markerRef = useRef(null);
  const icon = useMemo(
    () => zoneIcon(zone),
    // Deliberately limited dependencies: rebuild only when the look changes.
    [zone.status, zone.isAccessible, zone.leavingCount > 0],
  );

  useEffect(() => {
    const marker = markerRef.current;
    const node = marker?.getElement();
    if (!node) return;
    registerMarker(zone.id, marker);
    node.setAttribute('role', 'button');
    node.setAttribute('aria-label', label);
    node.setAttribute('title', zone.name);
    node.onkeydown = (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onOpen(zone.id, node);
      }
    };
  });

  useEffect(() => () => registerMarker(zone.id, null), [zone.id, registerMarker]);

  return (
    <Marker
      ref={markerRef}
      position={[zone.lat, zone.lng]}
      icon={icon}
      keyboard
      riseOnHover
      eventHandlers={{ click: (e) => onOpen(zone.id, e.target.getElement()) }}
    />
  );
}

/** On first load, zoom so that every zone is visible (also on small phones). */
function FitToZones({ zones }) {
  const map = useMap();
  const done = useRef(false);
  useEffect(() => {
    if (done.current || zones.length === 0) return;
    done.current = true;
    map.fitBounds(L.latLngBounds(zones.map((z) => [z.lat, z.lng])), { padding: [40, 40], maxZoom: 17 });
  }, [zones, map]);
  return null;
}

/** Keep the selected zone in view. */
function PanToZone({ zone }) {
  const map = useMap();
  const id = zone?.id;
  useEffect(() => {
    if (!zone) return;
    map.invalidateSize(); // the side panel may have just made the map narrower
    map.panTo([zone.lat, zone.lng]);
    // Deliberately limited dependencies: only when another zone is selected.
  }, [id, map]);
  return null;
}

/**
 * Leaflet only notices window resizes. Opening or closing the side panel
 * changes the map's width without one, so watch the container itself.
 */
function KeepMapSized() {
  const map = useMap();
  useEffect(() => {
    if (typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(map.getContainer());
    return () => observer.disconnect();
  }, [map]);
  return null;
}

// ---------------------------------------------------------------------------
// Lists
// ---------------------------------------------------------------------------

function ZoneListItem({ zone, onOpen }) {
  const { timeAgo, formatPrice } = useFormat();
  return (
    <li>
      <button type="button" className="zone-list__item" onClick={(e) => onOpen(zone.id, e.currentTarget)}>
        <span className="zone-list__name">
          {zone.isAccessible && <span aria-hidden="true">♿ </span>}
          {zone.name}
        </span>
        <span className="zone-list__meta">
          <StatusBadge status={zone.status} />
          <span>{formatPrice(zone.pricePerHour)}</span>
          <span className="muted">{timeAgo(zone.lastUpdated)}</span>
        </span>
      </button>
    </li>
  );
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

export default function MapPage() {
  const { t } = useI18n();
  const { user } = useAuth();
  const showToast = useToast();
  const { timeAgo, formatPrice, formatClock, errorMessage } = useFormat();
  const { report, leave, busy } = useZoneActions();
  usePageTitle(t('map.title'));

  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [zones, setZones] = useState([]);
  const [notices, setNotices] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [position, setPosition] = useState(null); // { lat, lng } when "near me" is on
  const [lastRefresh, setLastRefresh] = useState(null);
  const [focusToken, setFocusToken] = useState(0); // bump to focus the panel heading

  const requestId = useRef(0);
  const triggerRef = useRef(null); // element to focus again when the panel closes
  const markersRef = useRef(new Map()); // zoneId -> Leaflet marker
  const headingRef = useRef(null);

  // ----- data loading ------------------------------------------------------
  const refresh = useCallback(async () => {
    const id = ++requestId.current;
    try {
      const [zoneResult, noticeResult] = await Promise.all([
        filters.types.length === 0
          ? Promise.resolve({ zones: [] }) // nothing ticked -> nothing to show
          : zonesApi.list({ type: filters.types, accessible: filters.accessible, maxPrice: filters.maxPrice }),
        leavingApi.list(position),
      ]);
      if (id !== requestId.current) return; // a newer request has started: ignore this answer
      setZones(zoneResult.zones);
      setNotices(noticeResult.notices);
      setLastRefresh(new Date());
    } catch (err) {
      if (id === requestId.current) showToast(errorMessage(err), 'error');
    }
  }, [filters, position, showToast, errorMessage]);

  useEffect(() => {
    refresh();
  }, [refresh]);
  usePolling(refresh, POLL_INTERVAL_MS);

  // ----- panel -------------------------------------------------------------
  const selectedZone = zones.find((z) => z.id === selectedId) ?? null;

  const openPanel = useCallback((zoneId, trigger) => {
    triggerRef.current = trigger ?? null;
    setSelectedId(zoneId);
    setFocusToken((n) => n + 1);
  }, []);

  const closePanel = useCallback(() => {
    const closedId = selectedId;
    setSelectedId(null);
    let target = triggerRef.current;
    // A marker element may have been replaced since; use the current one.
    if (target && !target.isConnected) target = markersRef.current.get(closedId)?.getElement() ?? null;
    target?.focus();
  }, [selectedId]);

  const registerMarker = useCallback((zoneId, marker) => {
    if (marker) markersRef.current.set(zoneId, marker);
    else markersRef.current.delete(zoneId);
  }, []);

  // Move focus to the panel heading when it opens or after an action.
  useEffect(() => {
    if (focusToken > 0 && selectedZone) headingRef.current?.focus();
    // Deliberately limited dependencies: only on explicit focus requests.
  }, [focusToken]);

  // Escape closes the panel.
  useEffect(() => {
    if (!selectedZone) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') closePanel();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [selectedZone, closePanel]);

  function updateZone(updated) {
    setZones((list) => list.map((z) => (z.id === updated.id ? { ...z, ...updated } : z)));
    setFocusToken((n) => n + 1);
  }

  async function handleReport(zone, status) {
    const updated = await report(zone, status);
    if (updated) updateZone(updated);
  }

  async function handleLeaving(zone) {
    const updated = await leave(zone);
    if (updated) {
      updateZone(updated);
      refresh(); // show the new notice in the list
    }
  }

  // ----- filters -----------------------------------------------------------
  function toggleType(type, checked) {
    setFilters((f) => ({
      ...f,
      types: checked ? ALL_TYPES.filter((x) => x === type || f.types.includes(x)) : f.types.filter((x) => x !== type),
    }));
  }

  // ----- "near me" ---------------------------------------------------------
  function toggleNearMe() {
    if (position) {
      setPosition(null);
      return;
    }
    if (!navigator.geolocation) {
      showToast(t('map.locationDenied'), 'error');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setPosition({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        showToast(t('map.nearMeOn'));
      },
      () => showToast(t('map.locationDenied'), 'error'),
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 60_000 },
    );
  }

  const accessibleZones = zones.filter((z) => z.isAccessible);
  const markerLabel = (zone) => `${zone.name}: ${t(`status.${zone.status}`)}, ${formatPrice(zone.pricePerHour)}`;

  return (
    <div className="container map-page">
      <div className="page-intro">
        <h1>{t('map.title')}</h1>
        <p>{t('map.intro')}</p>
      </div>

      {/* Filters: every change reloads the zones immediately */}
      <section className="card filters" aria-labelledby="filters-title">
        <h2 id="filters-title" className="visually-hidden">
          {t('map.filters')}
        </h2>
        <form className="filters__form" onSubmit={(e) => e.preventDefault()}>
          <fieldset className="filters__group">
            <legend>{t('map.filterType')}</legend>
            {ALL_TYPES.map((type) => (
              <label key={type} className="check">
                <input
                  type="checkbox"
                  name="type"
                  value={type}
                  checked={filters.types.includes(type)}
                  onChange={(e) => toggleType(type, e.target.checked)}
                />{' '}
                <span>{t(`zoneType.${type}`)}</span>
              </label>
            ))}
          </fieldset>
          <div className="filters__group">
            <label className="check">
              <input
                type="checkbox"
                name="accessible"
                checked={filters.accessible}
                onChange={(e) => setFilters((f) => ({ ...f, accessible: e.target.checked }))}
              />{' '}
              <span aria-hidden="true">♿</span> <span>{t('map.filterAccessible')}</span>
            </label>
            <label htmlFor="max-price" className="field-label">
              {t('map.filterMaxPrice')}
            </label>
            <select
              id="max-price"
              name="maxPrice"
              value={filters.maxPrice}
              onChange={(e) => setFilters((f) => ({ ...f, maxPrice: e.target.value }))}
            >
              <option value="">{t('map.anyPrice')}</option>
              {PRICE_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
          <div className="filters__actions">
            <button type="button" className="btn btn--ghost" onClick={() => setFilters(DEFAULT_FILTERS)}>
              {t('map.resetFilters')}
            </button>
            <button type="button" className="btn btn--ghost" onClick={refresh}>
              {t('map.refresh')}
            </button>
          </div>
        </form>
        <p className="filters__meta">
          <span aria-live="polite">{t('map.results', { n: zones.length })}</span>
          <span className="muted">{lastRefresh ? t('map.lastRefresh', { time: formatClock(lastRefresh) }) : ''}</span>
          <span className="muted">{t('map.autoRefresh')}</span>
        </p>
      </section>

      <div className={`map-layout${selectedZone ? ' map-layout--with-panel' : ''}`}>
        <div role="region" aria-label={t('map.mapLabel')} className="map-region">
          <MapContainer center={IUS_CENTER} zoom={16} className="map" scrollWheelZoom>
            <TileLayer url={TILE_URL} attribution={TILE_ATTRIBUTION} maxZoom={19} />
            <FitToZones zones={zones} />
            <PanToZone zone={selectedZone} />
            <KeepMapSized />
            {zones.map((zone) => (
              <ZoneMarker
                key={zone.id}
                zone={zone}
                label={markerLabel(zone)}
                onOpen={openPanel}
                registerMarker={registerMarker}
              />
            ))}
            {position && (
              <CircleMarker center={[position.lat, position.lng]} radius={8} className="user-marker">
                <Tooltip>{t('map.youAreHere')}</Tooltip>
              </CircleMarker>
            )}
          </MapContainer>
        </div>

        {/* Side panel (bottom sheet on phones) with the selected zone */}
        {selectedZone && (
          <aside className="zone-panel" aria-labelledby="zone-panel-title">
            <button
              type="button"
              className="icon-button zone-panel__close"
              aria-label={t('panel.close')}
              title={t('panel.close')}
              onClick={closePanel}
            >
              <span aria-hidden="true">×</span>
            </button>
            <ZoneDetails
              zone={selectedZone}
              user={user}
              busy={busy}
              onReport={handleReport}
              onLeaving={handleLeaving}
              headingId="zone-panel-title"
              headingRef={headingRef}
            />
          </aside>
        )}
      </div>

      <ul className="legend" aria-labelledby="legend-title">
        <li id="legend-title" className="legend__title">
          {t('map.legend')}
        </li>
        {[
          ['free', '✓'],
          ['crowded', '◐'],
          ['full', '✕'],
          ['closed', '⊘'],
          ['unknown', '?'],
        ].map(([status, symbol]) => (
          <li key={status}>
            <span className={`legend__marker zone-marker zone-marker--${status}`} aria-hidden="true">
              {symbol}
            </span>{' '}
            <span>{t(`status.${status}`)}</span>
          </li>
        ))}
        <li>
          <span className="legend__marker zone-marker zone-marker--unknown zone-marker--accessible" aria-hidden="true">
            ?
          </span>{' '}
          <span>{t('panel.accessible')}</span>
        </li>
      </ul>

      <div className="map-lists">
        {/* "Leaving now" notices, refreshed every 30 seconds */}
        <section className="card" aria-labelledby="leaving-title">
          <h2 id="leaving-title">{t('leaving.title')}</h2>
          <button type="button" className="btn btn--ghost btn--small" aria-pressed={!!position} onClick={toggleNearMe}>
            {position ? t('map.nearMeOff') : t('map.nearMe')}
          </button>
          <ul className="plain-list" aria-live="polite">
            {notices.length === 0 && <li className="muted">{t('leaving.none')}</li>}
            {notices.map((n) => (
              <li key={n.id} className="leaving-item">
                <span aria-hidden="true">🚗 </span>
                <button type="button" className="link-button" onClick={(e) => openPanel(n.zoneId, e.currentTarget)}>
                  {t('leaving.notice', { zone: n.zoneName, time: timeAgo(n.createdAt) })}
                </button>
                {n.distanceMeters !== null && (
                  <span className="muted"> · {t('leaving.distance', { m: n.distanceMeters })}</span>
                )}
              </li>
            ))}
          </ul>
        </section>

        {/* Accessible Parking Guard: accessible spots shown separately */}
        <section className="card card--accessible" aria-labelledby="accessible-title">
          <h2 id="accessible-title">
            <span aria-hidden="true">♿ </span>
            {t('map.accessibleList')}
          </h2>
          <p className="muted">{t('map.accessibleHint')}</p>
          <ul className="zone-list">
            {accessibleZones.length === 0 && <li className="muted">{t('map.noAccessible')}</li>}
            {accessibleZones.map((zone) => (
              <ZoneListItem key={zone.id} zone={zone} onOpen={openPanel} />
            ))}
          </ul>
        </section>

        {/* Same zones as the map, as a keyboard / screen-reader friendly list */}
        <section className="card" aria-labelledby="zone-list-title">
          <h2 id="zone-list-title">{t('map.zoneList')}</h2>
          <p className="muted">{t('map.zoneListHint')}</p>
          <ul className="zone-list">
            {zones.length === 0 && <li className="muted">{t('map.noZones')}</li>}
            {zones.map((zone) => (
              <ZoneListItem key={zone.id} zone={zone} onOpen={openPanel} />
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
