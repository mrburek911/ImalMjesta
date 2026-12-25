/**
 * Map page: Leaflet map + filters + zone lists + side panel + polling.
 *
 * State lives in one object (`state`); every change calls render functions.
 * This mirrors how the page would work in React (state -> render).
 */
import { zones as zonesApi, leaving as leavingApi } from '../services/api.js';
import { initPage } from '../components/layout.js';
import { t } from '../i18n/i18n.js';
import { el, replaceChildren } from '../utils/dom.js';
import { timeAgo, formatPrice, formatClock, errorMessage } from '../utils/format.js';
import { statusBadge, STATUS_SYMBOLS } from '../components/statusBadge.js';
import { zoneDetails } from '../components/zoneDetails.js';
import { submitStatusReport, submitLeaving } from '../components/zoneActions.js';
import { showToast } from '../components/toast.js';

const IUS_CENTER = [43.82155, 18.3091]; // International University of Sarajevo (OpenStreetMap)
const POLL_INTERVAL_MS = 30_000;

const state = {
  user: null,
  zones: [],
  notices: [],
  selectedZoneId: null,
  position: null, // { lat, lng } when "near me" is on
  lastRefresh: null,
};

const dom = {
  form: document.getElementById('filters-form'),
  resultCount: document.getElementById('result-count'),
  lastRefresh: document.getElementById('last-refresh'),
  panel: document.getElementById('zone-panel'),
  panelContent: document.getElementById('zone-panel-content'),
  panelClose: document.getElementById('zone-panel-close'),
  zoneList: document.getElementById('zone-list'),
  accessibleList: document.getElementById('accessible-list'),
  leavingList: document.getElementById('leaving-list'),
  nearMeBtn: document.getElementById('near-me-btn'),
  refreshBtn: document.getElementById('refresh-btn'),
};

let map;
let userMarker = null;
const markers = new Map(); // zoneId -> Leaflet marker
let returnFocusTo = null; // element to focus when the panel closes

// ---------------------------------------------------------------------------
// Data loading
// ---------------------------------------------------------------------------

/** Read the filter form into the shape api.zones.list() expects. */
function readFilters() {
  const data = new FormData(dom.form);
  return {
    type: data.getAll('type'),
    accessible: data.get('accessible') === 'true',
    maxPrice: data.get('maxPrice'),
  };
}

async function loadZones() {
  const filters = readFilters();
  if (filters.type.length === 0) {
    state.zones = []; // nothing ticked -> nothing to show
    return;
  }
  state.zones = (await zonesApi.list(filters)).zones;
}

async function loadNotices() {
  state.notices = (await leavingApi.list(state.position)).notices;
}

/** Reload everything from the API and re-render. Used by polling too. */
async function refresh() {
  try {
    await Promise.all([loadZones(), loadNotices()]);
    state.lastRefresh = new Date();
    render();
  } catch (err) {
    showToast(errorMessage(err), 'error');
  }
}

// ---------------------------------------------------------------------------
// Map
// ---------------------------------------------------------------------------

function initMap() {
  map = L.map('map', { zoomControl: true }).setView(IUS_CENTER, 16);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  }).addTo(map);
}

function markerIcon(zone) {
  const classes = ['zone-marker', `zone-marker--${zone.status}`];
  if (zone.isAccessible) classes.push('zone-marker--accessible');
  if (zone.leavingCount > 0) classes.push('zone-marker--leaving');
  return L.divIcon({
    className: classes.join(' '),
    // Only a fixed symbol goes into this HTML string - never user text.
    html: `<span aria-hidden="true">${STATUS_SYMBOLS[zone.status] ?? '?'}</span>`,
    iconSize: [36, 36],
    iconAnchor: [18, 18],
  });
}

function markerLabel(zone) {
  return `${zone.name}: ${t(`status.${zone.status}`)}, ${formatPrice(zone.pricePerHour)}`;
}

