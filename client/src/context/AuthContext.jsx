/**
 * The logged-in user, shared with every component.
 *
 * The session itself is an httpOnly cookie set by the server; JavaScript
 * never sees the token. This context only remembers WHO is logged in,
 * by asking GET /api/auth/me once when the app starts.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { auth } from '../services/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      setUser((await auth.me()).user);
    } catch {
      setUser(null); // server unreachable: behave as a guest
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  // These throw ApiError on failure, so forms can show the field errors.
  const login = useCallback(async (email, password) => {
    const result = await auth.login(email, password);
    setUser(result.user);
    return result.user;
  }, []);

  const register = useCallback(async (name, email, password) => {
    const result = await auth.register(name, email, password);
    setUser(result.user);
    return result.user;
  }, []);

  const logout = useCallback(async () => {
    await auth.logout();
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, loading, login, register, logout, refresh }),
    [user, loading, login, register, logout, refresh],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>');
  return context;
}
