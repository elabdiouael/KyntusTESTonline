import { Button } from '@/components/ui/Button';
import { SolidGlyph } from '@/components/ui/SolidGlyph';
import { EXAM_CONFIG } from '@/config/exam';
import { plural } from '@/lib/format';
import { CountdownRing } from './CountdownRing';
import styles from './TopBar.module.css';

interface TopBarProps {
  readonly candidate: string;
  readonly violations: number;
  readonly fullscreenEnforced: boolean;
  readonly endsAt: number;
  readonly onExpire: () => void;
  readonly onRequestFinish: () => void;
}

export function TopBar({
  candidate,
  violations,
  fullscreenEnforced,
  endsAt,
  onExpire,
  onRequestFinish,
}: TopBarProps) {
  const lockLabel = fullscreenEnforced
    ? 'Mode verrouillé actif'
    : 'Mode verrouillé actif, sans plein écran';

  return (
    <header className={styles.bar} data-morph="">
      <div className={styles.candidate} data-morph="">
        <SolidGlyph solid="icosahedron" size={24} />
        <span>{candidate}</span>
      </div>

      <div className={styles.status}>
        <span className={`${styles.pill} ${styles.locked}`} data-morph="" title={lockLabel}>
          <span className={styles.beacon} aria-hidden="true" />
          <span className={styles.lockedText}>{lockLabel}</span>
        </span>
        <span
          className={`${styles.pill} ${styles.violations}`}
          data-morph=""
          data-count={violations > 0 ? 'some' : 'none'}
          role="status"
          aria-label={`${plural(violations, 'violation')} sur ${EXAM_CONFIG.maxViolations}`}
        >
          <span className={styles.pips} aria-hidden="true">
            {Array.from({ length: EXAM_CONFIG.maxViolations }, (_, index) => (
              <i key={index} data-on={index < violations || undefined} />
            ))}
          </span>
          <span className={styles.violationsText}>{plural(violations, 'violation')}</span>
        </span>
      </div>

      <div className={styles.right}>
        <CountdownRing endsAt={endsAt} onExpire={onExpire} />
        <Button onClick={onRequestFinish}>Fin de test</Button>
      </div>
    </header>
  );
}
