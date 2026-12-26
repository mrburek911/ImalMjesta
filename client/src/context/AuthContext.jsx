/**
 * AuthContext.jsx - the logged-in user, shared with every component.
 *
 * The session itself is an httpOnly cookie set by the server; JavaScript
 * never sees the token. This context only remembers WHO is logged in, by
 * asking GET /api/auth/me once when the app starts.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'; // React building blocks
import { auth } from '../services/api.js'; // the auth API calls
import { useOnReconnect } from './ConnectionContext.jsx'; // 2.4: ask again when the connection is back

const AuthContext = createContext(null); // the context object

/**
 * Provides the user and the auth actions to every component inside it.
 * @param {{children: React.ReactNode}} props the app
 */
export function AuthProvider({ children }) { // wraps the app (see main.jsx)
  const [user, setUser] = useState(null); // the logged-in user, or null for guests
  const [loading, setLoading] = useState(true); // true until we know who is logged in

  const refresh = useCallback(async () => { // ask the server who is logged in
    try { // the server may be unreachable
      setUser((await auth.me()).user); // the user or null
    } catch (err) { // no answer
      if (err.code !== 'NETWORK') setUser(null); // behave as a guest (2.4: without a connection, keep what we know)
    } finally { // in both cases
      setLoading(false); // we know now
    } // end of try/catch/finally
  }, []); // never changes

  useEffect(() => { // when the app starts ...
    refresh(); // ... find out who is logged in
  }, [refresh]); // only once (refresh never changes)
  useOnReconnect(refresh); // 2.4: the app may have been opened offline: find out who is logged in now

  // These throw an ApiError on failure, so forms can show the field errors.
  const login = useCallback(async (email, password) => { // log in
    const result = await auth.login(email, password); // ask the server (sets the cookie)
    setUser(result.user); // remember the user
    return result.user; // give it to the caller
  }, []); // never changes

  const register = useCallback(async (name, email, password) => { // create an account
    const result = await auth.register(name, email, password); // ask the server (sets the cookie)
    setUser(result.user); // remember the new user
    return result.user; // give it to the caller
  }, []); // never changes

  const logout = useCallback(async () => { // log out
    await auth.logout(); // the server removes the cookie
    setUser(null); // now a guest
  }, []); // never changes

  const value = useMemo( // the object components receive
    () => ({ user, loading, login, register, logout, refresh }), // data + actions
    [user, loading, login, register, logout, refresh], // rebuild only when something changed
  ); // end of useMemo

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>; // make it available
} // end of AuthProvider

/**
 * Hook: const { user, loading, login, register, logout } = useAuth();
 * @returns {object} the context value
 */
export function useAuth() { // used by pages and the header
  const context = useContext(AuthContext); // read the context
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>'); // programming mistake
  return context; // the value
} // end of useAuth
