/**
 * Where to go after logging in. Only paths on this site are allowed
 * (e.g. "/report?zone=2"), never another domain ("//evil.example",
 * "/\evil.example" or "https://..."), to prevent open redirects.
 */
export function safeNextPath(search) {
  const next = new URLSearchParams(search).get('next');
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.includes('\\')) return '/';
  return next;
}
