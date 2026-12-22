import { Euler, Quaternion, Vector3 } from 'three';
import { TIERS, type Tier } from '@/config/exam';
import type { Stage } from '@/types/exam';

/** 5 paliers × 5 questions : un cristal par question. */
export const TIER_COUNT = TIERS.length;
export const PER_TIER = 5;
export const NODE_COUNT = TIER_COUNT * PER_TIER;

export const COLUMN_GAP = 1.42;
export const CELL_HEIGHT = 0.94;
export const COLUMN_HEIGHT = CELL_HEIGHT * PER_TIER + 0.16;

/** Encombrement de chaque composition, en unités de scène : sert à la faire tenir dans l'ancre. */
export const EXTENT: Readonly<Record<Stage, { readonly width: number; readonly height: number }>> = {
  briefing: { width: 6.9, height: 6.9 },
  exam: { width: 7.4, height: 7.4 },
  results: { width: 7.6, height: 6.7 },
};

export interface TierVisual {
  readonly solid: Tier['solid'];
  readonly color: string;
  readonly size: number;
}

/** Du céruléen au cobalt profond : la teinte s'assombrit avec la difficulté. */
export const TIER_VISUALS: readonly TierVisual[] = [
  { solid: 'tetrahedron', color: '#2f92ee', size: 0.27 },
  { solid: 'cube', color: '#1878f2', size: 0.27 },
  { solid: 'octahedron', color: '#0a62f5', size: 0.27 },
  { solid: 'dodecahedron', color: '#0056ff', size: 0.27 },
  { solid: 'icosahedron', color: '#0040d6', size: 0.28 },
];

export const PALE_COLOR = '#cbd3f3';

export interface RingSpec {
  readonly radius: number;
  readonly speed: number;
  readonly phase: number;
  readonly quaternion: Quaternion;
}

const RING_TILTS: readonly (readonly [number, number])[] = [
  [1.18, 0.2],
  [1.32, -0.62],
  [1.02, 0.86],
  [1.5, 0.34],
  [1.24, -0.18],
];

export const RINGS: readonly RingSpec[] = RING_TILTS.map(([x, y], index) => ({
  radius: 2.02 + index * 0.36,
  speed: (index % 2 === 0 ? 1 : -1) * (0.26 - index * 0.032),
  phase: index * 0.71,
  quaternion: new Quaternion().setFromEuler(new Euler(x, y, 0)),
}));

function towardsEdge(value: number): number {
  return Math.sign(value) * Math.abs(value) ** 0.45;
}

/** Position cible d'un cristal, écrite dans `out` pour ne rien allouer à chaque image. */
export function placeNode(
  out: Vector3,
  stage: Stage,
  tier: number,
  slot: number,
  time: number,
  aspect: number,
): Vector3 {
  if (stage === 'results') {
    return out.set(
      columnX(tier),
      -COLUMN_HEIGHT / 2 + 0.08 + CELL_HEIGHT * (slot + 0.5),
      0,
    );
  }

  if (stage === 'exam') {
    // Mode calme : les cristaux longent le bord de l'écran et laissent le centre au texte.
    // La puissance 0,45 tend l'ellipse vers un rectangle, pour ne pas couper les coins.
    const index = tier * PER_TIER + slot;
    const angle = (index / NODE_COUNT) * Math.PI * 2 + time * 0.018;
    const wobble = Math.sin(index * 2.4) * 0.16;
    return out.set(
      towardsEdge(Math.cos(angle)) * (3.82 + wobble) * aspect,
      towardsEdge(Math.sin(angle)) * (3.84 + wobble) + Math.sin(time * 0.22 + index) * 0.08,
      -0.4,
    );
  }

  const ring = RINGS[tier]!;
  const angle = (slot / PER_TIER) * Math.PI * 2 + ring.phase + time * ring.speed;
  return out
    .set(Math.cos(angle) * ring.radius, Math.sin(angle) * ring.radius, 0)
    .applyQuaternion(ring.quaternion);
}

export function columnX(tier: number): number {
  return (tier - (TIER_COUNT - 1) / 2) * COLUMN_GAP;
}
