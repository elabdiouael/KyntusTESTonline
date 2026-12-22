'use client';

import { useEffect } from 'react';

const MORPH = '[data-morph]';
const RELEASE_MS = 420;
const CANCEL_MS = 180;

/**
 * Équivalent tactile du survol. Au contact, l'élément touché et ses parents reçoivent
 * `data-touch`, que le CSS traite comme un survol, puis reprennent leur forme.
 */
export function useTouchMorph(): void {
  useEffect(() => {
    let active: HTMLElement[] = [];
    let timer = 0;

    const clear = () => {
      window.clearTimeout(timer);
      for (const element of active) delete element.dataset.touch;
      active = [];
    };
    const onDown = (event: PointerEvent) => {
      if (event.pointerType === 'mouse' || !(event.target instanceof Element)) return;
      clear();
      let element = event.target.closest<HTMLElement>(MORPH);
      while (element) {
        element.dataset.touch = '';
        active.push(element);
        element = element.parentElement?.closest<HTMLElement>(MORPH) ?? null;
      }
    };
    const releaseAfter = (delay: number) => () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(clear, delay);
    };
    const onUp = releaseAfter(RELEASE_MS);
    const onCancel = releaseAfter(CANCEL_MS);

    const options = { passive: true, capture: true } as const;
    document.addEventListener('pointerdown', onDown, options);
    document.addEventListener('pointerup', onUp, options);
    document.addEventListener('pointercancel', onCancel, options);
    return () => {
      clear();
      document.removeEventListener('pointerdown', onDown, options);
      document.removeEventListener('pointerup', onUp, options);
      document.removeEventListener('pointercancel', onCancel, options);
    };
  }, []);
}

/** Sans souris, l'élément `data-morph-scroll` qui passe au centre de l'écran prend sa forme. */
export function useScrollMorph(): void {
  useEffect(() => {
    if (!window.matchMedia('(hover: none)').matches) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) {
          target.toggleAttribute('data-near', isIntersecting);
        }
      },
      { rootMargin: '-46% 0px -46% 0px' },
    );
    document.querySelectorAll('[data-morph-scroll]').forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, []);
}
