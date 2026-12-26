/**
 * StatsPage.jsx - statistics page (/stats): impact tiles + three bar charts
 * (Chart.js through react-chartjs-2), each with a data table for screen
 * readers and colour-blind users. 2.1: the chart colours and font size
 * follow the dark mode and the large-text setting.
 */
import { useCallback, useEffect, useMemo, useState } from 'react'; // React hooks
import { Chart as ChartJS, BarElement, CategoryScale, LinearScale, Legend, Tooltip } from 'chart.js'; // chart parts
import { Bar } from 'react-chartjs-2'; // React bar chart
import { stats } from '../services/api.js'; // the statistics API
import { useI18n } from '../i18n/I18nContext.jsx'; // translations
import { useToast } from '../context/ToastContext.jsx'; // on-page messages
import { useSettings } from '../context/SettingsContext.jsx'; // 2.1: theme + text size
import useFormat from '../hooks/useFormat.js'; // formatting
import { useOnReconnect } from '../context/ConnectionContext.jsx'; // 2.4: load when the connection is back
import usePageTitle from '../hooks/usePageTitle.js'; // tab title

ChartJS.register(BarElement, CategoryScale, LinearScale, Legend, Tooltip); // register only the Chart.js parts we use (smaller bundle)

// Status colours for charts, one set per theme. The light set was checked
// for colour-blind separation; the dark set uses lighter versions of the same
// hues so the bars stay visible on the dark card background.
const PALETTES = { // colours per theme
  light: { // light theme
    free: '#1a7f37', // green
    crowded: '#c98a0b', // amber (darker than the badge, stands out on white)
    full: '#c62828', // red
    closed: '#5b3fa8', // purple
    brand: '#0b5c6b', // petrol (brand colour)
    grid: '#e5e7eb', // light grey grid lines
    text: '#545d68', // grey axis text
    barBorder: '#ffffff', // gap between stacked bars = card background
  }, // end of light
  dark: { // dark theme
    free: '#3fb950', // light green
    crowded: '#d9a521', // light amber
    full: '#f47067', // light red
    closed: '#a58cf0', // light purple
    brand: '#4fb3c4', // light petrol
    grid: '#2f3a42', // dark grey grid lines
    text: '#b4bec8', // light grey axis text
    barBorder: '#182025', // gap between stacked bars = dark card background
  }, // end of dark
}; // end of PALETTES
const HOTSPOT_LIMIT = 10; // 2.4: the chart shows the first ten zones, the table shows all
const STATUSES = ['free', 'crowded', 'full', 'closed']; // statuses in the hours chart

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches; // the user asked for less animation

/**
 * Bar style: thin, rounded bars with a small gap between stacked segments.
 * @param {object} colors the palette
 * @returns {object} dataset options
 */
const barStyle = (colors) => ({ borderRadius: 4, borderColor: colors.barBorder, borderWidth: 1, maxBarThickness: 36 }); // shared bar look

/**
 * Chart.js options for one chart.
 * @param {object} colors the palette
 * @param {number} fontSize text size in pixels
 * @param {object} [o] stacked / horizontal / legend / yTitle / integer
 * @returns {object} options
 */
function chartOptions(colors, fontSize, { stacked = false, horizontal = false, legend = false, yTitle, integer = true } = {}) { // used by every chart
  const font = { size: fontSize }; // 2.1: bigger with large text
  const valueAxis = { // the axis with numbers
    beginAtZero: true, // start at 0
    stacked, // stack the bars?
    grid: { color: colors.grid }, // grid lines
    ticks: { color: colors.text, font, ...(integer && { precision: 0 }) }, // labels (whole numbers if wanted)
    title: yTitle ? { display: true, text: yTitle, color: colors.text, font } : undefined, // axis title
  }; // end of valueAxis
  const categoryAxis = { stacked, grid: { display: false }, ticks: { color: colors.text, font } }; // the axis with names
  return { // the options
    responsive: true, // follow the box size
    maintainAspectRatio: false, // use the box height from CSS
    indexAxis: horizontal ? 'y' : 'x', // horizontal or vertical bars
    animation: prefersReducedMotion() ? false : undefined, // no animation when the user prefers that
    interaction: { mode: 'index', intersect: false }, // tooltip for the whole column
    plugins: { legend: { display: legend, labels: { color: colors.text, font } } }, // legend
    scales: horizontal ? { x: valueAxis, y: categoryAxis } : { x: categoryAxis, y: valueAxis }, // which axis is which
  }; // end of the options
} // end of chartOptions

