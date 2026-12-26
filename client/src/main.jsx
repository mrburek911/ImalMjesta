/**
 * React entry point: global styles + the providers every page needs.
 *
 * Provider order matters:
 *   I18nProvider  - translations (used by everything below)
 *   ToastProvider - toast messages (used by auth actions and pages)
 *   AuthProvider  - the logged-in user
 */
import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';

import 'leaflet/dist/leaflet.css';
import './styles/base.css';
import './styles/components.css';

import App from './App.jsx';
import { I18nProvider } from './i18n/I18nContext.jsx';
import { ToastProvider } from './context/ToastContext.jsx';
import { AuthProvider } from './context/AuthContext.jsx';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <I18nProvider>
        <ToastProvider>
          <AuthProvider>
            <App />
          </AuthProvider>
        </ToastProvider>
      </I18nProvider>
    </BrowserRouter>
  </React.StrictMode>,
);
