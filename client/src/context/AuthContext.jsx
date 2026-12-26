/**
 * AuthContext.jsx - the logged-in user, shared with every component.
 *
 * The session itself is an httpOnly cookie set by the server; JavaScript
 * never sees the token. This context only remembers WHO is logged in, by
 * asking GET /api/auth/me once when the app starts.
 *
 * Uses: client/src/context/ConnectionContext.jsx, client/src/services/api.js
 * Used by: client/src/components/AccountSettings.jsx, client/src/components/Layout.jsx,
 *    client/src/components/ParkingDialog.jsx, client/src/components/RequireAuth.jsx,
 *    client/src/hooks/useZoneActions.js, client/src/main.jsx,
 *    client/src/pages/AdminPage.jsx, client/src/pages/LoginPage.jsx,
 *    client/src/pages/MapPage.jsx, client/src/pages/RegisterPage.jsx,
 *    client/src/pages/ZonePage.jsx
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'; // React building blocks. import { a } from file = take the part with the name a out of that file
import { auth } from '../services/api.js'; // the auth API calls
import { useOnReconnect } from './ConnectionContext.jsx'; // 2.4: ask again when the connection is back

const AuthContext = createContext(null); // the channel for "who is logged in". const = a name whose value is set once

/**
 * Provides the user and the auth actions to every component inside it.
 * @param {{children: React.ReactNode}} props the app
 * Used by: client/src/main.jsx
 */
export function AuthProvider({ children }) { // children = everything inside <AuthProvider>. export = other files may import it. ({ a, b }) = the function gets one object and takes these parts out of it
  const [user, setUser] = useState(null); // the login itself lives in the cookie; this is only a copy of the user's name, role and points. useState keeps a value between two drawings: [the value, the function that changes it]; changing it draws the component again
  const [loading, setLoading] = useState(true); // while this is true, the pages do not yet know if they should show "Log in" or the name. [a, b] = takes the first and the second element out of a list

  const refresh = useCallback(async () => { // a function we can call again later. useCallback keeps the same function until something in the list at its end changes. (x) => y = a short function: it gets x and gives back y
    try { // without a connection auth.me() throws an error. try = if something goes wrong in here, catch takes over
      setUser((await auth.me()).user); // GET /api/auth/me; the brackets make sure that we wait first and then take .user. await = wait for the answer before going on
    } catch (err) { // err comes from services/api.js
      if (err.code !== 'NETWORK') setUser(null); // 2.4: only a real answer of the server may turn the user into a guest; without a connection nothing is known. !== = is not the same. if (condition) = do it only when the condition is true
    } finally { // after success and after an error. finally = runs in both cases
      setLoading(false); // now the menu can be drawn
    } // end of try/catch/finally: } ends the "finally" part
  }, []); // [] = the function never has to be built again

  useEffect(() => { // an effect runs after the first drawing. useEffect runs this function after drawing; the list at its end says when to run it again
    refresh(); // the request is sent once
  }, [refresh]); // refresh never changes, so this happens only once
  useOnReconnect(refresh); // 2.4: whenever the connection comes back, ask again

  // These throw an ApiError on failure, so forms can show the field errors.
  const login = useCallback(async (email, password) => { // LoginPage.jsx calls it with what was typed
    const result = await auth.login(email, password); // POST /api/auth/login; if the password is wrong this line throws, and the lines below do not run
    setUser(result.user); // all components that use useAuth() are drawn again
    return result.user; // for a caller that wants to use it directly. return = the result of the function
  }, []); // [] = always the same function

  const register = useCallback(async (name, email, password) => { // RegisterPage.jsx calls it
    const result = await auth.register(name, email, password); // POST /api/auth/register; the server logs the new user in at once
    setUser(result.user); // from now on the app shows the logged-in menu
    return result.user; // for a caller that wants to use it directly
  }, []); // [] = always the same function

  const logout = useCallback(async () => { // Layout.jsx calls it for the "Log out" button
    await auth.logout(); // only when the server has ended the login do we go on
    setUser(null); // null = guest
  }, []); // [] = always the same function

  const value = useMemo( // useMemo keeps the same object, otherwise every component would be drawn again without a reason
    () => ({ user, loading, login, register, logout, refresh }), // { user } is short for { user: user }
    [user, loading, login, register, logout, refresh], // the list of values that lead to a new object
  ); // end of useMemo: ) ends useMemo(, the semicolon ends the command

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>; // the whole app inside can read it. value = what every component inside can read with useContext. { } inside the tags = here JavaScript begins, and its result is shown
} // end of AuthProvider: } ends the function AuthProvider

/**
 * Hook: const { user, loading, login, register, logout } = useAuth();
 * @returns {object} the context value
 * Used by: client/src/components/AccountSettings.jsx, client/src/components/Layout.jsx,
 *    client/src/components/ParkingDialog.jsx, client/src/components/RequireAuth.jsx,
 *    client/src/hooks/useZoneActions.js, client/src/pages/AdminPage.jsx,
 *    client/src/pages/LoginPage.jsx, client/src/pages/MapPage.jsx,
 *    client/src/pages/RegisterPage.jsx, client/src/pages/ZonePage.jsx
 */
export function useAuth() { // components write: const { user } = useAuth();
  const context = useContext(AuthContext); // reads the value of the provider in main.jsx
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>'); // only possible if the provider is missing: a mistake of the programmer. throw = stop here and report an error. new = make a new object of this kind
  return context; // the object from "const value" above
} // end of useAuth: } ends the function useAuth
