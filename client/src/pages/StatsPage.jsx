/**
 * StatsPage.jsx - statistics page (/stats). Final: answers five plain questions: how is
 * parking right now, when is it easiest to park, what does it cost, where are the problems
 * and what does reporting save. Charts use Chart.js, and each has a data table for screen
 * readers and colour-blind users. The chart colours follow dark mode and large text.
 *
 * Uses: client/src/context/ConnectionContext.jsx, client/src/context/SettingsContext.jsx,
 *    client/src/context/ToastContext.jsx, client/src/hooks/useFormat.js,
 *    client/src/hooks/usePageTitle.js, client/src/i18n/I18nContext.jsx, client/src/services/api.js
 * Used by: client/src/App.jsx
 */
import { useCallback, useEffect, useMemo, useState } from 'react'; // tools of React for components. useCallback = remembers a function, useEffect = does something after drawing, useMemo = remembers a calculated result, useState = keeps a value between two drawings. import { a } from file = take the part with the name a out of that file
import { Chart as ChartJS, BarElement, CategoryScale, LinearScale, Legend, Tooltip } from 'chart.js'; // chart parts. Tooltip = a small text at the mouse. "a as b" = use it here under the name b
import { Bar } from 'react-chartjs-2'; // React bar chart
import { stats, zones as zonesApi } from '../services/api.js'; // zonesApi: the list of parking places with their status now
import { useI18n } from '../i18n/I18nContext.jsx'; // the texts in Bosnian and English
import { useToast } from '../context/ToastContext.jsx'; // small messages at the bottom of the screen
import { useSettings } from '../context/SettingsContext.jsx'; // 2.1: theme + text size
import useFormat from '../hooks/useFormat.js'; // functions that write times, prices, distances and errors as text (client/src/hooks/useFormat.js). without { } = the main thing ("export default") of that file
import { useOnReconnect } from '../context/ConnectionContext.jsx'; // 2.4: load when the connection is back
import usePageTitle from '../hooks/usePageTitle.js'; // writes the title of the browser tab

ChartJS.register(BarElement, CategoryScale, LinearScale, Legend, Tooltip); // turns on the parts of Chart.js we use

// Status colours for charts, one set per theme. The light set was checked
// for colour-blind separation; the dark set uses lighter versions of the same
// hues so the bars stay visible on the dark card background.
const PALETTES = { // the charts are painted on a canvas, where the colours of the CSS do not work, so they stand here once more. const = a name whose value is set once
  light: { // light theme
    free: '#1a7f37', // green
    crowded: '#c98a0b', // amber (darker than the badge, stands out on white)
    full: '#c62828', // red
    closed: '#5b3fa8', // purple
    brand: '#0b5c6b', // petrol (brand colour)
    grid: '#e5e7eb', // light grey grid lines
    text: '#545d68', // grey axis text
    barBorder: '#ffffff', // gap between stacked bars = card background
  }, // end of light: } ends the object, the comma says that something follows
  dark: { // dark theme
    free: '#3fb950', // light green
    crowded: '#d9a521', // light amber
    full: '#f47067', // light red
    closed: '#a58cf0', // light purple
    brand: '#4fb3c4', // light petrol
    grid: '#2f3a42', // dark grey grid lines
    text: '#b4bec8', // light grey axis text
    barBorder: '#182025', // gap between stacked bars = dark card background
  }, // end of dark: } ends the object, the comma says that something follows
}; // end of PALETTES: } ends the object, the semicolon ends the command
const HOTSPOT_LIMIT = 10; // slice() below uses it
const STATUSES = ['free', 'crowded', 'full', 'closed']; // the states a driver can report
const NOW_STATUSES = [...STATUSES, 'unknown']; // Final: the states a parking place can have at this moment
const TYPES = ['free', 'paid', 'unknown']; // Final: the price groups shown under "What does parking cost?"
const MIN_REPORTS = 3; // Final: an hour with fewer reports says too little to be recommended

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches; // matchMedia asks the device; the answer is true or false. (x) => y = a short function: it gets x and gives back y

