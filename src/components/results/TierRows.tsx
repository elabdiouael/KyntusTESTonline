import { SolidGlyph } from '@/components/ui/SolidGlyph';
import { TIERS } from '@/config/exam';
import type { TierScore } from '@/lib/scoring';
import styles from './Results.module.css';

interface TierRowsProps {
  readonly scores: readonly TierScore[];
  readonly highlightedTier: number | null;
  readonly onHighlightTier: (tier: number | null) => void;
}

/** Une case par question, dans l'ordre du test. Le survol soulève la colonne 3D associée. */
export function TierRows({ scores, highlightedTier, onHighlightTier }: TierRowsProps) {
  return (
    <ul className={styles.tierRows}>
      {scores.map((score) => {
        const tierIndex = TIERS.findIndex((tier) => tier.difficulty === score.difficulty);
        const tier = TIERS[tierIndex]!;
        return (
          <li
            key={score.difficulty}
            className={styles.tierRow}
            data-morph=""
            data-morph-scroll=""
            data-active={highlightedTier === tierIndex || undefined}
            onPointerEnter={() => onHighlightTier(tierIndex)}
            onPointerLeave={() => onHighlightTier(null)}
          >
            <SolidGlyph solid={tier.solid} size={30} />
            <span className={styles.tierName}>{score.difficulty}</span>
            <span className={styles.tierCells} aria-hidden="true">
              {score.outcomes.map((outcome, index) => (
                <span key={index} className={styles.tierCell} data-outcome={outcome} />
              ))}
            </span>
            <span className={styles.tierScore}>
              {score.correct}/{score.total}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
