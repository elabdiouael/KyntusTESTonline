'use client';

import type { CSSProperties, ReactNode } from 'react';
import { useTilt } from '@/hooks/useTilt';
import surfaces from '@/styles/surfaces.module.css';

interface TiltCardProps {
  readonly as?: 'div' | 'section' | 'aside';
  readonly 'aria-labelledby'?: string;
  readonly children: ReactNode;
  readonly className?: string;
  readonly style?: CSSProperties;
  readonly maxDegrees?: number;
  /** Sans souris, prend sa forme de survol au centre de l'écran. */
  readonly scrollMorph?: boolean;
}

export function TiltCard({
  as: Tag = 'div',
  children,
  className,
  maxDegrees,
  scrollMorph,
  ...rest
}: TiltCardProps) {
  const tilt = useTilt<HTMLElement>(maxDegrees);
  return (
    <Tag
      className={`${surfaces.tilt} ${className ?? ''}`}
      data-morph=""
      data-morph-scroll={scrollMorph ? '' : undefined}
      {...rest}
      {...tilt}
    >
      <span className={surfaces.sheen} aria-hidden="true" />
      {children}
    </Tag>
  );
}
