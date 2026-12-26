/**
 * FavoriteButton.jsx - 2.1 star button that adds or removes a favourite zone.
 * It is a toggle button: aria-pressed tells screen readers whether it is on.
 *
 * Uses: client/src/context/FavoritesContext.jsx, client/src/context/ToastContext.jsx,
 *    client/src/i18n/I18nContext.jsx
 * Used by: client/src/components/ZoneDetails.jsx, client/src/pages/MapPage.jsx
 */
import { useI18n } from '../i18n/I18nContext.jsx'; // the texts in Bosnian and English. import { a } from file = take the part with the name a out of that file
import { useFavorites } from '../context/FavoritesContext.jsx'; // the favourites
import { useToast } from '../context/ToastContext.jsx'; // small messages at the bottom of the screen

/**
 * @param {{zone: {id: number, name: string}, className?: string}} props the zone and extra CSS classes
 */
export default function FavoriteButton({ zone, className = '' }) { // used by MapPage.jsx (lists) and ZoneDetails.jsx. export default = the main thing of this file; it is imported without { }. ({ a, b }) = the function gets one object and takes these parts out of it
  const { t } = useI18n(); // t('name') gives a text in the chosen language (client/src/i18n/I18nContext.jsx). const { a, b } = x takes the parts a and b out of the object x. const = a name whose value is set once
  const { isFavorite, toggleFavorite } = useFavorites(); // two functions from FavoritesContext.jsx
  const showToast = useToast(); // showToast(text, type) shows a small message at the bottom of the screen (client/src/context/ToastContext.jsx)
  const active = isFavorite(zone.id); // true or false; asked again at every drawing

  function handleClick() { // one function for adding and removing
    toggleFavorite(zone.id); // changes the list in FavoritesContext.jsx, which saves it in the browser
    showToast(t(active ? 'favorites.removed' : 'favorites.added', { name: zone.name }), 'success'); // "active" still has the value from before the click: it was a favourite, so it has been removed now. t('name') takes the text from en.js or bs.js. a ? b : c = if a is true take b, otherwise c
  } // end of handleClick: } ends the function handleClick

  return ( // everything inside the brackets appears on the screen. return = the result of the function
    <button // the star. <button> = something to press; type="button" keeps it from sending a form
      type="button" // without type="button" a button inside a form would send the form
      className={`icon-button favorite-button${active ? ' is-active' : ''} ${className}`.trim()} // trim() cuts off the space that is left if className is empty. .trim() cuts off spaces at both ends. `text ${value}` = a text with values put into it
      aria-pressed={active} // on/off for screen readers. aria-pressed = tells screen readers if it is switched on. { } inside the tags = here JavaScript begins, and its result is shown
      aria-label={t(active ? 'favorites.remove' : 'favorites.add', { name: zone.name })} // e.g. "Add IUS to favourites". aria-label = the name that screen readers say
      onClick={handleClick} // toggle. onClick = the function that runs after a click
    >{/* end of the opening tag: > ends the first tag of <button>; what follows stands inside it */}
      <span aria-hidden="true">{active ? '★' : '☆'}</span>{/* filled or empty star. <span> = a small piece inside a line. aria-hidden = screen readers skip it */}
    </button> // end of the button: </...> closes the tag with the same name
  ); // end of return: ) ends what return gives back, the semicolon ends the command
} // end of FavoriteButton: } ends the function FavoriteButton
