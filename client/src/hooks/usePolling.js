/**
 * Call `callback` every `intervalMs` while the tab is visible, and once
 * right away when the tab becomes visible again (no polling in background
 * tabs). The latest callback is always used, so it may change every render.
 */
import { useEffect, useRef } from 'react';

export default function usePolling(callback, intervalMs) {
  const saved = useRef(callback);

  useEffect(() => {
    saved.current = callback;
  }, [callback]);

  useEffect(() => {
    const tick = () => {
      if (!document.hidden) saved.current();
    };
    const id = setInterval(tick, intervalMs);
    const onVisible = () => {
      if (!document.hidden) saved.current();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [intervalMs]);
}
