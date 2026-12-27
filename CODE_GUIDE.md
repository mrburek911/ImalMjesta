# ImalMjesta Final - Code guide

This guide explains **every sign, keyword and symbol** that the code uses, once, with real
examples from this project. The comments in the code say what each line does; when a line has a
sign you do not know, look it up here.

**Contents**

1. [How to read the comments](#1-how-to-read-the-comments)
2. [How the parts fit together](#2-how-the-parts-fit-together)
3. [One click, step by step](#3-one-click-step-by-step)
4. [JavaScript: signs](#4-javascript-signs)
5. [JavaScript: words](#5-javascript-words)
6. [JavaScript: ready-made tools](#6-javascript-ready-made-tools)
7. [React and JSX](#7-react-and-jsx)
8. [The server (Express)](#8-the-server-express)
9. [The database (SQL)](#9-the-database-sql)
10. [The styles (CSS)](#10-the-styles-css)
11. [HTML, JSON, .env and .gitignore](#11-html-json-env-and-gitignore)
12. [The calculations](#12-the-calculations)

---

## 1. How to read the comments

A comment is text for people. The computer skips it.

| Sign | Where | Meaning |
|---|---|---|
| `// text` | JavaScript | Comment until the end of the line |
| `/* text */` | JavaScript, CSS | Comment from `/*` to `*/`, also over several lines |
| `/** text */` | JavaScript | Description of a file or of the function below it |
| `{/* text */}` | JSX (between tags) | The same, but between tags a comment needs `{ }` around it |
| `-- text` | SQL | Comment until the end of the line |
| `<!-- text -->` | HTML, SVG | Comment |
| `# text` | `.env.example`, `.gitignore` | Comment, on its own line above the setting |

**At the top of every code file** you find:

- what the file contains and why it exists;
- `Uses:` = the files of this project that it needs;
- `Used by:` = the files that need it (so you know what may break when you change it);
- `Started by:` = instead of "Used by", for files that a command or the browser starts.

**Above functions** you find words with `@`:

| Word | Meaning |
|---|---|
| `@param {number} ms the time` | An input: its kind (`number`), its name (`ms`) and what it is |
| `@param {string} [name]` | `[ ]` around the name = this input may be left out |
| `@returns {string}` | What the function gives back |
| `string`, `number`, `boolean`, `object`, `Function` | Text, number, true/false, object, function |
| `string\|null` | One **or** the other |
| `number[]` | A list of numbers |

These lines help the reader and the editor. The program runs the same without them.

**In the line comments:**

- `2.4: ...` = this line was added or changed in version 2.4.
- `} ends the function` = which opening sign this closing sign belongs to.
- `Used in MapPage.jsx` (text and style files) = where the text or the style appears.
- A meaning such as "`await` = wait for the answer" is repeated from time to time, not on every line.

---

## 2. How the parts fit together

```
 The browser (client/)                  The server (server/)              The database (db/)
 pages/ and components/                 app.js
   draw what you see                      security, finds the route
        |                                      |
 hooks/ and context/                    routes/
   shared work and shared data            which address -> which function
        |                                      |
 services/api.js    --- internet --->   middleware/                     tables made by schema.sql
   the only file that asks the server     logged in? admin? errors        first data from seed.sql
        ^                                      |                                ^
        |                               controllers/                            |
        +--------- JSON answer -------    check the input, ask the database ----+
                                          (through db.js), send the answer
```

| Folder | What is inside |
|---|---|
| [client/src/pages/](client/src/pages/) | One file per page (map, zone, report, statistics, admin ...) |
| [client/src/components/](client/src/components/) | Parts that pages are built from (buttons, banners, dialogs) |
| [client/src/context/](client/src/context/) | Data that many components share (who is logged in, favourites, parking) |
| [client/src/hooks/](client/src/hooks/) | Work that several components need in the same way |
| [client/src/utils/](client/src/utils/) | Small functions that only calculate |
| [client/src/services/api.js](client/src/services/api.js) | The only file that sends requests to our server |
| [client/src/i18n/](client/src/i18n/) | All texts, in Bosnian and English |
| [client/src/sw/sw.js](client/src/sw/sw.js) | Service worker: lets the installed app start without internet |
| [client/src/styles/](client/src/styles/) | Colours, sizes, positions |
| [server/routes/](server/routes/) | Which address calls which function |
| [server/middleware/](server/middleware/) | Checks before the function (login), and one place for errors after it |
| [server/controllers/](server/controllers/) | The real work of each address |
| [server/utils/](server/utils/) | Rules and calculations of the server |
| [db/](db/) | The tables and the first data |
| [scripts/](scripts/) | Programs started by hand: `npm run db:reset`, `npm run accounts:secure` |
| [tests/](tests/) | Programs that check the app: `npm test` |

---

## 3. One click, step by step

What happens when a logged-in driver taps **"Free"** in the small window on the map:

1. [QuickReport.jsx](client/src/components/QuickReport.jsx) - the button calls `onReport(zone, status)`;
   [ZoneLayer.jsx](client/src/components/ZoneLayer.jsx) passes it on to the page.
2. [MapPage.jsx](client/src/pages/MapPage.jsx) - uses `report()` from
   [useZoneActions.js](client/src/hooks/useZoneActions.js), which switches the buttons off while waiting.
3. [api.js](client/src/services/api.js) - sends `POST /api/status-reports` with the number of the zone and the word `free`.
4. [app.js](server/app.js) - finds the group of addresses `/api/status-reports`.
5. [routes/statusReports.js](server/routes/statusReports.js) - first `requireAuth` (is somebody logged in?), then the controller.
6. [statusReportsController.js](server/controllers/statusReportsController.js) - checks the input, allows only one
   report per zone in 5 minutes, changes the trust points of earlier reporters and saves the report for 30 minutes.
7. [zoneStatus.js](server/utils/zoneStatus.js) - the zone's status is calculated again from all reports that still count.
8. [liveEvents.js](server/utils/liveEvents.js) - `broadcast('zones')` tells every open browser that something changed.
9. The answer goes back; the driver sees "Thank you! Your report is active for 30 minutes."
10. [LiveUpdatesContext.jsx](client/src/context/LiveUpdatesContext.jsx) - all other open maps hear the news and load the zones again.

---

## 4. JavaScript: signs

### Brackets, commas, dots

| Sign | Name | What it does | Example | File |
|---|---|---|---|---|
| `( )` | round brackets | Calls a function; the values go inside | `toggleFavorite(zone.id)` | [FavoriteButton.jsx](client/src/components/FavoriteButton.jsx) |
| `( )` | round brackets | Groups: this part is calculated first | `(totalSeconds % 3600) / 60` | [timerMath.js](client/src/utils/timerMath.js) |
| `( )` | round brackets | After `if`, `for`, `while`: the condition | `if (unsafe.length > 0)` | [server.js](server/server.js) |
| `{ }` | curly brackets | A block: these lines belong together | `function shutdown(signal) {` | [server.js](server/server.js) |
| `{ }` | curly brackets | An object: names with values | `{ status: null, basis: 'none' }` | [forecast.js](server/utils/forecast.js) |
| `{ }` | curly brackets | Left of `=`: takes parts out of an object | `const { t } = useI18n();` | [FavoriteButton.jsx](client/src/components/FavoriteButton.jsx) |
| `{ }` | curly brackets | In `import`: takes the part with this name | `import { pool } from './db.js';` | [server.js](server/server.js) |
| `[ ]` | square brackets | A list (array) | `['free', 'crowded', 'full']` | [QuickReport.jsx](client/src/components/QuickReport.jsx) |
| `[ ]` | square brackets | Takes one element: the first is number 0 | `rows[0]` | [statusReportsController.js](server/controllers/statusReportsController.js) |
| `[ ]` | square brackets | Left of `=`: takes elements in their order | `const [busy, setBusy] = useState(false);` | [ParkingDialog.jsx](client/src/components/ParkingDialog.jsx) |
| `[name]:` | square brackets | In an object: the name stands in a variable | `[e.target.name]: e.target.value` | [LoginPage.jsx](client/src/pages/LoginPage.jsx) |
| `,` | comma | Separates values, inputs and list elements. After the last one it is allowed and changes nothing | `{ name: zone.name }), 'success'` | [FavoriteButton.jsx](client/src/components/FavoriteButton.jsx) |
| `;` | semicolon | The command ends here, like a full stop | `clearInterval(id);` | [usePolling.js](client/src/hooks/usePolling.js) |
| `:` | colon | In an object: the name on the left has the value on the right | `basis: 'none'` | [forecast.js](server/utils/forecast.js) |
| `.` | dot | "Of": take this part of an object | `zone.id` | [FavoriteButton.jsx](client/src/components/FavoriteButton.jsx) |
| `?.` | question mark + dot | The same, but if the left side is missing the result is `undefined` and not an error | `headingRef.current?.focus()` | [QuickReport.jsx](client/src/components/QuickReport.jsx) |
| `...` | three dots | Copies all parts of an object or a list into here | `{ ...zone, status: 'unknown'` | [offline.js](client/src/utils/offline.js) |
| `...` | three dots | In a list on the left of `=`: collects the rest | `[key, ...rest]` | [auth.js](server/middleware/auth.js) |

Every opening bracket needs its closing bracket. The comments on lines such as `});` say what each sign closes.

### Text

| Sign | Name | What it does | Example | File |
|---|---|---|---|---|
| `' '` | single quotes | Text | `'success'` | [FavoriteButton.jsx](client/src/components/FavoriteButton.jsx) |
| `" "` | double quotes | Also text; used in JSX, and when the text contains a `'` | `type="button"` | [FavoriteButton.jsx](client/src/components/FavoriteButton.jsx) |
| `` ` ` `` | backticks | Text that may contain values and may go over several lines | see the next row | |
| `${ }` | dollar + brackets | Inside backticks: puts a value into the text | `${signal} received, shutting down...` | [server.js](server/server.js) |
| `\` | backslash | The next sign has a special meaning. `\n` = new line, `\\` = a real backslash | `next.includes('\\')` | [safeNext.js](client/src/utils/safeNext.js) |

### Calculating

| Sign | What it does | Example | File |
|---|---|---|---|
| `=` | Puts the value on the right into the name on the left. It does **not** compare | `saved.current = callback;` | [usePolling.js](client/src/hooks/usePolling.js) |
| `+` | Adds numbers; joins texts | `index + 1` | [trust.js](server/utils/trust.js) |
| `-` | Minus | `b.lat - a.lat` | [geo.js](server/utils/geo.js) |
| `*` | Times | `deg * Math.PI` | [geo.js](server/utils/geo.js) |
| `/` | Divided by | `minutes / 60` | [format.js](client/src/utils/format.js) |
| `%` | The rest of a division: 125 % 60 is 5 | `totalSeconds % 60` | [timerMath.js](client/src/utils/timerMath.js) |
| `**` | To the power of; `** 2` = times itself | `Math.sin(dLat / 2) ** 2` | [geo.js](server/utils/geo.js) |
| `+=` | Adds to the value that is already there | `i += 1` | [cluster.js](client/src/utils/cluster.js) |
| `++` | One more. Behind the name: use the old value first. In front: add first | `nextId.current++` | [ToastContext.jsx](client/src/context/ToastContext.jsx) |
| `_` in a number | Only makes it easier to read: 25_000 = 25000 | `25_000` | [liveEvents.js](server/utils/liveEvents.js) |

### Comparing and deciding

| Sign | What it does | Example | File |
|---|---|---|---|
| `===` | Exactly the same? (same value **and** same kind) | `event.key === 'Escape'` | [QuickReport.jsx](client/src/components/QuickReport.jsx) |
| `!==` | Not the same? | `key !== name` | [auth.js](server/middleware/auth.js) |
| `<` `>` | Smaller? Bigger? | `unsafe.length > 0` | [server.js](server/server.js) |
| `<=` `>=` | Smaller or equal? Bigger or equal? | `minutes <= NEAR_MINUTES` | [forecast.js](server/utils/forecast.js) |
| `&&` | And: both must be true | `currentKnown && minutes <= NEAR_MINUTES` | [forecast.js](server/utils/forecast.js) |
| `\|\|` | Or: one is enough. Also "if the left side is empty, 0 or not a number, take the right side" | `Number(process.env.PORT) \|\| 3000` | [server.js](server/server.js) |
| `??` | Take the right side only if the left side is **missing** (`null` or `undefined`); 0 stays 0 | `zone.leavingCount ?? 0` | [useZoneActions.js](client/src/hooks/useZoneActions.js) |
| `!` | Not: turns true into false | `!document.hidden` | [usePolling.js](client/src/hooks/usePolling.js) |
| `!!` | Two times "not" = turns any value into true or false | `!!user` | [Layout.jsx](client/src/components/Layout.jsx) |
| `a ? b : c` | If `a` is true take `b`, otherwise `c` | `active ? '★' : '☆'` | [FavoriteButton.jsx](client/src/components/FavoriteButton.jsx) |

**What counts as false:** `false`, `0`, `''` (empty text), `null`, `undefined` and `NaN` ("not a number").
Everything else counts as true, also an empty list `[]`.

### Arrows and patterns

| Sign | What it does | Example | File |
|---|---|---|---|
| `=>` | A short function: input on the left, result on the right | `(u) => u.email` | [server.js](server/server.js) |
| `() =>` | A short function without input | `() => shutdown('SIGINT')` | [server.js](server/server.js) |
| `=> { }` | A short function with several lines; the result needs `return` | `const tick = () => {` | [usePolling.js](client/src/hooks/usePolling.js) |
| `=> ({ })` | A short function that gives back an object. Without `( )` the `{` would start a block | `(f) => ({ ...f,` | [LoginPage.jsx](client/src/pages/LoginPage.jsx) |
| `name = value` in an input | The value that counts if nothing is given | `className = ''` | [FavoriteButton.jsx](client/src/components/FavoriteButton.jsx) |
| `_name` | A normal name; the `_` tells the reader "not used here" | `errorHandler(err, req, res, _next)` | [errorHandler.js](server/middleware/errorHandler.js) |
| `/ /` | A pattern (regular expression) that a text is compared with | `/^[^\s@]+@[^\s@]+\.[^\s@]+$/` | [validate.js](server/utils/validate.js) |

**Signs inside a pattern** (this one checks an e-mail address):

| Sign | Meaning |
|---|---|
| `^` and `$` | The beginning and the end of the text |
| `[abc]`, `[0-9]` | One of these signs; one sign from 0 to 9 |
| `[^abc]` | One sign that is **not** one of these |
| `\d` | A digit |
| `\s` | A space, tab or new line |
| `\.` | A real dot. Without `\` a dot means "any sign" |
| `+`, `*`, `?` | One or more; none or more; none or one |
| `{2}`, `{1,3}` | Exactly 2; 1 to 3 |
| `( )` | A group |
| `a\|b` | a or b |
| letters after the last `/` | `g` = find all, `u` = also understands `\p{...}` |
| `\p{M}` | A mark that belongs to a letter, such as the hook of č |

---

## 5. JavaScript: words

| Word | What it does | Example | File |
|---|---|---|---|
| `const` | Makes a name whose value is set once. Use this one normally | `const active = isFavorite(zone.id);` | [FavoriteButton.jsx](client/src/components/FavoriteButton.jsx) |
| `let` | Makes a name whose value will change | `let index = 0;` | [trust.js](server/utils/trust.js) |
| `function` | Makes a function: work with a name that can be called again and again | `function shutdown(signal)` | [server.js](server/server.js) |
| `return` | Ends the function and gives back the result | `return result.zone;` | [useZoneActions.js](client/src/hooks/useZoneActions.js) |
| `if` | Do this only if the condition is true | `if (err instanceof HttpError)` | [errorHandler.js](server/middleware/errorHandler.js) |
| `else` | ... and this if it is not true | `} else {` | [app.js](server/app.js) |
| `for (... of ...)` | Do this once for every element | `for (const status of TIE_ORDER)` | [typical.js](server/utils/typical.js) |
| `for (a; b; c)` | Start with a, repeat while b is true, do c after every round | `for (let i = 0; i < groups.length; i += 1)` | [cluster.js](client/src/utils/cluster.js) |
| `while` | Repeat as long as the condition is true | `while (zoom < CLUSTER_MAX_ZOOM)` | [cluster.js](client/src/utils/cluster.js) |
| `continue` | Skip the rest of this round, go on with the next element | `if (key !== name) continue;` | [auth.js](server/middleware/auth.js) |
| `break` | Leave the loop (or the `switch`) | `if (!best) break;` | [cluster.js](client/src/utils/cluster.js) |
| `switch`, `case`, `default` | Jump to the case that fits; `default` if none fits | `case 'string':` | [validate.js](server/utils/validate.js) |
| `true`, `false` | Yes, no | `setBusy(true);` | [useZoneActions.js](client/src/hooks/useZoneActions.js) |
| `null` | "Nothing", written on purpose | `useState(null)` | [TypicalNow.jsx](client/src/components/TypicalNow.jsx) |
| `undefined` | "Never got a value" | `body !== undefined` | [api.js](client/src/services/api.js) |
| `typeof` | Which kind of value? Gives a word such as `'string'` | `typeof raw !== 'string'` | [validate.js](server/utils/validate.js) |
| `instanceof` | Was it made from this class? | `value instanceof Date` | [csv.js](server/utils/csv.js) |
| `in` | Does the object have a part with this name? | `'Notification' in window` | [WatchContext.jsx](client/src/context/WatchContext.jsx) |
| `import ... from` | Takes something from another file or package | `import app from './app.js';` | [server.js](server/server.js) |
| `import * as x` | Takes everything the file offers, as one object `x` | `import * as zones from` | [routes/zones.js](server/routes/zones.js) |
| `import( )` | Loads a file only when it is needed | `import('./pages/` | [App.jsx](client/src/App.jsx) |
| `import.meta` | Facts about this file or build, for example its address | `import.meta.url` | [config.js](server/config.js) |
| `export` | Other files may use this | `export function distanceMeters(a, b)` | [geo.js](server/utils/geo.js) |
| `export default` | The main thing of the file; it is imported without `{ }` | `export default router;` | [routes/zones.js](server/routes/zones.js) |
| `async` | This function has to wait for something | `async function request(` | [api.js](client/src/services/api.js) |
| `await` | Wait for the answer. The rest of the app goes on meanwhile | `await leaving.create(zone.id);` | [useZoneActions.js](client/src/hooks/useZoneActions.js) |
| `try` | Try this ... | `try {` | [db.js](server/db.js) |
| `catch` | ... if something goes wrong, do this | `} catch (err) {` | [useZoneActions.js](client/src/hooks/useZoneActions.js) |
| `finally` | ... and do this in both cases | `} finally {` | [db.js](server/db.js) |
| `throw` | Stop and report an error; the nearest `catch` gets it | `throw badRequest(` | [alertsController.js](server/controllers/alertsController.js) |
| `new` | Makes a new object of this kind | `new ApiError(0, 'NETWORK', 'Network error')` | [api.js](client/src/services/api.js) |
| `class`, `extends` | A plan for objects; `extends` = built on another plan | `class HttpError extends Error` | [httpError.js](server/utils/httpError.js) |
| `constructor` | Runs when somebody writes `new` | `constructor(status, code, message, details)` | [httpError.js](server/utils/httpError.js) |
| `super( )` | Calls the constructor of the plan it is built on | `super(message);` | [httpError.js](server/utils/httpError.js) |
| `this` | The object itself | `this.status = status;` | [httpError.js](server/utils/httpError.js) |

---

## 6. JavaScript: ready-made tools

These belong to JavaScript or to the browser. Nobody had to write them for this project.

**Lists**

| Tool | What it does |
|---|---|
| `.length` | How many elements |
| `.map(f)` | A new list: `f` is done with every element |
| `.filter(f)` | A new list with only the elements for which `f` says true |
| `.find(f)` | The first element for which `f` says true |
| `.some(f)`, `.every(f)` | Does at least one fit? Do all fit? |
| `.forEach(f)` | Do `f` with every element, without a result |
| `.reduce(f, start)` | Makes one value out of the list, for example a sum |
| `.sort(f)` | Puts the list in order: `f(a, b)` below 0 = `a` first, above 0 = `b` first |
| `.slice(a, b)` | A part, from position `a` up to, but not including, `b` |
| `.push(x)` | Adds `x` at the end |
| `.includes(x)` | Is `x` in it? (also for texts) |
| `.join(', ')` | One text out of a list |

**Text and numbers**

| Tool | What it does |
|---|---|
| `.trim()` | Cuts off spaces at both ends |
| `.split(';')` | Cuts a text into a list |
| `.replace(a, b)` | Puts `b` in the place of `a` |
| `.startsWith(x)`, `.endsWith(x)` | Does the text begin / end with `x`? |
| `.toLowerCase()`, `.toUpperCase()` | Small / capital letters |
| `.padStart(2, '0')` | Fills up in front: 5 becomes 05 |
| `.toFixed(6)` | A text with 6 digits after the point |
| `Number(x)`, `String(x)` | Turns `x` into a number / a text |
| `Math.round`, `Math.floor`, `Math.ceil` | Round to the nearest, down, up |
| `Math.min`, `Math.max` | The smallest, the biggest |

**Other**

| Tool | What it does |
|---|---|
| `new Set()` | A collection in which every value exists only once |
| `new Map()` | A collection of pairs: key and value |
| `Object.entries(o)`, `Object.keys(o)` | The pairs / the names of an object as a list |
| `JSON.stringify(o)`, `JSON.parse(t)` | Object to text / text to object, for sending and saving |
| `Date.now()` | Now, in milliseconds. 60 000 milliseconds = 1 minute |
| `Promise.all([a, b])` | Starts everything together and waits for all |
| `setTimeout(f, ms)`, `setInterval(f, ms)` | Do `f` once later / again and again |
| `fetch(address, options)` | The browser sends a request to a server |
| `localStorage` | A small store in this browser that survives closing it |
| `console.log`, `console.error` | Writes a line into the terminal |
| `process.env.NAME` | A setting from the `.env` file (server only) |

---

## 7. React and JSX

React draws the page out of **components**: functions that give back JSX. JSX looks like HTML
inside JavaScript. When a value changes, React calls the function again and changes only what is
different on the page.

| Sign | What it does | Example | File |
|---|---|---|---|
| `<button>` ... `</button>` | A tag and its end; what stands between is inside. Small letter = a normal HTML element | `</button>` | [FavoriteButton.jsx](client/src/components/FavoriteButton.jsx) |
| `<Name ... />` | Capital letter = one of our components (or one from a package). `/>` = nothing stands inside | `<NavigateLinks zone={zone} />` | [ZoneDetails.jsx](client/src/components/ZoneDetails.jsx) |
| `name={value}` | Gives a value ("prop") to the component. `{ }` = JavaScript begins | `onClick={handleClick}` | [FavoriteButton.jsx](client/src/components/FavoriteButton.jsx) |
| `name="text"` | The same with a fixed text | `aria-hidden="true"` | [FavoriteButton.jsx](client/src/components/FavoriteButton.jsx) |
| `{value}` | Between tags: show this value | `{zone.paymentNote}` | [ZoneDetails.jsx](client/src/components/ZoneDetails.jsx) |
| `{condition && <X />}` | Draw X only if the condition is true | `{zone.area && (` | [ZoneDetails.jsx](client/src/components/ZoneDetails.jsx) |
| `{...props}` | Hands over all values of an object at once | `{...fieldProps('category', error)}` | [ReportPage.jsx](client/src/pages/ReportPage.jsx) |
| `<>` ... `</>` | Groups elements without leaving anything on the page | `<>` | [ZoneDetails.jsx](client/src/components/ZoneDetails.jsx) |
| `{' '}` | A real space: JSX drops spaces at the end of a line | | |
| `className` | The CSS classes. In JavaScript the word `class` is already taken | `className="button-row"` | [ParkingDialog.jsx](client/src/components/ParkingDialog.jsx) |
| `key={...}` | A different value for each element of a list, so React can tell them apart | `key={status}` | [ParkingDialog.jsx](client/src/components/ParkingDialog.jsx) |
| `ref={...}` | Connects a box made by `useRef` with the element on the page | `ref={dialogRef}` | [ParkingDialog.jsx](client/src/components/ParkingDialog.jsx) |

**Hooks** are functions of React whose names begin with `use`. They stand at the top of a
component and never inside an `if` or a loop.

| Hook | What it does |
|---|---|
| `useState(start)` | Remembers a value: `[the value, the function that changes it]`. Changing it draws the component again |
| `useEffect(f, [a, b])` | Runs `f` after drawing, and again when `a` or `b` changes. `[]` = only once. If `f` gives back a function, that one cleans up |
| `useRef(start)` | A box (`.current`) that remembers something without drawing again |
| `useMemo(f, [a])` | Remembers a calculated result until `a` changes |
| `useCallback(f, [a])` | Remembers a function until `a` changes |
| `useContext(X)` | Reads the value that a `<X.Provider>` further up offers to everything inside it |
| our own: `useI18n`, `useAuth`, `useParking`, `useZoneActions` ... | Built out of the hooks above; see [context/](client/src/context/) and [hooks/](client/src/hooks/) |

**Accessibility:** `aria-...` and `role` tell screen readers (programs that read the page aloud)
what something is. `aria-label` = its name, `aria-pressed` = switched on or off, `aria-expanded` = open or
closed, `aria-hidden` = skip it. `tabIndex={-1}` = can get the focus from code, but not with the Tab key.

**Texts:** `t('nav.map')` takes the text `map` from the group `nav` in [en.js](client/src/i18n/en.js) or
[bs.js](client/src/i18n/bs.js). `{name}` inside a text is filled in by the code.

---

## 8. The server (Express)

| Sign | What it does | Example | File |
|---|---|---|---|
| `router.get(address, f)` | Runs `f` when the browser **reads** this address | `router.get('/', zones.listZones);` | [routes/zones.js](server/routes/zones.js) |
| `router.post` | ... **makes** something new | `router.post('/', requireRole('admin'), zones.createZone);` | [routes/zones.js](server/routes/zones.js) |
| `router.put` | ... **replaces** something | `router.put('/:id', requireRole('admin'), zones.updateZone);` | [routes/zones.js](server/routes/zones.js) |
| `router.delete` | ... **deletes** something | `router.delete('/:id', requireRole('admin'), zones.deleteZone);` | [routes/zones.js](server/routes/zones.js) |
| `:id` | A placeholder in the address: `/zones/5` gives `req.params.id` = `'5'` | `idParam(req.params.zoneId)` | [statusReportsController.js](server/controllers/statusReportsController.js) |
| `req` | The request: `req.params` (address), `req.query` (after `?`), `req.body` (sent data), `req.user` (who is logged in) | `req.user.id` | [statusReportsController.js](server/controllers/statusReportsController.js) |
| `res` | The answer: `res.status(n)` sets its number, `res.json(o)` sends an object | `res.status(201).json({` | [statusReportsController.js](server/controllers/statusReportsController.js) |
| `next` | "I am done, go on with the next function" | `return next();` | [app.js](server/app.js) |
| middleware | A function that runs before the real one and may stop the request | `requireAuth` | [routes/statusReports.js](server/routes/statusReports.js) |

**Numbers of answers:** 200 fine - 201 made - 204 done, nothing to show - 400 wrong input - 401 not logged
in - 403 not allowed - 404 not there - 429 too often - 500 our mistake - 503 not available at the moment.

---

## 9. The database (SQL)

SQL is the language of PostgreSQL. A command ends with `;`. Words in CAPITAL letters belong to SQL,
small letters are our own names.

**Commands**

| Word | What it does |
|---|---|
| `SELECT a, b FROM t` | Read the columns a and b from the table t. `*` = all columns |
| `WHERE` | Only rows for which this is true |
| `ORDER BY a DESC` | In the order of a; `DESC` = the biggest or newest first |
| `LIMIT 1` | At most one row |
| `INSERT INTO t (a, b) VALUES (1, 2)` | Add a row |
| `UPDATE t SET a = 1 WHERE ...` | Change rows |
| `DELETE FROM t WHERE ...` | Delete rows |
| `RETURNING *` | Give back the row that was just added or changed |
| `JOIN t2 ON ...` | Put the rows of two tables next to each other where `ON` is true |
| `LEFT JOIN` | The same, but keep rows from the left table that have no partner |
| `CROSS JOIN LATERAL` | For every row on the left, calculate the part on the right |
| `GROUP BY a` | All rows with the same a become one row |
| `WITH name AS (...)` | Give a part of the question a name and use it below |
| `BEGIN`, `COMMIT`, `ROLLBACK` | Start a group of commands; save all of them; undo all of them |

**Making tables** ([schema.sql](db/schema.sql))

| Word | What it does |
|---|---|
| `CREATE TABLE`, `DROP TABLE IF EXISTS` | Make a table; delete it if it is there |
| `SERIAL PRIMARY KEY` | A number that counts up by itself and belongs to exactly one row |
| `REFERENCES zones (id)` | This number must exist in the table zones |
| `ON DELETE CASCADE` | If that zone is deleted, delete this row too |
| `NOT NULL` | Must not be empty |
| `UNIQUE` | No two rows may have the same value |
| `DEFAULT x` | x is used if nothing is given |
| `CHECK (...)` | The database refuses rows for which this is not true |
| `CONSTRAINT name` | Gives a rule a name |
| `CREATE INDEX` | Like the index of a book: finds rows faster |
| `INTEGER`, `SMALLINT`, `NUMERIC(6,2)` | Whole number; small whole number; 6 digits, 2 of them after the point |
| `VARCHAR(80)`, `TEXT`, `TEXT[]` | Text up to 80 letters; text of any length; list of texts |
| `BOOLEAN`, `TIME`, `TIMESTAMPTZ`, `UUID` | True/false; time of day; exact moment; long random name |

**Signs and helpers**

| Sign | What it does |
|---|---|
| `=`, `<>` | The same; not the same (in SQL one `=` compares) |
| `AND`, `OR`, `NOT` | And, or, not |
| `IS NULL` | Is it empty? (`= NULL` never works) |
| `IN ('a', 'b')`, `BETWEEN 1 AND 7` | Is it one of these? Is it from 1 to 7? |
| `= ANY(list)`, `<@` | Is it in the list? Is the whole left list contained in the right one? |
| `'text'` | Text, always with single quotes |
| `::INT` | Turn the value into this kind |
| `$1`, `$2` | Placeholders. The values are sent separately, so nobody can smuggle a command into them (SQL injection) |
| `now() + INTERVAL '30 minutes'` | 30 minutes from now |
| `COUNT(*)`, `SUM`, `AVG`, `MIN`, `MAX` | Number of rows, sum, average, smallest, biggest |
| `FILTER (WHERE ...)` | Count only these rows |
| `COUNT(DISTINCT a)` | Count each different a once |
| `COALESCE(a, b)` | a, or b if a is empty |
| `CASE WHEN a THEN b ELSE c END` | The "if" of SQL |
| `LEAST(a, b)`, `GREATEST(a, b)` | The smaller, the bigger value |
| `EXTRACT(HOUR FROM x)` | Only the hour of a moment |
| `AT TIME ZONE 'Europe/Sarajevo'` | Changes between world time and the time in Sarajevo |
| `z.name` | The column name of the table with the short name z |

---

## 10. The styles (CSS)

A rule says **which** elements, and in `{ }` **how** they look: `property: value;`

**Which elements**

| Sign | Meaning | Example |
|---|---|---|
| `button` | All `<button>` elements | `textarea { min-height: 120px;` |
| `.name` | All with this class | `.muted {` |
| `:root` | The whole page; the colours are defined here | `:root {` |
| `*` | Everything | `*, *::before, *::after {` |
| `a, b` | a and also b | `select, textarea {` |
| `a b` | b somewhere inside a | `.best-spot .btn {` |
| `a + b` | b directly after a | `.alert-banner__item + .alert-banner__item {` |
| `[name="x"]` | Elements with this attribute | `[aria-invalid="true"]` |
| `:hover`, `:focus-visible`, `:disabled` | While the mouse is on it; while the keyboard is on it; while it is switched off | `:focus-visible` |
| `::before`, `::after` | An extra piece before / after the content | `.field-error::before {` |
| `@media (min-width: 900px)` | Only on screens at least this wide | `@media (min-width: 900px) {` |
| `@media (prefers-reduced-motion: reduce)` | Only for people who switched animations off | `@media (prefers-reduced-motion: reduce) {` |
| `@keyframes` | The steps of an animation | `@keyframes sheet-up {` |

Names such as `.zone-marker--full` follow one pattern: `block__part` = a part of the block,
`block--kind` = a special kind of it.

**Values**

| Sign | Meaning |
|---|---|
| `--color-text: ...` | Makes a variable (a name for a value) |
| `var(--color-text)` | Uses it. Dark mode only changes the variables |
| `#0b5c6b` | A colour: two signs each for red, green and blue, from 00 to ff |
| `px`, `rem`, `%` | Pixels; the normal letter size of the page; part of the surrounding element |
| `vh`, `dvh`, `vw` | One hundredth of the height / the height without the browser's bars / the width of the window |
| `fr` | One share of the free space in a grid |
| `s`, `deg` | Seconds; degrees of a turn |
| `calc( )`, `min( )`, `max( )` | Calculate; take the smaller; take the bigger |
| `minmax(a, b)`, `repeat(n, x)` | At least a and at most b; the same n times |
| `env(safe-area-inset-bottom)` | The strip at the edge of a phone that must stay free |
| `!important` | Wins against other rules; needed where the map library sets its own style |

---

## 11. HTML, JSON, .env and .gitignore

| Sign | Where | Meaning |
|---|---|---|
| `<tag name="value">` | HTML | An element with an attribute |
| `<!doctype html>` | HTML | "This is a modern page" |
| `<head>`, `<body>` | HTML | Facts about the page; what one sees |
| `{ "name": "value" }` | JSON | An object. Names need double quotes, there is no comma after the last one, and comments are not allowed. Therefore the [README](README.md) explains `package.json` |
| `NAME=value` | `.env` | One setting per line, without spaces around `=` |
| `folder/` | `.gitignore` | Git never adds this folder |
| `*.log` | `.gitignore` | `*` = any name: all files that end with `.log` |
| `\#` | `.gitignore` | A real `#` at the beginning; without `\` it would be a comment |

---

## 12. The calculations

| Calculation | In words | File |
|---|---|---|
| `1 + min(points, 40) / 20` | Weight of a report by trust: 1 for a new user, 3 from 40 points on | [trust.js](server/utils/trust.js) |
| `1 - 0.5 x age / 1800` | Weight by age in seconds: 1 when new, 0.5 after 30 minutes | [trust.js](server/utils/trust.js) |
| trust weight x age weight | Added up for each status; the status with the biggest sum wins | [zoneStatus.js](server/utils/zoneStatus.js) |
| haversine formula | Distance between two points on the round earth, in metres | [geo.js](client/src/utils/geo.js) |
| distance x 1.3, at 5 km/h | Walking time: streets are longer than the straight line | [walking.js](client/src/utils/walking.js) |
| `Math.floor((totalSeconds % 3600) / 60)` | Minutes of the countdown: take away the full hours, count full minutes | [timerMath.js](client/src/utils/timerMath.js) |
| free reports x 5 minutes x 0.04 litres x 2.3 kg | The estimated impact on the statistics page | [statsController.js](server/controllers/statsController.js) |

Each of these is explained step by step in the comments of its file.
