import type { ExamSession } from './exam';

/** Ce que le navigateur du candidat transmet, puis ce que le recruteur relit. */
export interface Attempt extends ExamSession {
  readonly id: string;
  readonly stage: 'exam' | 'results';
  readonly startedAt: number;
  readonly endsAt: number;
  /** Heures du serveur : l'horloge du candidat peut être fausse. */
  readonly createdAt: number;
  readonly updatedAt: number;
  /** Résultat recopié par le recruteur : bonnes réponses par palier, sans le détail. */
  readonly manualTiers?: readonly number[];
}

export type AttemptStatus = 'finished' | 'running' | 'abandoned';

/** Ligne de la liste : assez pour comparer, sans charger toutes les réponses. */
export interface AttemptSummary {
  readonly id: string;
  readonly candidate: string;
  readonly createdAt: number;
  readonly status: AttemptStatus;
  readonly finishReason: ExamSession['finishReason'];
  readonly correct: number;
  readonly total: number;
  readonly answered: number;
  readonly tiers: readonly { readonly difficulty: string; readonly correct: number; readonly total: number }[];
  readonly violations: number;
  readonly durationMs: number | null;
  readonly manual: boolean;
}
