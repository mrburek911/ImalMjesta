/**
 * Statistics page: impact tiles + three bar charts (Chart.js through
 * react-chartjs-2), each with a data table for screen readers and
 * color-blind users.
 */
import { useEffect, useMemo, useState } from 'react';
import { Chart as ChartJS, BarElement, CategoryScale, LinearScale, Legend, Tooltip } from 'chart.js';
import { Bar } from 'react-chartjs-2';
import { stats } from '../services/api.js';
import { useI18n } from '../i18n/I18nContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import useFormat from '../hooks/useFormat.js';
import usePageTitle from '../hooks/usePageTitle.js';

// Register only the Chart.js parts we use (keeps the bundle smaller).
ChartJS.register(BarElement, CategoryScale, LinearScale, Legend, Tooltip);

// Status colors for charts. The amber is darker than the badge amber so the
// bars stand out on white; the four colors were checked for color-blind
// separation (same values as v1.0).
const CHART_COLORS = {
  free: '#1a7f37',
  crowded: '#c98a0b',
  full: '#c62828',
  closed: '#5b3fa8',
  brand: '#0b5c6b',
  grid: '#e5e7eb',
  text: '#545d68',
};
const STATUSES = ['free', 'crowded', 'full', 'closed'];

// Thin, rounded bars with a small white gap between stacked segments.
const BAR_STYLE = { borderRadius: 4, borderColor: '#ffffff', borderWidth: 1, maxBarThickness: 36 };

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function chartOptions({ stacked = false, horizontal = false, legend = false, yTitle, integer = true } = {}) {
  const valueAxis = {
    beginAtZero: true,
    stacked,
    grid: { color: CHART_COLORS.grid },
    ticks: { color: CHART_COLORS.text, ...(integer && { precision: 0 }) },
    title: yTitle ? { display: true, text: yTitle, color: CHART_COLORS.text } : undefined,
  };
  const categoryAxis = { stacked, grid: { display: false }, ticks: { color: CHART_COLORS.text } };
  return {
    responsive: true,
    maintainAspectRatio: false,
    indexAxis: horizontal ? 'y' : 'x',
    animation: prefersReducedMotion() ? false : undefined,
    interaction: { mode: 'index', intersect: false },
    plugins: { legend: { display: legend, labels: { color: CHART_COLORS.text } } },
    scales: horizontal ? { x: valueAxis, y: categoryAxis } : { x: categoryAxis, y: valueAxis },
  };
}

