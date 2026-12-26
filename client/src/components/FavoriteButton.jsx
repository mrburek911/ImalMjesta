/**
 * FavoriteButton.jsx - 2.1 star button that adds or removes a favourite zone.
 * It is a toggle button: aria-pressed tells screen readers whether it is on.
 */
import { useI18n } from '../i18n/I18nContext.jsx'; // translations
import { useFavorites } from '../context/FavoritesContext.jsx'; // the favourites
import { useToast } from '../context/ToastContext.jsx'; // on-page messages

/**
 * @param {{zone: {id: number, name: string}, className?: string}} props the zone and extra CSS classes
 */
export default function FavoriteButton({ zone, className = '' }) { // used in lists and zone details
  const { t } = useI18n(); // translate function
  const { isFavorite, toggleFavorite } = useFavorites(); // favourites
  const showToast = useToast(); // show messages
  const active = isFavorite(zone.id); // is it a favourite now?

  function handleClick() { // runs on click
    toggleFavorite(zone.id); // add or remove
    showToast(t(active ? 'favorites.removed' : 'favorites.added', { name: zone.name }), 'success'); // confirmation
  } // end of handleClick

  return ( // what this component draws
    <button // the star
      type="button" // not a form submit
      className={`icon-button favorite-button${active ? ' is-active' : ''} ${className}`.trim()} // highlighted when active
      aria-pressed={active} // on/off for screen readers
      aria-label={t(active ? 'favorites.remove' : 'favorites.add', { name: zone.name })} // e.g. "Add IUS to favourites"
      onClick={handleClick} // toggle
    >{/* end of the opening tag */}
      <span aria-hidden="true">{active ? '★' : '☆'}</span>{/* filled or empty star */}
    </button> // end of the button
  ); // end of return
} // end of FavoriteButton
