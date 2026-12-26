/**
 * main.jsx - React entry point: global styles + the providers every page needs.
 *
 * Provider order matters (an inner provider may use the outer ones):
 *   SettingsProvider     - 2.1 theme and text size (needs nothing)
 *   I18nProvider         - translations (used by everything below)
 *   ToastProvider        - toast messages (used by auth, timer and pages)
 *   LiveUpdatesProvider  - 2.1 instant updates from the server
 *   WatchProvider        - 2.2 "notify me when free" (uses translations, toasts, live updates)
 *   GuideProvider        - 2.2 first-visit guide (uses translations)
 *   FavoritesProvider    - 2.1 favourite zones
 *   ParkingTimerProvider - 2.1 parking timer (uses translations + toasts)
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
import { I18nProvider } from './i18n/I18nContext.jsx'; // translations
import { ToastProvider } from './context/ToastContext.jsx'; // messages
import { LiveUpdatesProvider } from './context/LiveUpdatesContext.jsx'; // 2.1: live updates
import { WatchProvider } from './context/WatchContext.jsx'; // 2.2: notify me when free
import { GuideProvider } from './context/GuideContext.jsx'; // 2.2: first-visit guide
import { FavoritesProvider } from './context/FavoritesContext.jsx'; // 2.1: favourites
import { ParkingTimerProvider } from './context/ParkingTimerContext.jsx'; // 2.1: parking timer
import { AuthProvider } from './context/AuthContext.jsx'; // the user

createRoot(document.getElementById('root')).render( // draw the app into <div id="root"> (index.html)
  <React.StrictMode>{/* extra checks during development */}
    <BrowserRouter>{/* enables <Routes> and <Link> */}
      <SettingsProvider>{/* 2.1: theme + text size */}
        <I18nProvider>{/* translations */}
          <ToastProvider>{/* messages */}
            <LiveUpdatesProvider>{/* 2.1: live connection */}
              <WatchProvider>{/* 2.2: notify me when free */}
                <GuideProvider>{/* 2.2: first-visit guide */}
                  <FavoritesProvider>{/* 2.1: favourites */}
                    <ParkingTimerProvider>{/* 2.1: timer */}
                      <AuthProvider>{/* the user */}
                        <App />{/* the pages */}
                      </AuthProvider>{/* end of AuthProvider */}
                    </ParkingTimerProvider>{/* end of ParkingTimerProvider */}
                  </FavoritesProvider>{/* end of FavoritesProvider */}
                </GuideProvider>{/* end of GuideProvider */}
              </WatchProvider>{/* end of WatchProvider */}
            </LiveUpdatesProvider>{/* end of LiveUpdatesProvider */}
          </ToastProvider>{/* end of ToastProvider */}
        </I18nProvider>{/* end of I18nProvider */}
      </SettingsProvider>{/* end of SettingsProvider */}
    </BrowserRouter>{/* end of BrowserRouter */}
  </React.StrictMode>, // end of StrictMode
); // end of render
