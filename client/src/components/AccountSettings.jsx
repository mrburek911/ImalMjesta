/**
 * AccountSettings.jsx - 2.9: two boxes at the bottom of the profile page:
 *  - "Change password": the current password and a new one;
 *  - "Delete my account": the password confirms it. Admin accounts see a
 *    short note instead, because the server refuses to delete them.
 * Both forms show their errors like every other form (FormErrors.jsx).
 *
 * Uses: client/src/components/FormErrors.jsx, client/src/context/AuthContext.jsx,
 *    client/src/context/ToastContext.jsx, client/src/i18n/I18nContext.jsx,
 *    client/src/services/api.js
 * Used by: client/src/pages/ProfilePage.jsx
 */
import { useState } from 'react'; // useState keeps the typed text and the state of each form. import { a } from file = take the part with the name a out of that file
import { useNavigate } from 'react-router-dom'; // navigate(address) changes the page without loading it again
import { users } from '../services/api.js'; // users.changePassword and users.deleteAccount send the requests (client/src/services/api.js)
import { useAuth } from '../context/AuthContext.jsx'; // refresh() asks the server again who is logged in (client/src/context/AuthContext.jsx)
import { useToast } from '../context/ToastContext.jsx'; // shows a short message at the bottom of the screen (client/src/context/ToastContext.jsx)
import { useI18n } from '../i18n/I18nContext.jsx'; // the texts in Bosnian and English
import { FieldError, FormErrorSummary, fieldProps } from './FormErrors.jsx'; // the error box, the message under a field and the marks of a field (client/src/components/FormErrors.jsx)

const PASSWORD_FIELDS = ['currentPassword', 'newPassword']; // the names of the fields in the first form; the same names as on the server (usersController.js). const = a name whose value is set once
const DELETE_FIELDS = ['password']; // the only field of the second form

/**
 * The "Change password" form.
 * Used by: only this file
 */
