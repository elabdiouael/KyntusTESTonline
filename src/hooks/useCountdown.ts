'use client';

import { useEffect, useRef, useState } from 'react';

function remainingSeconds(endsAt: number): number {
  return Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
}

/**
 * Compte à rebours calé sur une heure de fin absolue : un onglet ralenti ou une mise en
 * veille ne le décale pas. `onExpire` n'est appelé qu'une fois.
 */
export function useCountdown(endsAt: number, onExpire?: () => void): number {
  const [seconds, setSeconds] = useState(() => remainingSeconds(endsAt));
  const onExpireRef = useRef(onExpire);

  useEffect(() => {
    onExpireRef.current = onExpire;
  });

  useEffect(() => {
    let expired = false;
    const tick = () => {
      const next = remainingSeconds(endsAt);
      setSeconds(next);
      if (next === 0 && !expired) {
        expired = true;
        clearInterval(timer);
        onExpireRef.current?.();
      }
    };
    const timer = setInterval(tick, 250);
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [endsAt]);

  return seconds;
}
