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
 *
 * Uses: client/src/App.jsx, client/src/context/AuthContext.jsx,
 *    client/src/context/ConnectionContext.jsx, client/src/context/FavoritesContext.jsx,
 *    client/src/context/GuideContext.jsx, client/src/context/LiveUpdatesContext.jsx,
 *    client/src/context/ParkingContext.jsx, client/src/context/SettingsContext.jsx,
 *    client/src/context/ToastContext.jsx, client/src/context/WatchContext.jsx,
 *    client/src/i18n/I18nContext.jsx, client/src/styles/base.css, client/src/styles/components.css
 * Started by: client/index.html loads it
 */
import React from 'react'; // React itself (for StrictMode). without { } = the main thing ("export default") of that file
import { createRoot } from 'react-dom/client'; // draws React into the page. import { a } from file = take the part with the name a out of that file
import { BrowserRouter } from 'react-router-dom'; // address-based page switching. BrowserRouter = connects the app with the address line

import 'leaflet/dist/leaflet.css'; // the styles of the map; without them the pictures of the map would lie anywhere
import './styles/base.css'; // our colours, fonts, header, forms and buttons
import './styles/components.css'; // our styles for badges, map, lists, tables ...

import App from './App.jsx'; // decides which page is shown for which address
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

createRoot(document.getElementById('root')).render( // finds the empty <div id="root"> of index.html and draws the whole app into it
  <React.StrictMode>{/* only while developing: React runs some things twice to find mistakes; it draws nothing itself */}
    <BrowserRouter>{/* watches the address in the browser, so that a link changes the page without loading everything again. BrowserRouter connects the app with the address line of the browser */}
      <SettingsProvider>{/* 2.1: everything inside may use useSettings(). <SettingsProvider> is our own component from SettingsContext.jsx; the names after it are the values it gets */}
        <ConnectionProvider>{/* 2.4: everything inside may use useOnline(). <ConnectionProvider> is our own component from ConnectionContext.jsx; the names after it are the values it gets */}
          <I18nProvider>{/* everything inside may use useI18n(). <I18nProvider> is our own component from I18nContext.jsx; the names after it are the values it gets */}
            <ToastProvider>{/* everything inside may use useToast(); it also draws the messages. <ToastProvider> is our own component from ToastContext.jsx; the names after it are the values it gets */}
              <LiveUpdatesProvider>{/* 2.1: everything inside may use useLiveEvent(); it holds the one open connection. <LiveUpdatesProvider> is our own component from LiveUpdatesContext.jsx; the names after it are the values it gets */}
                <WatchProvider>{/* 2.2: everything inside may use useWatches(). <WatchProvider> is our own component from WatchContext.jsx; the names after it are the values it gets */}
                  <GuideProvider>{/* 2.2: everything inside may use useGuide(); it also draws the guide window. <GuideProvider> is our own component from GuideContext.jsx; the names after it are the values it gets */}
                    <FavoritesProvider>{/* 2.1: everything inside may use useFavorites(). <FavoritesProvider> is our own component from FavoritesContext.jsx; the names after it are the values it gets */}
                      <ParkingProvider>{/* 2.7: everything inside may use useParking(). <ParkingProvider> is our own component from ParkingContext.jsx; the names after it are the values it gets */}
                        <AuthProvider>{/* everything inside may use useAuth(). <AuthProvider> is our own component from AuthContext.jsx; the names after it are the values it gets */}
                          <App />{/* all pages; because it stands in the middle, it can use everything above. <App> is our own component from App.jsx; the names after it are the values it gets */}
                        </AuthProvider>{/* end of AuthProvider: </...> closes the tag with the same name */}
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
  </React.StrictMode>, // end of StrictMode: </React.StrictMode> ends <React.StrictMode>, the comma says that something follows
); // end of render: ) ends render(, the semicolon ends the command

// 2.4: the service worker makes the app installable and lets it open without
// a connection (see src/sw/sw.js). Only in the built app, never in "npm run dev".
if (import.meta.env.PROD && 'serviceWorker' in navigator) { // PROD = true only in the built app; 'x' in navigator = does this browser know service workers?. && = and. "in" = does the object have this property?
  window.addEventListener('load', () => { // 'load' comes when the page is completely there. addEventListener = call this function whenever the event happens. (x) => y = a short function: it gets x and gives back y
    navigator.serviceWorker // the part of the browser that looks after service workers
      .register('/sw.js') // the file that vite.config.js wrote during the build
      .then((registration) => registration.update()) // then() runs when the step before is finished. .then() runs when the answer is there
      .catch(() => {}); // catch with an empty function: a failure is not important, the app works without it
  }); // end of the load listener: } ends the function, ) ends window.addEventListener(, the semicolon ends the command
} // end of the check: } ends the "if" part
