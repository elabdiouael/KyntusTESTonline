import { memo } from 'react';
import { SolidGlyph } from '@/components/ui/SolidGlyph';
import { TIERS } from '@/config/exam';
import { QUESTIONS, TOTAL_QUESTIONS } from '@/data/questions';
import type { Answers } from '@/types/exam';
import styles from './QuestionMap.module.css';

interface QuestionMapProps {
  readonly currentIndex: number;
  readonly answers: Answers;
  readonly flagged: readonly number[];
  readonly onSelect: (index: number) => void;
}

const LEGEND = [
  { kind: 'current', label: 'Affichée' },
  { kind: 'answered', label: 'Répondue' },
  { kind: 'open', label: 'Sans réponse' },
  { kind: 'flagged', label: 'À revoir' },
] as const;

export const QuestionMap = memo(function QuestionMap({
  currentIndex,
  answers,
  flagged,
  onSelect,
}: QuestionMapProps) {
  return (
    <nav className={styles.map} aria-label="Plan des questions">
      <div>
        <h2 className={styles.title} data-morph="text">Plan du test</h2>
        <p className={styles.count} data-morph="text">
          {Object.keys(answers).length} réponses sur {TOTAL_QUESTIONS}
        </p>
      </div>
      <ul className={styles.tiers}>
        {TIERS.map((tier) => (
          <li key={tier.difficulty}>
            <p className={styles.tierName} data-morph="">
              <SolidGlyph solid={tier.solid} size={16} />
              {tier.difficulty}
            </p>
            <div className={styles.cells}>
              {QUESTIONS.slice(tier.from - 1, tier.to).map((question) => {
                const index = question.id - 1;
                const isCurrent = index === currentIndex;
                const isAnswered = answers[question.id] !== undefined;
                const isFlagged = flagged.includes(question.id);
                const label = [
                  `Question ${question.id}`,
                  isAnswered ? 'répondue' : 'sans réponse',
                  isFlagged ? 'à revoir' : null,
                ];
                return (
                  <button
                    key={question.id}
                    type="button"
                    className={styles.cell}
                    data-morph=""
                    data-current={isCurrent || undefined}
                    data-answered={isAnswered || undefined}
                    aria-current={isCurrent ? 'step' : undefined}
                    aria-label={label.filter(Boolean).join(', ')}
                    onClick={() => onSelect(index)}
                  >
                    {question.id}
                    {isFlagged ? <span className={styles.flag} /> : null}
                  </button>
                );
              })}
            </div>
          </li>
        ))}
      </ul>
      <ul className={styles.legend} aria-hidden="true">
        {LEGEND.map((item) => (
          <li key={item.kind} data-morph="">
            <span className={styles.swatch} data-kind={item.kind} />
            {item.label}
          </li>
        ))}
      </ul>
    </nav>
  );
});
