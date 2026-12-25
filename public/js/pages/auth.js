/**
 * Login and register pages (both use this module; the form id decides).
 */
import { auth } from '../services/api.js';
import { initPage } from '../components/layout.js';
import { showFormError, clearFormErrors } from '../components/formErrors.js';

/**
 * Only allow redirects to paths on this site (e.g. "/pages/report.html"),
 * never to another domain ("//evil.example" or "https://...").
 */
function safeNextUrl() {
  const next = new URLSearchParams(location.search).get('next');
  return next && next.startsWith('/') && !next.startsWith('//') ? next : '/';
}

function bindForm(form, submit) {
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearFormErrors(form);
    const button = form.querySelector('button[type="submit"]');
    button.disabled = true;
    try {
      await submit(Object.fromEntries(new FormData(form)));
      location.href = safeNextUrl();
    } catch (err) {
      showFormError(form, err);
    } finally {
      button.disabled = false;
    }
  });
}

async function main() {
  const { user } = await initPage();
  if (user) {
    location.replace(safeNextUrl()); // already logged in
    return;
  }

  const loginForm = document.getElementById('login-form');
  const registerForm = document.getElementById('register-form');
  if (loginForm) bindForm(loginForm, ({ email, password }) => auth.login(email, password));
  if (registerForm) bindForm(registerForm, ({ name, email, password }) => auth.register(name, email, password));
}

main();
