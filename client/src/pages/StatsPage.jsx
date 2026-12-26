/**
 * StatsPage.jsx - statistics page (/stats): impact tiles + three bar charts
 * (Chart.js through react-chartjs-2), each with a data table for screen
 * readers and colour-blind users. 2.1: the chart colours and font size
 * follow the dark mode and the large-text setting.
 *
 * Uses: client/src/context/ConnectionContext.jsx, client/src/context/SettingsContext.jsx,
 *    client/src/context/ToastContext.jsx, client/src/hooks/useFormat.js,
 *    client/src/hooks/usePageTitle.js, client/src/i18n/I18nContext.jsx, client/src/services/api.js
 * Used by: client/src/App.jsx
 */
import { useCallback, useEffect, useMemo, useState } from 'react'; // tools of React for components. useCallback = remembers a function, useEffect = does something after drawing, useMemo = remembers a calculated result, useState = keeps a value between two drawings. import { a } from file = take the part with the name a out of that file
import { Chart as ChartJS, BarElement, CategoryScale, LinearScale, Legend, Tooltip } from 'chart.js'; // chart parts. Tooltip = a small text at the mouse. "a as b" = use it here under the name b
import { Bar } from 'react-chartjs-2'; // React bar chart
import { stats } from '../services/api.js'; // the statistics API
import { useI18n } from '../i18n/I18nContext.jsx'; // the texts in Bosnian and English
import { useToast } from '../context/ToastContext.jsx'; // small messages at the bottom of the screen
import { useSettings } from '../context/SettingsContext.jsx'; // 2.1: theme + text size
import useFormat from '../hooks/useFormat.js'; // functions that write times, prices, distances and errors as text (client/src/hooks/useFormat.js). without { } = the main thing ("export default") of that file
import { useOnReconnect } from '../context/ConnectionContext.jsx'; // 2.4: load when the connection is back
import usePageTitle from '../hooks/usePageTitle.js'; // writes the title of the browser tab

ChartJS.register(BarElement, CategoryScale, LinearScale, Legend, Tooltip); // Chart.js knows no parts by itself; only the parts named here get into the finished file, so it stays smaller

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
const STATUSES = ['free', 'crowded', 'full', 'closed']; // the order in which the pieces of a bar are stacked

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

/**
 * A card with a chart and a "show as table" section.
 * @param {object} props id, title, description, chart, table
 */
function ChartCard({ id, title, description, chart, table }) { // the frame for all three charts
  const { t } = useI18n(); // t('name') gives a text in the chosen language (client/src/i18n/I18nContext.jsx). const { a, b } = x takes the parts a and b out of the object x
  return ( // the card
    <section className="card" aria-labelledby={`${id}-title`}>{/* named by its heading. <section> = a part of the page with its own heading. aria-labelledby = the id of the text that gives this part its name */}
      <h2 id={`${id}-title`}>{title}</h2>{/* the title. <h2> = a heading one level below <h1>. id = a name that exists only once on the page */}
      <p className="muted">{description}</p>{/* the short explanation under the chart title (from the description prop). <p> = a paragraph */}
      <div className="chart-box">{chart}</div>{/* the chart (fixed height). <div> = a plain box that groups other elements */}
      <details className="data-table">{/* opens on click. <details> opens and closes by itself */}
        <summary>{t('stats.tableView')}</summary>{/* "Show as table". t('name') takes the text from en.js or bs.js. <summary> = the line that is always visible and opens the rest */}
        <div className="table-wrap">{table}</div>{/* the table (scrolls sideways if needed) */}
      </details>{/* end of the details */}
    </section> // end of the card
  ); // end of return: ) ends what return gives back, the semicolon ends the command
} // end of ChartCard: } ends the function ChartCard

