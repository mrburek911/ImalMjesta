/**
 * Admin / municipality panel:
 *  1. zones: add, edit, delete (click the map to fill coordinates)
 *  2. problem reports: change status open / in progress / resolved
 *  3. monthly CSV export
 * The server enforces the admin role on every route; hiding the page for
 * other users here is only for a friendlier experience.
 */
import { zones as zonesApi, problemReports, admin } from '../services/api.js';
import { initPage } from '../components/layout.js';
import { t } from '../i18n/i18n.js';
import { el, replaceChildren } from '../utils/dom.js';
import { formatPrice, formatDate, errorMessage } from '../utils/format.js';
import { statusBadge, typeTag } from '../components/statusBadge.js';
import { showFormError, clearFormErrors } from '../components/formErrors.js';
import { showToast } from '../components/toast.js';

const IUS_CENTER = [43.82155, 18.3091];

const zoneForm = document.getElementById('zone-form');
const zonesBody = document.querySelector('#zones-table tbody');
const problemsBody = document.querySelector('#problems-table tbody');
const problemFilter = document.getElementById('problem-filter');
const exportMonth = document.getElementById('export-month');

let zones = [];
let problems = [];
let map;
let zoneLayer;
let pickMarker = null;

// ---------------------------------------------------------------------------
// Zones
// ---------------------------------------------------------------------------

async function loadZones() {
  zones = (await zonesApi.list()).zones;
  renderZones();
}

function renderZones() {
  replaceChildren(
    zonesBody,
    zones.map((z) =>
      el(
        'tr',
        {},
        el('th', { scope: 'row' }, z.isAccessible ? el('span', { 'aria-hidden': 'true' }, '♿ ') : null, z.name),
        el('td', {}, typeTag(z.type)),
        el('td', { class: 'num' }, formatPrice(z.pricePerHour)),
        el('td', {}, statusBadge(z.status)),
        el(
          'td',
          {},
          el(
            'div',
            { class: 'cell-actions' },
            el('button', { type: 'button', class: 'btn btn--small btn--secondary', 'aria-label': `${t('admin.edit')}: ${z.name}`, onclick: () => editZone(z) }, t('admin.edit')),
            el('button', { type: 'button', class: 'btn btn--small btn--danger', 'aria-label': `${t('admin.delete')}: ${z.name}`, onclick: () => deleteZone(z) }, t('admin.delete')),
          ),
        ),
      ),
    ),
  );

  // Existing zones as small dots on the admin map.
  zoneLayer.clearLayers();
  zones.forEach((z) => L.circleMarker([z.lat, z.lng], { radius: 6, className: 'admin-zone-dot' }).bindTooltip(z.name).addTo(zoneLayer));
}

/** Free zones cannot have a price: lock the field to 0 for them. */
function syncPriceField() {
  const price = zoneForm.elements.pricePerHour;
  const isFree = zoneForm.elements.type.value === 'free';
  price.disabled = isFree;
  if (isFree) price.value = '0';
}

function setPickMarker(lat, lng) {
  pickMarker?.remove();
  // A CSS pin (divIcon) instead of Leaflet's default PNG, which the
  // Content-Security-Policy does not allow to load from the CDN.
  const icon = L.divIcon({ className: 'pick-marker', iconSize: [22, 22], iconAnchor: [11, 22] });
  pickMarker = L.marker([lat, lng], { icon, keyboard: false }).addTo(map);
}

function resetZoneForm() {
  zoneForm.reset();
  zoneForm.elements.id.value = '';
  clearFormErrors(zoneForm);
  document.getElementById('zone-form-title').textContent = t('admin.addZone');
  pickMarker?.remove();
  pickMarker = null;
  syncPriceField();
}

function editZone(zone) {
  resetZoneForm();
  const f = zoneForm.elements;
  f.id.value = zone.id;
  f.name.value = zone.name;
  f.lat.value = zone.lat;
  f.lng.value = zone.lng;
  f.type.value = zone.type;
  f.pricePerHour.value = zone.pricePerHour;
  f.timeLimitMinutes.value = zone.timeLimitMinutes ?? '';
  f.isAccessible.checked = zone.isAccessible;
  f.hasRamp.checked = zone.hasRamp;
  zoneForm.querySelectorAll('input[name="paymentMethods"]').forEach((box) => {
    box.checked = zone.paymentMethods.includes(box.value);
  });
  syncPriceField();
  setPickMarker(zone.lat, zone.lng);
  map.setView([zone.lat, zone.lng], 17);
  const title = document.getElementById('zone-form-title');
  title.textContent = `${t('admin.editZone')}: ${zone.name}`;
  title.scrollIntoView({ behavior: 'smooth', block: 'start' });
  title.focus({ preventScroll: true });
}

/** Read the form into the JSON shape the API expects. */
function readZoneForm() {
  const f = zoneForm.elements;
  return {
    name: f.name.value,
    lat: f.lat.value,
    lng: f.lng.value,
    type: f.type.value,
    pricePerHour: f.type.value === 'free' ? 0 : f.pricePerHour.value,
    timeLimitMinutes: f.timeLimitMinutes.value || null,
    paymentMethods: [...zoneForm.querySelectorAll('input[name="paymentMethods"]:checked')].map((b) => b.value),
    isAccessible: f.isAccessible.checked,
    hasRamp: f.hasRamp.checked,
  };
}

