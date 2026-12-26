/**
 * RequireAuth.jsx - protects a page: guests are sent to the login page,
 * which brings them back here afterwards (?next=...). The server checks
 * every request again; this is only for a friendlier experience.
 *
 * Uses: client/src/components/Loading.jsx, client/src/context/AuthContext.jsx
 * Used by: client/src/App.jsx
 */
import { Navigate, useLocation } from 'react-router-dom'; // redirect + current address. Navigate = sends the visitor to another address, useLocation = the present address. import { a } from file = take the part with the name a out of that file
import { useAuth } from '../context/AuthContext.jsx'; // who is logged in
import Loading from './Loading.jsx'; // placeholder. without { } = the main thing ("export default") of that file

/**
 * @param {{children: React.ReactNode}} props the protected page
 */
export default function RequireAuth({ children }) { // App.jsx wraps the pages /report, /profile and /admin with it. export default = the main thing of this file; it is imported without { }. ({ a, b }) = the function gets one object and takes these parts out of it
  const { user, loading } = useAuth(); // from AuthContext.jsx. const { a, b } = x takes the parts a and b out of the object x. const = a name whose value is set once
  const location = useLocation(); // the page that the visitor wanted to open

  if (loading) return <Loading />; // the answer to "who am I?" has not arrived yet; without this line a logged-in user would be sent away for a moment. <Loading> is our own component from Loading.jsx; the names after it are the values it gets. return = the result of the function
  if (!user) { // a guest. ! = not. if (condition) = do it only when the condition is true
    const next = encodeURIComponent(location.pathname + location.search); // LoginPage.jsx reads "next" and comes back to this address. encodeURIComponent writes special signs in a form that is allowed in an address
    return <Navigate to={`/login?next=${next}`} replace />; // replace = the protected page is not kept in the history, so "Back" does not lead into a circle. Navigate = go to another address at once. `text ${value}` = a text with values put into it
  } // end of the guest case: } ends the "if" part
  return children; // children = the page that stands between <RequireAuth> and </RequireAuth>
} // end of RequireAuth: } ends the function RequireAuth
