'use client';

import { memo } from 'react';
import { EXAM_CONFIG } from '@/config/exam';
import { useCountdown } from '@/hooks/useCountdown';
import { formatClock } from '@/lib/format';
import styles from './CountdownRing.module.css';

interface CountdownRingProps {
  readonly endsAt: number;
  readonly onExpire: () => void;
}

const RADIUS = 20;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const TOTAL_SECONDS = EXAM_CONFIG.durationMinutes * 60;
/** Seuils annoncés aux lecteurs d'écran : une annonce par seconde serait inutilisable. */
const ANNOUNCED = new Set([900, 300, 60, 10]);

/** Isolé dans son propre composant : seul le chronomètre se rend à chaque seconde. */
export const CountdownRing = memo(function CountdownRing({ endsAt, onExpire }: CountdownRingProps) {
  const seconds = useCountdown(endsAt, onExpire);
  const ratio = Math.min(1, seconds / TOTAL_SECONDS);
  const level =
    seconds <= EXAM_CONFIG.criticalSeconds
      ? 'critical'
      : seconds <= EXAM_CONFIG.warningSeconds
        ? 'warning'
        : 'calm';

  return (
    <div className={styles.timer} data-morph="" data-level={level} role="timer" aria-label="Temps restant">
      <span className={styles.dial} aria-hidden="true">
        <svg viewBox="0 0 44 44" fill="none" strokeWidth="3.5" strokeLinecap="round">
          <circle className={styles.track} cx="22" cy="22" r={RADIUS} />
          <circle
            className={styles.arc}
            cx="22"
            cy="22"
            r={RADIUS}
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={CIRCUMFERENCE * (1 - ratio)}
          />
        </svg>
        <span className={styles.hand} />
      </span>
      <span className={styles.digits}>
        {/* Une case par caractère : le texte ne tremble pas quand les chiffres changent. */}
        {Array.from(formatClock(seconds), (char, index) => (
          <span key={index} data-colon={char === ':' || undefined}>
            {char}
          </span>
        ))}
      </span>
      <span className="visually-hidden" aria-live="assertive">
        {ANNOUNCED.has(seconds) ? `Il reste ${formatClock(seconds)}` : ''}
      </span>
    </div>
  );
});
