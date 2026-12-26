/**
 * Vite configuration for the React frontend (client/).
 *
 * - `npm run dev`: Vite serves the app on http://localhost:5173 with hot
 *   reload and forwards /api and /uploads to the Express server, so the
 *   browser sees ONE origin and the auth cookie works unchanged.
 * - `npm run build`: writes the production files to client/dist, which
 *   Express serves on http://localhost:3000 (`npm start`).
 */
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import dotenv from 'dotenv';

// Read PORT from the private settings file, so the proxy always points at
// the port the Express server really uses.
dotenv.config({ path: '#_NOT_FOR_GITHUB/.env', quiet: true });
const API_TARGET = `http://localhost:${process.env.PORT || 3000}`;

export default defineConfig({
  root: 'client',
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      '/api': API_TARGET,
      '/uploads': API_TARGET,
    },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },
});
