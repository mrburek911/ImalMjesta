/**
 * liveEvents.js - 2.1 instant updates with Server-Sent Events (SSE).
 *
 * How it works:
 *  - Every open browser tab keeps ONE long HTTP request open to
 *    GET /api/live (see addLiveClient). The server never "finishes" it.
 *  - When something changes (a new report, a zone edit, a new alert ...),
 *    the server calls broadcast('zones') or broadcast('alerts'), which
 *    writes a short message into every open request.
 *  - The browser's built-in EventSource receives it and the page reloads
 *    the data at once, instead of waiting for the next 30-second refresh.
 *  - SSE is plain HTTP, so no extra library and no WebSocket server is needed.
 *    The browser reconnects by itself if the connection breaks.
 *
 * Uses: no other file of the project
 * Used by: server/controllers/alertsController.js, server/controllers/leavingController.js,
 *    server/controllers/payPointsController.js, server/controllers/rampSchedulesController.js,
 *    server/controllers/statusReportsController.js, server/controllers/zonesController.js,
 *    server/controllers/usersController.js, server/routes/live.js, server/server.js,
 *    tests/api/api.test.js
 */

const MAX_CLIENTS = 1000; // more than 1000 open tabs would use too much memory. const = a name whose value is set once
const HEARTBEAT_MS = 25_000; // 25,000 milliseconds; many proxies close a connection after 30 to 60 silent seconds

const clients = new Set(); // a Set holds each answer object once and can remove it quickly. new Set() = a list in which every value exists only once
let heartbeatTimer = null; // "let" because it changes: null = not running, otherwise the timer. let = a name whose value may change later

/**
 * Write raw text to every client. A client whose connection broke is removed.
 * @param {string} chunk text in SSE format
 */
function writeToAll(chunk) { // private helper; broadcast() and the heartbeat use it
  for (const res of clients) { // go through all open tabs. for (... of list) = do this once for every element
    try { // one broken connection must not stop the messages to the others. try = if something goes wrong in here, catch takes over
      res.write(chunk); // write() sends a piece without ending the answer; that is the trick behind live updates
    } catch { // this tab is gone
      clients.delete(res); // take it out of the list
    } // end of try/catch: } ends the "catch" part
  } // end of the loop: } ends the loop
} // end of writeToAll: } ends the function writeToAll

/** Start the heartbeat when the first client connects. */
function startHeartbeat() { // private helper; addLiveClient calls it for every new tab
  if (heartbeatTimer) return; // one timer is enough for all tabs. return = leave the function here. if (condition) = do it only when the condition is true
  heartbeatTimer = setInterval(() => writeToAll(': ping\n\n'), HEARTBEAT_MS); // setInterval repeats the function every 25 seconds; the text begins with ":", which the SSE rules define as a comment, so browsers ignore it. (x) => y = a short function: it gets x and gives back y
  heartbeatTimer.unref(); // the timer alone must not keep the program alive, otherwise the tests would never end
} // end of startHeartbeat: } ends the function startHeartbeat

/** Stop the heartbeat when the last client disconnects. */
function stopHeartbeatIfIdle() { // private helper; called when a tab closes
  if (clients.size > 0 || !heartbeatTimer) return; // somebody is still connected, or there is no timer: nothing to do. || = or. ! = not
  clearInterval(heartbeatTimer); // stop repeating. clearInterval stops the repeating
  heartbeatTimer = null; // so that startHeartbeat knows it has to start a new one next time
} // end of stopHeartbeatIfIdle: } ends the function stopHeartbeatIfIdle

/**
 * Express handler for GET /api/live: keep the connection open and register it.
 * @param {import('express').Request} req the request
 * @param {import('express').Response} res the response, kept open
 * Used by: server/routes/live.js
 */
export function addLiveClient(req, res) { // routes/live.js connects this function to GET /api/live; client/src/context/LiveUpdatesContext.jsx opens the connection. export = other files may import it
  if (clients.size >= MAX_CLIENTS) { // the limit from above is reached. >= = bigger or equal
    res.status(503).json({ error: { code: 'TOO_MANY_LISTENERS', message: 'Too many live connections. The page still refreshes every 30 seconds.' } }); // 503 = not available now. The page still works, because it also asks every 30 seconds. .json() sends or reads an object as JSON text. .status(n) sets the number of the answer: 200 = fine, 201 = made, 204 = done, 4xx = your mistake, 5xx = our mistake
    return; // do not register this connection
  } // end of the limit check: } ends the "if" part
  res.status(200); // everything is fine
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8'); // this content type tells the browser's EventSource that messages will follow one by one
  res.setHeader('Cache-Control', 'no-cache, no-transform'); // nobody on the way may store the stream or hold it back to compress it
  res.setHeader('Connection', 'keep-alive'); // do not close the line after the first message
  res.setHeader('X-Accel-Buffering', 'no'); // a header only nginx understands: pass every message on at once
  res.flushHeaders(); // send the headers immediately; normally Node waits for the first content
  res.write('retry: 5000\n\n'); // an SSE command: if the line breaks, try again after 5 seconds. Two line breaks (\n\n) end every message
  res.write('event: hello\ndata: {}\n\n'); // a first event with the name "hello"; LiveUpdatesContext.jsx uses it to know that live updates work

  clients.add(res); // from now on this tab receives every broadcast
  startHeartbeat(); // starts the timer if it is the first tab

  req.on('close', () => { // Node reports when the visitor closes the tab or loses the connection
    clients.delete(res); // forget the tab, otherwise the Set would grow for ever
    stopHeartbeatIfIdle(); // after the last browser has gone, stop the heartbeat too
  }); // end of the close listener: } ends the function, ) ends req.on(, the semicolon ends the command
} // end of addLiveClient: } ends the function addLiveClient

/**
 * Tell every open tab that something changed.
 * @param {'zones'|'alerts'} type what kind of data changed
 * @param {object} [data] small extra information, e.g. { zoneId: 3 }
 * Used by: server/controllers/alertsController.js, server/controllers/leavingController.js,
 *    server/controllers/payPointsController.js, server/controllers/rampSchedulesController.js,
 *    server/controllers/statusReportsController.js, server/controllers/usersController.js,
 *    server/controllers/zonesController.js
 */
export function broadcast(type, data = {}) { // used by the controllers for zones, reports, notices, ramp times, places to pay and announcements, right after saving (2.9: also after an account is deleted)
  if (clients.size === 0) return; // no open tab, nothing to do. === = is exactly the same
  writeToAll(`event: ${type}\ndata: ${JSON.stringify(data)}\n\n`); // the SSE format: a line with the event's name, a line with the data as JSON, an empty line. LiveUpdatesContext.jsx listens for these names. JSON.stringify makes text out of an object. `text ${value}` = a text with values put into it
} // end of broadcast: } ends the function broadcast

/**
 * Number of open connections (kept for tests; nothing calls it now).
 * Used by: nobody at the moment
 */
export function liveClientCount() { // how many tabs are connected. No file calls it at the moment; it is kept for tests that want to check this
  return clients.size; // a Set has .size, not .length
} // end of liveClientCount: } ends the function liveClientCount

/**
 * Close every connection (used when the server shuts down, e.g. after the tests).
 * Used by: server/server.js, tests/api/api.test.js
 */
export function closeAllLiveClients() { // used by server.js when the program stops, and by tests/api/api.test.js
  for (const res of clients) res.end(); // end() finishes the answer; the browser then sees the connection closing
  clients.clear(); // empty the list
  stopHeartbeatIfIdle(); // no clients are left, so this stops the timer
} // end of closeAllLiveClients: } ends the function closeAllLiveClients
