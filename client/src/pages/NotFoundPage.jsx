/**
 * NotFoundPage.jsx - shown for any address that does not match a page.
 *
 * Uses: client/src/hooks/usePageTitle.js, client/src/i18n/I18nContext.jsx
 * Used by: client/src/App.jsx
 */
import { Link } from 'react-router-dom'; // links that do not load the page again. Link = a link that does not reload the page. import { a } from file = take the part with the name a out of that file
import { useI18n } from '../i18n/I18nContext.jsx'; // the texts in Bosnian and English
import usePageTitle from '../hooks/usePageTitle.js'; // writes the title of the browser tab. without { } = the main thing ("export default") of that file

export default function NotFoundPage() { // App.jsx shows it for "*" = every address that fits nothing else. export default = the main thing of this file; it is imported without { }
  const { t } = useI18n(); // t('name') gives a text in the chosen language (client/src/i18n/I18nContext.jsx). const { a, b } = x takes the parts a and b out of the object x. const = a name whose value is set once
  usePageTitle(t('notFound.title')); // usePageTitle writes it into the tab of the browser. t('name') takes the text from en.js or bs.js

  return ( // everything inside the brackets appears on the screen. return = the result of the function
    <div className="container container--narrow">{/* a narrow page, because there is only a form or a short text. <div> = a plain box that groups other elements. className = the name(s) under which the CSS files describe the look: .container is in base.css */}
      <h1>{t('notFound.title')}</h1>{/* "Page not found". <h1> = the most important heading; every page has exactly one. { } inside the tags = here JavaScript begins, and its result is shown */}
      <p>{t('notFound.text')}</p>{/* "The page you are looking for does not exist or has been ...". <p> = a paragraph */}
      <p>{/* back link */}
        <Link className="btn" to="/">{/* styled as a button. Link (react-router-dom) = a link that changes the page without loading it again; "to" is the address */}
          {t('zone.backToMap')}{/* "Back to the map" */}
        </Link>{/* end of the link: </...> closes the tag with the same name */}
      </p>{/* end of the paragraph */}
    </div> // end of the page
  ); // end of return: ) ends what return gives back, the semicolon ends the command
} // end of NotFoundPage: } ends the function NotFoundPage