/**
 * Bar style: thin, rounded bars with a small gap between stacked segments.
 * @param {object} colors the palette
 * @returns {object} dataset options
 */
const barStyle = (colors) => ({ borderRadius: 4, borderColor: colors.barBorder, borderWidth: 1, maxBarThickness: 36 }); // used by all three charts; at most 36 pixels wide, so two bars do not fill the whole box

/**
 * Chart.js options for one chart.
 * @param {object} colors the palette
 * @param {number} fontSize text size in pixels
 * @param {object} [o] stacked / horizontal / legend / yTitle / integer
 * @returns {object} options
 */
function chartOptions(colors, fontSize, { stacked = false, horizontal = false, legend = false, yTitle, integer = true } = {}) { // the = after a name is the value that is used if nothing is given; = {} means that the third value may be left out
  const font = { size: fontSize }; // pixels; bigger if the user has chosen large letters
  const valueAxis = { // the axis on which one reads the numbers
    beginAtZero: true, // otherwise small differences would look big
    stacked, // short for stacked: stacked
    grid: { color: colors.grid }, // the thin lines behind the bars
    ticks: { color: colors.text, font, ...(integer && { precision: 0 }) }, // ...(integer && {...}) adds "precision: 0" only if integer is true: there are no half reports. ... = copy all parts into here
    title: yTitle ? { display: true, text: yTitle, color: colors.text, font } : undefined, // undefined = no title. a ? b : c = if a is true take b, otherwise c
  }; // end of valueAxis: } ends the object, the semicolon ends the command
  const categoryAxis = { stacked, grid: { display: false }, ticks: { color: colors.text, font } }; // the axis with hours, types or zones; display: false = no lines there
  return { // the object that Chart.js wants. return = the result of the function
    responsive: true, // the chart gets smaller with the window
    maintainAspectRatio: false, // the CSS class "chart-box" decides about the height
    indexAxis: horizontal ? 'y' : 'x', // 'y' = the bars lie on their side
    animation: prefersReducedMotion() ? false : undefined, // false = switched off, undefined = as usual
    interaction: { mode: 'index', intersect: false }, // the small box shows all pieces of a bar, even if the mouse is only near it
    plugins: { legend: { display: legend, labels: { color: colors.text, font } } }, // the explanation of the colours above the chart
    scales: horizontal ? { x: valueAxis, y: categoryAxis } : { x: categoryAxis, y: valueAxis }, // a lying chart has its numbers below and its names on the left
  }; // end of the options: } ends the object, the semicolon ends the command
} // end of chartOptions: } ends the function chartOptions

/**
 * Simple accessible data table: first column = row header.
 * @param {{headers: string[], rows: Array<Array<string|number>>}} props column titles and rows
 */
function DataTable({ headers, rows }) { // used three times below. ({ a, b }) = the function gets one object and takes these parts out of it
  return ( // the table
    <table>{/* the table. <table> = rows and columns */}
      <thead>{/* the titles of the columns. <thead> = the rows with the titles */}
        <tr>{/* the row with the titles. <tr> = one row */}
          {headers.map((h, i) => ( // h = the title, i = its position. .map() makes a new list by doing something with every element. { } inside the tags = here JavaScript begins, and its result is shown
            <th key={h} scope="col" className={i > 0 ? 'num' : undefined}>{/* every column except the first contains numbers. <th> = a title cell; scope says if it belongs to the column or the row. key = a different value for each element of a list, so React can tell them apart */}
              {h}{/* the title */}
            </th> // end of the cell: </...> closes the tag with the same name
          ))}{/* end of the header cells: ) ends the result of the short function, ) ends headers.map(, } ends the JavaScript part */}
        </tr>{/* end of the header row */}
      </thead>{/* end of the header */}
      <tbody>{/* <tbody> = the rows with the data */}
        {rows.map((cells, rowIndex) => ( // cells = one row, rowIndex = its position
          <tr key={`${rowIndex}-${cells[0]}`}>{/* React needs a different key for every row. `text ${value}` = a text with values put into it */}
            {cells.map((cell, i) => // a list inside a list: rows, and the cells in each row
              i === 0 ? ( // the first cell says what the row is about. === = is exactly the same
                <th key={i} scope="row">{/* row header */}
                  {cell}{/* the value */}
                </th> // end of the header cell
              ) : ( // the other cells are numbers
                <td key={i} className="num">{/* right-aligned. <td> = a normal cell. className = the name(s) under which the CSS files describe the look: .num is in components.css */}
                  {cell}{/* the value */}
                </td> // end of the cell
              ), // end of the choice: ) ends the group, the comma says that something follows
            )}{/* end of the cells: ) ends cells.map(, } ends the JavaScript part */}
          </tr> // end of the row
        ))}{/* end of the rows: ) ends the result of the short function, ) ends rows.map(, } ends the JavaScript part */}
      </tbody>{/* end of the body */}
    </table> // end of the table
  ); // end of return: ) ends what return gives back, the semicolon ends the command
} // end of DataTable: } ends the function DataTable

