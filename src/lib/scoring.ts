import { TIERS } from '@/config/exam';
import { QUESTIONS } from '@/data/questions';
import type { Answers, Difficulty, Question } from '@/types/exam';

export type QuestionOutcome = 'correct' | 'incorrect' | 'unanswered';

export interface TierScore {
  readonly difficulty: Difficulty;
  readonly correct: number;
  readonly total: number;
  /** Résultat de chaque question du palier, dans l'ordre du test. */
  readonly outcomes: readonly QuestionOutcome[];
}

export interface ExamScore {
  readonly correct: number;
  readonly total: number;
  readonly percent: number;
  readonly java: { readonly correct: number; readonly total: number };
  readonly frontend: { readonly correct: number; readonly total: number };
  readonly unanswered: number;
  readonly tiers: readonly TierScore[];
}

export function getOutcome(question: Question, answers: Answers): QuestionOutcome {
  const answer = answers[question.id];
  if (answer === undefined) return 'unanswered';
  return answer === question.correctIndex ? 'correct' : 'incorrect';
}

export function computeScore(answers: Answers): ExamScore {
  return summarizeTiers(
    TIERS.map((tier): TierScore => {
      const outcomes = QUESTIONS.filter((q) => q.difficulty === tier.difficulty).map((q) =>
        getOutcome(q, answers),
      );
      return {
        difficulty: tier.difficulty,
        correct: outcomes.filter((outcome) => outcome === 'correct').length,
        total: outcomes.length,
        outcomes,
      };
    }),
  );
}

/** Score recopié à la main : on sait combien, pas lesquelles. `outcomes` reste donc vide. */
export function scoreFromTiers(correct: readonly number[]): ExamScore {
  return summarizeTiers(
    TIERS.map((tier, index) => ({
      difficulty: tier.difficulty,
      correct: correct[index] ?? 0,
      total: QUESTIONS.filter((q) => q.difficulty === tier.difficulty).length,
      outcomes: [],
    })),
  );
}

function summarizeTiers(tiers: readonly TierScore[]): ExamScore {
  const sum = (list: readonly TierScore[]) => ({
    correct: list.reduce((acc, tier) => acc + tier.correct, 0),
    total: list.reduce((acc, tier) => acc + tier.total, 0),
  });

  const overall = sum(tiers);
  return {
    ...overall,
    percent: overall.total === 0 ? 0 : Math.round((overall.correct / overall.total) * 100),
    java: sum(tiers.filter((tier) => tier.difficulty !== 'Frontend')),
    frontend: sum(tiers.filter((tier) => tier.difficulty === 'Frontend')),
    unanswered: tiers.reduce(
      (acc, tier) => acc + tier.outcomes.filter((outcome) => outcome === 'unanswered').length,
      0,
    ),
    tiers,
  };
}

export function describeScore(percent: number): string {
  if (percent >= 88) return 'Très solide, jusque dans les paliers les plus durs.';
  if (percent >= 68) return 'Solide. Quelques points précis restent à revoir.';
  if (percent >= 48) return 'Les bases sont là. Les paliers supérieurs demandent du travail.';
  return 'Les fondamentaux sont à reprendre, palier par palier.';
}
