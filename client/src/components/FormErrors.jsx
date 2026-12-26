/**
 * FormErrors.jsx - accessible form errors:
 *  - a summary box at the top of the form gets focus and is announced;
 *  - each invalid field gets aria-invalid="true" and its message is linked
 *    with aria-describedby, so screen readers read it with the field.
 *
 * `error` is an ApiError (or the same shape): { code, details: { field: reason } }.
 * Field names in `details` match the API field names.
 *
 * Uses: client/src/hooks/useFormat.js, client/src/i18n/I18nContext.jsx
 * Used by: client/src/components/AccountSettings.jsx, client/src/components/admin/AlertsAdmin.jsx,
 *    client/src/components/admin/PayPointsAdmin.jsx,
 *    client/src/components/admin/RampScheduleAdmin.jsx, client/src/pages/AdminPage.jsx,
 *    client/src/pages/LoginPage.jsx, client/src/pages/RegisterPage.jsx,
 *    client/src/pages/ReportPage.jsx
 */
import { useEffect, useRef } from 'react'; // tools of React for components. useEffect = does something after drawing, useRef = a box that keeps its content. import { a } from file = take the part with the name a out of that file
import { useI18n } from '../i18n/I18nContext.jsx'; // the texts in Bosnian and English
import useFormat from '../hooks/useFormat.js'; // turns errors into sentences. without { } = the main thing ("export default") of that file

/**
 * The reason key for one field ("too_short" ...), or null.
 * @param {object|null} error the ApiError
 * @param {string} name the field name
 * @returns {string|null} the reason
 * Used by: only this file
 */
export function fieldReason(error, name) { // used by the other functions of this file. export = other files may import it
  return error?.details?.[name] ?? null; // error?.details?.[name] goes step by step and stops without a crash as soon as something is missing; ?? null turns "undefined" into null. ?. = stop without an error if the part before it is missing. return = the result of the function
} // end of fieldReason: } ends the function fieldReason

/**
 * Props for an input: id, name, aria-invalid and aria-describedby (hint + error).
 * Usage: <input {...fieldProps('email', error, 'email-hint')} />
 * @param {string} name the API field name
 * @param {object|null} error the ApiError
 * @param {string} [hintId] id of a hint text under the field
 * @param {string} [id] the input's id (default: the name)
 * @returns {object} props for the input
 * Used by: client/src/components/AccountSettings.jsx, client/src/components/admin/AlertsAdmin.jsx,
 *    client/src/components/admin/PayPointsAdmin.jsx,
 *    client/src/components/admin/RampScheduleAdmin.jsx, client/src/pages/AdminPage.jsx,
 *    client/src/pages/LoginPage.jsx, client/src/pages/RegisterPage.jsx,
 *    client/src/pages/ReportPage.jsx
 */
export function fieldProps(name, error, hintId, id = name) { // used by all forms: LoginPage, RegisterPage, ReportPage, AdminPage and the admin sections
  const invalid = !!fieldReason(error, name); // !! turns any value into true or false. const = a name whose value is set once
  const describedBy = [hintId, invalid ? `${id}-error` : null].filter(Boolean).join(' '); // a list with zero, one or two ids; filter(Boolean) throws away the empty ones, join puts a space between the rest. a ? b : c = if a is true take b, otherwise c. .join() makes one text of a list
  return { // the object is spread over the <input> with {...fieldProps(...)}
    id, // without another wish the id is the same as the name
    name, // the name under which update() in the forms saves the text
    'aria-invalid': invalid || undefined, // undefined = React leaves the attribute out completely. || = or
    'aria-describedby': describedBy || undefined, // a screen reader reads the texts with these ids together with the field
  }; // end of the props: } ends the object, the semicolon ends the command
} // end of fieldProps: } ends the function fieldProps

/**
 * The message under a field (renders nothing when the field is valid).
 * @param {{name: string, error: object|null, id?: string}} props field name, error, input id
 * Used by: client/src/components/AccountSettings.jsx, client/src/components/admin/AlertsAdmin.jsx,
 *    client/src/components/admin/PayPointsAdmin.jsx,
 *    client/src/components/admin/RampScheduleAdmin.jsx, client/src/pages/AdminPage.jsx,
 *    client/src/pages/LoginPage.jsx, client/src/pages/RegisterPage.jsx,
 *    client/src/pages/ReportPage.jsx
 */
export function FieldError({ name, error, id = name }) { // stands under every field of every form. ({ a, b }) = the function gets one object and takes these parts out of it
  const { t } = useI18n(); // t('name') gives a text in the chosen language (client/src/i18n/I18nContext.jsx). const { a, b } = x takes the parts a and b out of the object x
  const reason = fieldReason(error, name); // for example "too_short"
  if (!reason) return null; // no mistake in this field: null draws nothing. ! = not. if (condition) = do it only when the condition is true
  return ( // everything inside the brackets appears on the screen
    <p id={`${id}-error`} className="field-error">{/* the same id that fieldProps() has put into aria-describedby. <p> = a paragraph. `text ${value}` = a text with values put into it */}
      {t(`form.${reason}`)}{/* the reason becomes a sentence, e.g. form.too_short in en.js / bs.js. t('name') takes the text from en.js or bs.js. { } inside the tags = here JavaScript begins, and its result is shown */}
    </p> // end of the message: </...> closes the tag with the same name
  ); // end of return: ) ends what return gives back, the semicolon ends the command
} // end of FieldError: } ends the function FieldError

/**
 * Summary at the top of a form. Shows "please correct the fields" when
 * there are field errors for this form, otherwise the translated error.
 * @param {{error: object|null, fields?: string[]}} props the error and the field names this form shows
 * Used by: client/src/components/AccountSettings.jsx, client/src/components/admin/AlertsAdmin.jsx,
 *    client/src/components/admin/PayPointsAdmin.jsx,
 *    client/src/components/admin/RampScheduleAdmin.jsx, client/src/pages/AdminPage.jsx,
 *    client/src/pages/LoginPage.jsx, client/src/pages/RegisterPage.jsx,
 *    client/src/pages/ReportPage.jsx
 */
export function FormErrorSummary({ error, fields = [] }) { // stands at the top of every form
  const { t } = useI18n(); // t('name') gives a text in the chosen language (client/src/i18n/I18nContext.jsx)
  const { errorMessage } = useFormat(); // useFormat.js turns a code such as WRONG_CREDENTIALS into a sentence
  const ref = useRef(null); // gives access to the real box on the page. useRef = a box whose content (.current) stays the same between two drawings

  useEffect(() => { // after a mistake the user should not have to look for the message. useEffect runs this function after drawing; the list at its end says when to run it again. (x) => y = a short function: it gets x and gives back y
    if (error) ref.current?.focus(); // the keyboard and the screen reader jump to the box. .focus() puts the keyboard on this element
  }, [error]); // only when another error arrives, not at every key press

  if (!error) return null; // no error: draw nothing
  const hasFieldErrors = fields.some((name) => fieldReason(error, name)); // some = is there at least one field with a mistake?. .some() = does at least one element fit?
  return ( // everything inside the brackets appears on the screen
    <div ref={ref} className="form-error" role="alert" tabIndex={-1}>{/* role=alert: announced at once; tabIndex -1: focusable by code. <div> = a plain box that groups other elements. ref = connects the element with a box made by useRef */}
      {hasFieldErrors ? t('form.errorSummary') : errorMessage(error)}{/* two kinds of sentences: "correct the fields" or the reason of the whole error */}
    </div> // end of the box
  ); // end of return: ) ends what return gives back, the semicolon ends the command
} // end of FormErrorSummary: } ends the function FormErrorSummary
