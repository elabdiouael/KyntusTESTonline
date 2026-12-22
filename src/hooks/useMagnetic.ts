'use client';

import { useEffect, useRef, type RefObject } from 'react';

/**
 * Attire l'élément vers le curseur dès qu'il s'en approche. Le retour est assuré par la
 * transition CSS de l'élément. Inactif au tactile et si l'utilisateur réduit les animations.
 */
export function useMagnetic<T extends HTMLElement>(
  strength = 0.22,
  radius = 90,
): RefObject<T | null> {
  const ref = useRef<T>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const allowed = window.matchMedia(
      '(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)',
    );
    if (!allowed.matches) return;

    let frame = 0;
    let pulled = false;
    let offsetX = 0;
    let offsetY = 0;

    const move = (dx: number, dy: number) => {
      offsetX = dx;
      offsetY = dy;
      element.style.setProperty('--pull-x', `${dx.toFixed(1)}px`);
      element.style.setProperty('--pull-y', `${dy.toFixed(1)}px`);
    };

    const onPointerMove = (event: globalThis.PointerEvent) => {
      const { clientX, clientY } = event;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const box = element.getBoundingClientRect();
        // On retire le déplacement en cours pour raisonner sur la position de repos.
        const left = box.left - offsetX;
        const top = box.top - offsetY;
        const dx = clientX - (left + box.width / 2);
        const dy = clientY - (top + box.height / 2);
        const near =
          Math.abs(dx) < box.width / 2 + radius && Math.abs(dy) < box.height / 2 + radius;
        if (near) {
          pulled = true;
          move(dx * strength * 0.5, dy * strength);
        } else if (pulled) {
          pulled = false;
          move(0, 0);
        }
      });
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', onPointerMove);
    };
  }, [radius, strength]);

  return ref;
}
