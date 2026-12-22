import type { CSSProperties } from 'react';
import { TIERS } from '@/config/exam';
import { QUESTIONS, TOTAL_QUESTIONS } from '@/data/questions';
import type { Answers } from '@/types/exam';
import styles from './ProgressRail.module.css';

/** Un segment par palier : la progression se lit aussi par niveau de difficulté. */
export function ProgressRail({ answers }: { readonly answers: Answers }) {
  const answered = Object.keys(answers).length;

  return (
    <div
      className={styles.rail}
      role="progressbar"
      aria-label="Questions répondues"
      aria-valuemin={0}
      aria-valuemax={TOTAL_QUESTIONS}
      aria-valuenow={answered}
      aria-valuetext={`${answered} sur ${TOTAL_QUESTIONS}`}
    >
      {TIERS.map((tier) => {
        const questions = QUESTIONS.filter((question) => question.difficulty === tier.difficulty);
        const done = questions.filter((question) => answers[question.id] !== undefined).length;
        const ratio = { '--ratio': done / questions.length } as CSSProperties;
        return (
          <div key={tier.difficulty} className={styles.segment} data-morph="">
            {done === questions.length ? <span className={styles.pulse} /> : null}
            <div className={styles.track}>
              <div className={styles.fill} style={ratio} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