function ChangePasswordForm() { // not exported: AccountSettings below draws it
  const { t } = useI18n(); // t('name') gives a text in the chosen language (client/src/i18n/I18nContext.jsx). const { a, b } = x takes the parts a and b out of the object x
  const showToast = useToast(); // a function: showToast(text, kind)
  const [form, setForm] = useState({ currentPassword: '', newPassword: '' }); // one object for both fields. [a, b] = takes the first and the second element out of a list
  const [error, setError] = useState(null); // null = no error; otherwise the ApiError from api.js
  const [saving, setSaving] = useState(false); // true switches the button off, so it cannot be sent twice

  const update = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value })); // one function for both fields: [e.target.name] uses the name of the field as the name of the property. ... = copy all parts into here. (x) => y = a short function: it gets x and gives back y

  async function handleSubmit(event) { // runs when the button is clicked or Enter is pressed in a field. async = a function that may wait with await
    event.preventDefault(); // the browser would otherwise load the page again. preventDefault() stops what the browser would normally do
    setError(null); // a new try begins
    setSaving(true); // switch the button off
    try { // catch below handles a wrong password. try = if something goes wrong in here, catch takes over
      await users.changePassword(form.currentPassword, form.newPassword); // PUT /api/users/me/password. await = wait for the answer before going on
      setForm({ currentPassword: '', newPassword: '' }); // empty both fields, so the passwords do not stay on the screen
      showToast(t('account.passwordChanged'), 'success'); // "Your password has been changed. ..." t('name') takes the text from en.js or bs.js
    } catch (err) { // wrong current password, a new password that is too short, too many attempts ...
      setError(err); // FormErrorSummary and FieldError below show it
    } finally { // after success and after an error. finally = runs in both cases
      setSaving(false); // the button works again
    } // end of try/catch/finally: } ends the "finally" part
  } // end of handleSubmit: } ends the function handleSubmit

  return ( // everything inside the brackets appears on the screen
    <section className="card" aria-labelledby="password-title">{/* a box with a heading; aria-labelledby gives the box the name of its heading. <section> = a part of the page with its own heading. className = the name(s) under which the CSS files describe the look: .card is in base.css */}
      <h2 id="password-title">{t('account.passwordTitle')}</h2>{/* "Change password". <h2> = a heading one level below <h1>. id = a name that exists only once on the page */}
      <form noValidate onSubmit={handleSubmit}>{/* noValidate: our own accessible messages instead of the browser's. <form> groups fields; its button or the Enter key triggers onSubmit */}
        <FormErrorSummary error={error} fields={PASSWORD_FIELDS} />{/* the box that says what is wrong; nothing if there is no error. <FormErrorSummary> is our own component from FormErrors.jsx; the names after it are the values it gets */}
        <div className="field">{/* current password */}
          <label htmlFor="currentPassword">{t('account.currentPassword')}</label>{/* "Current password". <label> = the text of a field; htmlFor names the id of that field */}
          <input // the field itself
            {...fieldProps('currentPassword', error)} // id, name and the marks for a mistake (FormErrors.jsx). {...x} hands over all values of an object at once
            type="password" // dots instead of letters
            autoComplete="current-password" // a password manager may fill in the saved password. autoComplete = tells the browser what it may fill in
            required // tells screen readers that it must not be empty. required = must not be empty
            maxLength={72} // the same limit as on the server. maxLength = the most letters one can type
            value={form.currentPassword} // the field shows what is stored in "form". value = what is shown or chosen now
            onChange={update} // every key press goes into "form". onChange = the function that runs when the value changes
          />{/* end of the input: /> ends <input ...; the / says that nothing stands inside it */}
          <FieldError name="currentPassword" error={error} />{/* e.g. "The password is wrong."; nothing if the value is right */}
        </div>{/* end of the field: </...> closes the tag with the same name */}
        <div className="field">{/* new password */}
          <label htmlFor="newPassword">{t('account.newPassword')}</label>{/* "New password" */}
          <input // the field itself
            {...fieldProps('newPassword', error, 'new-password-hint')} // the third value links the hint below, so screen readers read it with the field
            type="password" // dots instead of letters
            autoComplete="new-password" // a password manager may suggest a new, strong password
            required // must not be empty
            minLength={8} // the same rules as at registration
            maxLength={72} // bcrypt on the server reads at most 72 bytes
            value={form.newPassword} // what is stored in "form"
            onChange={update} // every key press goes into "form"
          />{/* end of the input */}
          <span id="new-password-hint" className="hint">{t('auth.passwordHint')}</span>{/* "At least 8 characters." (the same text as on the register page). <span> = a small piece inside a line */}
          <FieldError name="newPassword" error={error} />{/* e.g. "This is too short."; nothing if the value is right */}
        </div>{/* end of the field */}
        <button type="submit" className="btn" disabled={saving}>{/* the button of the form. <button> = something to press; type="submit" sends the form. disabled = grey and not usable while the condition is true */}
          {t('account.passwordButton')}{/* "Change password" */}
        </button>{/* end of the button */}
      </form>{/* end of the form */}
    </section> // end of the box
  ); // end of return: ) ends what return gives back, the semicolon ends the command
} // end of ChangePasswordForm: } ends the function ChangePasswordForm

/**
 * The "Delete my account" form.
 * Used by: only this file
 */
