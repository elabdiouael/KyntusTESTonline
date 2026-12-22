'use client';

import { Check } from 'lucide-react';
import type { KeyboardEvent, Ref } from 'react';
import { RichText } from '@/components/ui/RichText';
import { useTilt } from '@/hooks/useTilt';
import surfaces from '@/styles/surfaces.module.css';
import styles from './OptionCard.module.css';

interface OptionCardProps {
  readonly position: number;
  readonly text: string;
  readonly selected: boolean;
  /** Une seule option est atteignable par Tab ; ↑ et ↓ parcourent les autres. */
  readonly tabbable: boolean;
  readonly onSelect: () => void;
  readonly onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => void;
  readonly ref?: Ref<HTMLButtonElement>;
}

export function OptionCard({
  position,
  text,
  selected,
  tabbable,
  onSelect,
  onKeyDown,
  ref,
}: OptionCardProps) {
  const tilt = useTilt<HTMLButtonElement>(2.4);

  return (
    <button
      ref={ref}
      type="button"
      role="radio"
      aria-checked={selected}
      tabIndex={tabbable ? 0 : -1}
      className={styles.option}
      data-morph=""
      onClick={onSelect}
      onKeyDown={onKeyDown}
      {...tilt}
    >
      <span className={surfaces.sheen} aria-hidden="true" />
      <span className={styles.selection} aria-hidden="true" />
      <span className={styles.key} aria-hidden="true">
        {position}
      </span>
      <span className={styles.text}>
        <RichText text={text} />
      </span>
      <span className={styles.check} aria-hidden="true">
        <Check size={15} strokeWidth={3} />
      </span>
    </button>
  );
}
