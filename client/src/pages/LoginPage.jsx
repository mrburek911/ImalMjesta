/**
 * LoginPage.jsx - login page (/login). After logging in, returns to
 * ?next=... (same-site paths only, see utils/safeNext.js).
 */
import { useState } from 'react'; // React state
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'; // routing
import { useI18n } from '../i18n/I18nContext.jsx'; // translations
import { useAuth } from '../context/AuthContext.jsx'; // login action
import usePageTitle from '../hooks/usePageTitle.js'; // tab title
import { safeNextPath } from '../utils/safeNext.js'; // safe "come back to" path
import { FieldError, FormErrorSummary, fieldProps } from '../components/FormErrors.jsx'; // accessible errors
import Loading from '../components/Loading.jsx'; // placeholder

const FIELDS = ['email', 'password']; // the fields of this form (API names)

export default function LoginPage() { // the route "/login"
  const { t } = useI18n(); // translate function
  const { user, loading, login } = useAuth(); // user + login action
  const navigate = useNavigate(); // change page from code
  const location = useLocation(); // the current address
  const [form, setForm] = useState({ email: '', password: '' }); // the typed values
  const [error, setError] = useState(null); // the last error
  const [submitting, setSubmitting] = useState(false); // a request is running
  usePageTitle(t('auth.loginTitle')); // tab title

  const next = safeNextPath(location.search); // where to go afterwards
  if (loading) return <Loading />; // we do not know yet who is logged in
  if (user && !submitting) return <Navigate to={next} replace />; // already logged in

  async function handleSubmit(event) { // the form was sent
    event.preventDefault(); // no page reload
    setError(null); // clear the old error
    setSubmitting(true); // disable the button
    try { // the login may fail
      await login(form.email, form.password); // ask the server
      navigate(next, { replace: true }); // go on
    } catch (err) { // wrong password, too many attempts, ...
      setError(err); // show it
      setSubmitting(false); // enable the button again
    } // end of try/catch
  } // end of handleSubmit

  const update = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value })); // store a typed value under the field's name

  return ( // what the page draws
    <div className="container container--narrow">{/* narrow page */}
      <h1>{t('auth.loginTitle')}</h1>{/* "Log in" */}
      <form className="card" noValidate onSubmit={handleSubmit}>{/* noValidate: our own accessible messages instead of the browser's */}
        <FormErrorSummary error={error} fields={FIELDS} />{/* the summary at the top */}
        <div className="field">{/* e-mail */}
          <label htmlFor="email">{t('auth.email')}</label>{/* "E-mail" */}
          <input {...fieldProps('email', error)} type="email" autoComplete="email" required value={form.email} onChange={update} />{/* the input */}
          <FieldError name="email" error={error} />{/* its error */}
        </div>{/* end of the field */}
        <div className="field">{/* password */}
          <label htmlFor="password">{t('auth.password')}</label>{/* "Password" */}
          <input // the input
            {...fieldProps('password', error)} // id, name, aria attributes
            type="password" // hidden characters
            autoComplete="current-password" // password managers fill it in
            required // must not be empty
            value={form.password} // current value
            onChange={update} // store typing
          />{/* end of the input */}
          <FieldError name="password" error={error} />{/* its error */}
        </div>{/* end of the field */}
        <button type="submit" className="btn btn--block" disabled={submitting}>{/* full-width button */}
          {t('auth.loginButton')}{/* "Log in" */}
        </button>{/* end of the button */}
        <p className="hint">{t('auth.demoHint')}</p>{/* demo account */}
      </form>{/* end of the form */}
      <p>{/* register link */}
        {t('auth.noAccount')} <Link to={`/register${location.search}`}>{t('nav.register')}</Link>{/* keeps ?next= */}
      </p>{/* end of the paragraph */}
    </div> // end of the page
  ); // end of return
} // end of LoginPage
