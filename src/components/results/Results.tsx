'use client';

import { AnimatePresence } from 'framer-motion';
import * as m from 'framer-motion/m';
import { RotateCcw } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { SceneAnchor } from '@/components/scene/SceneAnchor';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { KineticText } from '@/components/ui/KineticText';
import { TiltCard } from '@/components/ui/TiltCard';
import { Wordmark } from '@/components/ui/Wordmark';
import { EXAM_CONFIG } from '@/config/exam';
import { useScrollMorph } from '@/hooks/useMorphInput';
import type { SyncStatus } from '@/hooks/useAttemptSync';
import { FINISH_LABEL, formatDate, formatDuration, plural } from '@/lib/format';
import { describeScore, type ExamScore } from '@/lib/scoring';
import type { ExamSession } from '@/types/exam';
import { IntegrityReport } from './IntegrityReport';
import { ReviewList } from './ReviewList';
import { ScoreCounter } from './ScoreCounter';
import { TierRows } from './TierRows';
import styles from './Results.module.css';

interface ResultsProps {
  readonly session: ExamSession;
  readonly score: ExamScore;
  readonly syncStatus: SyncStatus;
  readonly onRetrySync: () => void;
  readonly highlightedTier: number | null;
  readonly onHighlightTier: (tier: number | null) => void;
  readonly onRetake: () => void;
}

const SYNC_TEXT: Readonly<Record<Exclude<SyncStatus, 'idle'>, string>> = {
  sending: 'Envoi au recruteur en cours. Gardez cette page ouverte.',
  sent: 'Vos résultats ont été transmis au recruteur.',
  failed: 'L’envoi au recruteur a échoué. Vérifiez votre connexion, puis réessayez.',
};

export function Results({
  session,
  score,
  syncStatus,
  onRetrySync,
  highlightedTier,
  onHighlightTier,
  onRetake,
}: ResultsProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [confirmingRetake, setConfirmingRetake] = useState(false);
  useScrollMorph();
  const cancelRetake = useCallback(() => setConfirmingRetake(false), []);

  const startedAt = session.startedAt ?? 0;
  const finishedAt = session.finishedAt ?? startedAt;
  const elapsed = finishedAt - startedAt;
  const answered = score.total - score.unanswered;
  const finishReason = session.finishReason ?? 'submitted';

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    headingRef.current?.focus({ preventScroll: true });
  }, []);

  return (
    <>
      <m.main
        className={styles.page}
        inert={confirmingRetake}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0, transition: { duration: 0.2 } }}
        transition={{ duration: 0.5 }}
      >
        <section className={styles.hero} aria-labelledby="titre-resultats">
          <header className={styles.brand}>
            <Wordmark />
          </header>
          <div className={styles.summary}>
            <h1 id="titre-resultats" ref={headingRef} className={styles.name} tabIndex={-1}>
              <KineticText text={`${session.candidate}, voici vos résultats`} />
            </h1>
            <p className={styles.finish} data-morph="text" data-reason={finishReason}>
              {FINISH_LABEL[finishReason]}, le {formatDate(finishedAt)}
            </p>
            <p className={styles.score} data-morph="">
              <ScoreCounter value={score.correct} className={styles.scoreValue} />
              <span className={styles.scoreTotal}>sur {score.total}</span>
            </p>
            <p className={styles.verdict} data-morph="text">
              {score.percent} % de bonnes réponses. {describeScore(score.percent)}
            </p>
            <p className={styles.sync} data-status={syncStatus} role="status">
              {syncStatus === 'idle' ? null : SYNC_TEXT[syncStatus]}
            </p>
            <div className={styles.actions}>
              {syncStatus === 'failed' ? (
                <Button variant="primary" onClick={onRetrySync}>
                  Renvoyer mes résultats
                </Button>
              ) : null}
              <Button
                variant="primary"
                onClick={() => document.getElementById('correction')?.scrollIntoView()}
              >
                Voir la correction
              </Button>
              <Button onClick={() => setConfirmingRetake(true)}>
                <RotateCcw size={17} aria-hidden="true" />
                Refaire le test
              </Button>
            </div>
          </div>
          <SceneAnchor className={styles.anchor} />
        </section>

        <div className={styles.analysis}>
          <TiltCard as="section" maxDegrees={2} className={`${styles.card} ${styles.java}`} aria-labelledby="score-java">
            <div className={styles.cardHead}>
              <h2 id="score-java">Algorithmique Java</h2>
              <p className={styles.cardFigure}>
                {score.java.correct}
                <small> / {score.java.total}</small>
              </p>
            </div>
            <TierRows
              scores={score.tiers.filter((tier) => tier.difficulty !== 'Frontend')}
              highlightedTier={highlightedTier}
              onHighlightTier={onHighlightTier}
            />
          </TiltCard>

          <div className={styles.side}>
            <TiltCard as="section" maxDegrees={2} className={styles.card} aria-labelledby="score-frontend">
              <div className={styles.cardHead}>
                <h2 id="score-frontend">Frontend</h2>
                <p className={styles.cardFigure}>
                  {score.frontend.correct}
                  <small> / {score.frontend.total}</small>
                </p>
              </div>
              <TierRows
                scores={score.tiers.filter((tier) => tier.difficulty === 'Frontend')}
                highlightedTier={highlightedTier}
                onHighlightTier={onHighlightTier}
              />
            </TiltCard>
            <TiltCard as="section" maxDegrees={2} className={styles.card} aria-labelledby="temps">
              <div className={styles.cardHead}>
                <h2 id="temps">Temps passé</h2>
                <p className={styles.cardFigure}>{formatDuration(elapsed)}</p>
              </div>
              <p className={styles.cardText} data-morph="text">
                Sur {EXAM_CONFIG.durationMinutes} minutes disponibles.{' '}
                {answered > 0
                  ? `${plural(answered, 'question traitée', 'questions traitées')}, ${formatDuration(elapsed / answered)} chacune en moyenne.`
                  : 'Aucune question répondue.'}
              </p>
            </TiltCard>
          </div>

          <IntegrityReport session={session} />
        </div>

        <ReviewList answers={session.answers} />
      </m.main>

      <AnimatePresence>
        {confirmingRetake ? (
          <Dialog
            key="retake"
            title="Refaire le test ?"
            onDismiss={cancelRetake}
            actions={
              <>
                <Button onClick={cancelRetake} data-autofocus>
                  Garder ces résultats
                </Button>
                <Button variant="primary" onClick={onRetake}>
                  Refaire le test
                </Button>
              </>
            }
          >
            <p>
              Ces résultats et leur correction seront effacés de ce navigateur. Vous repartirez de
              l’écran d’accueil, avec les mêmes 25 questions.
            </p>
            <p>
              {syncStatus === 'sent'
                ? 'Le recruteur garde ce premier passage et verra aussi le suivant.'
                : 'Ils n’ont pas encore été transmis au recruteur : ils seraient perdus.'}
            </p>
          </Dialog>
        ) : null}
      </AnimatePresence>
    </>
  );
}
