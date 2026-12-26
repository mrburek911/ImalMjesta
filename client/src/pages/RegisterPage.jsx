/**
 * Registration page. New accounts are always "driver" with 0 trust points
 * (the server ignores any role sent by the browser).
 */
import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useI18n } from '../i18n/I18nContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import usePageTitle from '../hooks/usePageTitle.js';
import { safeNextPath } from '../utils/safeNext.js';
import { FieldError, FormErrorSummary, fieldProps } from '../components/FormErrors.jsx';
import Loading from '../components/Loading.jsx';

const FIELDS = ['name', 'email', 'password'];

export default function RegisterPage() {
  const { t } = useI18n();
  const { user, loading, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  usePageTitle(t('auth.registerTitle'));

  const next = safeNextPath(location.search);
  if (loading) return <Loading />;
  if (user && !submitting) return <Navigate to={next} replace />;

  async function handleSubmit(event) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await register(form.name, form.email, form.password);
      navigate(next, { replace: true });
    } catch (err) {
      setError(err);
      setSubmitting(false);
    }
  }

  const update = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  return (
    <div className="container container--narrow">
      <h1>{t('auth.registerTitle')}</h1>
      <form className="card" noValidate onSubmit={handleSubmit}>
        <FormErrorSummary error={error} fields={FIELDS} />
        <div className="field">
          <label htmlFor="name">{t('auth.name')}</label>
          <input
            {...fieldProps('name', error)}
            type="text"
            autoComplete="name"
            minLength={2}
            maxLength={80}
            required
            value={form.name}
            onChange={update}
          />
          <FieldError name="name" error={error} />
        </div>
        <div className="field">
          <label htmlFor="email">{t('auth.email')}</label>
          <input {...fieldProps('email', error)} type="email" autoComplete="email" required value={form.email} onChange={update} />
          <FieldError name="email" error={error} />
        </div>
        <div className="field">
          <label htmlFor="password">{t('auth.password')}</label>
          <input
            {...fieldProps('password', error, 'password-hint')}
            type="password"
            autoComplete="new-password"
            minLength={8}
            maxLength={72}
            required
            value={form.password}
            onChange={update}
          />
          <span id="password-hint" className="hint">
            {t('auth.passwordHint')}
          </span>
          <FieldError name="password" error={error} />
        </div>
        <button type="submit" className="btn btn--block" disabled={submitting}>
          {t('auth.registerButton')}
        </button>
      </form>
      <p>
        {t('auth.haveAccount')} <Link to={`/login${location.search}`}>{t('nav.login')}</Link>
      </p>
    </div>
  );
}
