'use client';

import { AnimatePresence, type Variants } from 'framer-motion';
import * as m from 'framer-motion/m';
import { useRef, type KeyboardEvent } from 'react';
import { CodeBlock } from '@/components/ui/CodeBlock';
import { RichText } from '@/components/ui/RichText';
import { SolidGlyph } from '@/components/ui/SolidGlyph';
import { TIER_BY_DIFFICULTY } from '@/config/exam';
import { TOTAL_QUESTIONS } from '@/data/questions';
import type { OptionIndex, Question } from '@/types/exam';
import { OptionCard } from './OptionCard';
import styles from './QuestionPanel.module.css';

interface QuestionPanelProps {
  readonly question: Question;
  readonly selected: OptionIndex | undefined;
  /** 1 vers la question suivante, -1 vers la précédente : oriente la transition. */
  readonly direction: 1 | -1;
  readonly onAnswer: (questionId: number, option: OptionIndex) => void;
}

/** La question sortante s'enfonce d'un côté, la suivante pivote depuis l'autre. */
const DEPTH: Variants = {
  enter: (direction: 1 | -1) => ({
    opacity: 0,
    transform: `perspective(1600px) translate3d(${direction * 56}px, 0px, -90px) rotateY(${direction * 9}deg)`,
  }),
  center: {
    opacity: 1,
    transform: 'perspective(1600px) translate3d(0px, 0px, 0px) rotateY(0deg)',
    transition: { type: 'spring', duration: 0.46, bounce: 0.12 },
  },
  exit: (direction: 1 | -1) => ({
    opacity: 0,
    transform: `perspective(1600px) translate3d(${direction * -40}px, 0px, -90px) rotateY(${direction * -7}deg)`,
    transition: { duration: 0.13, ease: [0.4, 0, 1, 1] },
  }),
};

export function QuestionPanel({ question, selected, direction, onAnswer }: QuestionPanelProps) {
  const optionRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const tier = TIER_BY_DIFFICULTY[question.difficulty];

  const handleOptionKey = (event: KeyboardEvent, index: number) => {
    const delta = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0;
    if (delta === 0) return;
    event.preventDefault();
    const next = ((index + delta + 4) % 4) as OptionIndex;
    optionRefs.current[next]?.focus();
    onAnswer(question.id, next);
  };

  return (
    <div className={styles.stage}>
      <AnimatePresence mode="wait" initial={false} custom={direction}>
        <m.article
          key={question.id}
          className={styles.panel}
          custom={direction}
          variants={DEPTH}
          initial="enter"
          animate="center"
          exit="exit"
          aria-labelledby={`enonce-${question.id}`}
        >
          {question.codeSnippet ? (
            <CodeBlock snippet={question.codeSnippet} className={styles.code} />
          ) : null}
          <div className={styles.answerSide}>
            <div className={styles.meta}>
              <span className={styles.badge} data-morph="">
                <SolidGlyph solid={tier.solid} size={19} />
                {question.difficulty}
              </span>
              Question {question.id} sur {TOTAL_QUESTIONS}
            </div>
            <h1 id={`enonce-${question.id}`} className={styles.prompt} data-morph="text">
              <RichText text={question.prompt} />
            </h1>
            <div
              className={styles.options}
              role="radiogroup"
              aria-labelledby={`enonce-${question.id}`}
            >
              {question.options.map((option, index) => (
                <OptionCard
                  key={option}
                  ref={(element) => {
                    optionRefs.current[index] = element;
                  }}
                  position={index + 1}
                  text={option}
                  selected={selected === index}
                  tabbable={selected === undefined ? index === 0 : selected === index}
                  onSelect={() => onAnswer(question.id, index as OptionIndex)}
                  onKeyDown={(event) => handleOptionKey(event, index)}
                />
              ))}
            </div>
          </div>
        </m.article>
      </AnimatePresence>
    </div>
  );
}
