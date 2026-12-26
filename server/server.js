/**
 * server.js - starts ImalMjesta: "npm start" and "npm run dev" run this file.
 *
 * It takes the application from app.js, listens on the port from .env
 * (default 3000) and shuts down cleanly when stopped (Ctrl+C, or when
 * "node --watch" restarts it after a code change).
 */
import app from './app.js'; // the Express application (also loads .env)
import { pool } from './db.js'; // the database pool (closed on shutdown)
import { findDemoAccounts } from './utils/demoAccounts.js'; // 2.6: finds accounts with a public password
import { closeAllLiveClients } from './utils/liveEvents.js'; // closes the open live-update connections

const PORT = Number(process.env.PORT) || 3000; // the port from .env, or 3000

// 2.6: on a real server, do not start while anybody could log in with a
// password from the README (see utils/demoAccounts.js).
if (process.env.NODE_ENV === 'production') { // not checked on your own computer
  const unsafe = await findDemoAccounts(); // accounts with a demo password
  if (unsafe.length > 0) { // at least one
    console.error(`Not started: these accounts still have a public demo password: ${unsafe.map((u) => u.email).join(', ')}. Run "npm run accounts:secure" first.`); // explain what to do
    process.exit(1); // end the program with an error code
  } // end of the unsafe case
} // end of the production check

const server = app.listen(PORT, () => { // start listening for requests
  console.log(`ImalMjesta 2.7 running on http://localhost:${PORT}`); // tell the developer where to open it
}); // end of app.listen

/**
 * Stop the server cleanly: close live connections, stop accepting requests,
 * close the database pool, then exit.
 * @param {string} signal the name of the signal that asked us to stop
 */
function shutdown(signal) { // called on Ctrl+C or a restart
  console.log(`${signal} received, shutting down...`); // log it
  closeAllLiveClients(); // live connections never end by themselves, so end them
  server.close(() => { // stop accepting new connections; the callback runs when all are closed
    pool.end().finally(() => process.exit(0)); // close the database connections, then exit normally
  }); // end of server.close
  setTimeout(() => process.exit(0), 5000).unref(); // safety net: exit after 5 seconds no matter what
} // end of shutdown

process.on('SIGINT', () => shutdown('SIGINT')); // Ctrl+C in the terminal
process.on('SIGTERM', () => shutdown('SIGTERM')); // "please stop" from node --watch or the system
