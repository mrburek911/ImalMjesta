/**
 * vite.config.js - Vite configuration for the React frontend (client/).
 *
 * - `npm run dev`: Vite serves the app on http://localhost:5173 with hot
 *   reload and forwards /api to the Express server, so the
 *   browser sees ONE origin and the auth cookie works unchanged. This also
 *   forwards the 2.1 live event stream /api/live.
 * - `npm run build`: writes the production files to client/dist, which
 *   Express serves on http://localhost:3000 (`npm start`). 2.4: it also
 *   writes client/dist/sw.js, the service worker of the installable app.
 */
import { createHash } from 'node:crypto'; // 2.4: makes the version number of the service worker
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'; // 2.4: reads the built files, writes sw.js
import path from 'node:path'; // 2.4: file paths
import { defineConfig } from 'vite'; // Vite's config helper (gives editor hints)
import react from '@vitejs/plugin-react'; // JSX support + fast refresh
import dotenv from 'dotenv'; // reads the .env file

// Read PORT from the private settings file, so the proxy always points at
// the port the Express server really uses.
dotenv.config({ path: '#_NOT_FOR_GITHUB/.env', quiet: true }); // load the settings (quiet: no log line)
const API_TARGET = `http://localhost:${process.env.PORT || 3000}`; // the Express server's address

/**
 * 2.4: after every build, write client/dist/sw.js from client/src/sw/sw.js.
 * The build fills in the list of all built files and a version number made
 * from their contents: any change gives a new number, so browsers notice it.
 * There is no service worker in "npm run dev" (it would hide code changes).
 * @returns {import('vite').Plugin} a Vite plugin
 */
function serviceWorker() { // used in the plugin list below
  const root = path.resolve('client'); // the frontend's folder
  const dist = path.join(root, 'dist'); // the build output
  return { // the plugin
    name: 'imalmjesta-service-worker', // shown in error messages
    apply: 'build', // only for "npm run build"
    closeBundle() { // runs when all files are written
      const files = readdirSync(dist, { recursive: true, withFileTypes: true }) // everything in client/dist
        .filter((entry) => entry.isFile() && entry.name !== 'sw.js') // only files, and not the service worker itself
        .map((entry) => path.join(entry.parentPath, entry.name)) // full paths
        .sort(); // always the same order
      const template = readFileSync(path.join(root, 'src', 'sw', 'sw.js'), 'utf8'); // our source file
      const hash = createHash('sha256').update(template); // starts with the service worker's own code
      for (const file of files) hash.update(readFileSync(file)); // add the contents of every file
      const urls = files.map((file) => `/${path.relative(dist, file).split(path.sep).join('/')}`.replace('/index.html', '/')); // addresses ("/" is the page)
      const code = template // fill in the two placeholders
        .replace('__APP_VERSION__', hash.digest('hex').slice(0, 12)) // e.g. "3f9a0c51d2e7"
        .replace("'__APP_FILES__'", urls.map((url) => `'${url}'`).join(', ')); // e.g. '/', '/assets/index-abc.js'
      writeFileSync(path.join(dist, 'sw.js'), code); // the finished service worker
    }, // end of closeBundle
  }; // end of the plugin
} // end of serviceWorker

export default defineConfig({ // the configuration
  root: 'client', // the frontend lives in client/ (index.html is there)
  plugins: [react(), serviceWorker()], // enable React (2.4: + the service worker)
  server: { // settings for "npm run dev"
    port: 5173, // the dev server's port
    strictPort: true, // fail instead of silently using another port
    proxy: { // forward these paths to Express
      '/api': API_TARGET, // the API (including the /api/live event stream)
    }, // end of proxy
  }, // end of server
  build: { // settings for "npm run build"
    outDir: 'dist', // output folder (client/dist)
    emptyOutDir: true, // delete old files first
  }, // end of build
}); // end of the configuration
