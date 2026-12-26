/**
 * App.jsx - the routes. Every page is rendered inside <Layout> (header,
 * banners, footer, skip link). <RequireAuth> sends guests to the login
 * page and back afterwards.
 */
import { lazy, Suspense } from 'react'; // load pages on demand
import { Routes, Route } from 'react-router-dom'; // routing
import Layout from './components/Layout.jsx'; // the page frame
import RequireAuth from './components/RequireAuth.jsx'; // login guard
import Loading from './components/Loading.jsx'; // placeholder
import MapPage from './pages/MapPage.jsx'; // "/"
import ZonePage from './pages/ZonePage.jsx'; // "/zones/:id"
import ReportPage from './pages/ReportPage.jsx'; // "/report"
import ProfilePage from './pages/ProfilePage.jsx'; // "/profile"
import LoginPage from './pages/LoginPage.jsx'; // "/login"
import RegisterPage from './pages/RegisterPage.jsx'; // "/register"
import AboutPage from './pages/AboutPage.jsx'; // "/about"
import NotFoundPage from './pages/NotFoundPage.jsx'; // any other address

// The statistics (Chart.js) and admin pages are loaded only when opened,
// which keeps the first download small for drivers on the map.
const StatsPage = lazy(() => import('./pages/StatsPage.jsx')); // separate file, loaded on demand
const AdminPage = lazy(() => import('./pages/AdminPage.jsx')); // separate file, loaded on demand

export default function App() { // used by main.jsx
  return ( // the route table
    <Routes>{/* picks the route that matches the address */}
      <Route element={<Layout />}>{/* every page inside the frame */}
        <Route index element={<MapPage />} />{/* "/" */}
        <Route path="zones/:id" element={<ZonePage />} />{/* "/zones/3" */}
        <Route path="report" element={<RequireAuth><ReportPage /></RequireAuth>} />{/* login required */}
        <Route path="profile" element={<RequireAuth><ProfilePage /></RequireAuth>} />{/* login required */}
        <Route path="stats" element={<Suspense fallback={<Loading />}><StatsPage /></Suspense>} />{/* lazy */}
        <Route path="admin" element={<RequireAuth><Suspense fallback={<Loading />}><AdminPage /></Suspense></RequireAuth>} />{/* login + lazy (the page checks the role) */}
        <Route path="login" element={<LoginPage />} />{/* "/login" */}
        <Route path="register" element={<RegisterPage />} />{/* "/register" */}
        <Route path="about" element={<AboutPage />} />{/* "/about" */}
        <Route path="*" element={<NotFoundPage />} />{/* everything else: 404 page */}
      </Route>{/* end of the frame route */}
    </Routes> // end of the routes
  ); // end of return
} // end of App
