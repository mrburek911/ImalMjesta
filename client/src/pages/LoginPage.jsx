/**
 * Login page. After logging in, returns to ?next=... (same-site paths only).
 */
import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useI18n } from '../i18n/I18nContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import usePageTitle from '../hooks/usePageTitle.js';
import { safeNextPath } from '../utils/safeNext.js';
import { FieldError, FormErrorSummary, fieldProps } from '../components/FormErrors.jsx';
import Loading from '../components/Loading.jsx';

const FIELDS = ['email', 'password'];

export default function LoginPage() {
  const { t } = useI18n();
  const { user, loading, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  usePageTitle(t('auth.loginTitle'));

  const next = safeNextPath(location.search);
  if (loading) return <Loading />;
  if (user && !submitting) return <Navigate to={next} replace />; // already logged in

  async function handleSubmit(event) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login(form.email, form.password);
      navigate(next, { replace: true });
    } catch (err) {
      setError(err);
      setSubmitting(false);
    }
  }

  const update = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  return (
    <div className="container container--narrow">
      <h1>{t('auth.loginTitle')}</h1>
      <form className="card" noValidate onSubmit={handleSubmit}>
        <FormErrorSummary error={error} fields={FIELDS} />
        <div className="field">
          <label htmlFor="email">{t('auth.email')}</label>
          <input {...fieldProps('email', error)} type="email" autoComplete="email" required value={form.email} onChange={update} />
          <FieldError name="email" error={error} />
        </div>
        <div className="field">
          <label htmlFor="password">{t('auth.password')}</label>
          <input
            {...fieldProps('password', error)}
            type="password"
            autoComplete="current-password"
            required
            value={form.password}
            onChange={update}
          />
          <FieldError name="password" error={error} />
        </div>
        <button type="submit" className="btn btn--block" disabled={submitting}>
          {t('auth.loginButton')}
        </button>
        <p className="hint">{t('auth.demoHint')}</p>
      </form>
      <p>
        {t('auth.noAccount')} <Link to={`/register${location.search}`}>{t('nav.register')}</Link>
      </p>
    </div>
  );
}
