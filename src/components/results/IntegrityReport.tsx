import { ShieldAlert, ShieldCheck } from 'lucide-react';
import { TiltCard } from '@/components/ui/TiltCard';
import { EXAM_CONFIG } from '@/config/exam';
import { INCIDENT_LABEL, formatDuration, formatTimeOfDay, plural } from '@/lib/format';
import type { ExamSession } from '@/types/exam';
import styles from './Results.module.css';

export function IntegrityReport({ session }: { readonly session: ExamSession }) {
  const { incidents, blockedInputs, fullscreenEnforced, finishReason } = session;
  const clean = incidents.length === 0;

  return (
    <TiltCard
      as="section"
      maxDegrees={1.2}
      className={`${styles.card} ${styles.integrity}`}
      aria-labelledby="integrite"
    >
      <div className={styles.verified}>
        <span className={styles.seal} data-tone={clean ? 'ok' : 'alert'} aria-hidden="true">
          {clean ? <ShieldCheck size={28} /> : <ShieldAlert size={28} />}
        </span>
        <div>
          <h2 id="integrite">
            {clean ? 'Intégrité vérifiée' : `${plural(incidents.length, 'violation')} pendant le test`}
          </h2>
          <p>
            {clean
              ? 'Aucune sortie de l’écran de test, du début à la fin.'
              : finishReason === 'violations'
                ? `La limite de ${EXAM_CONFIG.maxViolations} violations a été atteinte : le test s’est arrêté automatiquement.`
                : `La limite était de ${EXAM_CONFIG.maxViolations} violations.`}
          </p>
        </div>
      </div>

      {clean ? null : (
        <ol className={styles.timeline}>
          {incidents.map((incident) => (
            <li key={incident.id} className={styles.event} data-morph="" data-morph-scroll="">
              <time dateTime={new Date(incident.at).toISOString()}>
                {formatTimeOfDay(incident.at)}
              </time>
              <strong>{INCIDENT_LABEL[incident.kind]}</strong>
              <span>
                Question {incident.questionIndex + 1}
                {incident.durationMs === undefined
                  ? ''
                  : `, ${formatDuration(incident.durationMs)} d’absence`}
              </span>
            </li>
          ))}
        </ol>
      )}

      {blockedInputs > 0 || !fullscreenEnforced ? (
        <p className={styles.footnote} data-morph="text">
          {fullscreenEnforced
            ? ''
            : 'Ce navigateur ne propose pas le plein écran : seuls les changements d’onglet et de fenêtre ont été surveillés. '}
          {blockedInputs > 0
            ? `${plural(blockedInputs, 'raccourci bloqué', 'raccourcis bloqués')} (copie, clic droit, actualisation…), sans effet sur le nombre de violations.`
            : ''}
        </p>
      ) : null}
    </TiltCard>
  );
}
