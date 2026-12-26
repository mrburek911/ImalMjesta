/**
 * Routes. Every page is rendered inside <Layout> (header, footer, skip link).
 * <RequireAuth> sends guests to the login page and back afterwards.
 */
import { lazy, Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import RequireAuth from './components/RequireAuth.jsx';
import Loading from './components/Loading.jsx';
import MapPage from './pages/MapPage.jsx';
import ZonePage from './pages/ZonePage.jsx';
import ReportPage from './pages/ReportPage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import AboutPage from './pages/AboutPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';

// The statistics (Chart.js) and admin pages are loaded only when opened,
// which keeps the first download small for drivers on the map.
const StatsPage = lazy(() => import('./pages/StatsPage.jsx'));
const AdminPage = lazy(() => import('./pages/AdminPage.jsx'));

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<MapPage />} />
        <Route path="zones/:id" element={<ZonePage />} />
        <Route path="report" element={<RequireAuth><ReportPage /></RequireAuth>} />
        <Route path="profile" element={<RequireAuth><ProfilePage /></RequireAuth>} />
        <Route path="stats" element={<Suspense fallback={<Loading />}><StatsPage /></Suspense>} />
        <Route path="admin" element={<RequireAuth><Suspense fallback={<Loading />}><AdminPage /></Suspense></RequireAuth>} />
        <Route path="login" element={<LoginPage />} />
        <Route path="register" element={<RegisterPage />} />
        <Route path="about" element={<AboutPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