/** Simple accessible data table: first column = row header. */
function DataTable({ headers, rows }) {
  return (
    <table>
      <thead>
        <tr>
          {headers.map((h, i) => (
            <th key={h} scope="col" className={i > 0 ? 'num' : undefined}>
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((cells, rowIndex) => (
          // Row index in the key: two zones may share a name.
          <tr key={`${rowIndex}-${cells[0]}`}>
            {cells.map((cell, i) =>
              i === 0 ? (
                <th key={i} scope="row">
                  {cell}
                </th>
              ) : (
                <td key={i} className="num">
                  {cell}
                </td>
              ),
            )}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function ChartCard({ id, title, description, chart, table }) {
  const { t } = useI18n();
  return (
    <section className="card" aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`}>{title}</h2>
      <p className="muted">{description}</p>
      <div className="chart-box">{chart}</div>
      <details className="data-table">
        <summary>{t('stats.tableView')}</summary>
        <div className="table-wrap">{table}</div>
      </details>
    </section>
  );
}

const hourLabel = (h) => `${String(h.hour).padStart(2, '0')}h`;

export default function StatsPage() {
  const { t } = useI18n();
  const showToast = useToast();
  const { formatNumber, errorMessage } = useFormat();
  const [data, setData] = useState(null);
  usePageTitle(t('stats.title'));

  useEffect(() => {
    Promise.all([stats.busiestHours(), stats.avgPrice(), stats.problemHotspots(), stats.impact()])
      .then(([hours, prices, hotspots, impact]) => setData({ hours, prices, hotspots, impact }))
      .catch((err) => showToast(errorMessage(err), 'error'));
  }, [showToast, errorMessage]);

  // Chart data is rebuilt when the data or the language changes.
  const charts = useMemo(() => {
    if (!data) return null;
    const hours = data.hours.hours;
    const types = data.prices.types;
    const zones = data.hotspots.zones;
    return {
      hours: {
        labels: hours.map(hourLabel),
        datasets: STATUSES.map((s) => ({
          label: t(`status.${s}`),
          data: hours.map((h) => h[s]),
          backgroundColor: CHART_COLORS[s],
          ...BAR_STYLE,
        })),
      },
      prices: {
        labels: types.map((x) => t(`zoneType.${x.type}`)),
        datasets: [{ label: t('stats.priceKm'), data: types.map((x) => x.avgPrice), backgroundColor: CHART_COLORS.brand, ...BAR_STYLE }],
      },
      hotspots: {
        labels: zones.map((z) => z.zoneName),
        datasets: [{ label: t('stats.problems'), data: zones.map((z) => z.total), backgroundColor: CHART_COLORS.brand, ...BAR_STYLE }],
      },
    };
  }, [data, t]);

  if (!data) {
    return (
      <div className="container">
        <h1>{t('stats.title')}</h1>
        <p className="muted" role="status">
          {t('app.loading')}
        </p>
      </div>
    );
  }

  const { impact } = data;
  const tiles = [
    [formatNumber(impact.freeReports), t('stats.freeReports')],
    [formatNumber(impact.minutesSaved), t('stats.minutesSaved')],
    [formatNumber(impact.fuelLitresSaved, 1), t('stats.fuelSaved')],
    [formatNumber(impact.co2KgSaved, 1), t('stats.co2Saved')],
  ];

  return (
    <div className="container">
      <div className="page-intro">
        <h1>{t('stats.title')}</h1>
        <p>{t('stats.intro')}</p>
      </div>

      <section className="card" aria-labelledby="impact-title">
        <h2 id="impact-title">{t('stats.impact')}</h2>
        <p className="muted">{t('stats.impactDesc')}</p>
        <div className="grid grid--4">
          {tiles.map(([value, label]) => (
            <div key={label} className="stat-tile">
              <span className="stat-tile__value">{value}</span>
              <span className="stat-tile__label">{label}</span>
            </div>
          ))}
        </div>
        <p className="hint">
          {t('stats.assumptions', {
            min: impact.assumptions.minutesSavedPerFreeReport,
            fuel: formatNumber(impact.assumptions.fuelLitresPerMinute, 2),
            co2: formatNumber(impact.assumptions.co2KgPerLitre, 1),
          })}
        </p>
      </section>

      <ChartCard
        id="hours"
        title={t('stats.busiestHours')}
        description={t('stats.busiestHoursDesc')}
        chart={
          <Bar
            data={charts.hours}
            options={chartOptions({ stacked: true, legend: true, yTitle: t('stats.reports') })}
            aria-label={t('stats.busiestHours')}
            role="img"
          />
        }
        table={
          <DataTable
            headers={[t('stats.hour'), ...STATUSES.map((s) => t(`status.${s}`))]}
            rows={data.hours.hours
              .filter((h) => STATUSES.some((s) => h[s] > 0))
              .map((h) => [hourLabel(h), ...STATUSES.map((s) => h[s])])}
          />
        }
      />

      <div className="grid grid--2">
        <ChartCard
          id="price"
          title={t('stats.avgPrice')}
          description={t('stats.avgPriceDesc')}
          chart={
            <Bar
              data={charts.prices}
              options={chartOptions({ yTitle: t('stats.priceKm'), integer: false })}
              aria-label={t('stats.avgPrice')}
              role="img"
            />
          }
          table={
            <DataTable
              headers={[t('stats.type'), t('stats.priceKm'), '#']}
              rows={data.prices.types.map((x) => [t(`zoneType.${x.type}`), formatNumber(x.avgPrice, 2), x.zoneCount])}
            />
          }
        />
        <ChartCard
          id="hotspots"
          title={t('stats.hotspots')}
          description={t('stats.hotspotsDesc')}
          chart={
            data.hotspots.zones.length === 0 ? (
              <p>{t('stats.noData')}</p>
            ) : (
              <Bar
                data={charts.hotspots}
                options={chartOptions({ horizontal: true })}
                aria-label={t('stats.hotspots')}
                role="img"
              />
            )
          }
          table={
            <DataTable
              headers={[
                t('stats.zone'),
                t('stats.problems'),
                t('problemStatus.open'),
                t('report.accessibleGroup'),
                t('report.priceGroup'),
              ]}
              rows={data.hotspots.zones.map((z) => [z.zoneName, z.total, z.unresolved, z.accessibility, z.pricing])}
            />
          }
        />
      </div>
    </div>
  );
}
