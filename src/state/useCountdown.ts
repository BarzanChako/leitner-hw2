import { useEffect, useRef, useState } from 'react';
import { getRemainingMs, isTimeUp } from '../logic/timer';

const TICK_MS = 250;

function isPageVisible(): boolean {
  return document.visibilityState === 'visible';
}

/**
 * Counts down `durationMs` from the moment the component is visible on screen.
 * The deadline is a timestamp; every tick (and every return to the tab) recomputes the
 * remaining time from Date.now(), so throttled or missed ticks don't matter.
 * If the component mounts while the tab is hidden, the deadline is set when the tab
 * becomes visible. `onExpire` runs at most once per mount. Returns the remaining ms.
 */
export function useCountdown(durationMs: number, onExpire: () => void): number {
  const [deadline, setDeadline] = useState<number | null>(() =>
    isPageVisible() ? Date.now() + durationMs : null,
  );
  const [remainingMs, setRemainingMs] = useState(durationMs);
  const onExpireRef = useRef(onExpire);

  useEffect(() => {
    onExpireRef.current = onExpire;
  }, [onExpire]);

  // Not visible yet: start the deadline when the tab becomes visible.
  useEffect(() => {
    if (deadline !== null) return;
    const onVisibilityChange = () => {
      if (isPageVisible()) setDeadline(Date.now() + durationMs);
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, [deadline, durationMs]);

  // Running: recompute from the deadline on every tick and when the tab comes back.
  useEffect(() => {
    if (deadline === null) return;
    let expired = false;
    const tick = () => {
      const remaining = getRemainingMs(deadline, Date.now());
      setRemainingMs(remaining);
      if (!expired && isTimeUp(remaining)) {
        expired = true;
        window.clearInterval(intervalId);
        onExpireRef.current();
      }
    };
    const intervalId = window.setInterval(tick, TICK_MS);
    const onVisibilityChange = () => {
      if (isPageVisible()) tick();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [deadline]);

  return remainingMs;
}
