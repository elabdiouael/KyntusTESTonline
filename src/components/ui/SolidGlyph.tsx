import type { CSSProperties } from 'react';
import type { Tier } from '@/config/exam';
import { SOLID_FACES } from '@/data/solids';
import styles from './SolidGlyph.module.css';

type Tone = 'blue' | 'pale' | 'light';

interface SolidGlyphProps {
  readonly solid: Tier['solid'];
  readonly size?: number;
  readonly tone?: Tone;
  readonly className?: string;
}

const FILL: Readonly<Record<Tone, (light: number) => string>> = {
  blue: (light) => `hsl(221 100% ${Math.round(38 + light * 52)}%)`,
  pale: (light) => `hsl(218 72% ${Math.round(80 + light * 15)}%)`,
  light: (light) => `hsl(214 100% ${Math.round(74 + light * 26)}%)`,
};

/** Vecteur du centre du solide vers le centre de la face : la direction d'éclatement. */
function burst(points: string): CSSProperties {
  const values = points.split(/[\s,]+/).map(Number);
  const xs = values.filter((_, index) => index % 2 === 0);
  const ys = values.filter((_, index) => index % 2 === 1);
  const offset = (axis: readonly number[]) =>
    ((axis.reduce((sum, value) => sum + value, 0) / axis.length - 24) * 0.3).toFixed(2);
  return { '--fx': `${offset(xs)}px`, '--fy': `${offset(ys)}px` } as CSSProperties;
}

/** Solide de Platon facetté, éclairé depuis le haut à gauche. Purement décoratif. */
export function SolidGlyph({ solid, size = 20, tone = 'blue', className }: SolidGlyphProps) {
  return (
    <svg
      className={className ? `${styles.glyph} ${className}` : styles.glyph}
      width={size}
      height={size}
      viewBox="0 0 48 48"
      aria-hidden="true"
      focusable="false"
    >
      {SOLID_FACES[solid].map((face) => (
        <polygon
          key={face.points}
          points={face.points}
          style={burst(face.points)}
          fill={FILL[tone](face.light)}
          stroke="#fff"
          strokeWidth={size > 40 ? 0.4 : 0.9}
          strokeLinejoin="round"
        />
      ))}
    </svg>
  );
}
