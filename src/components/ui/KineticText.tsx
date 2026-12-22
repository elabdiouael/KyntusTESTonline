'use client';

import { Fragment, useEffect, useRef, type PointerEvent } from 'react';
import styles from './KineticText.module.css';

interface Center {
  readonly element: HTMLElement;
  readonly x: number;
  readonly y: number;
}

/**
 * Titre dont les lettres s'étirent à l'approche du curseur ou du doigt. Les positions sont
 * mesurées une fois à l'entrée ; ensuite, seule la variable --p de chaque lettre change.
 */
export function KineticText({ text }: { readonly text: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const centers = useRef<readonly Center[]>([]);
  const reach = useRef(1);
  const frame = useRef(0);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const update = (x: number, y: number) => {
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      for (const center of centers.current) {
        const distance = Math.hypot(center.x - x, center.y - y);
        const near = Math.max(0, 1 - distance / reach.current);
        // Courbe en S : la vague n'a pas de bord visible.
        center.element.style.setProperty('--p', (near * near * (3 - 2 * near)).toFixed(3));
      }
    });
  };

  const onPointerEnter = (event: PointerEvent<HTMLSpanElement>) => {
    const root = event.currentTarget;
    root.dataset.live = '';
    reach.current = Math.max(56, parseFloat(getComputedStyle(root).fontSize) * 2.1);
    centers.current = Array.from(root.querySelectorAll<HTMLElement>('[data-letter]'), (element) => {
      const box = element.getBoundingClientRect();
      return { element, x: box.left + box.width / 2, y: box.top + box.height / 2 };
    });
    update(event.clientX, event.clientY);
  };

  const onPointerLeave = () => {
    cancelAnimationFrame(frame.current);
    if (ref.current) delete ref.current.dataset.live;
    for (const { element } of centers.current) element.style.setProperty('--p', '0');
  };

  return (
    <span
      ref={ref}
      className={styles.kinetic}
      data-interactive=""
      onPointerEnter={onPointerEnter}
      onPointerMove={(event) => update(event.clientX, event.clientY)}
      onPointerLeave={onPointerLeave}
    >
      <span className="visually-hidden">{text}</span>
      <span aria-hidden="true">
        {text.split(' ').map((word, wordIndex) => (
          <Fragment key={wordIndex}>
            {wordIndex > 0 ? ' ' : null}
            <span className={styles.word}>
              {Array.from(word, (letter, index) => (
                <span key={index} className={styles.letter} data-letter="">
                  {letter}
                </span>
              ))}
            </span>
          </Fragment>
        ))}
      </span>
    </span>
  );
}
