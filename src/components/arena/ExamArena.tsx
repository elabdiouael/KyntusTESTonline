'use client';

import { AnimatePresence } from 'framer-motion';
import * as m from 'framer-motion/m';
import { ArrowLeft, ArrowRight, Flag, LayoutGrid, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { QUESTIONS, TOTAL_QUESTIONS } from '@/data/questions';
import type { ExamLockdown } from '@/hooks/useExamLockdown';
import type { ExamSessionApi } from '@/hooks/useExamSession';
import { plural } from '@/lib/format';
import type { OptionIndex } from '@/types/exam';
import { ProgressRail } from './ProgressRail';
import { QuestionMap } from './QuestionMap';
import { QuestionPanel } from './QuestionPanel';
import { SecurityShield } from './SecurityShield';
import { TopBar } from './TopBar';
import styles from './ExamArena.module.css';

interface ExamArenaProps {
  readonly api: ExamSessionApi;
  readonly lockdown: ExamLockdown;
  readonly confirmingFinish: boolean;
  readonly onRequestFinish: () => void;
  readonly onCancelFinish: () => void;
  readonly onConfirmFinish: () => void;
  readonly onExpire: () => void;
}

/** `code` couvre l'AZERTY, où la rangée du haut produit & é " ' sans la touche Maj. */
function readOptionKey(event: KeyboardEvent): OptionIndex | null {
  const match = /^(?:Digit|Numpad)([1-4])$/.exec(event.code) ?? /^([1-4])$/.exec(event.key);
  return match ? ((Number(match[1]) - 1) as OptionIndex) : null;
}

function describeRemaining(unanswered: number, flagged: number): string {
  const parts: string[] = [];
  if (unanswered > 0) parts.push(`${plural(unanswered, 'question')} sans réponse`);
  if (flagged > 0) parts.push(`${plural(flagged, 'question')} à revoir`);
  if (parts.length === 0) return 'Vous avez répondu à toutes les questions.';
  return `Il reste ${parts.join(' et ')}.`;
}

export function ExamArena({
  api,
  lockdown,
  confirmingFinish,
  onRequestFinish,
  onCancelFinish,
  onConfirmFinish,
  onExpire,
}: ExamArenaProps) {
  const { session, answer, goTo, step, toggleFlag } = api;
  const [direction, setDirection] = useState<1 | -1>(1);
  const [mapOpen, setMapOpen] = useState(false);

  const { currentIndex } = session;
  const question = QUESTIONS[currentIndex]!;
  const isFlagged = session.flagged.includes(question.id);
  const isLast = currentIndex === TOTAL_QUESTIONS - 1;
  const endsAt = session.endsAt ?? 0;
  const violations = session.incidents.length;
  const shielded = lockdown.breach !== null;
  const blocked = shielded || confirmingFinish || mapOpen;

  const move = useCallback(
    (delta: 1 | -1) => {
      setDirection(delta);
      step(delta);
    },
    [step],
  );

  const jump = useCallback(
    (index: number) => {
      setDirection(index >= currentIndex ? 1 : -1);
      goTo(index);
      setMapOpen(false);
    },
    [currentIndex, goTo],
  );

  const keyState = useRef({ blocked, questionId: question.id });
  useEffect(() => {
    keyState.current = { blocked, questionId: question.id };
  });

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const { blocked: isBlocked, questionId } = keyState.current;
      if (isBlocked || event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) {
        return;
      }
      const option = readOptionKey(event);
      if (option !== null) {
        event.preventDefault();
        answer(questionId, option);
        return;
      }
      // Si le code a le focus et dépasse en largeur, ← et → le font défiler.
      const region = event.target instanceof HTMLElement && event.target.closest('figure [role="region"]');
      const scrollsCode = region ? region.scrollWidth > region.clientWidth + 1 : false;
      if (event.key === 'ArrowRight' && !scrollsCode) move(1);
      else if (event.key === 'ArrowLeft' && !scrollsCode) move(-1);
      else if (event.key.toLowerCase() === 'm' && !event.repeat) toggleFlag(questionId);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [answer, move, toggleFlag]);

  const unanswered = TOTAL_QUESTIONS - Object.keys(session.answers).length;
  const map = (
    <QuestionMap
      currentIndex={currentIndex}
      answers={session.answers}
      flagged={session.flagged}
      onSelect={jump}
    />
  );

  return (
    <m.main
      className={styles.arena}
      initial={{ opacity: 0, transform: 'scale(0.985)' }}
      animate={{ opacity: 1, transform: 'scale(1)' }}
      exit={{ opacity: 0, transition: { duration: 0.2 } }}
      transition={{ duration: 0.5, ease: [0.23, 1, 0.32, 1] }}
    >
      <div className={styles.cockpit} inert={blocked} data-shielded={shielded || undefined}>
        <div className={styles.top}>
          <TopBar
            candidate={session.candidate}
            violations={violations}
            fullscreenEnforced={session.fullscreenEnforced}
            endsAt={endsAt}
            onExpire={onExpire}
            onRequestFinish={onRequestFinish}
          />
        </div>
        <div className={styles.progress}>
          <ProgressRail answers={session.answers} />
        </div>
        <aside className={styles.rail}>{map}</aside>
        <div className={styles.work}>
          <QuestionPanel
            question={question}
            selected={session.answers[question.id]}
            direction={direction}
            onAnswer={answer}
          />
          <footer className={styles.controls}>
            <div className={styles.controlsStart}>
              <Button
                onClick={() => move(-1)}
                disabled={currentIndex === 0}
                aria-label="Question précédente"
              >
                <ArrowLeft size={18} aria-hidden="true" />
                <span className={styles.wide}>Précédente</span>
              </Button>
              <Button
                className={styles.mapToggle}
                onClick={() => setMapOpen(true)}
                aria-label="Ouvrir le plan du test"
              >
                <LayoutGrid size={18} aria-hidden="true" />
                {question.id}/{TOTAL_QUESTIONS}
              </Button>
              <Button
                className={styles.flag}
                aria-pressed={isFlagged}
                aria-label="Marquer pour révision"
                onClick={() => toggleFlag(question.id)}
              >
                <Flag size={17} aria-hidden="true" fill={isFlagged ? 'currentColor' : 'none'} />
                <span className={styles.wide}>
                  {isFlagged ? 'Marquée pour révision' : 'Marquer pour révision'}
                </span>
              </Button>
            </div>
            <p className={styles.hint} aria-hidden="true">
              <span>
                <kbd data-morph="">1</kbd> à <kbd data-morph="">4</kbd> répondre
              </span>
              <span>
                <kbd data-morph="">←</kbd>
                <kbd data-morph="">→</kbd> naviguer
              </span>
              <span>
                <kbd data-morph="">M</kbd> marquer
              </span>
            </p>
            <div className={styles.controlsEnd}>
              {isLast ? (
                <Button variant="primary" onClick={onRequestFinish}>
                  Fin de test
                </Button>
              ) : (
                <Button variant="primary" onClick={() => move(1)}>
                  Suivante
                  <ArrowRight size={18} aria-hidden="true" />
                </Button>
              )}
            </div>
          </footer>
        </div>
      </div>

      <AnimatePresence>
        {mapOpen && !shielded ? (
          <div key="map" className={styles.drawer} role="dialog" aria-modal="true" aria-label="Plan du test">
            <m.button
              type="button"
              className={styles.drawerVeil}
              aria-label="Fermer le plan"
              onClick={() => setMapOpen(false)}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
            />
            <m.div
              className={styles.drawerPanel}
              initial={{ transform: 'translateY(100%)' }}
              animate={{ transform: 'translateY(0%)' }}
              exit={{ transform: 'translateY(100%)' }}
              transition={{ type: 'spring', duration: 0.4, bounce: 0 }}
            >
              <button
                type="button"
                className={styles.drawerClose}
                data-morph=""
                aria-label="Fermer le plan"
                onClick={() => setMapOpen(false)}
              >
                <X size={20} aria-hidden="true" />
              </button>
              {map}
            </m.div>
          </div>
        ) : null}

        {confirmingFinish && !shielded ? (
          <Dialog
            key="finish"
            title="Terminer le test ?"
            actions={
              <>
                <Button onClick={onCancelFinish} data-autofocus>
                  Continuer le test
                </Button>
                <Button variant="primary" onClick={onConfirmFinish}>
                  Fin de test
                </Button>
              </>
            }
          >
            <p>{describeRemaining(unanswered, session.flagged.length)}</p>
            <p>Une fois le test terminé, vos réponses ne pourront plus être modifiées.</p>
          </Dialog>
        ) : null}

        {lockdown.breach ? (
          <SecurityShield
            key="shield"
            breach={lockdown.breach}
            violations={violations}
            endsAt={endsAt}
            error={lockdown.resumeError}
            onResume={() => void lockdown.resume()}
          />
        ) : null}

        {lockdown.notice ? (
          <m.p
            key={`notice-${lockdown.notice.id}`}
            className={styles.notice}
            role="status"
            initial={{ opacity: 0, transform: 'translateY(10px) scale(0.96)' }}
            animate={{ opacity: 1, transform: 'translateY(0px) scale(1)' }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
          >
            {lockdown.notice.text}
          </m.p>
        ) : null}
      </AnimatePresence>
    </m.main>
  );
}
