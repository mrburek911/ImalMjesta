/**
 * Register / login / logout / current user.
 */
import bcrypt from 'bcrypt';
import { query } from '../db.js';
import { validate } from '../utils/validate.js';
import { HttpError, conflict } from '../utils/httpError.js';
import { setAuthCookie, clearAuthCookie } from '../middleware/auth.js';
import { publicUser } from '../utils/trust.js';

const BCRYPT_ROUNDS = 12;

// Used when the e-mail does not exist, so a login attempt takes the same
// time either way and attackers cannot discover which e-mails are registered.
const DUMMY_HASH = '$2b$12$gYQk9803qjKYeh5WmL8o3OtApPXAyTSOzJnVqlCzaLRqCvs3ztqb6';

export async function register(req, res) {
  const data = validate(req.body, {
    name: { type: 'string', required: true, min: 2, max: 80 },
    email: { type: 'email', required: true },
    password: { type: 'string', required: true, min: 8, max: 72 }, // bcrypt only uses 72 bytes
  });

  const passwordHash = await bcrypt.hash(data.password, BCRYPT_ROUNDS);
  try {
    // role and trust_points are NOT taken from the request: always driver / 0.
    const { rows } = await query(
      `INSERT INTO users (name, email, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id, name, email, role, trust_points, created_at`,
      [data.name, data.email, passwordHash],
    );
    setAuthCookie(res, rows[0]);
    res.status(201).json({ user: publicUser(rows[0]) });
  } catch (err) {
    if (err.code === '23505') throw conflict('EMAIL_TAKEN', 'This e-mail is already registered.');
    throw err;
  }
}

export async function login(req, res) {
  const data = validate(req.body, {
    email: { type: 'email', required: true },
    password: { type: 'string', required: true, max: 72 },
  });

  const { rows } = await query(
    'SELECT id, name, email, role, trust_points, created_at, password_hash FROM users WHERE email = $1',
    [data.email],
  );
  const user = rows[0];
  const ok = await bcrypt.compare(data.password, user?.password_hash ?? DUMMY_HASH);
  if (!user || !ok) throw new HttpError(401, 'WRONG_CREDENTIALS', 'Wrong e-mail or password.');

  setAuthCookie(res, user);
  res.json({ user: publicUser(user) });
}

export function logout(_req, res) {
  clearAuthCookie(res);
  res.status(204).end();
}

/** Returns the logged-in user, or { user: null } (not an error) for guests. */
export function me(req, res) {
  res.json({ user: req.user ? publicUser(req.user) : null });
}
