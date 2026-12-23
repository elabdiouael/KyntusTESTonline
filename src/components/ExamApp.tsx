'use client';

import { AnimatePresence, LazyMotion, MotionConfig, domAnimation } from 'framer-motion';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ExamArena } from '@/components/arena/ExamArena';
import { Briefing } from '@/components/briefing/Briefing';
import { Results } from '@/components/results/Results';
import { SceneAnchorProvider } from '@/components/scene/SceneAnchor';
import { SceneLayer } from '@/components/scene/SceneLayer';
import { EXAM_CONFIG } from '@/config/exam';
import { QUESTIONS } from '@/data/questions';
import { useAttemptSync } from '@/hooks/useAttemptSync';
import { useExamLockdown } from '@/hooks/useExamLockdown';
import { useExamSession } from '@/hooks/useExamSession';
import { useTouchMorph } from '@/hooks/useMorphInput';
import { computeScore } from '@/lib/scoring';
import type { FinishReason } from '@/types/exam';

/** Machine à trois états : briefing → examen verrouillé → résultats. */
export function ExamApp() {
  useTouchMorph();
  const api = useExamSession();
  const { session, restoredMidExam, start, finish, reset } = api;
  const sync = useAttemptSync(session);
  const [confirmingFinish, setConfirmingFinish] = useState(false);
  const [highlightedTier, setHighlightedTier] = useState<number | null>(null);

  const lockdown = useExamLockdown({
    maxViolations: EXAM_CONFIG.maxViolations,
    violationCount: session.incidents.length,
    getQuestionIndex: () => session.currentIndex,
    onIncident: api.addIncident,
    onIncidentUpdate: api.updateIncident,
    onBlockedInput: api.countBlockedInput,
    onStrikeOut: () => endExam('violations'),
    onEscape: () => {
      if (!confirmingFinish || lockdown.breach) return false;
      setConfirmingFinish(false);
      return true;
    },
  });
  const { engage, release, rearmAfterReload } = lockdown;

  const endExam = useCallback(
    (reason: FinishReason) => {
      setConfirmingFinish(false);
      finish(reason);
      void release();
    },
    [finish, release],
  );

  // Un test retrouvé au chargement reprend masqué : le plein écran exige un nouveau clic.
  useEffect(() => {
    if (restoredMidExam) rearmAfterReload();
  }, [restoredMidExam, rearmAfterReload]);

  const handleStart = useCallback(
    async (candidate: string) => {
      const result = await engage();
      if (result !== 'refused') start(candidate, result === 'locked');
      return result;
    },
    [engage, start],
  );

  const handleExpire = useCallback(() => endExam('timeout'), [endExam]);
  const handleRetake = useCallback(() => {
    setHighlightedTier(null);
    reset();
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [reset]);

  const answered = useMemo(
    () => QUESTIONS.map((question) => session.answers[question.id] !== undefined),
    [session.answers],
  );
  const score = useMemo(
    () => (session.stage === 'results' ? computeScore(session.answers) : null),
    [session.answers, session.stage],
  );

  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">
        <SceneAnchorProvider>
          <SceneLayer
            stage={session.stage}
            answered={answered}
            tierScores={score?.tiers ?? null}
            highlightedTier={highlightedTier}
            onHighlightTier={setHighlightedTier}
          />
          <AnimatePresence mode="wait">
            {session.stage === 'briefing' ? (
              <Briefing key="briefing" initialName={session.candidate} onStart={handleStart} />
            ) : session.stage === 'exam' ? (
              <ExamArena
                key="exam"
                api={api}
                lockdown={lockdown}
                confirmingFinish={confirmingFinish}
                onRequestFinish={() => setConfirmingFinish(true)}
                onCancelFinish={() => setConfirmingFinish(false)}
                onConfirmFinish={() => endExam('submitted')}
                onExpire={handleExpire}
              />
            ) : score ? (
              <Results
                key="results"
                session={session}
                score={score}
                syncStatus={sync.status}
                onRetrySync={sync.retry}
                highlightedTier={highlightedTier}
                onHighlightTier={setHighlightedTier}
                onRetake={handleRetake}
              />
            ) : null}
          </AnimatePresence>
        </SceneAnchorProvider>
      </MotionConfig>
    </LazyMotion>
  );
}
