'use client';

import { ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { EXAM_CONFIG } from '@/config/exam';
import { useCountdown } from '@/hooks/useCountdown';
import type { Breach } from '@/hooks/useExamLockdown';
import { formatClock, formatTimeOfDay } from '@/lib/format';
import type { IncidentKind } from '@/types/exam';
import styles from './SecurityShield.module.css';

interface SecurityShieldProps {
  readonly breach: Breach;
  readonly violations: number;
  readonly endsAt: number;
  readonly error: string | null;
  readonly onResume: () => void;
}

const WHAT_HAPPENED: Readonly<Record<IncidentKind, string>> = {
  'fullscreen-exit': 'Vous avez quitté le plein écran',
  'tab-hidden': 'Vous avez changé d’onglet',
  'window-blur': 'Vous êtes passé à une autre application',
  'page-reload': 'La page a été rechargée',
};

const TITLE: Readonly<Record<IncidentKind, string>> = {
  'fullscreen-exit': 'Mode plein écran obligatoire',
  'tab-hidden': 'Changement d’onglet enregistré',
  'window-blur': 'Sortie de la fenêtre enregistrée',
  'page-reload': 'Rechargement enregistré',
};

/** Aucune issue par Échap ou par un clic à côté : seul le bouton rouvre le test. */
export function SecurityShield({
  breach,
  violations,
  endsAt,
  error,
  onResume,
}: SecurityShieldProps) {
  const seconds = useCountdown(endsAt);
  const { maxViolations } = EXAM_CONFIG;
  const remaining = maxViolations - violations;

  return (
    <Dialog
      variant="shield"
      title={TITLE[breach.kind]}
      illustration={
        <span className={styles.emblem} aria-hidden="true">
          <ShieldAlert size={32} />
        </span>
      }
      actions={
        <Button variant="primary" size="large" className={styles.resume} onClick={onResume} data-autofocus>
          {breach.needsFullscreen ? 'Reprendre le test en plein écran' : 'Reprendre le test'}
        </Button>
      }
    >
      <p>
        {WHAT_HAPPENED[breach.kind]} à {formatTimeOfDay(breach.at)}. Les questions restent masquées
        tant que vous n’avez pas cliqué pour reprendre. Il vous reste{' '}
        <span className={styles.clock}>{formatClock(seconds)}</span>.
      </p>
      <div className={styles.strikes}>
        <span className={styles.pips} aria-hidden="true">
          {Array.from({ length: maxViolations }, (_, index) => (
            <i key={index} data-on={index < violations || undefined} />
          ))}
        </span>
        <span>
          Violation {violations} sur {maxViolations}.{' '}
          {remaining === 1
            ? 'La prochaine arrêtera le test.'
            : `Le test s’arrête à ${maxViolations}.`}
        </span>
      </div>
      {error ? (
        <p className={styles.error} role="alert">
          {error}
        </p>
      ) : null}
    </Dialog>
  );
}
