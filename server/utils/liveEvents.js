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
 */

const MAX_CLIENTS = 1000; // safety limit for open connections
const HEARTBEAT_MS = 25_000; // send a tiny "still here" line every 25 seconds

const clients = new Set(); // all open responses (one per browser tab)
let heartbeatTimer = null; // the repeating timer (only runs while someone is connected)

/**
 * Write raw text to every client. A client whose connection broke is removed.
 * @param {string} chunk text in SSE format
 */
function writeToAll(chunk) { // shared by broadcast and the heartbeat
  for (const res of clients) { // every open connection
    try { // writing can fail if the browser has just gone away
      res.write(chunk); // send the text
    } catch { // the connection is broken
      clients.delete(res); // forget it
    } // end of try/catch
  } // end of the loop
} // end of writeToAll

/** Start the heartbeat when the first client connects. */
function startHeartbeat() { // keeps proxies from closing "silent" connections
  if (heartbeatTimer) return; // already running
  heartbeatTimer = setInterval(() => writeToAll(': ping\n\n'), HEARTBEAT_MS); // a line starting with ":" is a comment in SSE; browsers ignore it
  heartbeatTimer.unref(); // do not keep Node running just because of this timer (matters for tests)
} // end of startHeartbeat

/** Stop the heartbeat when the last client disconnects. */
function stopHeartbeatIfIdle() { // saves work when nobody is connected
  if (clients.size > 0 || !heartbeatTimer) return; // still in use, or not running
  clearInterval(heartbeatTimer); // stop the timer
  heartbeatTimer = null; // remember that it is stopped
} // end of stopHeartbeatIfIdle

/**
 * Express handler for GET /api/live: keep the connection open and register it.
 * @param {import('express').Request} req the request
 * @param {import('express').Response} res the response, kept open
 */
export function addLiveClient(req, res) { // used by routes/live.js
  if (clients.size >= MAX_CLIENTS) { // too many open connections
    res.status(503).json({ error: { code: 'TOO_MANY_LISTENERS', message: 'Too many live connections. The page still refreshes every 30 seconds.' } }); // refuse politely
    return; // stop here
  } // end of the limit check
  res.status(200); // OK
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8'); // tells the browser this is an SSE stream
  res.setHeader('Cache-Control', 'no-cache, no-transform'); // never cache or compress the stream
  res.setHeader('Connection', 'keep-alive'); // keep the TCP connection open
  res.setHeader('X-Accel-Buffering', 'no'); // tells an nginx proxy (if used) not to hold messages back
  res.flushHeaders(); // send the headers now, before any message
  res.write('retry: 5000\n\n'); // if the connection breaks, the browser retries after 5 seconds
  res.write('event: hello\ndata: {}\n\n'); // first message, so the browser knows the stream works

  clients.add(res); // register this connection
  startHeartbeat(); // make sure the heartbeat runs

  req.on('close', () => { // the browser closed the tab or lost the connection
    clients.delete(res); // forget this connection
    stopHeartbeatIfIdle(); // stop the timer if nobody is left
  }); // end of the close listener
} // end of addLiveClient

/**
 * Tell every open tab that something changed.
 * @param {'zones'|'alerts'} type what kind of data changed
 * @param {object} [data] small extra information, e.g. { zoneId: 3 }
 */
export function broadcast(type, data = {}) { // called by the controllers after a change
  if (clients.size === 0) return; // nobody is listening
  writeToAll(`event: ${type}\ndata: ${JSON.stringify(data)}\n\n`); // SSE message: event name + JSON data + empty line
} // end of broadcast

/** Number of open connections (used by the tests). */
export function liveClientCount() { // read-only helper
  return clients.size; // how many tabs are connected
} // end of liveClientCount

/** Close every connection (used when the server shuts down, e.g. after the tests). */
export function closeAllLiveClients() { // lets the server stop cleanly
  for (const res of clients) res.end(); // finish every open response
  clients.clear(); // forget them all
  stopHeartbeatIfIdle(); // stop the timer
} // end of closeAllLiveClients
