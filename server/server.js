/**
 * server.js - starts ImalMjesta: "npm start" and "npm run dev" run this file.
 *
 * It takes the application from app.js, listens on the port from .env
 * (default 3000) and shuts down cleanly when stopped (Ctrl+C, or when
 * "node --watch" restarts it after a code change).
 *
 * Uses: server/app.js, server/db.js, server/utils/demoAccounts.js, server/utils/liveEvents.js
 * Started by: the command "npm start"; tests/api/security.test.js too
 */
import app from './app.js'; // bring in the finished Express application that app.js builds and exports; loading app.js also loads config.js, which reads the .env file. without { } = the main thing ("export default") of that file
import { pool } from './db.js'; // the shared set of database connections from db.js; needed here only to close it when the program stops. import { a } from file = take the part with the name a out of that file
import { findDemoAccounts } from './utils/demoAccounts.js'; // 2.6: function from utils/demoAccounts.js that asks the database which accounts still use a password from the README
import { closeAllLiveClients } from './utils/liveEvents.js'; // function from utils/liveEvents.js that ends every open /api/live connection (one per open browser tab)

const PORT = Number(process.env.PORT) || 3000; // process.env.PORT is text such as "3000" from .env; Number() turns it into a number. "||" means "or": if PORT is missing or not a number, use 3000. || = or. const = a name whose value is set once

// 2.6: on a real server, do not start while anybody could log in with a
// password from the README (see utils/demoAccounts.js).
if (process.env.NODE_ENV === 'production') { // "===" compares value and type. Only true on a real server, where NODE_ENV=production is set in .env; on your own computer this block is skipped. === = is exactly the same. if (condition) = do it only when the condition is true
  const unsafe = await findDemoAccounts(); // "await" pauses here until the database has answered; the result is an array of accounts such as [{ id: 1, email: 'admin@example.com', role: 'admin' }]
  if (unsafe.length > 0) { // .length is the number of items in the array; more than 0 means at least one unsafe account
    console.error(`Not started: these accounts still have a public demo password: ${unsafe.map((u) => u.email).join(', ')}. Run "npm run accounts:secure" first.`); // write the reason to the error output. The text between backticks may contain ${...}: unsafe.map(...) takes only the e-mail of each account "u", and .join(', ') puts them in one text separated by commas. .join() makes one text of a list
    process.exit(1); // stop the whole program now; code 1 means "ended with an error" (0 would mean "all fine"), so tools that started it notice the failure
  } // end of the unsafe case: } ends the "if" part
} // end of the production check: } ends the "if" part

const server = app.listen(PORT, () => { // open the port and wait for requests from browsers. The function after "=>" is a callback: Node runs it once, when the port is open. The returned server object is kept for shutdown() below. (x) => y = a short function: it gets x and gives back y
  console.log(`ImalMjesta Final running on http://localhost:${PORT}`); // print the address to open; ${PORT} is replaced by the port number set at the top of this file. `text ${value}` = a text with values put into it
}); // end of app.listen: } ends the function, ) ends app.listen(, the semicolon ends the command

/**
 * Stop the server cleanly: close live connections, stop accepting requests,
 * close the database pool, then exit.
 * @param {string} signal the name of the signal that asked us to stop
 */
function shutdown(signal) { // declare a function with one input, the signal's name. It is called by the two process.on(...) lines at the end of this file
  console.log(`${signal} received, shutting down...`); // print which signal arrived, e.g. "SIGINT received, shutting down..."
  closeAllLiveClients(); // call the function from liveEvents.js: live connections stay open for hours, so server.close() below would otherwise wait for them for ever
  server.close(() => { // no new connections are accepted from now on; requests that are still running may finish. The callback runs when the last one is done
    pool.end().finally(() => process.exit(0)); // pool.end() closes the database connections and returns a promise; .finally(...) runs afterwards, whether that worked or not, and process.exit(0) ends the program with "all fine"
  }); // end of server.close: } ends the function, ) ends server.close(, the semicolon ends the command
  setTimeout(() => process.exit(0), 5000).unref(); // safety net: setTimeout runs the function after 5000 milliseconds and ends the program even if a request hangs. .unref() tells Node not to stay alive only because of this timer
} // end of shutdown: } ends the function shutdown

process.on('SIGINT', () => shutdown('SIGINT')); // process.on registers a listener: when the operating system sends SIGINT (Ctrl+C in the terminal), the arrow function calls shutdown()
process.on('SIGTERM', () => shutdown('SIGTERM')); // the same for SIGTERM, the polite "please stop" that "node --watch" sends before a restart and that a hosting server sends before an update
