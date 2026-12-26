/**
 * AboutPage.jsx - about page (/about): why the app exists, how it works,
 * 2.1 what works without an account, trust points, privacy and limits;
 * 2.2 more features, and a button that opens the first-visit guide again;
 * 2.4 the new features and where the zones come from; 2.9 the "New in
 * version 2.9" list (change password, delete the account).
 *
 * Uses: client/src/context/GuideContext.jsx, client/src/hooks/usePageTitle.js,
 *    client/src/i18n/I18nContext.jsx
 * Used by: client/src/App.jsx
 */
import { Link } from 'react-router-dom'; // links that do not load the page again. Link = a link that does not reload the page. import { a } from file = take the part with the name a out of that file
import { useI18n } from '../i18n/I18nContext.jsx'; // the texts in Bosnian and English
import usePageTitle from '../hooks/usePageTitle.js'; // writes the title of the browser tab. without { } = the main thing ("export default") of that file
import { useGuide } from '../context/GuideContext.jsx'; // 2.2: the first-visit guide

export default function AboutPage() { // App.jsx shows it at the address /about. export default = the main thing of this file; it is imported without { }
  const { t } = useI18n(); // t('name') gives a text in the chosen language (client/src/i18n/I18nContext.jsx). const { a, b } = x takes the parts a and b out of the object x. const = a name whose value is set once
  usePageTitle(t('about.title')); // usePageTitle (client/src/hooks/usePageTitle.js) writes it into the tab of the browser. t('name') takes the text from en.js or bs.js
  const { openGuide } = useGuide(); // opens the window of GuideContext.jsx

  return ( // everything inside the brackets appears on the screen. return = the result of the function
    <div className="container">{/* keeps the page from becoming too wide on big screens. <div> = a plain box that groups other elements. className = the name(s) under which the CSS files describe the look: .container is in base.css */}
      <article className="card prose">{/* readable text block. <article> = a text that stands on its own */}
        <h1>{t('about.title')}</h1>{/* "About ImalMjesta". <h1> = the most important heading; every page has exactly one. { } inside the tags = here JavaScript begins, and its result is shown */}
        <p className="lead">{t('about.lead')}</p>{/* introduction. <p> = a paragraph */}

        <h2>{t('about.whyTitle')}</h2>{/* "Why it matters". <h2> = a heading one level below <h1> */}
        <ul>{/* reasons. <ul> = a list without numbers */}
          {[1, 2, 3, 4].map((n) => ( // a short list of numbers; map makes one line of each: about.why1, about.why2 ... .map() makes a new list by doing something with every element. (x) => y = a short function: it gets x and gives back y
            <li key={n}>{t(`about.why${n}`)}</li> // `about.why${n}` puts the number into the name of the text. <li> = one line of a list. key = a different value for each element of a list, so React can tell them apart
          ))}{/* end of the reasons: ) ends the result of the short function, ) ends map(, } ends the JavaScript part */}
        </ul>{/* end of the list: </...> closes the tag with the same name */}

        <h2>{t('about.howTitle')}</h2>{/* "How it works" */}
        <ol>{/* steps. <ol> = a list with numbers */}
          {[1, 2, 3, 4].map((n) => ( // the same trick with about.how1 to about.how4
            <li key={n}>{t(`about.how${n}`)}</li> // `about.how${n}` puts the number into the name of the text. `text ${value}` = a text with values put into it
          ))}{/* end of the steps: ) ends the result of the short function, ) ends map(, } ends the JavaScript part */}
        </ol>{/* end of the list */}

        <h2>{t('about.noAccountTitle')}</h2>{/* 2.1: "Useful without an account" */}
        <ul>{/* features */}
          {[1, 2, 3].map((n) => ( // about.noAccount1 to about.noAccount3
            <li key={n}>{t(`about.noAccount${n}`)}</li> // `about.noAccount${n}` puts the number into the name of the text
          ))}{/* end of the items: ) ends the result of the short function, ) ends map(, } ends the JavaScript part */}
        </ul>{/* end of the list */}

        <h2>{t('about.newTitle')}</h2>{/* 2.9: "New in version 2.9" */}
        <ul>{/* features */}
          {[1, 2, 3].map((n) => ( // about.new1 to about.new3
            <li key={n}>{t(`about.new${n}`)}</li> // `about.new${n}` puts the number into the name of the text
          ))}{/* end of the items: ) ends the result of the short function, ) ends map(, } ends the JavaScript part */}
        </ul>{/* end of the list */}

        <h2>{t('about.moreTitle')}</h2>{/* 2.4: "What else it can do" (the 2.2 features) */}
        <ul>{/* features */}
          {[1, 2, 3, 4, 5, 6].map((n) => ( // about.more1 to about.more6
            <li key={n}>{t(`about.more${n}`)}</li> // `about.more${n}` puts the number into the name of the text
          ))}{/* end of the items: ) ends the result of the short function, ) ends map(, } ends the JavaScript part */}
        </ul>{/* end of the list */}
        <p>{/* 2.2: reopen the guide */}
          <button type="button" className="btn btn--secondary" onClick={openGuide}>{t('guide.reopen')}</button>{/* "How ImalMjesta works (short guide)". <button> = something to press; type="button" keeps it from sending a form. onClick = the function that runs after a click */}
        </p>{/* end of the paragraph */}

        <h2>{t('about.trustTitle')}</h2>{/* "Trust points" */}
        <p>{t('about.trustText')}</p>{/* "You get a point when another driver later confirms your ..." */}

        <h2>{t('about.privacyTitle')}</h2>{/* "Your data" */}
        <p>{t('about.privacyText')}</p>{/* "Other users never see your name next to your reports - ..." */}

        <h2>{t('about.sourceTitle')}</h2>{/* 2.4: "Where the zones come from" */}
        <p>{t('about.sourceText')}</p>{/* the sources and the date */}

        <h2>{t('about.limitsTitle')}</h2>{/* "Limits" */}
        <p>{t('about.limitsText')}</p>{/* "The information comes from people, so it can be wrong ..." */}

        <p>{/* back link */}
          <Link className="btn" to="/">{/* styled as a button. Link (react-router-dom) = a link that changes the page without loading it again; "to" is the address */}
            {t('zone.backToMap')}{/* "Back to the map" */}
          </Link>{/* end of the link */}
        </p>{/* end of the paragraph */}
      </article>{/* end of the article */}
    </div> // end of the page
  ); // end of return: ) ends what return gives back, the semicolon ends the command
} // end of AboutPage: } ends the function AboutPage
