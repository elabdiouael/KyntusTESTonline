import 'server-only';
import { createHash } from 'node:crypto';
import { TIERS } from '@/config/exam';
import { QUESTIONS } from '@/data/questions';
import { computeScore, scoreFromTiers } from '@/lib/scoring';
import type { Attempt, AttemptStatus, AttemptSummary } from '@/types/attempt';
import type { FinishReason, Incident, IncidentKind, OptionIndex } from '@/types/exam';
import { getStore } from './store';

const ID = /^[\w-]{8,64}$/;
const KINDS: readonly IncidentKind[] = ['fullscreen-exit', 'tab-hidden', 'window-blur', 'page-reload'];
const REASONS: readonly FinishReason[] = ['submitted', 'timeout', 'violations'];
const MAX_INCIDENTS = 20;
/** Marge après la fin du chronomètre avant de considérer le test comme interrompu. */
const GRACE_MS = 2 * 60 * 1000;

type Fields = Omit<Attempt, 'createdAt' | 'updatedAt'>;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const isTime = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value > 0 && value < 8.64e15;
const isIndex = (value: unknown, length: number): value is number =>
  Number.isInteger(value) && (value as number) >= 0 && (value as number) < length;

function parseIncident(value: unknown): Incident | null {
  if (!isRecord(value)) return null;
  const { id, kind, at, questionIndex, durationMs } = value;
  if (typeof id !== 'string' || !ID.test(id) || !KINDS.includes(kind as IncidentKind)) return null;
  if (!isTime(at) || !isIndex(questionIndex, QUESTIONS.length)) return null;
  const incident = { id, kind: kind as IncidentKind, at, questionIndex };
  return typeof durationMs === 'number' && Number.isFinite(durationMs) && durationMs >= 0
    ? { ...incident, durationMs }
    : incident;
}

/** Ne garde que des champs connus et bornés : cette entrée est publique. */
export function parseAttempt(value: unknown): Fields | null {
  if (!isRecord(value)) return null;
  const { id, stage, startedAt, endsAt, finishedAt, finishReason } = value;
  if (typeof id !== 'string' || !ID.test(id)) return null;
  if (stage !== 'exam' && stage !== 'results') return null;
  if (!isTime(startedAt) || !isTime(endsAt)) return null;
  const finished = stage === 'results';
  if (finished && (!isTime(finishedAt) || !REASONS.includes(finishReason as FinishReason))) return null;

  const candidate = typeof value.candidate === 'string' ? value.candidate.trim() : '';
  if (candidate.length < 2 || candidate.length > 60) return null;

  if (!isRecord(value.answers) || !Array.isArray(value.incidents)) return null;
  const answers: Record<number, OptionIndex> = {};
  for (const question of QUESTIONS) {
    const answer = value.answers[question.id];
    if (answer === undefined) continue;
    if (!isIndex(answer, 4)) return null;
    answers[question.id] = answer as OptionIndex;
  }
  const incidents = value.incidents.slice(0, MAX_INCIDENTS).map(parseIncident);
  if (incidents.includes(null)) return null;

  return {
    id,
    stage,
    candidate,
    startedAt,
    endsAt,
    finishedAt: finished ? (finishedAt as number) : null,
    finishReason: finished ? (finishReason as FinishReason) : null,
    currentIndex: 0,
    answers,
    flagged: [],
    incidents: incidents as Incident[],
    blockedInputs: isIndex(value.blockedInputs, 100_000) ? value.blockedInputs : 0,
    fullscreenEnforced: value.fullscreenEnforced !== false,
  };
}

export type SaveResult = 'saved' | 'limited';

/** Un test terminé est définitif : aucun envoi ultérieur ne peut le modifier. */
export async function saveAttempt(fields: Fields, client: string): Promise<SaveResult> {
  const store = getStore();
  const existing = await getAttempt(fields.id);
  if (existing?.stage === 'results') return 'saved';
  if (!existing) {
    // Large, pour une salle entière derrière la même adresse.
    const created = await store.countInWindow(`kyntus:create:${client}`, 3600);
    if (created > 150) return 'limited';
  }
  const now = Date.now();
  // Un test reçu déjà terminé (passé hors ligne ou avant l'envoi au recruteur) garde sa vraie heure.
  const firstSeen = fields.stage === 'results' ? Math.min(now, fields.startedAt) : now;
  const attempt: Attempt = { ...fields, createdAt: existing?.createdAt ?? firstSeen, updatedAt: now };
  await store.writeAttempt(attempt);
  return 'saved';
}

export interface ManualResult {
  readonly candidate: string;
  readonly finishedAt: number;
  readonly tiers: readonly number[];
}

export function parseManualResult(value: ManualResult): ManualResult | null {
  const candidate = value.candidate.trim();
  if (candidate.length < 2 || candidate.length > 60 || !isTime(value.finishedAt)) return null;
  const { tiers } = scoreFromTiers([]);
  if (value.tiers.length !== TIERS.length) return null;
  if (!tiers.every((tier, index) => isIndex(value.tiers[index], tier.total + 1))) return null;
  return { ...value, candidate };
}

/** Enregistre un résultat recopié. Le même résultat envoyé deux fois ne crée qu'une ligne. */
export async function saveManualResult(result: ManualResult): Promise<string> {
  const digest = createHash('sha256').update(JSON.stringify(result)).digest('hex');
  const id = `manuel-${digest.slice(0, 24)}`;
  await getStore().writeAttempt({
    id,
    stage: 'results',
    candidate: result.candidate,
    startedAt: result.finishedAt,
    endsAt: result.finishedAt,
    finishedAt: result.finishedAt,
    finishReason: 'submitted',
    currentIndex: 0,
    answers: {},
    flagged: [],
    incidents: [],
    blockedInputs: 0,
    fullscreenEnforced: true,
    createdAt: result.finishedAt,
    updatedAt: Date.now(),
    manualTiers: result.tiers,
  });
  return id;
}

export async function getAttempt(id: string): Promise<Attempt | null> {
  return ID.test(id) ? getStore().readAttempt(id) : null;
}

export async function deleteAttempt(id: string): Promise<void> {
  if (ID.test(id)) await getStore().removeAttempt(id);
}

export function getStatus(attempt: Attempt): AttemptStatus {
  if (attempt.stage === 'results') return 'finished';
  const allowed = attempt.endsAt - attempt.startedAt + GRACE_MS;
  return Date.now() < attempt.createdAt + allowed ? 'running' : 'abandoned';
}

function summarize(attempt: Attempt): AttemptSummary {
  // La note vient des réponses, jamais d'un score annoncé par le navigateur.
  const { manualTiers } = attempt;
  const score = manualTiers ? scoreFromTiers(manualTiers) : computeScore(attempt.answers);
  return {
    id: attempt.id,
    candidate: attempt.candidate,
    createdAt: attempt.createdAt,
    status: getStatus(attempt),
    finishReason: attempt.finishReason,
    correct: score.correct,
    total: score.total,
    answered: score.total - score.unanswered,
    tiers: score.tiers.map(({ difficulty, correct, total }) => ({ difficulty, correct, total })),
    violations: attempt.incidents.length,
    durationMs: attempt.finishedAt === null ? null : attempt.finishedAt - attempt.startedAt,
    manual: manualTiers !== undefined,
  };
}

export async function listAttempts(): Promise<readonly AttemptSummary[]> {
  const attempts = await getStore().allAttempts();
  return attempts.map(summarize).sort((a, b) => b.createdAt - a.createdAt);
}