function DeleteAccountForm() { // not exported: AccountSettings below draws it
  const { t } = useI18n(); // the texts
  const showToast = useToast(); // a function: showToast(text, kind)
  const { refresh } = useAuth(); // refresh() asks GET /api/auth/me again; after the deletion the answer is "nobody"
  const navigate = useNavigate(); // changes the page without loading it again
  const [password, setPassword] = useState(''); // the typed password
  const [error, setError] = useState(null); // null = no error
  const [deleting, setDeleting] = useState(false); // true switches the button off

  async function handleSubmit(event) { // runs when the button is clicked or Enter is pressed in the field
    event.preventDefault(); // the browser would otherwise load the page again
    setError(null); // a new try begins
    setDeleting(true); // switch the button off
    try { // catch below handles a wrong password
      await users.deleteAccount(password); // DELETE /api/users/me. After this line the account does not exist any more
      navigate('/', { replace: true }); // first to the map: the profile page is only for logged-in users. replace = the profile is not kept in the history
      showToast(t('account.deleted'), 'success'); // "Your account has been deleted."
      await refresh(); // the header now shows "Log in" again (client/src/context/AuthContext.jsx)
    } catch (err) { // wrong password, too many attempts, no connection ...
      setError(err); // FormErrorSummary and FieldError below show it
      setDeleting(false); // only after an error; after success the page is gone
    } // end of try/catch: } ends the "catch" part
  } // end of handleSubmit: } ends the function handleSubmit

  return ( // what this function draws
    <form noValidate onSubmit={handleSubmit}>{/* the form with one field */}
      <FormErrorSummary error={error} fields={DELETE_FIELDS} />{/* the box that says what is wrong */}
      <div className="field">{/* password */}
        <label htmlFor="delete-password">{t('account.deletePassword')}</label>{/* "Your password (to confirm)" */}
        <input // the field itself
          {...fieldProps('password', error, undefined, 'delete-password')} // the API field is called "password"; the id is different, because the page could have another password field. undefined = no hint
          type="password" // dots instead of letters
          autoComplete="current-password" // a password manager may fill it in
          required // must not be empty
          maxLength={72} // the same limit as on the server
          value={password} // the typed password
          onChange={(e) => setPassword(e.target.value)} // every key press is stored. e.target = the field itself
        />{/* end of the input */}
        <FieldError name="password" error={error} id="delete-password" />{/* "The password is wrong."; the id must match the one of the field */}
      </div>{/* end of the field */}
      <button type="submit" className="btn btn--danger" disabled={deleting}>{/* red outline: this cannot be undone. className = the name(s) under which the CSS files describe the look: .btn--danger is in base.css */}
        {t('account.deleteButton')}{/* "Delete my account forever" */}
      </button>{/* end of the button */}
    </form> // end of the form
  ); // end of return: ) ends what return gives back, the semicolon ends the command
} // end of DeleteAccountForm: } ends the function DeleteAccountForm

/**
 * @param {{user: {role: string}}} props the logged-in user (from the profile answer)
 * Used by: client/src/pages/ProfilePage.jsx
 */
export default function AccountSettings({ user }) { // ProfilePage.jsx draws it under the lists of reports. ({ a, b }) = the function gets one object and takes these parts out of it. export default = the main thing of this file; it is imported without { }
  const { t } = useI18n(); // the texts
  return ( // two boxes side by side on wide screens
    <div className="grid grid--2">{/* two columns on wide screens, one on phones (base.css) */}
      <ChangePasswordForm />{/* the box "Change password", written further up in this file */}
      <section className="card" aria-labelledby="delete-title">{/* the box "Delete my account" */}
        <h2 id="delete-title">{t('account.deleteTitle')}</h2>{/* "Delete my account" */}
        {user.role === 'admin' ? ( // the server refuses to delete admin accounts, so they get no form. a ? b : c = if a is true take b, otherwise c
          <p>{t('errors.ADMIN_CANNOT_DELETE')}</p> // "An admin account cannot be deleted here." <p> = a paragraph
        ) : ( // everybody else
          <>{/* three parts without a wrapper. <> </> = a wrapper that leaves nothing on the page */}
            <p>{t('account.deleteText')}</p>{/* what is deleted, and that it cannot be undone */}
            <p className="hint">{t('account.deleteLocal')}</p>{/* what stays in this browser */}
            <DeleteAccountForm />{/* the password field and the red button, written further up in this file */}
          </> // end of the three parts
        )}{/* end of the admin check: ) ends the group, } ends the JavaScript part */}
      </section>{/* end of the box */}
    </div> // end of the two columns
  ); // end of return: ) ends what return gives back, the semicolon ends the command
} // end of AccountSettings: } ends the function AccountSettings
