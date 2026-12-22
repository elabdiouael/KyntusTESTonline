'use client';

import { animate, useReducedMotion } from 'framer-motion';
import { useEffect, useRef } from 'react';

/** Compte jusqu'au score. Le texte est écrit directement : aucun rendu React par image. */
export function ScoreCounter({ value, className }: { readonly value: number; readonly className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    // On modifie le nœud texte créé par React, sans le remplacer.
    const text = ref.current?.firstChild;
    if (!text || reducedMotion) return;
    const controls = animate(0, value, {
      duration: 1.5,
      delay: 0.35,
      ease: [0.19, 1, 0.22, 1],
      onUpdate: (latest) => {
        text.nodeValue = String(Math.round(latest));
      },
    });
    text.nodeValue = '0';
    return () => {
      controls.stop();
      text.nodeValue = String(value);
    };
  }, [reducedMotion, value]);

  return (
    <span className={className}>
      <span className="visually-hidden">{value}</span>
      <span ref={ref} aria-hidden="true">
        {value}
      </span>
    </span>
  );
}