/**
 * Simple accessible data table: first column = row header.
 * @param {{headers: string[], rows: Array<Array<string|number>>}} props column titles and rows
 */
function DataTable({ headers, rows }) { // used by every chart card
  return ( // the table
    <table>{/* the table */}
      <thead>{/* header */}
        <tr>{/* header row */}
          {headers.map((h, i) => ( // one header cell per column
            <th key={h} scope="col" className={i > 0 ? 'num' : undefined}>{/* numbers right-aligned */}
              {h}{/* the title */}
            </th> // end of the cell
          ))}{/* end of the header cells */}
        </tr>{/* end of the header row */}
      </thead>{/* end of the header */}
      <tbody>{/* body */}
        {rows.map((cells, rowIndex) => ( // one row per entry
          <tr key={`${rowIndex}-${cells[0]}`}>{/* row index in the key: two zones may share a name */}
            {cells.map((cell, i) => // one cell per value
              i === 0 ? ( // the first cell is the row header
                <th key={i} scope="row">{/* row header */}
                  {cell}{/* the value */}
                </th> // end of the header cell
              ) : ( // the other cells are numbers
                <td key={i} className="num">{/* right-aligned */}
                  {cell}{/* the value */}
                </td> // end of the cell
              ), // end of the choice
            )}{/* end of the cells */}
          </tr> // end of the row
        ))}{/* end of the rows */}
      </tbody>{/* end of the body */}
    </table> // end of the table
  ); // end of return
} // end of DataTable

/**
 * A card with a chart and a "show as table" section.
 * @param {object} props id, title, description, chart, table
 */
function ChartCard({ id, title, description, chart, table }) { // used for every chart
  const { t } = useI18n(); // translate function
  return ( // the card
    <section className="card" aria-labelledby={`${id}-title`}>{/* named by its heading */}
      <h2 id={`${id}-title`}>{title}</h2>{/* the title */}
      <p className="muted">{description}</p>{/* explanation */}
      <div className="chart-box">{chart}</div>{/* the chart (fixed height) */}
      <details className="data-table">{/* opens on click */}
        <summary>{t('stats.tableView')}</summary>{/* "Show as table" */}
        <div className="table-wrap">{table}</div>{/* the table (scrolls sideways if needed) */}
      </details>{/* end of the details */}
    </section> // end of the card
  ); // end of return
} // end of ChartCard

const hourLabel = (h) => `${String(h.hour).padStart(2, '0')}h`; // e.g. "08h"

