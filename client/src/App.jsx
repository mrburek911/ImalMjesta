/**
 * App.jsx - the routes. Every page is rendered inside <Layout> (header,
 * banners, footer, skip link). <RequireAuth> sends guests to the login
 * page and back afterwards.
 *
 * Uses: client/src/components/Layout.jsx, client/src/components/Loading.jsx,
 *    client/src/components/RequireAuth.jsx, client/src/pages/AboutPage.jsx,
 *    client/src/pages/AdminPage.jsx, client/src/pages/LoginPage.jsx, client/src/pages/MapPage.jsx,
 *    client/src/pages/NotFoundPage.jsx, client/src/pages/ProfilePage.jsx,
 *    client/src/pages/RegisterPage.jsx, client/src/pages/ReportPage.jsx,
 *    client/src/pages/StatsPage.jsx, client/src/pages/ZonePage.jsx
 * Used by: client/src/main.jsx
 */
import { lazy, Suspense } from 'react'; // load pages on demand. lazy = loads a page only when it is needed, Suspense = shows something else until it is loaded. import { a } from file = take the part with the name a out of that file
import { Routes, Route } from 'react-router-dom'; // routing. Routes = picks the fitting route, Route = one address and its page
import Layout from './components/Layout.jsx'; // the page frame. without { } = the main thing ("export default") of that file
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
const StatsPage = lazy(() => import('./pages/StatsPage.jsx')); // import() inside a function loads the file only when it is needed; lazy() makes a component of it. (x) => y = a short function: it gets x and gives back y. const = a name whose value is set once
const AdminPage = lazy(() => import('./pages/AdminPage.jsx')); // the admin page is only for one person, so nobody else has to download it

export default function App() { // main.jsx draws this component inside all providers. export default = the main thing of this file; it is imported without { }
  return ( // what a component returns is what appears on the screen. return = the result of the function
    <Routes>{/* looks at the address and draws the fitting <Route>. Routes picks the <Route> that fits the address */}
      <Route element={<Layout />}>{/* a route without its own address: Layout draws header and footer, and the page appears in its <Outlet />. <Layout> is our own component from Layout.jsx; the names after it are the values it gets */}
        <Route index element={<MapPage />} />{/* "index" = the address "/" itself. <MapPage> is our own component from MapPage.jsx; the names after it are the values it gets. { } inside the tags = here JavaScript begins, and its result is shown */}
        <Route path="zones/:id" element={<ZonePage />} />{/* ":id" is a placeholder; ZonePage.jsx reads it with useParams(). <ZonePage> is our own component from ZonePage.jsx; the names after it are the values it gets */}
        <Route path="report" element={<RequireAuth><ReportPage /></RequireAuth>} />{/* RequireAuth sends guests to the login first. <RequireAuth> is our own component from RequireAuth.jsx; the names after it are the values it gets. <ReportPage> is our own component from ReportPage.jsx; the names after it are the values it gets */}
        <Route path="profile" element={<RequireAuth><ProfilePage /></RequireAuth>} />{/* the profile exists only for logged-in users. <ProfilePage> is our own component from ProfilePage.jsx; the names after it are the values it gets */}
        <Route path="stats" element={<Suspense fallback={<Loading />}><StatsPage /></Suspense>} />{/* while the file is loading, Suspense shows the "fallback", our Loading text. <Loading> is our own component from Loading.jsx; the names after it are the values it gets. <StatsPage> is written further up in this file */}
        <Route path="admin" element={<RequireAuth><Suspense fallback={<Loading />}><AdminPage /></Suspense></RequireAuth>} />{/* both together: login first, then load the file. The page itself checks for the admin role, and so does the server. <AdminPage> is written further up in this file */}
        <Route path="login" element={<LoginPage />} />{/* for guests. <LoginPage> is our own component from LoginPage.jsx; the names after it are the values it gets */}
        <Route path="register" element={<RegisterPage />} />{/* for guests. <RegisterPage> is our own component from RegisterPage.jsx; the names after it are the values it gets */}
        <Route path="about" element={<AboutPage />} />{/* for everybody. <AboutPage> is our own component from AboutPage.jsx; the names after it are the values it gets */}
        <Route path="*" element={<NotFoundPage />} />{/* "*" fits every address that no line above fits. <NotFoundPage> is our own component from NotFoundPage.jsx; the names after it are the values it gets */}
      </Route>{/* end of the frame route: </...> closes the tag with the same name */}
    </Routes> // end of the routes
  ); // end of return: ) ends what return gives back, the semicolon ends the command
} // end of App: } ends the function App
