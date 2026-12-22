'use client';

import type { CSSProperties, ReactNode } from 'react';
import { useTilt } from '@/hooks/useTilt';
import surfaces from '@/styles/surfaces.module.css';

interface TiltCardProps {
  readonly children: ReactNode;
  readonly className?: string;
  readonly style?: CSSProperties;
  readonly maxDegrees?: number;
}

export function TiltCard({ children, className, style, maxDegrees }: TiltCardProps) {
  const tilt = useTilt<HTMLDivElement>(maxDegrees);
  return (
    <div className={`${surfaces.tilt} ${className ?? ''}`} style={style} {...tilt}>
      <span className={surfaces.sheen} aria-hidden="true" />
      {children}
    </div>
  );
}
