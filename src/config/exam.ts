import type { Difficulty } from '@/types/exam';

/** Tous les réglages du test sont ici : durée, tolérance, seuils. */
export const EXAM_CONFIG = {
  brand: 'Kyntus',
  durationMinutes: 35,
  /** Le test s'arrête automatiquement à la Nième violation. */
  maxViolations: 3,
  /** Le chronomètre passe en ambre sous ce seuil (secondes). */
  warningSeconds: 5 * 60,
  /** Le chronomètre passe en rouge sous ce seuil (secondes). */
  criticalSeconds: 60,
  storageKey: 'kyntus.exam.v1',
} as const;

export const EXAM_DURATION_MS = EXAM_CONFIG.durationMinutes * 60 * 1000;

export interface Tier {
  readonly difficulty: Difficulty;
  /** Solide de Platon associé : plus le palier est dur, plus il a de faces. */
  readonly solid: 'tetrahedron' | 'cube' | 'octahedron' | 'dodecahedron' | 'icosahedron';
  readonly solidLabel: string;
  readonly faces: number;
  readonly from: number;
  readonly to: number;
  readonly summary: string;
}

export const TIERS: readonly Tier[] = [
  {
    difficulty: 'Facile',
    solid: 'tetrahedron',
    solidLabel: 'Tétraèdre',
    faces: 4,
    from: 1,
    to: 5,
    summary: 'Parcours de tableaux, boucles, chaînes, récursion simple, modulo.',
  },
  {
    difficulty: 'Intermédiaire',
    solid: 'cube',
    solidLabel: 'Cube',
    faces: 6,
    from: 6,
    to: 10,
    summary: 'Deux pointeurs, tables de hachage, recherche binaire, piles, tris.',
  },
  {
    difficulty: 'Avancé',
    solid: 'octahedron',
    solidLabel: 'Octaèdre',
    faces: 8,
    from: 11,
    to: 15,
    summary: 'Fenêtre glissante, listes chaînées, arbres, pièges Java, coût amorti.',
  },
  {
    difficulty: 'Expert',
    solid: 'dodecahedron',
    solidLabel: 'Dodécaèdre',
    faces: 12,
    from: 16,
    to: 20,
    summary: 'Programmation dynamique, graphes, backtracking, mémoire.',
  },
  {
    difficulty: 'Frontend',
    solid: 'icosahedron',
    solidLabel: 'Icosaèdre',
    faces: 20,
    from: 21,
    to: 25,
    summary: 'Event loop, React, rendu CSS, Next.js App Router, performance web.',
  },
];

export const TIER_BY_DIFFICULTY: Readonly<Record<Difficulty, Tier>> = Object.fromEntries(
  TIERS.map((tier) => [tier.difficulty, tier]),
) as Record<Difficulty, Tier>;
