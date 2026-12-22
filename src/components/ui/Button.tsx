'use client';

import type { ButtonHTMLAttributes, Ref } from 'react';
import { useMagnetic } from '@/hooks/useMagnetic';
import styles from './Button.module.css';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  readonly variant?: 'primary' | 'secondary' | 'quiet';
  readonly size?: 'regular' | 'large';
  readonly ref?: Ref<HTMLButtonElement>;
}

export function Button({
  variant = 'secondary',
  size = 'regular',
  type = 'button',
  className,
  children,
  ...props
}: ButtonProps) {
  const classes = [styles.button, styles[variant], size === 'large' && styles.large, className];
  return (
    <button type={type} className={classes.filter(Boolean).join(' ')} data-morph="" {...props}>
      <span className={styles.shine} aria-hidden="true" />
      {children}
    </button>
  );
}

/** Appel à l'action principal : le bouton se penche vers le curseur qui approche. */
export function MagneticButton(props: Omit<ButtonProps, 'ref'>) {
  const ref = useMagnetic<HTMLButtonElement>();
  return <Button ref={ref} variant="primary" size="large" {...props} />;
}
