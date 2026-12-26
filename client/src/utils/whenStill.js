/**
 * whenStill.js - 2.4 move the map only when it is not already zooming.
 *
 * While Leaflet plays a zoom animation (about a quarter of a second), it
 * silently ignores every other request to move the map. Someone who taps a
 * zone right after opening the page would then never see that zone. So: wait
 * for the animation to end first. If several moves wait, only the last one
 * is done, because that is the one the user asked for most recently.
 */

const waiting = new WeakMap(); // map -> the move that waits for the end of its animation

/**
 * Do something with the map now, or right after the running zoom animation.
 * @param {object} map the Leaflet map
 * @param {Function} move moves the map (setView, fitBounds, ...)
 * @returns {Function} call it to cancel the move, if it is still waiting
 */
export function whenStill(map, move) { // used by the map page and the numbered circles
  const earlier = waiting.get(map); // a move that is still waiting
  if (earlier) map.off('zoomend', earlier); // the new one replaces it
  waiting.delete(map); // nothing waits any more
  if (!map._animatingZoom) { // Leaflet's own flag (it has no public one)
    move(); // no animation: do it now
    return () => {}; // nothing to cancel
  } // end of the check
  const run = () => { // when the animation has ended
    map.off('zoomend', run); // only once
    waiting.delete(map); // it no longer waits
    move(); // do it now
  }; // end of run
  waiting.set(map, run); // remember it
  map.on('zoomend', run); // Leaflet announces the end of the animation
  return () => { // cancel
    if (waiting.get(map) !== run) return; // already done or replaced
    map.off('zoomend', run); // stop waiting
    waiting.delete(map); // forget it
  }; // end of cancel
} // end of whenStill
