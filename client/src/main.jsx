/**
 * main.jsx - React entry point: global styles + the providers every page needs.
 *
 * Provider order matters (an inner provider may use the outer ones):
 *   SettingsProvider     - 2.1 theme and text size (needs nothing)
 *   ConnectionProvider   - 2.4 is the server reachable? (needs nothing)
 *   I18nProvider         - translations (used by everything below)
 *   ToastProvider        - toast messages (used by auth, timer and pages)
 *   LiveUpdatesProvider  - 2.1 instant updates from the server
 *   WatchProvider        - 2.2 "notify me when free" (uses translations, toasts, live updates)
 *   GuideProvider        - 2.2 first-visit guide (uses translations)
 *   FavoritesProvider    - 2.1 favourite zones
 *   ParkingProvider     - 2.1 parking timer, 2.7 "I parked here" (uses translations + toasts)
 *   AuthProvider         - the logged-in user
 */
import React from 'react'; // React itself (for StrictMode)
import { createRoot } from 'react-dom/client'; // draws React into the page
import { BrowserRouter } from 'react-router-dom'; // address-based page switching

import 'leaflet/dist/leaflet.css'; // the map library's styles
import './styles/base.css'; // colours, fonts, layout basics
import './styles/components.css'; // styles of the components

import App from './App.jsx'; // the routes
import { SettingsProvider } from './context/SettingsContext.jsx'; // 2.1: display settings
import { ConnectionProvider } from './context/ConnectionContext.jsx'; // 2.4: online / offline
import { I18nProvider } from './i18n/I18nContext.jsx'; // translations
import { ToastProvider } from './context/ToastContext.jsx'; // messages
import { LiveUpdatesProvider } from './context/LiveUpdatesContext.jsx'; // 2.1: live updates
import { WatchProvider } from './context/WatchContext.jsx'; // 2.2: notify me when free
import { GuideProvider } from './context/GuideContext.jsx'; // 2.2: first-visit guide
import { FavoritesProvider } from './context/FavoritesContext.jsx'; // 2.1: favourites
import { ParkingProvider } from './context/ParkingContext.jsx'; // 2.1: parking timer, 2.7: "I parked here"
import { AuthProvider } from './context/AuthContext.jsx'; // the user

createRoot(document.getElementById('root')).render( // draw the app into <div id="root"> (index.html)
  <React.StrictMode>{/* extra checks during development */}
    <BrowserRouter>{/* enables <Routes> and <Link> */}
      <SettingsProvider>{/* 2.1: theme + text size */}
        <ConnectionProvider>{/* 2.4: online / offline */}
          <I18nProvider>{/* translations */}
            <ToastProvider>{/* messages */}
              <LiveUpdatesProvider>{/* 2.1: live connection */}
                <WatchProvider>{/* 2.2: notify me when free */}
                  <GuideProvider>{/* 2.2: first-visit guide */}
                    <FavoritesProvider>{/* 2.1: favourites */}
                      <ParkingProvider>{/* 2.7: where the driver is parked, and the timer */}
                        <AuthProvider>{/* the user */}
                          <App />{/* the pages */}
                        </AuthProvider>{/* end of AuthProvider */}
                      </ParkingProvider>{/* end of ParkingProvider */}
                    </FavoritesProvider>{/* end of FavoritesProvider */}
                  </GuideProvider>{/* end of GuideProvider */}
                </WatchProvider>{/* end of WatchProvider */}
              </LiveUpdatesProvider>{/* end of LiveUpdatesProvider */}
            </ToastProvider>{/* end of ToastProvider */}
          </I18nProvider>{/* end of I18nProvider */}
        </ConnectionProvider>{/* end of ConnectionProvider */}
      </SettingsProvider>{/* end of SettingsProvider */}
    </BrowserRouter>{/* end of BrowserRouter */}
  </React.StrictMode>, // end of StrictMode
); // end of render

// 2.4: the service worker makes the app installable and lets it open without
// a connection (see src/sw/sw.js). Only in the built app, never in "npm run dev".
if (import.meta.env.PROD && 'serviceWorker' in navigator) { // built app + supported browser
  window.addEventListener('load', () => { // after the page has loaded, so it does not slow down the start
    navigator.serviceWorker // the browser's service workers
      .register('/sw.js') // start ours (does nothing when it already runs)
      .then((registration) => registration.update()) // look for a new version now (the browser alone may wait), so the offline copy stays up to date
      .catch(() => {}); // not possible (e.g. plain http on a phone): the app works without it
  }); // end of the load listener
} // end of the check
