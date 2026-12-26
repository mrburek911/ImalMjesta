/**
 * Loading.jsx - small "Loading…" placeholder, announced politely to screen readers.
 *
 * Uses: client/src/i18n/I18nContext.jsx
 * Used by: client/src/App.jsx, client/src/components/RequireAuth.jsx,
 *    client/src/pages/LoginPage.jsx, client/src/pages/RegisterPage.jsx
 */
import { useI18n } from '../i18n/I18nContext.jsx'; // the texts in Bosnian and English. import { a } from file = take the part with the name a out of that file

export default function Loading() { // used while pages load data. export default = the main thing of this file; it is imported without { }
  const { t } = useI18n(); // t('name') gives a text in the chosen language (client/src/i18n/I18nContext.jsx). const { a, b } = x takes the parts a and b out of the object x. const = a name whose value is set once
  return ( // everything inside the brackets appears on the screen. return = the result of the function
    <div className="container">{/* normal page width. <div> = a plain box that groups other elements. className = the name(s) under which the CSS files describe the look: .container is in base.css */}
      <p className="muted" role="status">{/* role=status: read out politely. <p> = a paragraph. role = tells screen readers what this is */}
        {t('app.loading')}{/* "Loading…". t('name') takes the text from en.js or bs.js. { } inside the tags = here JavaScript begins, and its result is shown */}
      </p>{/* end of the text: </...> closes the tag with the same name */}
    </div> // end of the container
  ); // end of return: ) ends what return gives back, the semicolon ends the command
} // end of Loading: } ends the function Loading
