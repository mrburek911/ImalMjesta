/**
 * RegisterPage.jsx - registration page (/register). New accounts are always
 * "driver" with 0 trust points (the server ignores any role sent by the browser).
 */
import { useState } from 'react'; // React state
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'; // routing
import { useI18n } from '../i18n/I18nContext.jsx'; // translations
import { useAuth } from '../context/AuthContext.jsx'; // register action
import usePageTitle from '../hooks/usePageTitle.js'; // tab title
import { safeNextPath } from '../utils/safeNext.js'; // safe "come back to" path
import { FieldError, FormErrorSummary, fieldProps } from '../components/FormErrors.jsx'; // accessible errors
import Loading from '../components/Loading.jsx'; // placeholder

const FIELDS = ['name', 'email', 'password']; // the fields of this form (API names)

export default function RegisterPage() { // the route "/register"
  const { t } = useI18n(); // translate function
  const { user, loading, register } = useAuth(); // user + register action
  const navigate = useNavigate(); // change page from code
  const location = useLocation(); // the current address
  const [form, setForm] = useState({ name: '', email: '', password: '' }); // the typed values
  const [error, setError] = useState(null); // the last error
  const [submitting, setSubmitting] = useState(false); // a request is running
  usePageTitle(t('auth.registerTitle')); // tab title

  const next = safeNextPath(location.search); // where to go afterwards
  if (loading) return <Loading />; // we do not know yet who is logged in
  if (user && !submitting) return <Navigate to={next} replace />; // already logged in

  async function handleSubmit(event) { // the form was sent
    event.preventDefault(); // no page reload
    setError(null); // clear the old error
    setSubmitting(true); // disable the button
    try { // registration may fail
      await register(form.name, form.email, form.password); // ask the server
      navigate(next, { replace: true }); // go on
    } catch (err) { // e.g. e-mail already used
      setError(err); // show it
      setSubmitting(false); // enable the button again
    } // end of try/catch
  } // end of handleSubmit

  const update = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value })); // store a typed value under the field's name

  return ( // what the page draws
    <div className="container container--narrow">{/* narrow page */}
      <h1>{t('auth.registerTitle')}</h1>{/* "Create an account" */}
      <form className="card" noValidate onSubmit={handleSubmit}>{/* noValidate: our own accessible messages */}
        <FormErrorSummary error={error} fields={FIELDS} />{/* the summary at the top */}
        <div className="field">{/* name */}
          <label htmlFor="name">{t('auth.name')}</label>{/* "Name" */}
          <input // the input
            {...fieldProps('name', error)} // id, name, aria attributes
            type="text" // normal text
            autoComplete="name" // browsers can fill it in
            minLength={2} // same limits as the API
            maxLength={80} // same limits as the API
            required // must not be empty
            value={form.name} // current value
            onChange={update} // store typing
          />{/* end of the input */}
          <FieldError name="name" error={error} />{/* its error */}
        </div>{/* end of the field */}
        <div className="field">{/* e-mail */}
          <label htmlFor="email">{t('auth.email')}</label>{/* "E-mail" */}
          <input {...fieldProps('email', error)} type="email" autoComplete="email" required value={form.email} onChange={update} />{/* the input */}
          <FieldError name="email" error={error} />{/* its error */}
        </div>{/* end of the field */}
        <div className="field">{/* password */}
          <label htmlFor="password">{t('auth.password')}</label>{/* "Password" */}
          <input // the input
            {...fieldProps('password', error, 'password-hint')} // also linked to the hint
            type="password" // hidden characters
            autoComplete="new-password" // password managers can suggest one
            minLength={8} // same limits as the API
            maxLength={72} // bcrypt uses at most 72 bytes
            required // must not be empty
            value={form.password} // current value
            onChange={update} // store typing
          />{/* end of the input */}
          <span id="password-hint" className="hint">{/* the hint (read with the field) */}
            {t('auth.passwordHint')}{/* "At least 8 characters." */}
          </span>{/* end of the hint */}
          <FieldError name="password" error={error} />{/* its error */}
        </div>{/* end of the field */}
        <button type="submit" className="btn btn--block" disabled={submitting}>{/* full-width button */}
          {t('auth.registerButton')}{/* "Create account" */}
        </button>{/* end of the button */}
      </form>{/* end of the form */}
      <p>{/* login link */}
        {t('auth.haveAccount')} <Link to={`/login${location.search}`}>{t('nav.login')}</Link>{/* keeps ?next= */}
      </p>{/* end of the paragraph */}
    </div> // end of the page
  ); // end of return
} // end of RegisterPage