/** Add, update or remove markers so they match state.zones. */
function renderMarkers() {
  const visibleIds = new Set(state.zones.map((z) => z.id));

  for (const [id, marker] of markers) {
    if (!visibleIds.has(id)) {
      marker.remove();
      markers.delete(id);
    }
  }

  for (const zone of state.zones) {
    let marker = markers.get(zone.id);
    if (!marker) {
      marker = L.marker([zone.lat, zone.lng], { icon: markerIcon(zone), keyboard: true, riseOnHover: true });
      marker.on('click', () => openPanel(zone.id, marker.getElement()));
      marker.addTo(map);
      markers.set(zone.id, marker);
    } else {
      marker.setLatLng([zone.lat, zone.lng]);
      marker.setIcon(markerIcon(zone)); // setIcon replaces the element
    }
    // Accessible name + Enter/Space support for keyboard and screen-reader
    // users. setIcon() creates a new element, so this runs on every render.
    const node = marker.getElement();
    node.setAttribute('role', 'button');
    node.setAttribute('aria-label', markerLabel(zone));
    node.setAttribute('title', zone.name);
    node.onkeydown = (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openPanel(zone.id, node);
      }
    };
  }
}

/** On first load, zoom so that every zone is visible (also on small phones). */
let hasFitted = false;
function fitToZones() {
  if (hasFitted || state.zones.length === 0) return;
  hasFitted = true;
  map.fitBounds(L.latLngBounds(state.zones.map((z) => [z.lat, z.lng])), { padding: [40, 40], maxZoom: 17 });
}

// ---------------------------------------------------------------------------
// Side panel
// ---------------------------------------------------------------------------

function selectedZone() {
  return state.zones.find((z) => z.id === state.selectedZoneId) ?? null;
}

function renderPanel({ focus = false, force = false } = {}) {
  const zone = selectedZone();
  if (!zone) {
    dom.panel.hidden = true;
    return;
  }
  // Polling must not rebuild the panel under the user's keyboard focus.
  const userIsInPanel = dom.panel.contains(document.activeElement) && document.activeElement !== dom.panelClose;
  if (!focus && !force && userIsInPanel) return;

  replaceChildren(
    dom.panelContent,
    zoneDetails(zone, {
      user: state.user,
      headingId: 'zone-panel-title',
      onReport: handleReport,
      onLeaving: handleLeaving,
    }),
  );
  dom.panel.hidden = false;
  if (focus) document.getElementById('zone-panel-title').focus();
}

function openPanel(zoneId, trigger) {
  state.selectedZoneId = zoneId;
  returnFocusTo = trigger ?? null;
  renderPanel({ focus: true });
  const zone = selectedZone();
  if (zone) map.panTo([zone.lat, zone.lng]);
}

function closePanel() {
  state.selectedZoneId = null;
  dom.panel.hidden = true;
  returnFocusTo?.focus();
}

/**
 * Replace one zone in state after a successful action. The panel is rebuilt,
 * so focus moves to its heading instead of being lost.
 */
function updateZone(updated) {
  state.zones = state.zones.map((z) => (z.id === updated.id ? { ...z, ...updated } : z));
  render();
  if (state.selectedZoneId === updated.id) renderPanel({ focus: true });
}

async function handleReport(zone, status, button) {
  const updated = await submitStatusReport(zone, status, button);
  if (updated) updateZone(updated);
}

async function handleLeaving(zone, button) {
  const updated = await submitLeaving(zone, button);
  if (updated) {
    updateZone(updated);
    loadNotices().then(renderNotices).catch(() => {});
  }
}

// ---------------------------------------------------------------------------
// Lists (zones, accessible zones, leaving notices)
// ---------------------------------------------------------------------------

function zoneListItem(zone) {
  return el(
    'li',
    {},
    el(
      'button',
      { type: 'button', class: 'zone-list__item', onclick: (e) => openPanel(zone.id, e.currentTarget) },
      el('span', { class: 'zone-list__name' }, zone.isAccessible ? el('span', { 'aria-hidden': 'true' }, '♿ ') : null, zone.name),
      el(
        'span',
        { class: 'zone-list__meta' },
        statusBadge(zone.status),
        el('span', {}, formatPrice(zone.pricePerHour)),
        el('span', { class: 'muted' }, timeAgo(zone.lastUpdated)),
      ),
    ),
  );
}

