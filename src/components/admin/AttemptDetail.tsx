'use client';

import { AnimatePresence } from 'framer-motion';
import { ArrowLeft, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useCallback, useMemo, useState, useTransition } from 'react';
import { deleteAttemptAction } from '@/app/admin/actions';
import { IntegrityReport } from '@/components/results/IntegrityReport';
import { ReviewList } from '@/components/results/ReviewList';
import { TierRows } from '@/components/results/TierRows';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { KineticText } from '@/components/ui/KineticText';
import { TiltCard } from '@/components/ui/TiltCard';
import { EXAM_CONFIG } from '@/config/exam';
import { useMounted } from '@/hooks/useMounted';
import { formatDate, formatDuration } from '@/lib/format';
import { computeScore, scoreFromTiers } from '@/lib/scoring';
import type { Attempt, AttemptStatus } from '@/types/attempt';
import results from '@/components/results/Results.module.css';
import styles from './Admin.module.css';
import { statusLabel } from './status';

interface AttemptDetailProps {
  readonly attempt: Attempt;
  readonly status: AttemptStatus;
}

export function AttemptDetail({ attempt, status }: AttemptDetailProps) {
  const mounted = useMounted();
  const [highlighted, setHighlighted] = useState<number | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [deleting, startDelete] = useTransition();
  const cancel = useCallback(() => setConfirming(false), []);
  const { answers, manualTiers } = attempt;
  const manual = manualTiers !== undefined;
  const score = useMemo(
    () => (manualTiers ? scoreFromTiers(manualTiers) : computeScore(answers)),
    [answers, manualTiers],
  );
  const answered = score.total - score.unanswered;

  return (
    <>
      <main className={styles.page} inert={confirming}>
        <header className={styles.bar}>
          <Link className={styles.back} href="/admin" data-morph="">
            <ArrowLeft size={18} aria-hidden="true" />
            Tous les candidats
          </Link>
          <Button variant="quiet" onClick={() => setConfirming(true)}>
            <Trash2 size={17} aria-hidden="true" />
            Supprimer ce test
          </Button>
        </header>

        <div className={styles.heading}>
          <div>
            <h1>
              <KineticText text={attempt.candidate} />
            </h1>
            <p className={styles.lead}>
              {statusLabel({ status, finishReason: attempt.finishReason, manual })}
              {mounted ? `, ${manual ? 'test terminé' : 'commencé'} le ${formatDate(attempt.createdAt)}` : ''}
            </p>
          </div>
          <p className={styles.total} data-morph="">
            {score.correct}
            <small> sur {score.total}</small>
          </p>
        </div>

        <div className={results.analysis}>
          <TiltCard
            as="section"
            maxDegrees={2}
            className={`${results.card} ${results.java}`}
            aria-labelledby="score-java"
          >
            <div className={results.cardHead}>
              <h2 id="score-java">Algorithmique Java</h2>
              <p className={results.cardFigure}>
                {score.java.correct}
                <small> / {score.java.total}</small>
              </p>
            </div>
            <TierRows
              scores={score.tiers.filter((tier) => tier.difficulty !== 'Frontend')}
              highlightedTier={highlighted}
              onHighlightTier={setHighlighted}
            />
          </TiltCard>
          <div className={results.side}>
            <TiltCard as="section" maxDegrees={2} className={results.card} aria-labelledby="score-frontend">
              <div className={results.cardHead}>
                <h2 id="score-frontend">Frontend</h2>
                <p className={results.cardFigure}>
                  {score.frontend.correct}
                  <small> / {score.frontend.total}</small>
                </p>
              </div>
              <TierRows
                scores={score.tiers.filter((tier) => tier.difficulty === 'Frontend')}
                highlightedTier={highlighted}
                onHighlightTier={setHighlighted}
              />
            </TiltCard>
            <TiltCard as="section" maxDegrees={2} className={results.card} aria-labelledby="temps">
              <div className={results.cardHead}>
                <h2 id="temps">Temps passé</h2>
                <p className={results.cardFigure}>
                  {manual
                    ? 'Inconnu'
                    : attempt.finishedAt === null
                      ? 'Non terminé'
                      : formatDuration(attempt.finishedAt - attempt.startedAt)}
                </p>
              </div>
              <p className={results.cardText} data-morph="text">
                {manual
                  ? 'Le temps passé n’a pas été recopié.'
                  : `${answered} réponses sur ${score.total}, en ${EXAM_CONFIG.durationMinutes} minutes au plus.`}
              </p>
            </TiltCard>
          </div>
          {/* Les heures dépendent du fuseau du lecteur : affichées une fois dans son navigateur. */}
          {mounted && !manual ? <IntegrityReport session={attempt} /> : null}
        </div>

        {manual ? (
          <p className={`${styles.empty} ${styles.manualNote}`}>
            Ce résultat a été saisi à la main. Le détail des réponses et les violations ne sont pas
            connus.
          </p>
        ) : (
          <ReviewList answers={answers} viewer="recruiter" />
        )}
      </main>

      <AnimatePresence>
        {confirming ? (
          <Dialog
            key="delete"
            title="Supprimer ce test ?"
            onDismiss={cancel}
            actions={
              <>
                <Button onClick={cancel} data-autofocus>
                  Garder le test
                </Button>
                <Button
                  variant="primary"
                  disabled={deleting}
                  onClick={() => startDelete(() => deleteAttemptAction(attempt.id))}
                >
                  Supprimer ce test
                </Button>
              </>
            }
          >
            <p>
              {manual
                ? `Le résultat saisi pour ${attempt.candidate} sera effacé définitivement.`
                : `Les réponses de ${attempt.candidate} et son rapport d’intégrité seront effacés définitivement.`}
            </p>
          </Dialog>
        ) : null}
      </AnimatePresence>
    </>
  );
}
