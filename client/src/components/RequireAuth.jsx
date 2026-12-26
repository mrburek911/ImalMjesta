/**
 * RequireAuth.jsx - protects a page: guests are sent to the login page,
 * which brings them back here afterwards (?next=...). The server checks
 * every request again; this is only for a friendlier experience.
 */
import { Navigate, useLocation } from 'react-router-dom'; // redirect + current address
import { useAuth } from '../context/AuthContext.jsx'; // the logged-in user
import Loading from './Loading.jsx'; // placeholder

/**
 * @param {{children: React.ReactNode}} props the protected page
 */
export default function RequireAuth({ children }) { // wraps protected routes in App.jsx
  const { user, loading } = useAuth(); // who is logged in
  const location = useLocation(); // the current address

  if (loading) return <Loading />; // we do not know yet
  if (!user) { // a guest
    const next = encodeURIComponent(location.pathname + location.search); // where to come back to
    return <Navigate to={`/login?next=${next}`} replace />; // go to the login page
  } // end of the guest case
  return children; // logged in: show the page
} // end of RequireAuth
