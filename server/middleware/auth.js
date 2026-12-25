/**
 * Authentication & authorization middleware.
 *
 * Why an httpOnly cookie instead of an Authorization header?
 *  - JavaScript (including any injected script) cannot read the token,
 *    so an XSS bug cannot steal the session.
 *  - The browser sends it automatically; the frontend needs no token code.
 *  - SameSite=Strict stops other sites from sending it (CSRF protection).
 */
import jwt from 'jsonwebtoken';
import { query } from '../db.js';
import { unauthorized, forbidden } from '../utils/httpError.js';

export const AUTH_COOKIE = 'imalmjesta_token';

/** Read one cookie from the raw Cookie header (avoids an extra dependency). */
function readCookie(req, name) {
  const header = req.headers.cookie;
  if (!header) return null;
  for (const part of header.split(';')) {
    const [key, ...rest] = part.trim().split('=');
    if (key === name) return decodeURIComponent(rest.join('='));
  }
  return null;
}

/**
 * Attach `req.user` if a valid token is present; never rejects.
 * The user is re-loaded from the database on each request so a role change
 * or deleted account takes effect immediately (the token only carries the id).
 */
export async function loadUser(req, _res, next) {
  req.user = null;
  const token = readCookie(req, AUTH_COOKIE);
  if (!token) return next();

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
  } catch {
    return next(); // expired or tampered token: treat as logged out
  }

  const { rows } = await query(
    'SELECT id, name, email, role, trust_points, created_at FROM users WHERE id = $1',
    [payload.sub],
  );
  req.user = rows[0] ?? null;
  next();
}

/** Reject the request with 401 unless someone is logged in. */
export function requireAuth(req, _res, next) {
  if (!req.user) return next(unauthorized());
  next();
}

/** Allow only the given roles, e.g. requireRole('admin'). */
export function requireRole(...roles) {
  return (req, _res, next) => {
    if (!req.user) return next(unauthorized());
    if (!roles.includes(req.user.role)) return next(forbidden());
    next();
  };
}

/** Create a signed token and set it as an httpOnly cookie. */
export function setAuthCookie(res, user) {
  const token = jwt.sign({ sub: user.id, role: user.role }, process.env.JWT_SECRET, {
    algorithm: 'HS256',
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
  res.cookie(AUTH_COOKIE, token, {
    httpOnly: true,
    sameSite: 'strict',
    secure: process.env.NODE_ENV === 'production', // HTTPS-only in production
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  });
}

export function clearAuthCookie(res) {
  res.clearCookie(AUTH_COOKIE, { httpOnly: true, sameSite: 'strict', path: '/' });
}
