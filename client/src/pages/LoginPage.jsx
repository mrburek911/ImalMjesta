/**
 * LoginPage.jsx - login page (/login). After logging in, returns to
 * ?next=... (same-site paths only, see utils/safeNext.js).
 *
 * Uses: client/src/components/FormErrors.jsx, client/src/components/Loading.jsx,
 *    client/src/context/AuthContext.jsx, client/src/hooks/usePageTitle.js,
 *    client/src/i18n/I18nContext.jsx, client/src/utils/safeNext.js
 * Used by: client/src/App.jsx
 */
import { useState } from 'react'; // React state. useState = keeps a value between two drawings. import { a } from file = take the part with the name a out of that file
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'; // routing. Link = a link that does not reload the page, Navigate = sends the visitor to another address, useLocation = the present address, useNavigate = change the page from code
import { useI18n } from '../i18n/I18nContext.jsx'; // the texts in Bosnian and English
import { useAuth } from '../context/AuthContext.jsx'; // login action
import usePageTitle from '../hooks/usePageTitle.js'; // writes the title of the browser tab. without { } = the main thing ("export default") of that file
import { safeNextPath } from '../utils/safeNext.js'; // safe "come back to" path
import { FieldError, FormErrorSummary, fieldProps } from '../components/FormErrors.jsx'; // messages for mistakes in a form that screen readers can read too
import Loading from '../components/Loading.jsx'; // placeholder

const FIELDS = ['email', 'password']; // the summary of errors looks at exactly these fields. const = a name whose value is set once

export default function LoginPage() { // App.jsx shows it at the address /login. export default = the main thing of this file; it is imported without { }
  const { t } = useI18n(); // t('name') gives a text in the chosen language (client/src/i18n/I18nContext.jsx). const { a, b } = x takes the parts a and b out of the object x
  const { user, loading, login } = useAuth(); // login() of AuthContext.jsx asks the server and remembers the user
  const navigate = useNavigate(); // navigate(address) changes the page without loading it again
  const location = useLocation(); // location.search is, for example, "?next=%2Freport"
  const [form, setForm] = useState({ email: '', password: '' }); // one object for both fields. useState keeps a value between two drawings: [the value, the function that changes it]; changing it draws the component again. [a, b] = takes the first and the second element out of a list
  const [error, setError] = useState(null); // null = no error
  const [submitting, setSubmitting] = useState(false); // true switches the button off
  usePageTitle(t('auth.loginTitle')); // usePageTitle writes it into the tab of the browser. t('name') takes the text from en.js or bs.js

  const next = safeNextPath(location.search); // only addresses of our own site are allowed, otherwise "/" (client/src/utils/safeNext.js)
  if (loading) return <Loading />; // the answer to "who am I?" has not arrived yet. <Loading> is our own component from Loading.jsx; the names after it are the values it gets. return = the result of the function
  if (user && !submitting) return <Navigate to={next} replace />; // replace = this page is not kept in the history, so "Back" does not lead into a circle. Navigate = go to another address at once. && = and

  async function handleSubmit(event) { // the event "submit": the button was clicked or Enter was pressed. async = a function that may wait with await; it gives back a promise
    event.preventDefault(); // the browser would otherwise load the page again. preventDefault() stops what the browser would normally do
    setError(null); // a new try begins
    setSubmitting(true); // so it cannot be sent twice
    try { // catch below handles the error. try = if something goes wrong in here, catch takes over
      await login(form.email, form.password); // POST /api/auth/login; without an error the user is logged in now. await = wait for the answer before going on
      navigate(next, { replace: true }); // replace = the login page disappears from the history
    } catch (err) { // wrong password, too many attempts, ...
      setError(err); // FormErrorSummary and FieldError below show it
      setSubmitting(false); // only after an error; after success the page is gone
    } // end of try/catch: } ends the "catch" part
  } // end of handleSubmit: } ends the function handleSubmit

  const update = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value })); // one function for both fields: [e.target.name] uses the name of the field as the name of the property. ... = copy all parts into here. (x) => y = a short function: it gets x and gives back y

  return ( // everything inside the brackets appears on the screen
    <div className="container container--narrow">{/* a narrow page, because there is only a form or a short text. <div> = a plain box that groups other elements. className = the name(s) under which the CSS files describe the look: .container is in base.css */}
      <h1>{t('auth.loginTitle')}</h1>{/* "Log in". <h1> = the most important heading; every page has exactly one. { } inside the tags = here JavaScript begins, and its result is shown */}
      <form className="card" noValidate onSubmit={handleSubmit}>{/* noValidate: our own accessible messages instead of the browser's. <form> groups fields; its button or the Enter key triggers onSubmit */}
        <FormErrorSummary error={error} fields={FIELDS} />{/* the box that says what is wrong; nothing if there is no error (FormErrors.jsx). <FormErrorSummary> is our own component from FormErrors.jsx; the names after it are the values it gets */}
        <div className="field">{/* e-mail */}
          <label htmlFor="email">{t('auth.email')}</label>{/* "E-mail". <label> = the text of a field; htmlFor names the id of that field */}
          <input {...fieldProps('email', error)} type="email" autoComplete="email" required value={form.email} onChange={update} />{/* the field itself; fieldProps gives it id, name and the marks for a mistake. <input> = a field; "type" says which kind. {...x} hands over all values of an object at once */}
          <FieldError name="email" error={error} />{/* the reason under the field, or nothing if the value is right (FormErrors.jsx). <FieldError> is our own component from FormErrors.jsx; the names after it are the values it gets */}
        </div>{/* end of the field: </...> closes the tag with the same name */}
        <div className="field">{/* password */}
          <label htmlFor="password">{t('auth.password')}</label>{/* "Password" */}
          <input // the field itself; fieldProps gives it id, name and the marks for a mistake
            {...fieldProps('password', error)} // fieldProps (client/src/components/FormErrors.jsx) gives id, name and the marks for a mistake
            type="password" // dots instead of letters
            autoComplete="current-password" // so a password manager can fill it in. autoComplete = tells the browser what it may fill in
            required // tells screen readers that it must not be empty. required = must not be empty
            value={form.password} // the field always shows what is stored in "form". value = what is shown or chosen now
            onChange={update} // every key press goes into "form". onChange = the function that runs when the value changes
          />{/* end of the input: /> ends <input ...; the / says that nothing stands inside it */}
          <FieldError name="password" error={error} />{/* the reason under the field, or nothing if the value is right (FormErrors.jsx) */}
        </div>{/* end of the field */}
        <button type="submit" className="btn btn--block" disabled={submitting}>{/* full-width button. <button> = something to press; type="button" keeps it from sending a form. disabled = grey and not usable while the condition is true */}
          {t('auth.loginButton')}{/* "Log in" */}
        </button>{/* end of the button */}
        <p className="hint">{t('auth.demoHint')}</p>{/* demo account. <p> = a paragraph */}
      </form>{/* end of the form */}
      <p>{/* register link */}
        {t('auth.noAccount')} <Link to={`/register${location.search}`}>{t('nav.register')}</Link>{/* location.search is added, so ?next= is not lost on the way. Link (react-router-dom) = a link that changes the page without loading it again; "to" is the address. `text ${value}` = a text with values put into it */}
      </p>{/* end of the paragraph */}
    </div> // end of the page
  ); // end of return: ) ends what return gives back, the semicolon ends the command
} // end of LoginPage: } ends the function LoginPage