async function saveZone(event) {
  event.preventDefault();
  clearFormErrors(zoneForm);
  const id = zoneForm.elements.id.value;
  const button = zoneForm.querySelector('button[type="submit"]');
  button.disabled = true;
  try {
    if (id) await zonesApi.update(id, readZoneForm());
    else await zonesApi.create(readZoneForm());
    showToast(t('admin.saved'), 'success');
    resetZoneForm();
    await loadZones();
  } catch (err) {
    showFormError(zoneForm, err);
  } finally {
    button.disabled = false;
  }
}

async function deleteZone(zone) {
  if (!window.confirm(t('admin.confirmDelete', { name: zone.name }))) return;
  try {
    await zonesApi.remove(zone.id);
    showToast(t('admin.deleted'), 'success');
    await Promise.all([loadZones(), loadProblems()]);
  } catch (err) {
    showToast(errorMessage(err), 'error');
  }
}

function initAdminMap() {
  map = L.map('admin-map').setView(IUS_CENTER, 16);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  }).addTo(map);
  zoneLayer = L.layerGroup().addTo(map);
  // Clicking the map fills in the coordinates (6 decimals ≈ 10 cm).
  map.on('click', (e) => {
    zoneForm.elements.lat.value = e.latlng.lat.toFixed(6);
    zoneForm.elements.lng.value = e.latlng.lng.toFixed(6);
    setPickMarker(e.latlng.lat, e.latlng.lng);
  });
}

// ---------------------------------------------------------------------------
// Problem reports
// ---------------------------------------------------------------------------

async function loadProblems() {
  problems = (await problemReports.list(problemFilter.value || undefined)).reports;
  renderProblems();
}

async function changeProblemStatus(report, select) {
  select.disabled = true;
  try {
    await problemReports.updateStatus(report.id, select.value);
    report.status = select.value;
    showToast(t('admin.statusUpdated'), 'success');
    if (problemFilter.value) await loadProblems(); // it may no longer match the filter
  } catch (err) {
    select.value = report.status;
    showToast(errorMessage(err), 'error');
  } finally {
    select.disabled = false;
  }
}

function statusSelect(report) {
  const id = `problem-status-${report.id}`;
  const select = el(
    'select',
    { id, onchange: (e) => changeProblemStatus(report, e.currentTarget) },
    ['open', 'in_progress', 'resolved'].map((s) => el('option', { value: s, selected: s === report.status }, t(`problemStatus.${s}`))),
  );
  // Each select gets its own (hidden) label, e.g. "Status: IUS Campus Parking".
  return [el('label', { for: id, class: 'visually-hidden' }, `${t('admin.status')}: ${report.zoneName}`), select];
}

function renderProblems() {
  if (problems.length === 0) {
    replaceChildren(problemsBody, el('tr', {}, el('td', { colspan: '7', class: 'muted' }, t('admin.noProblems'))));
    return;
  }
  replaceChildren(
    problemsBody,
    problems.map((p) =>
      el(
        'tr',
        {},
        el('td', {}, formatDate(p.createdAt, true)),
        el('td', {}, el('a', { href: `/pages/zone.html?id=${p.zoneId}` }, p.zoneName)),
        el('td', {}, t(`category.${p.category}`)),
        el('td', { class: 'description-cell' }, p.description), // textContent: safe from XSS
        el('td', {}, p.photoUrl ? el('a', { href: p.photoUrl, target: '_blank', rel: 'noopener' }, t('admin.viewPhoto')) : '-'),
        el('td', {}, p.reporterName, el('br'), el('span', { class: 'muted' }, p.reporterEmail)),
        el('td', {}, statusSelect(p)),
      ),
    ),
  );
}

// ---------------------------------------------------------------------------
// CSV export
// ---------------------------------------------------------------------------

async function downloadCsv(type, button) {
  if (!exportMonth.value) {
    exportMonth.focus();
    return;
  }
  button.disabled = true;
  try {
    const { blob, filename } = await admin.exportCsv(type, exportMonth.value);
    const url = URL.createObjectURL(blob);
    const link = el('a', { href: url, download: filename });
    document.body.append(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  } catch (err) {
    showToast(errorMessage(err), 'error');
  } finally {
    button.disabled = false;
  }
}

// ---------------------------------------------------------------------------
// Start
// ---------------------------------------------------------------------------

async function main() {
  const { user } = await initPage({ requireLogin: true });
  if (user.role !== 'admin') {
    replaceChildren(document.getElementById('main'), el('h1', {}, t('admin.title')), el('p', { class: 'form-error' }, t('admin.forbidden')));
    return;
  }

  initAdminMap();
  exportMonth.value = new Date().toISOString().slice(0, 7);
  zoneForm.addEventListener('submit', saveZone);
  zoneForm.elements.type.addEventListener('change', syncPriceField);
  document.getElementById('zone-cancel').addEventListener('click', resetZoneForm);
  problemFilter.addEventListener('change', () => loadProblems().catch((err) => showToast(errorMessage(err), 'error')));
  document.getElementById('export-problems').addEventListener('click', (e) => downloadCsv('problems', e.currentTarget));
  document.getElementById('export-zones').addEventListener('click', (e) => downloadCsv('zones', e.currentTarget));
  window.addEventListener('languagechange', () => {
    renderZones();
    renderProblems();
  });

  syncPriceField();
  try {
    await Promise.all([loadZones(), loadProblems()]);
  } catch (err) {
    showToast(errorMessage(err), 'error');
  }
}

main();
