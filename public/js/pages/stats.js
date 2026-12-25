/**
 * Statistics page: impact tiles + three Chart.js charts, each with a
 * data table alternative (for screen readers and color-blind users).
 * Chart.js is loaded from the CDN as the global `Chart`.
 */
import { stats } from '../services/api.js';
import { initPage } from '../components/layout.js';
import { t } from '../i18n/i18n.js';
import { el, replaceChildren } from '../utils/dom.js';
import { formatNumber, errorMessage } from '../utils/format.js';
import { showToast } from '../components/toast.js';

// Status colors for charts. The amber is darker than the badge amber so the
// bars stand out on white; the trio was checked for color-blind separation.
const CHART_COLORS = {
  free: '#1a7f37',
  crowded: '#c98a0b',
  full: '#c62828',
  closed: '#5b3fa8', // ramp down (4th status; palette re-validated with it)
  brand: '#0b5c6b',
  grid: '#e5e7eb',
  text: '#545d68',
};

let data = null;
const charts = {};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function table(headers, rows) {
  return el(
    'table',
    {},
    el('thead', {}, el('tr', {}, headers.map((h, i) => el('th', { scope: 'col', class: i > 0 ? 'num' : null }, h)))),
    el('tbody', {}, rows.map((cells) => el('tr', {}, cells.map((c, i) => (i === 0 ? el('th', { scope: 'row' }, c) : el('td', { class: 'num' }, c)))))),
  );
}

function baseOptions({ stacked = false, horizontal = false, legend = false, yTitle } = {}) {
  const valueAxis = {
    beginAtZero: true,
    stacked,
    grid: { color: CHART_COLORS.grid },
    ticks: { color: CHART_COLORS.text, precision: 0 },
    title: yTitle ? { display: true, text: yTitle, color: CHART_COLORS.text } : undefined,
  };
  const categoryAxis = { stacked, grid: { display: false }, ticks: { color: CHART_COLORS.text } };
  return {
    responsive: true,
    maintainAspectRatio: false,
    indexAxis: horizontal ? 'y' : 'x',
    animation: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? false : undefined,
    interaction: { mode: 'index', intersect: false },
    plugins: { legend: { display: legend, labels: { color: CHART_COLORS.text } } },
    scales: horizontal ? { x: valueAxis, y: categoryAxis } : { x: categoryAxis, y: valueAxis },
  };
}

/** Create or replace a chart (re-created when the language changes). */
function drawChart(id, config) {
  charts[id]?.destroy();
  charts[id] = new Chart(document.getElementById(id), config);
}

// Thin, rounded bars with a small white gap between stacked segments.
const BAR_STYLE = { borderRadius: 4, borderColor: '#ffffff', borderWidth: 1, maxBarThickness: 36 };

// ---------------------------------------------------------------------------
// Sections
// ---------------------------------------------------------------------------

function renderImpact() {
  const i = data.impact;
  const tile = (value, label) =>
    el('div', { class: 'stat-tile' }, el('span', { class: 'stat-tile__value' }, value), el('span', { class: 'stat-tile__label' }, label));
  replaceChildren(
    document.getElementById('impact-tiles'),
    tile(formatNumber(i.freeReports), t('stats.freeReports')),
    tile(formatNumber(i.minutesSaved), t('stats.minutesSaved')),
    tile(formatNumber(i.fuelLitresSaved, 1), t('stats.fuelSaved')),
    tile(formatNumber(i.co2KgSaved, 1), t('stats.co2Saved')),
  );
  document.getElementById('impact-assumptions').textContent = t('stats.assumptions', {
    min: i.assumptions.minutesSavedPerFreeReport,
    fuel: formatNumber(i.assumptions.fuelLitresPerMinute, 2),
    co2: formatNumber(i.assumptions.co2KgPerLitre, 1),
  });
}

function renderHours() {
  const hours = data.hours.hours;
  const hourLabel = (h) => `${String(h.hour).padStart(2, '0')}h`;
  const labels = hours.map(hourLabel);
  const statuses = ['free', 'crowded', 'full', 'closed'];
  drawChart('hours-chart', {
    type: 'bar',
    data: {
      labels,
      datasets: statuses.map((s) => ({
        label: t(`status.${s}`),
        data: hours.map((h) => h[s]),
        backgroundColor: CHART_COLORS[s],
        ...BAR_STYLE,
      })),
    },
    options: baseOptions({ stacked: true, legend: true, yTitle: t('stats.reports') }),
  });
  replaceChildren(
    document.getElementById('hours-table'),
    table(
      [t('stats.hour'), ...statuses.map((s) => t(`status.${s}`))],
      hours.filter((h) => statuses.some((s) => h[s] > 0)).map((h) => [hourLabel(h), ...statuses.map((s) => h[s])]),
    ),
  );
}

function renderPrices() {
  const types = data.prices.types;
  drawChart('price-chart', {
    type: 'bar',
    data: {
      labels: types.map((x) => t(`zoneType.${x.type}`)),
      datasets: [{ label: t('stats.priceKm'), data: types.map((x) => x.avgPrice), backgroundColor: CHART_COLORS.brand, ...BAR_STYLE }],
    },
    options: (() => {
      const o = baseOptions({ yTitle: t('stats.priceKm') });
      o.scales.y.ticks.precision = undefined;
      return o;
    })(),
  });
  replaceChildren(
    document.getElementById('price-table'),
    table(
      [t('stats.type'), t('stats.priceKm'), '#'],
      types.map((x) => [t(`zoneType.${x.type}`), formatNumber(x.avgPrice, 2), x.zoneCount]),
    ),
  );
}

function renderHotspots() {
  const zones = data.hotspots.zones;
  if (zones.length === 0) {
    replaceChildren(document.getElementById('hotspots-table'), el('p', {}, t('stats.noData')));
    return;
  }
  drawChart('hotspots-chart', {
    type: 'bar',
    data: {
      labels: zones.map((z) => z.zoneName),
      datasets: [{ label: t('stats.problems'), data: zones.map((z) => z.total), backgroundColor: CHART_COLORS.brand, ...BAR_STYLE }],
    },
    options: baseOptions({ horizontal: true }),
  });
  replaceChildren(
    document.getElementById('hotspots-table'),
    table(
      [t('stats.zone'), t('stats.problems'), t('problemStatus.open'), t('report.accessibleGroup'), t('report.priceGroup')],
      zones.map((z) => [z.zoneName, z.total, z.unresolved, z.accessibility, z.pricing]),
    ),
  );
}

function render() {
  renderImpact();
  renderHours();
  renderPrices();
  renderHotspots();
}

async function main() {
  await initPage();
  try {
    const [hours, prices, hotspots, impact] = await Promise.all([
      stats.busiestHours(),
      stats.avgPrice(),
      stats.problemHotspots(),
      stats.impact(),
    ]);
    data = { hours, prices, hotspots, impact };
    render();
  } catch (err) {
    showToast(errorMessage(err), 'error');
  }
  window.addEventListener('languagechange', () => data && render());
}

main();
