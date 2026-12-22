'use client';

import { useCallback, useEffect, useRef, type PointerEvent } from 'react';

interface TiltHandlers<T extends HTMLElement> {
  readonly onPointerEnter: (event: PointerEvent<T>) => void;
  readonly onPointerMove: (event: PointerEvent<T>) => void;
  readonly onPointerLeave: (event: PointerEvent<T>) => void;
}

/**
 * Inclinaison 3D et reflet qui suit le curseur ou le doigt. Les valeurs sont écrites dans des variables
 * CSS, une fois par image au plus : aucun rendu React pendant le mouvement.
 */
export function useTilt<T extends HTMLElement>(maxDegrees = 6): TiltHandlers<T> {
  const rect = useRef<DOMRect | null>(null);
  const frame = useRef(0);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const onPointerMove = useCallback(
    (event: PointerEvent<T>) => {
      const box = rect.current;
      if (!box) return;
      const element = event.currentTarget;
      const x = event.clientX - box.left;
      const y = event.clientY - box.top;
      cancelAnimationFrame(frame.current);
      frame.current = requestAnimationFrame(() => {
        const { style } = element;
        style.setProperty('--ry', `${((x / box.width - 0.5) * 2 * maxDegrees).toFixed(2)}deg`);
        style.setProperty('--rx', `${((0.5 - y / box.height) * 2 * maxDegrees).toFixed(2)}deg`);
        style.setProperty('--mx', `${x.toFixed(1)}px`);
        style.setProperty('--my', `${y.toFixed(1)}px`);
      });
    },
    [maxDegrees],
  );

  const onPointerEnter = useCallback((event: PointerEvent<T>) => {
    rect.current = event.currentTarget.getBoundingClientRect();
    event.currentTarget.dataset.tilting = '';
    event.currentTarget.style.setProperty('--lit', '1');
    // Au doigt, il n'y a souvent aucun déplacement : la carte s'incline dès le contact.
    onPointerMove(event);
  }, [onPointerMove]);

  const onPointerLeave = useCallback((event: PointerEvent<T>) => {
    cancelAnimationFrame(frame.current);
    rect.current = null;
    const element = event.currentTarget;
    delete element.dataset.tilting;
    element.style.setProperty('--rx', '0deg');
    element.style.setProperty('--ry', '0deg');
    element.style.setProperty('--lit', '0');
  }, []);

  return { onPointerEnter, onPointerMove, onPointerLeave };
}
