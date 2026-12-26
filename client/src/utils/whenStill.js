/**
 * whenStill.js - 2.4 move the map only when it is not already zooming.
 *
 * While Leaflet plays a zoom animation (about a quarter of a second), it
 * silently ignores every other request to move the map. Someone who taps a
 * zone right after opening the page would then never see that zone. So: wait
 * for the animation to end first. If several moves wait, only the last one
 * is done, because that is the one the user asked for most recently.
 *
 * Uses: no other file of the project
 * Used by: client/src/components/ZoneLayer.jsx, client/src/pages/MapPage.jsx,
 *    tests/unit/client-utils.test.js
 */

const waiting = new WeakMap(); // WeakMap = like a Map, but it forgets a map that no longer exists, so no memory is wasted. new = make a new object of this kind. const = a name whose value is set once

/**
 * Do something with the map now, or right after the running zoom animation.
 * @param {object} map the Leaflet map
 * @param {Function} move moves the map (setView, fitBounds, ...)
 * @returns {Function} call it to cancel the move, if it is still waiting
 * Used by: client/src/components/ZoneLayer.jsx, client/src/pages/MapPage.jsx,
 *    tests/unit/client-utils.test.js
 */
export function whenStill(map, move) { // move is a function; it is called now or a moment later. export = other files may import it
  const earlier = waiting.get(map); // undefined if nothing is waiting
  if (earlier) map.off('zoomend', earlier); // off = stop listening; only the newest wish counts. if (condition) = do it only when the condition is true
  waiting.delete(map); // the old one is forgotten
  if (!map._animatingZoom) { // true only during the animation. The "_" says that it is an inner part of Leaflet; there is no official way to ask. ! = not
    move(); // the map stands still: do it at once
    return () => {}; // () => {} = a function that does nothing, so the caller can always call the result. (x) => y = a short function: it gets x and gives back y. return = the result of the function
  } // end of the check: } ends the "if" part
  const run = () => { // this function waits for its turn
    map.off('zoomend', run); // stop listening, otherwise it would run again after every zoom
    waiting.delete(map); // nothing is waiting any more
    move(); // now the map listens to us
  }; // end of run: } ends the function, the semicolon ends the command
  waiting.set(map, run); // so that a newer wish can find and replace it
  map.on('zoomend', run); // on = listen; 'zoomend' comes when the zoom animation is over
  return () => { // the caller gets a function with which it can call the whole thing off
    if (waiting.get(map) !== run) return; // already done, or replaced by a newer one. !== = is not the same
    map.off('zoomend', run); // stop listening
    waiting.delete(map); // forget it
  }; // end of cancel: } ends the function, the semicolon ends the command
} // end of whenStill: } ends the function whenStill
