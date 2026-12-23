import { EXAM_CONFIG } from '@/config/exam';
import { createId } from '@/lib/id';
import type { ExamSession } from '@/types/exam';

/** Le navigateur peut interdire le stockage (navigation privée, quota) : l'échec est sans conséquence. */
export function loadSession(): ExamSession | null {
  try {
    const raw = window.localStorage.getItem(EXAM_CONFIG.storageKey);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!isExamSession(parsed)) return null;
    // Les tests enregistrés avant l'envoi au recruteur n'ont pas d'identifiant.
    return parsed.id ? parsed : { ...parsed, id: createId() };
  } catch {
    return null;
  }
}

export function saveSession(session: ExamSession): void {
  try {
    window.localStorage.setItem(EXAM_CONFIG.storageKey, JSON.stringify(session));
  } catch {
    // Sans stockage, le test fonctionne ; seule la reprise après rechargement est perdue.
  }
}

export function clearSession(): void {
  try {
    window.localStorage.removeItem(EXAM_CONFIG.storageKey);
  } catch {
    // Rien à effacer.
  }
}

const DELIVERED_KEY = `${EXAM_CONFIG.storageKey}.sent`;

/** Vrai si le serveur a déjà confirmé la réception de ce test. */
export function isDelivered(id: string): boolean {
  try {
    return window.localStorage.getItem(DELIVERED_KEY) === id;
  } catch {
    return false;
  }
}

export function markDelivered(id: string): void {
  try {
    window.localStorage.setItem(DELIVERED_KEY, id);
  } catch {
    // Au pire, le test est renvoyé au prochain chargement : le serveur ignore les doublons.
  }
}

function isExamSession(value: unknown): value is ExamSession {
  if (typeof value !== 'object' || value === null) return false;
  const session = value as Partial<ExamSession>;
  return (
    (session.stage === 'exam' || session.stage === 'results') &&
    typeof session.candidate === 'string' &&
    typeof session.startedAt === 'number' &&
    typeof session.endsAt === 'number' &&
    typeof session.currentIndex === 'number' &&
    typeof session.answers === 'object' &&
    session.answers !== null &&
    Array.isArray(session.flagged) &&
    Array.isArray(session.incidents) &&
    typeof session.blockedInputs === 'number' &&
    typeof session.fullscreenEnforced === 'boolean' &&
    (session.stage === 'exam' || typeof session.finishedAt === 'number')
  );
}
