import { useEffect, useRef, useState } from 'react';

export function useInactivityLock(timeoutMinutes = 15, enabled = true) {
  const [locked, setLocked] = useState(false);
  const timerRef = useRef<number | null>(null);

  const resetTimer = () => {
    if (!enabled) return;
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      setLocked(true);
    }, timeoutMinutes * 60 * 1000);
  };

  useEffect(() => {
    if (!enabled) return;
    const events = ['mousemove', 'keydown', 'click', 'scroll'];
    events.forEach((ev) => window.addEventListener(ev, resetTimer));
    resetTimer();
    return () => {
      events.forEach((ev) => window.removeEventListener(ev, resetTimer));
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, [timeoutMinutes, enabled]);

  return { locked, setLocked };
}
