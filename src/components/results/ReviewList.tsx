'use client';

import { Check, ChevronDown, Minus, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { CodeBlock } from '@/components/ui/CodeBlock';
import { KineticText } from '@/components/ui/KineticText';
import { RichText } from '@/components/ui/RichText';
import { SolidGlyph } from '@/components/ui/SolidGlyph';
import { TIER_BY_DIFFICULTY } from '@/config/exam';
import { QUESTIONS } from '@/data/questions';
import { getOutcome, type QuestionOutcome } from '@/lib/scoring';
import type { Answers, OptionIndex, Question } from '@/types/exam';
import styles from './ReviewList.module.css';

type Filter = 'all' | 'correct' | 'incorrect';
/** La même correction sert au candidat et au recruteur : seule l'adresse change. */
type Viewer = 'candidate' | 'recruiter';

const OUTCOME_ICON = { correct: Check, incorrect: X, unanswered: Minus } as const;
const OUTCOME_LABEL: Readonly<Record<QuestionOutcome, string>> = {
  correct: 'Juste',
  incorrect: 'Fausse',
  unanswered: 'Sans réponse',
};

const EMPTY_TEXT: Readonly<Record<Filter, string>> = {
  all: '',
  correct: 'Aucune réponse juste cette fois. Les explications sont dans l’onglet « Fausses ».',
  incorrect: 'Aucune erreur : toutes les réponses sont justes.',
};

const VIEWER_TEXT = {
  candidate: { chosen: 'Votre réponse', none: 'Vous n’avez pas répondu à cette question.' },
  recruiter: { chosen: 'Réponse du candidat', none: 'Le candidat n’a pas répondu à cette question.' },
} as const;

function ReviewDetail({
  question,
  answer,
  viewer,
}: {
  readonly question: Question;
  readonly answer: OptionIndex | undefined;
  readonly viewer: Viewer;
}) {
  return (
    <div className={styles.detail}>
      {question.codeSnippet ? <CodeBlock snippet={question.codeSnippet} /> : null}
      <div>
        <p className={styles.prompt} data-morph="text">
          <RichText text={question.prompt} />
        </p>
        <ul className={styles.options}>
          {question.options.map((option, index) => {
            const isCorrect = index === question.correctIndex;
            const isChosen = index === answer;
            const mark = isCorrect ? 'correct' : isChosen ? 'wrong' : 'none';
            const tag = isCorrect
              ? isChosen
                ? `${VIEWER_TEXT[viewer].chosen}, juste`
                : 'Bonne réponse'
              : isChosen
                ? VIEWER_TEXT[viewer].chosen
                : null;
            const Icon = isCorrect ? Check : X;
            return (
              <li key={option} className={styles.option} data-morph="" data-mark={mark}>
                <Icon size={18} strokeWidth={2.6} aria-hidden="true" />
                <span>
                  <RichText text={option} />
                </span>
                {tag ? <span className={styles.tag}>{tag}</span> : null}
              </li>
            );
          })}
        </ul>
        {answer === undefined ? (
          <p className={styles.explanation}>{VIEWER_TEXT[viewer].none}</p>
        ) : null}
        <div className={styles.explanation}>
          <h4>Explication</h4>
          <p data-morph="text">
            <RichText text={question.explanation} />
          </p>
        </div>
      </div>
    </div>
  );
}

export function ReviewList({
  answers,
  viewer = 'candidate',
}: {
  readonly answers: Answers;
  readonly viewer?: Viewer;
}) {
  const reviewed = useMemo(
    () => QUESTIONS.map((question) => ({ question, outcome: getOutcome(question, answers) })),
    [answers],
  );
  const counts = useMemo(() => {
    const correct = reviewed.filter((item) => item.outcome === 'correct').length;
    return { all: reviewed.length, correct, incorrect: reviewed.length - correct };
  }, [reviewed]);

  const [filter, setFilter] = useState<Filter>('all');
  // La première erreur est ouverte d'emblée : c'est ce que l'on vient chercher ici.
  const [openIds, setOpenIds] = useState<ReadonlySet<number>>(() => {
    const first = reviewed.find((item) => item.outcome !== 'correct');
    return new Set(first ? [first.question.id] : []);
  });

  const visible = reviewed.filter(
    ({ outcome }) => filter === 'all' || (outcome === 'correct') === (filter === 'correct'),
  );
  const allOpen = visible.length > 0 && visible.every(({ question }) => openIds.has(question.id));

  const toggle = (id: number) =>
    setOpenIds((current) => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  const toggleAll = () =>
    setOpenIds(allOpen ? new Set() : new Set(visible.map(({ question }) => question.id)));

  const filters = [
    { value: 'all', label: 'Toutes' },
    { value: 'correct', label: 'Justes' },
    { value: 'incorrect', label: 'Fausses' },
  ] as const;

  return (
    <section id="correction" className={styles.section} aria-labelledby="titre-correction">
      <div className={styles.head}>
        <h2 id="titre-correction">
          <KineticText text="Correction détaillée" />
        </h2>
        <div className={styles.tools}>
          <div className={styles.filters} role="group" aria-label="Filtrer les questions">
            {filters.map(({ value, label }) => (
              <button
                key={value}
                type="button"
                className={styles.filter}
                data-morph=""
                aria-pressed={filter === value}
                onClick={() => setFilter(value)}
              >
                <span>
                  {label}
                  <span className={styles.count}>{counts[value]}</span>
                </span>
              </button>
            ))}
          </div>
          <Button onClick={toggleAll} disabled={visible.length === 0}>
            {allOpen ? 'Tout replier' : 'Tout déplier'}
          </Button>
        </div>
      </div>

      {visible.length === 0 ? (
        <p className={styles.empty}>{EMPTY_TEXT[filter]}</p>
      ) : (
        <ol className={styles.list}>
          {visible.map(({ question, outcome }) => {
            const open = openIds.has(question.id);
            const Icon = OUTCOME_ICON[outcome];
            const tier = TIER_BY_DIFFICULTY[question.difficulty];
            return (
              <li key={question.id} data-morph="">
                <div className={styles.item} data-open={open || undefined}>
                <h3>
                  <button
                    type="button"
                    className={styles.summary}
                    aria-expanded={open}
                    onClick={() => toggle(question.id)}
                  >
                    <span className={styles.status} data-outcome={outcome}>
                      <Icon size={16} strokeWidth={2.8} aria-hidden="true" />
                      <span className="visually-hidden">{OUTCOME_LABEL[outcome]}</span>
                    </span>
                    <span className={styles.index}>{question.id}</span>
                    <span className={styles.topic}>{question.topic}</span>
                    <span className={styles.tier}>
                      <SolidGlyph solid={tier.solid} size={18} />
                      <span>{question.difficulty}</span>
                    </span>
                    <ChevronDown className={styles.chevron} size={20} aria-hidden="true" />
                  </button>
                </h3>
                {open ? <ReviewDetail question={question} answer={answers[question.id]} viewer={viewer} /> : null}
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