const hourLabel = (h) => `${String(h.hour).padStart(2, '0')}h`; // 8 becomes "08h"

/**
 * Final: a row of big numbers, each with a short text under it.
 * @param {{tiles: Array<[string|number, string]>}} props pairs of number and text
 */
function Tiles({ tiles }) {
  return (
    <div className="grid grid--auto"> {/* as many columns as fit */}
      {tiles.map(([value, label]) => ( // one box for every pair
        <div key={label} className="stat-tile"> {/* the box */}
          <span className="stat-tile__value">{value}</span> {/* the big number */}
          <span className="stat-tile__label">{label}</span> {/* what it means */}
        </div>
      ))}
    </div>
  );
}

/**
 * Final: a card with one question as its heading.
 * @param {{id: string, title: string, description: string, children: React.ReactNode}} props
 */
function Section({ id, title, description, children }) {
  return (
    <section className="card" aria-labelledby={`${id}-title`}> {/* a white card, named by its heading */}
      <h2 id={`${id}-title`}>{title}</h2> {/* the question */}
      <p className="muted">{description}</p> {/* one sentence that explains the answer */}
      {children} {/* the numbers or the chart */}
    </section>
  );
}

/**
 * Final: the hour with the largest share of the given states, among hours with enough reports.
 * @param {object[]} hours 24 entries with free, crowded, full and closed
 * @param {string[]} wanted the states to look for
 * @returns {object|null} the best hour, or null if no hour has enough reports
 */
function topHour(hours, wanted) {
  let best = null; // nothing found yet
  for (const h of hours) { // every hour of the day
    const total = STATUSES.reduce((sum, st) => sum + h[st], 0); // all reports of this hour
    if (total < MIN_REPORTS) continue; // too few reports: skip
    const share = wanted.reduce((sum, st) => sum + h[st], 0) / total; // part of the reports that match, 0 to 1
    if (share > 0 && (!best || share > best.share)) best = { hour: h.hour, share }; // the highest share so far
  }
  return best; // null when nothing qualifies
}