export default function StatsPage() { // the route "/stats"
  const { t } = useI18n(); // translate function
  const showToast = useToast(); // show messages
  const { effectiveTheme, textSize } = useSettings(); // 2.1: the shown theme and text size
  const { formatNumber, errorMessage } = useFormat(); // formatting
  const [data, setData] = useState(null); // all statistics
  usePageTitle(t('stats.title')); // tab title

  const colors = PALETTES[effectiveTheme] ?? PALETTES.light; // 2.1: colours for the current theme
  const fontSize = textSize === 'large' ? 15 : 12; // 2.1: chart text size

  const load = useCallback(() => { // load all statistics at once
    Promise.all([stats.busiestHours(), stats.avgPrice(), stats.problemHotspots(), stats.impact()]) // four requests in parallel
      .then(([hours, prices, hotspots, impact]) => setData({ hours, prices, hotspots, impact })) // store them together
      .catch((err) => showToast(errorMessage(err), 'error')); // explain a failure
  }, [showToast, errorMessage]); // rebuilt when these change (never in practice)
  useEffect(() => { // at the start
    load(); // load them
  }, [load]); // once
  useOnReconnect(load); // 2.4: again when the connection is back

  const charts = useMemo(() => { // chart data, rebuilt when the data, language or theme changes
    if (!data) return null; // nothing yet
    const hours = data.hours.hours; // reports per hour
    const types = data.prices.types.filter((x) => x.avgPrice !== null); // prices per zone type (2.5: without types that have no known price)
    const zones = data.hotspots.zones.slice(0, HOTSPOT_LIMIT); // problems per zone (2.4: only the first ten in the chart)
    return { // data for the three charts
      hours: { // busiest hours (stacked by status)
        labels: hours.map(hourLabel), // "00h" ... "23h"
        datasets: STATUSES.map((s) => ({ // one dataset per status
          label: t(`status.${s}`), // legend text
          data: hours.map((h) => h[s]), // counts
          backgroundColor: colors[s], // status colour
          ...barStyle(colors), // shared look
        })), // end of the datasets
      }, // end of hours
      prices: { // average price per type
        labels: types.map((x) => t(`zoneType.${x.type}`)), // "Free", "Paid", ...
        datasets: [{ label: t('stats.priceKm'), data: types.map((x) => x.avgPrice), backgroundColor: colors.brand, ...barStyle(colors) }], // one dataset
      }, // end of prices
      hotspots: { // problems per zone
        labels: zones.map((z) => z.zoneName), // zone names
        datasets: [{ label: t('stats.problems'), data: zones.map((z) => z.total), backgroundColor: colors.brand, ...barStyle(colors) }], // one dataset
      }, // end of hotspots
    }; // end of the charts
  }, [data, t, colors]); // when these change

  if (!data) { // still loading
    return ( // a placeholder
      <div className="container">{/* page width */}
        <h1>{t('stats.title')}</h1>{/* "Statistics" */}
        <p className="muted" role="status">{/* announced politely */}
          {t('app.loading')}{/* "Loading…" */}
        </p>{/* end of the text */}
      </div> // end of the page
    ); // end of return
  } // end of the loading case

  const { impact } = data; // the impact numbers
  const tiles = [ // the four tiles: [value, label]
    [formatNumber(impact.freeReports), t('stats.freeReports')], // "free" reports
    [formatNumber(impact.minutesSaved), t('stats.minutesSaved')], // minutes saved
    [formatNumber(impact.fuelLitresSaved, 1), t('stats.fuelSaved')], // fuel saved
    [formatNumber(impact.co2KgSaved, 1), t('stats.co2Saved')], // CO2 saved
  ]; // end of tiles

  return ( // what the page draws
    <div className="container">{/* page width */}
      <div className="page-intro">{/* heading + intro */}
        <h1>{t('stats.title')}</h1>{/* "Statistics" */}
        <p>{t('stats.intro')}</p>{/* explanation */}
      </div>{/* end of the intro */}

      <section className="card" aria-labelledby="impact-title">{/* impact tiles */}
        <h2 id="impact-title">{t('stats.impact')}</h2>{/* "Community impact" */}
        <p className="muted">{t('stats.impactDesc')}</p>{/* explanation */}
        <div className="grid grid--4">{/* four columns on wide screens */}
          {tiles.map(([value, label]) => ( // one tile per number
            <div key={label} className="stat-tile">{/* the tile */}
              <span className="stat-tile__value">{value}</span>{/* big number */}
              <span className="stat-tile__label">{label}</span>{/* what it means */}
            </div> // end of the tile
          ))}{/* end of the tiles */}
        </div>{/* end of the grid */}
        <p className="hint">{/* the assumptions behind the numbers */}
          {t('stats.assumptions', { // the text with values
            min: impact.assumptions.minutesSavedPerFreeReport, // minutes per report
            fuel: formatNumber(impact.assumptions.fuelLitresPerMinute, 2), // litres per minute
            co2: formatNumber(impact.assumptions.co2KgPerLitre, 1), // kg CO2 per litre
          })}{/* end of t */}
        </p>{/* end of the hint */}
      </section>{/* end of the impact card */}

      <ChartCard // busiest hours
        id="hours" // id prefix
        title={t('stats.busiestHours')} // title
        description={t('stats.busiestHoursDesc')} // explanation
        chart={ // the chart
          <Bar // bar chart
            data={charts.hours} // data
            options={chartOptions(colors, fontSize, { stacked: true, legend: true, yTitle: t('stats.reports') })} // stacked with legend
            aria-label={t('stats.busiestHours')} // accessible name
            role="img" // the canvas is an image for screen readers (the table has the data)
          /> // end of the chart
        } // end of chart
        table={ // the table
          <DataTable // table component
            headers={[t('stats.hour'), ...STATUSES.map((s) => t(`status.${s}`))]} // columns
            rows={data.hours.hours // all hours ...
              .filter((h) => STATUSES.some((s) => h[s] > 0)) // ... with at least one report
              .map((h) => [hourLabel(h), ...STATUSES.map((s) => h[s])])} // [hour, counts]
          /> // end of the table
        } // end of table
      />{/* end of the card */}

      <div className="grid grid--2">{/* two columns */}
        <ChartCard // average price
          id="price" // id prefix
          title={t('stats.avgPrice')} // title
          description={t('stats.avgPriceDesc')} // explanation
          chart={ // the chart
            <Bar // bar chart
              data={charts.prices} // data
              options={chartOptions(colors, fontSize, { yTitle: t('stats.priceKm'), integer: false })} // decimals allowed
              aria-label={t('stats.avgPrice')} // accessible name
              role="img" // image for screen readers
            /> // end of the chart
          } // end of chart
          table={ // the table
            <DataTable // table component
              headers={[t('stats.type'), t('stats.priceKm'), t('stats.zones'), t('stats.pricedZones')]} // columns (2.4: how many zones, and how many have a known price)
              rows={data.prices.types.map((x) => [t(`zoneType.${x.type}`), x.avgPrice === null ? '–' : formatNumber(x.avgPrice, 2), x.zoneCount, x.pricedCount])} // [type, price, zones, zones with a price]
            /> // end of the table
          } // end of table
        />{/* end of the card */}
        <ChartCard // problem hotspots
          id="hotspots" // id prefix
          title={t('stats.hotspots')} // title
          description={t('stats.hotspotsDesc')} // explanation
          chart={ // the chart
            data.hotspots.zones.length === 0 ? ( // no problems yet
              <p>{t('stats.noData')}</p> // "No data yet"
            ) : ( // a chart
              <Bar // bar chart
                data={charts.hotspots} // data
                options={chartOptions(colors, fontSize, { horizontal: true })} // horizontal bars
                aria-label={t('stats.hotspots')} // accessible name
                role="img" // image for screen readers
              /> // end of the chart
            ) // end of the choice
          } // end of chart
          table={ // the table
            <DataTable // table component
              headers={[ // columns
                t('stats.zone'), // zone
                t('stats.problems'), // total
                t('problemStatus.open'), // unresolved
                t('report.accessibleGroup'), // accessibility problems
                t('report.priceGroup'), // price problems
              ]} // end of headers
              rows={data.hotspots.zones.map((z) => [z.zoneName, z.total, z.unresolved, z.accessibility, z.pricing])} // one row per zone
            /> // end of the table
          } // end of table
        />{/* end of the card */}
      </div>{/* end of the two columns */}
    </div> // end of the page
  ); // end of return
} // end of StatsPage
