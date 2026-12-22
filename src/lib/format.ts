import type { FinishReason, IncidentKind } from '@/types/exam';

/** Espace insécable devant la ponctuation double et à l'intérieur des guillemets français. */
export function typo(text: string): string {
  return text.replace(/ ([?!:;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0');
}

function pad(value: number): string {
  return value.toString().padStart(2, '0');
}

/** `34:07` : minutes et secondes restantes. */
export function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  return `${pad(Math.floor(safe / 60))}:${pad(safe % 60)}`;
}

/** `21 min 34 s` : durée lisible. */
export function formatDuration(ms: number): string {
  const seconds = Math.max(0, Math.round(ms / 1000));
  if (seconds < 60) return `${seconds}\u00a0s`;
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return rest === 0 ? `${minutes}\u00a0min` : `${minutes}\u00a0min\u00a0${pad(rest)}\u00a0s`;
}

const TIME_FORMAT = new Intl.DateTimeFormat('fr-FR', {
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
});

const DATE_FORMAT = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long', timeStyle: 'short' });

export function formatTimeOfDay(epochMs: number): string {
  return TIME_FORMAT.format(epochMs);
}

export function formatDate(epochMs: number): string {
  return DATE_FORMAT.format(epochMs);
}

export const INCIDENT_LABEL: Readonly<Record<IncidentKind, string>> = {
  'fullscreen-exit': 'Sortie du plein écran',
  'tab-hidden': 'Changement d’onglet',
  'window-blur': 'Passage à une autre application',
  'page-reload': 'Rechargement de la page',
};

export const FINISH_LABEL: Readonly<Record<FinishReason, string>> = {
  submitted: 'Terminé par le candidat',
  timeout: 'Arrêté à la fin du temps imparti',
  violations: 'Arrêté après trop de violations',
};

export function plural(count: number, singular: string, pluralForm = `${singular}s`): string {
  return `${count}\u00a0${count > 1 ? pluralForm : singular}`;
}