export default function StatsPage() { // App.jsx shows it at the address /stats. export default = the main thing of this file; it is imported without { }
  const { t } = useI18n(); // t('name') gives a text in the chosen language (client/src/i18n/I18nContext.jsx)
  const showToast = useToast(); // showToast(text, type) shows a small message at the bottom of the screen (client/src/context/ToastContext.jsx)
  const { effectiveTheme, textSize } = useSettings(); // "light" or "dark", and "normal" or "large", from SettingsContext.jsx
  const { formatNumber, errorMessage } = useFormat(); // functions that write times, prices, distances and errors as text (client/src/hooks/useFormat.js)
  const [data, setData] = useState(null); // null until all four answers have arrived. useState keeps a value between two drawings: [the value, the function that changes it]; changing it draws the component again. [a, b] = takes the first and the second element out of a list
  usePageTitle(t('stats.title')); // usePageTitle writes it into the tab of the browser

  const colors = PALETTES[effectiveTheme] ?? PALETTES.light; // ?? = the light colours if the word is not known
  const fontSize = textSize === 'large' ? 15 : 12; // pixels. a ? b : c = if a is true take b, otherwise c

  const load = useCallback(() => { // called at the start and when the connection is back. useCallback keeps the same function until something in the list at its end changes
    Promise.all([stats.busiestHours(), stats.avgPrice(), stats.problemHotspots(), stats.impact(), zonesApi.list()]) // all five requests at once
      .then(([hours, prices, hotspots, impact, list]) => setData({ hours, prices, hotspots, impact, zones: list.zones })) // keep the answers
      .catch((err) => showToast(errorMessage(err), 'error')); // the red message at the bottom. .catch() runs if something went wrong
  }, [showToast, errorMessage]); // the function uses these two values
  useEffect(() => { // an effect, because loading data is not part of drawing. useEffect runs this function after drawing; the list at its end says when to run it again
    load(); // the first request
  }, [load]); // load does not change in practice, so this happens once
  useOnReconnect(load); // from ConnectionContext.jsx

  const charts = useMemo(() => { // useMemo keeps the result, because every new object would make the chart paint itself again
    if (!data) return null; // nothing to calculate before the answer. ! = not. if (condition) = do it only when the condition is true
    const hours = data.hours.hours; // 24 objects, one for each hour
    const zones = data.hotspots.zones.slice(0, HOTSPOT_LIMIT); // slice(0, 10) = the first ten
    return { // the form that Chart.js wants: labels and datasets
      hours: { // every bar is made of four pieces
        labels: hours.map(hourLabel), // the texts under the bars. .map() makes a new list by doing something with every element
        datasets: STATUSES.map((s) => ({ // one colour each for free, crowded, full and closed
          label: t(`status.${s}`), // the word next to the colour. `text ${value}` = a text with values put into it
          data: hours.map((h) => h[s]), // h[s] takes, for example, h.free: one number for each hour
          backgroundColor: colors[s], // from PALETTES above
          ...barStyle(colors), // "..." copies all settings of barStyle into this object. ... = copy all parts into here
        })), // end of the datasets: } ends the object, ) ends the result of the short function, ) ends STATUSES.map(, the comma says that something follows
      }, // end of hours: } ends the object, the comma says that something follows
      hotspots: { // one bar for each zone
        labels: zones.map((z) => z.zoneName), // the texts on the left
        datasets: [{ label: t('stats.problems'), data: zones.map((z) => z.total), backgroundColor: colors.brand, ...barStyle(colors) }], // a list with only one element
      }, // end of hotspots: } ends the object, the comma says that something follows
    }; // end of the charts: } ends the object, the semicolon ends the command
  }, [data, t, colors]); // calculated again only when one of these changes

  if (!data) { // ! = not: there is no answer yet
    return ( // something to look at while the data is loading
      <div className="container">{/* keeps the page from becoming too wide on big screens. className = the name(s) under which the CSS files describe the look: .container is in base.css */}
        <h1>{t('stats.title')}</h1>{/* "Statistics". <h1> = the most important heading; every page has exactly one */}
        <p className="muted" role="status">{/* announced politely. role = tells screen readers what this is */}
          {t('app.loading')}{/* "Loading…" */}
        </p>{/* end of the text */}
      </div> // end of the page
    ); // end of return: ) ends what return gives back, the semicolon ends the command
  } // end of the loading case: } ends the "if" part

  const { impact, hours, prices, hotspots, zones } = data; // short names for the answers
  const easiest = topHour(hours.hours, ['free']); // the hour with most "free" reports
  const hardest = topHour(hours.hours, ['crowded', 'full']); // the hour with most "crowded" or "full" reports
  const percent = (x) => Math.round(x.share * 100); // 0.63 becomes 63
  const paidPrice = prices.types.find((x) => x.type === 'paid')?.avgPrice ?? null; // average price of paid places, null if unknown
  const impactTiles = [ // the four numbers of the estimate
    [formatNumber(impact.freeReports), t('stats.freeReports')],
    [formatNumber(impact.minutesSaved), t('stats.minutesSaved')],
    [formatNumber(impact.fuelLitresSaved, 1), t('stats.fuelSaved')],
    [formatNumber(impact.co2KgSaved, 1), t('stats.co2Saved')],
  ];

  return (
    <div className="container"> {/* the whole page */}
      <div className="page-intro"> {/* heading and one sentence */}
        <h1>{t('stats.title')}</h1>
        <p>{t('stats.intro')}</p>
      </div>

      <Section id="now" title={t('stats.nowTitle')} description={t('stats.nowDesc', { total: zones.length })}> {/* 1: the situation now */}
        <Tiles tiles={NOW_STATUSES.map((st) => [zones.filter((z) => z.status === st).length, t(`status.${st}`)])} /> {/* one count per state */}
      </Section>

      <Section id="when" title={t('stats.whenTitle')} description={t('stats.whenDesc')}> {/* 2: the best time */}
        <Tiles
          tiles={[
            [easiest ? hourLabel(easiest) : '–', easiest ? t('stats.easiest', { percent: percent(easiest) }) : t('stats.noData')],
            [hardest ? hourLabel(hardest) : '–', hardest ? t('stats.hardest', { percent: percent(hardest) }) : t('stats.noData')],
          ]}
        />
        <div className="chart-box"> {/* reports for every hour */}
          <Bar
            data={charts.hours}
            options={chartOptions(colors, fontSize, { stacked: true, legend: true, yTitle: t('stats.reports') })}
            aria-label={t('stats.busiestHours')}
            role="img"
          />
        </div>
        <details className="data-table"> {/* the same numbers as a table */}
          <summary>{t('stats.tableView')}</summary>
          <div className="table-wrap">
            <DataTable
              headers={[t('stats.hour'), ...STATUSES.map((st) => t(`status.${st}`))]}
              rows={hours.hours.filter((h) => STATUSES.some((st) => h[st] > 0)).map((h) => [hourLabel(h), ...STATUSES.map((st) => h[st])])}
            />
          </div>
        </details>
      </Section>

      <Section id="cost" title={t('stats.costTitle')} description={t('stats.costDesc')}> {/* 3: prices */}
        <Tiles
          tiles={[
            ...TYPES.map((type) => [zones.filter((z) => z.type === type).length, t(`stats.places_${type}`)]), // how many places per group
            [paidPrice === null ? '–' : `${formatNumber(paidPrice, 2)} KM`, t('stats.hourPrice')], // average price per hour
          ]}
        />
      </Section>

      <Section id="hotspots" title={t('stats.hotspots')} description={t('stats.hotspotsDesc')}> {/* 4: problems */}
        {hotspots.zones.length === 0 ? (
          <p>{t('stats.noData')}</p> // no problem has been reported
        ) : (
          <>
            <div className="chart-box"> {/* one bar per place */}
              <Bar
                data={charts.hotspots}
                options={chartOptions(colors, fontSize, { horizontal: true })}
                aria-label={t('stats.hotspots')}
                role="img"
              />
            </div>
            <details className="data-table"> {/* the full list */}
              <summary>{t('stats.tableView')}</summary>
              <div className="table-wrap">
                <DataTable
                  headers={[t('stats.zone'), t('stats.problems'), t('problemStatus.open'), t('report.accessibleGroup'), t('report.priceGroup')]}
                  rows={hotspots.zones.map((z) => [z.zoneName, z.total, z.unresolved, z.accessibility, z.pricing])}
                />
              </div>
            </details>
          </>
        )}
      </Section>

      <Section id="impact" title={t('stats.impact')} description={t('stats.impactDesc')}> {/* 5: the estimate */}
        <Tiles tiles={impactTiles} />
        <p className="hint"> {/* how the estimate is calculated */}
          {t('stats.assumptions', {
            min: impact.assumptions.minutesSavedPerFreeReport,
            fuel: formatNumber(impact.assumptions.fuelLitresPerMinute, 2),
            co2: formatNumber(impact.assumptions.co2KgPerLitre, 1),
          })}
        </p>
      </Section>
    </div>
  );
}