const hourLabel = (h) => `${String(h.hour).padStart(2, '0')}h`; // padStart(2, '0') puts a zero in front if there is only one digit. String() makes text out of a value. (x) => y = a short function: it gets x and gives back y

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
    Promise.all([stats.busiestHours(), stats.avgPrice(), stats.problemHotspots(), stats.impact()]) // Promise.all waits for all four; the addresses are in client/src/services/api.js
      .then(([hours, prices, hotspots, impact]) => setData({ hours, prices, hotspots, impact })) // the four answers come in the same order as the questions. .then() runs when the answer is there
      .catch((err) => showToast(errorMessage(err), 'error')); // the red message at the bottom. .catch() runs if something went wrong
  }, [showToast, errorMessage]); // the function uses these two values
  useEffect(() => { // an effect, because loading data is not part of drawing. useEffect runs this function after drawing; the list at its end says when to run it again
    load(); // the first request
  }, [load]); // load does not change in practice, so this happens once
  useOnReconnect(load); // from ConnectionContext.jsx

  const charts = useMemo(() => { // useMemo keeps the result, because every new object would make the chart paint itself again
    if (!data) return null; // nothing to calculate before the answer. ! = not. if (condition) = do it only when the condition is true
    const hours = data.hours.hours; // 24 objects, one for each hour
    const types = data.prices.types.filter((x) => x.avgPrice !== null); // null = no price of this type is known, so there is nothing to draw. .filter() keeps only the elements for which the condition is true. !== = is not the same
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
      prices: { // one bar for each type
        labels: types.map((x) => t(`zoneType.${x.type}`)), // the texts under the bars
        datasets: [{ label: t('stats.priceKm'), data: types.map((x) => x.avgPrice), backgroundColor: colors.brand, ...barStyle(colors) }], // a list with only one element
      }, // end of prices: } ends the object, the comma says that something follows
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

  const { impact } = data; // takes one part out of the answer. const { a, b } = x takes the parts a and b out of the object x
  const tiles = [ // a list of pairs, drawn below
    [formatNumber(impact.freeReports), t('stats.freeReports')], // how many reports said "free"
    [formatNumber(impact.minutesSaved), t('stats.minutesSaved')], // calculated on the server (server/controllers/statsController.js). t('name') takes the text from en.js or bs.js
    [formatNumber(impact.fuelLitresSaved, 1), t('stats.fuelSaved')], // the 1 = one digit after the point
    [formatNumber(impact.co2KgSaved, 1), t('stats.co2Saved')], // the 1 = one digit after the point
  ]; // end of tiles: ] ends the list, the semicolon ends the command

  return ( // everything inside the brackets appears on the screen
    <div className="container">{/* keeps the page from becoming too wide on big screens. <div> = a plain box that groups other elements */}
      <div className="page-intro">{/* heading + intro */}
        <h1>{t('stats.title')}</h1>{/* "Statistics" */}
        <p>{t('stats.intro')}</p>{/* "Based on reports from the last 30 days. Open data for ...". <p> = a paragraph */}
      </div>{/* end of the intro */}

      <section className="card" aria-labelledby="impact-title">{/* impact tiles. <section> = a part of the page with its own heading. aria-labelledby = the id of the text that gives this part its name */}
        <h2 id="impact-title">{t('stats.impact')}</h2>{/* "Community impact". <h2> = a heading one level below <h1>. id = a name that exists only once on the page */}
        <p className="muted">{t('stats.impactDesc')}</p>{/* "How much circling, fuel and CO₂ the community saved by ..." */}
        <div className="grid grid--4">{/* four columns on wide screens */}
          {tiles.map(([value, label]) => ( // one tile per number. (x) => y = a short function: it gets x and gives back y. [a, b] = takes the first and the second element out of a list
            <div key={label} className="stat-tile">{/* the tile. key = a different value for each element of a list, so React can tell them apart */}
              <span className="stat-tile__value">{value}</span>{/* big number. <span> = a small piece inside a line */}
              <span className="stat-tile__label">{label}</span>{/* what it means */}
            </div> // end of the tile
          ))}{/* end of the tiles: ) ends the result of the short function, ) ends tiles.map(, } ends the JavaScript part */}
        </div>{/* end of the grid */}
        <p className="hint">{/* the assumptions behind the numbers */}
          {t('stats.assumptions', { // the text with values
            min: impact.assumptions.minutesSavedPerFreeReport, // minutes per report
            fuel: formatNumber(impact.assumptions.fuelLitresPerMinute, 2), // litres per minute
            co2: formatNumber(impact.assumptions.co2KgPerLitre, 1), // kg CO2 per litre
          })}{/* end of t: } ends the object, ) ends t(, } ends the JavaScript part */}
        </p>{/* end of the hint */}
      </section>{/* end of the impact card */}

      <ChartCard // the component from above. <ChartCard> is written further up in this file
        id="hours" // id prefix
        title={t('stats.busiestHours')} // title
        description={t('stats.busiestHoursDesc')} // "Number of reports per hour of the day, by status."
        chart={ // the chart
          <Bar // bar chart. Bar (react-chartjs-2) = a chart with bars
            data={charts.hours} // Chart.js draws what stands in here
            options={chartOptions(colors, fontSize, { stacked: true, legend: true, yTitle: t('stats.reports') })} // from chartOptions above
            aria-label={t('stats.busiestHours')} // the name for screen readers. aria-label = the name that screen readers say
            role="img" // a screen reader cannot look into a canvas, so it is called a picture
          /> // end of the chart: /> ends <Bar ...; the / says that nothing stands inside it
        } // end of chart: } ends the JavaScript part
        table={ // the table
          <DataTable // the same numbers as text. <DataTable> is written further up in this file
            headers={[t('stats.hour'), ...STATUSES.map((s) => t(`status.${s}`))]} // "Hour" and the four statuses. ... = copy all parts into here. .map() makes a new list by doing something with every element
            rows={data.hours.hours // all 24 hours ...
              .filter((h) => STATUSES.some((s) => h[s] > 0)) // ... but empty rows would only make the table longer. .filter() keeps only the elements for which the condition is true. .some() = does at least one element fit?
              .map((h) => [hourLabel(h), ...STATUSES.map((s) => h[s])])} // one list per row: the hour and four numbers
          /> // end of the table: /> ends <DataTable ...; the / says that nothing stands inside it
        } // end of table: } ends the JavaScript part
      />{/* end of the card: /> ends <ChartCard ...; the / says that nothing stands inside it */}

      <div className="grid grid--2">{/* two columns on wide screens, one on phones */}
        <ChartCard // average price
          id="price" // id prefix
          title={t('stats.avgPrice')} // title
          description={t('stats.avgPriceDesc')} // "Average price per hour in KM. Free zones are always 0. ..."
          chart={ // the chart
            <Bar // bar chart
              data={charts.prices} // Chart.js draws what stands in here
              options={chartOptions(colors, fontSize, { yTitle: t('stats.priceKm'), integer: false })} // prices need digits after the point
              aria-label={t('stats.avgPrice')} // the name for screen readers
              role="img" // a screen reader cannot look into a canvas, so it is called a picture. role = tells screen readers what this is
            /> // end of the chart: /> ends <Bar ...; the / says that nothing stands inside it
          } // end of chart: } ends the JavaScript part
          table={ // the table
            <DataTable // table component
              headers={[t('stats.type'), t('stats.priceKm'), t('stats.zones'), t('stats.pricedZones')]} // four columns
              rows={data.prices.types.map((x) => [t(`zoneType.${x.type}`), x.avgPrice === null ? '–' : formatNumber(x.avgPrice, 2), x.zoneCount, x.pricedCount])} // '–' = the price is not known; that is not the same as 0. t('name') takes the text from en.js or bs.js. a ? b : c = if a is true take b, otherwise c
            /> // end of the table: /> ends <DataTable ...; the / says that nothing stands inside it
          } // end of table: } ends the JavaScript part
        />{/* end of the card: /> ends <ChartCard ...; the / says that nothing stands inside it */}
        <ChartCard // problem hotspots
          id="hotspots" // id prefix
          title={t('stats.hotspots')} // title
          description={t('stats.hotspotsDesc')} // "Zones with the most problem reports (all time). The ..."
          chart={ // the chart
            data.hotspots.zones.length === 0 ? ( // a chart without bars would look broken. === = is exactly the same
              <p>{t('stats.noData')}</p> // "No data yet". <p> = a paragraph
            ) : ( // a chart
              <Bar // bar chart
                data={charts.hotspots} // Chart.js draws what stands in here
                options={chartOptions(colors, fontSize, { horizontal: true })} // long names of zones fit better on the left than under the bars
                aria-label={t('stats.hotspots')} // the name for screen readers
                role="img" // a screen reader cannot look into a canvas, so it is called a picture
              /> // end of the chart: /> ends <Bar ...; the / says that nothing stands inside it
            ) // end of the choice: ) ends the group
          } // end of chart: } ends the JavaScript part
          table={ // the table
            <DataTable // table component
              headers={[ // columns
                t('stats.zone'), // zone
                t('stats.problems'), // total
                t('problemStatus.open'), // unresolved
                t('report.accessibleGroup'), // accessibility problems
                t('report.priceGroup'), // price problems
              ]} // end of headers: ] ends the list, } ends the JavaScript part
              rows={data.hotspots.zones.map((z) => [z.zoneName, z.total, z.unresolved, z.accessibility, z.pricing])} // one row per zone. (x) => y = a short function: it gets x and gives back y
            /> // end of the table: /> ends <DataTable ...; the / says that nothing stands inside it
          } // end of table: } ends the JavaScript part
        />{/* end of the card: /> ends <ChartCard ...; the / says that nothing stands inside it */}
      </div>{/* end of the two columns */}
    </div> // end of the page
  ); // end of return: ) ends what return gives back, the semicolon ends the command
} // end of StatsPage: } ends the function StatsPage
