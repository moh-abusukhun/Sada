import { useEffect, useRef, useState } from 'react';
import { remainingMs } from '../domain/timer';

/**
 * Milliseconds left until `endsAt`, refreshed twice a second. `onEnd` fires
 * once when a timer that was seen running reaches zero (not for a timer that
 * had already ended before this screen opened, e.g. after a restart).
 * `totalMs` caps the first reading so a fresh timer never shows more than its length.
 */
export function useCountdown(endsAt: number | null, totalMs: number, onEnd?: () => void): number {
  const [now, setNow] = useState(() => Date.now());
  const onEndRef = useRef(onEnd);
  useEffect(() => {
    onEndRef.current = onEnd;
  });

  useEffect(() => {
    if (endsAt == null) return;
    let running = endsAt > Date.now();
    const id = setInterval(() => {
      const n = Date.now();
      setNow(n);
      if (n >= endsAt) {
        clearInterval(id);
        if (running) {
          running = false;
          onEndRef.current?.();
        }
      }
    }, 500);
    return () => clearInterval(id);
  }, [endsAt]);

  return Math.min(totalMs, remainingMs(endsAt, now));
}