function renderLists() {
  const all = state.zones;
  const accessible = all.filter((z) => z.isAccessible);

  replaceChildren(dom.zoneList, all.length ? all.map(zoneListItem) : el('li', { class: 'muted' }, t('map.noZones')));
  replaceChildren(
    dom.accessibleList,
    accessible.length ? accessible.map(zoneListItem) : el('li', { class: 'muted' }, t('map.noAccessible')),
  );
  dom.resultCount.textContent = t('map.results', { n: all.length });
  dom.lastRefresh.textContent = state.lastRefresh ? t('map.lastRefresh', { time: formatClock(state.lastRefresh) }) : '';
}

function renderNotices() {
  const items = state.notices.map((n) =>
    el(
      'li',
      { class: 'leaving-item' },
      el('span', { 'aria-hidden': 'true' }, '🚗 '),
      el(
        'button',
        { type: 'button', class: 'link-button', onclick: (e) => openPanel(n.zoneId, e.currentTarget) },
        t('leaving.notice', { zone: n.zoneName, time: timeAgo(n.createdAt) }),
      ),
      n.distanceMeters !== null ? el('span', { class: 'muted' }, ` · ${t('leaving.distance', { m: n.distanceMeters })}`) : null,
    ),
  );
  replaceChildren(dom.leavingList, items.length ? items : el('li', { class: 'muted' }, t('leaving.none')));

  dom.nearMeBtn.setAttribute('aria-pressed', String(!!state.position));
  dom.nearMeBtn.textContent = state.position ? t('map.nearMeOff') : t('map.nearMe');
}

function render({ forcePanel = false } = {}) {
  renderMarkers();
  fitToZones();
  renderLists();
  renderNotices();
  if (state.selectedZoneId) renderPanel({ focus: false, force: forcePanel });
}

// ---------------------------------------------------------------------------
// "Near me" (optional browser geolocation)
// ---------------------------------------------------------------------------

function toggleNearMe() {
  if (state.position) {
    state.position = null;
    userMarker?.remove();
    userMarker = null;
    refresh();
    return;
  }
  if (!navigator.geolocation) {
    showToast(t('map.locationDenied'), 'error');
    return;
  }
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      state.position = { lat: pos.coords.latitude, lng: pos.coords.longitude };
      userMarker?.remove();
      userMarker = L.circleMarker([state.position.lat, state.position.lng], { radius: 8, className: 'user-marker' })
        .bindTooltip(t('map.youAreHere'))
        .addTo(map);
      showToast(t('map.nearMeOn'));
      refresh();
    },
    () => showToast(t('map.locationDenied'), 'error'),
    { enableHighAccuracy: false, timeout: 10_000, maximumAge: 60_000 },
  );
}

// ---------------------------------------------------------------------------
// Start
// ---------------------------------------------------------------------------

function startPolling() {
  setInterval(() => {
    if (!document.hidden) refresh(); // do not poll in a background tab
  }, POLL_INTERVAL_MS);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) refresh();
  });
}

async function main() {
  const { user } = await initPage();
  state.user = user;
  initMap();

  dom.form.addEventListener('change', refresh);
  dom.form.addEventListener('reset', () => setTimeout(refresh)); // after the form resets its fields
  dom.form.addEventListener('submit', (e) => e.preventDefault());
  dom.refreshBtn.addEventListener('click', refresh);
  dom.nearMeBtn.addEventListener('click', toggleNearMe);
  dom.panelClose.addEventListener('click', closePanel);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !dom.panel.hidden) closePanel();
  });
  window.addEventListener('languagechange', () => render({ forcePanel: true }));

  await refresh();
  startPolling();
}

main();
