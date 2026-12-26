/**
 * vite.config.js - Vite configuration for the React frontend (client/).
 *
 * - `npm run dev`: Vite serves the app on http://localhost:5173 with hot
 *   reload and forwards /api and /uploads to the Express server, so the
 *   browser sees ONE origin and the auth cookie works unchanged. This also
 *   forwards the 2.1 live event stream /api/live.
 * - `npm run build`: writes the production files to client/dist, which
 *   Express serves on http://localhost:3000 (`npm start`).
 */
import { defineConfig } from 'vite'; // Vite's config helper (gives editor hints)
import react from '@vitejs/plugin-react'; // JSX support + fast refresh
import dotenv from 'dotenv'; // reads the .env file

// Read PORT from the private settings file, so the proxy always points at
// the port the Express server really uses.
dotenv.config({ path: '#_NOT_FOR_GITHUB/.env', quiet: true }); // load the settings (quiet: no log line)
const API_TARGET = `http://localhost:${process.env.PORT || 3000}`; // the Express server's address

export default defineConfig({ // the configuration
  root: 'client', // the frontend lives in client/ (index.html is there)
  plugins: [react()], // enable React
  server: { // settings for "npm run dev"
    port: 5173, // the dev server's port
    strictPort: true, // fail instead of silently using another port
    proxy: { // forward these paths to Express
      '/api': API_TARGET, // the API (including the /api/live event stream)
      '/uploads': API_TARGET, // uploaded photos
    }, // end of proxy
  }, // end of server
  build: { // settings for "npm run build"
    outDir: 'dist', // output folder (client/dist)
    emptyOutDir: true, // delete old files first
  }, // end of build
}); // end of the configuration
