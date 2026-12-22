'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  FULLSCREEN_EVENTS,
  enterFullscreen,
  isFullscreenActive,
  isFullscreenSupported,
  leaveFullscreen,
  lockEscapeKey,
  unlockKeyboard,
} from '@/lib/fullscreen';
import type { Incident, IncidentKind } from '@/types/exam';

/** Signaux rapprochés (blur + visibilitychange + fullscreenchange) : un seul incident. */
const COALESCE_MS = 1200;
/** Les transitions plein écran provoquent parfois un blur parasite : on l'ignore. */
const TRANSITION_GRACE_MS = 1000;
/**
 * Chrome peut demander l'autorisation du verrou clavier : sa bulle prend le focus.
 * On suspend la détection de blur le temps de la réponse, sans dépasser ce plafond.
 */
const PERMISSION_GRACE_MS = 15_000;
const BLUR_CONFIRM_MS = 60;
const NOTICE_MS = 2400;

/** Quand deux signaux décrivent la même sortie, on garde le plus explicite. */
const KIND_WEIGHT: Record<IncidentKind, number> = {
  'window-blur': 1,
  'fullscreen-exit': 2,
  'tab-hidden': 3,
  'page-reload': 4,
};

export interface Breach {
  readonly kind: IncidentKind;
  readonly at: number;
  readonly needsFullscreen: boolean;
}

export interface LockdownNotice {
  readonly id: number;
  readonly text: string;
}

export interface UseExamLockdownOptions {
  readonly maxViolations: number;
  /** Nombre d'incidents déjà enregistrés (utile après une restauration de session). */
  readonly violationCount: number;
  readonly getQuestionIndex: () => number;
  readonly onIncident: (incident: Incident) => void;
  readonly onIncidentUpdate: (id: string, patch: Partial<Pick<Incident, 'kind' | 'durationMs'>>) => void;
  readonly onBlockedInput: () => void;
  /** Appelé une seule fois, quand la limite de violations est atteinte. */
  readonly onStrikeOut: () => void;
  /** Renvoie `true` si l'interface a consommé Échap (fermeture d'une fenêtre interne). */
  readonly onEscape?: () => boolean;
}

export type EngageResult = 'locked' | 'degraded' | 'refused';

export interface ExamLockdown {
  readonly armed: boolean;
  readonly breach: Breach | null;
  readonly resumeError: string | null;
  readonly escapeLocked: boolean;
  readonly notice: LockdownNotice | null;
  /** Passe en plein écran puis arme la surveillance. À appeler depuis un clic. */
  readonly engage: () => Promise<EngageResult>;
  /** Réarme la surveillance après un rechargement ; l'écran reste masqué jusqu'à `resume`. */
  readonly rearmAfterReload: () => void;
  /** Rétablit le plein écran et révèle à nouveau le test. À appeler depuis un clic. */
  readonly resume: () => Promise<boolean>;
  /** Libère clavier, plein écran, écouteurs et défilement. */
  readonly release: () => Promise<void>;
}

function createId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/** Libellé du raccourci s'il doit être bloqué, sinon `null`. */
function matchBlockedShortcut(event: KeyboardEvent): string | null {
  if (event.key === 'F12') return 'Outils de développement désactivés';
  if (event.key === 'F5') return 'Actualisation désactivée pendant le test';
  if (event.key === 'F11') return 'Le plein écran est géré par le test';
  if (event.altKey && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
    return 'Navigation désactivée pendant le test';
  }

  if (!event.ctrlKey && !event.metaKey) return null;

  // `code` couvre les cas où Alt ou Maj transforme le caractère produit (macOS).
  // Les lettres surveillées ont la même position en AZERTY et en QWERTY, sauf A.
  const letter = event.code.startsWith('Key') ? event.code.slice(3).toLowerCase() : '';
  const key = event.key.toLowerCase();
  const is = (expected: string) => key === expected || letter === expected;

  if ((event.shiftKey || event.altKey) && (is('i') || is('j') || is('c'))) {
    return 'Outils de développement désactivés';
  }
  if (is('r')) return 'Actualisation désactivée pendant le test';
  if (is('u')) return 'Affichage du code source désactivé';
  if (is('c') || is('x') || is('v')) return 'Copier-coller désactivé pendant le test';
  if (key === 'a') return 'Sélection désactivée pendant le test';
  if (is('p')) return 'Impression désactivée pendant le test';
  if (is('s')) return 'Enregistrement désactivé pendant le test';
  return null;
}

export function useExamLockdown(options: UseExamLockdownOptions): ExamLockdown {
  const [armed, setArmed] = useState(false);
  const [breach, setBreach] = useState<Breach | null>(null);
  const [resumeError, setResumeError] = useState<string | null>(null);
  const [escapeLocked, setEscapeLocked] = useState(false);
  const [notice, setNotice] = useState<LockdownNotice | null>(null);

  const optionsRef = useRef(options);
  const armedRef = useRef(false);
  const enforceFullscreenRef = useRef(true);
  const countRef = useRef(options.violationCount);
  const struckOutRef = useRef(false);
  const graceUntilRef = useRef(0);
  /** Vrai entre la perte du focus et le retour effectif sur la page. */
  const awayRef = useRef(false);
  const lastIncidentRef = useRef<Incident | null>(null);
  /** Vrai tant que le bouclier est affiché. */
  const shieldedRef = useRef(false);

  useEffect(() => {
    optionsRef.current = options;
    countRef.current = options.violationCount;
  });

  const arm = useCallback((enforceFullscreen: boolean) => {
    enforceFullscreenRef.current = enforceFullscreen;
    struckOutRef.current = false;
    awayRef.current = false;
    shieldedRef.current = false;
    lastIncidentRef.current = null;
    armedRef.current = true;
    graceUntilRef.current = Date.now() + TRANSITION_GRACE_MS;
    setArmed(true);
  }, []);

  const disarm = useCallback(() => {
    armedRef.current = false;
    setArmed(false);
    setBreach(null);
    setResumeError(null);
    setNotice(null);
    setEscapeLocked(false);
  }, []);

  /** Non bloquant : le test démarre sans attendre la réponse à une éventuelle demande. */
  const captureEscape = useCallback(() => {
    graceUntilRef.current = Date.now() + PERMISSION_GRACE_MS;
    void lockEscapeKey().then((locked) => {
      graceUntilRef.current = Date.now() + TRANSITION_GRACE_MS;
      if (armedRef.current) setEscapeLocked(locked);
    });
  }, []);

  /** Enregistre une violation, ou la rattache à celle en cours, et masque le test. */
  const report = useCallback((kind: IncidentKind) => {
    if (!armedRef.current || struckOutRef.current) return;

    const now = Date.now();
    const last = lastIncidentRef.current;
    const needsFullscreen = enforceFullscreenRef.current && !isFullscreenActive();
    // Chrome quitte le plein écran quand on change d'onglet, mais n'émet `fullscreenchange`
    // qu'au retour : sous le bouclier, cette sortie appartient à l'incident déjà compté.
    const lateExit = kind === 'fullscreen-exit' && shieldedRef.current;
    const sameEpisode =
      last !== null && (awayRef.current || lateExit || now - last.at < COALESCE_MS);
    shieldedRef.current = true;

    setBreach((current) => ({
      kind: current && KIND_WEIGHT[current.kind] > KIND_WEIGHT[kind] ? current.kind : kind,
      at: sameEpisode && last ? last.at : now,
      needsFullscreen,
    }));

    if (sameEpisode && last) {
      if (KIND_WEIGHT[kind] > KIND_WEIGHT[last.kind]) {
        lastIncidentRef.current = { ...last, kind };
        optionsRef.current.onIncidentUpdate(last.id, { kind });
      }
      return;
    }

    const incident: Incident = {
      id: createId(),
      kind,
      at: now,
      questionIndex: optionsRef.current.getQuestionIndex(),
    };
    lastIncidentRef.current = incident;
    countRef.current += 1;
    optionsRef.current.onIncident(incident);

    if (countRef.current >= optionsRef.current.maxViolations) {
      struckOutRef.current = true;
      optionsRef.current.onStrikeOut();
    }
  }, []);

  const engage = useCallback(async (): Promise<EngageResult> => {
    const supported = isFullscreenSupported();
    if (supported && !(await enterFullscreen())) return 'refused';
    arm(supported);
    if (supported) captureEscape();
    return supported ? 'locked' : 'degraded';
  }, [arm, captureEscape]);

  const rearmAfterReload = useCallback(() => {
    if (armedRef.current) return;
    arm(isFullscreenSupported());
    // Le rechargement n'est pas une transition plein écran : aucun délai de grâce.
    graceUntilRef.current = 0;
    report('page-reload');
  }, [arm, report]);

  const resume = useCallback(async (): Promise<boolean> => {
    setResumeError(null);
    if (enforceFullscreenRef.current && !isFullscreenActive()) {
      graceUntilRef.current = Date.now() + TRANSITION_GRACE_MS;
      if (!(await enterFullscreen())) {
        setResumeError(
          'Le navigateur a refusé le plein écran. Cliquez à nouveau sur le bouton pour réessayer.',
        );
        return false;
      }
      captureEscape();
    }
    awayRef.current = false;
    shieldedRef.current = false;
    // Sans perte de focus (sortie du plein écran, rechargement), l'absence s'achève ici.
    const last = lastIncidentRef.current;
    if (last && last.durationMs === undefined) {
      const durationMs = Date.now() - last.at;
      lastIncidentRef.current = { ...last, durationMs };
      optionsRef.current.onIncidentUpdate(last.id, { durationMs });
    }
    setBreach(null);
    return true;
  }, [captureEscape]);

  const release = useCallback(async () => {
    disarm();
    unlockKeyboard();
    await leaveFullscreen();
  }, [disarm]);

  /* Surveillance du plein écran, de l'onglet et de la fenêtre. */
  useEffect(() => {
    if (!armed) return;

    let blurCheck: ReturnType<typeof setTimeout> | undefined;

    const markReturn = () => {
      if (!awayRef.current || document.visibilityState !== 'visible' || !document.hasFocus()) return;
      awayRef.current = false;
      const last = lastIncidentRef.current;
      if (last && last.durationMs === undefined) {
        const durationMs = Date.now() - last.at;
        lastIncidentRef.current = { ...last, durationMs };
        optionsRef.current.onIncidentUpdate(last.id, { durationMs });
      }
    };

    const onFullscreenChange = () => {
      if (!enforceFullscreenRef.current || isFullscreenActive()) return;
      report('fullscreen-exit');
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        report('tab-hidden');
        awayRef.current = true;
      } else {
        markReturn();
      }
    };

    // Un blur n'est retenu que si le focus manque toujours une fois le délai de grâce écoulé :
    // on écarte ainsi les pertes de focus dues au navigateur, sans laisser passer une vraie sortie.
    const confirmBlur = () => {
      if (document.hasFocus()) return;
      const remainingGrace = graceUntilRef.current - Date.now();
      if (remainingGrace > 0) {
        blurCheck = setTimeout(confirmBlur, Math.min(remainingGrace, 500));
        return;
      }
      report('window-blur');
      awayRef.current = true;
    };

    const onBlur = () => {
      clearTimeout(blurCheck);
      blurCheck = setTimeout(confirmBlur, BLUR_CONFIRM_MS);
    };

    for (const name of FULLSCREEN_EVENTS) document.addEventListener(name, onFullscreenChange);
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('blur', onBlur);
    window.addEventListener('focus', markReturn);

    // Une sortie survenue entre l'entrée en plein écran et la pose des écouteurs compte aussi.
    onFullscreenChange();

    return () => {
      clearTimeout(blurCheck);
      for (const name of FULLSCREEN_EVENTS) document.removeEventListener(name, onFullscreenChange);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('focus', markReturn);
    };
  }, [armed, report]);

  /* Durcissement des entrées : raccourcis, presse-papiers, clic droit, sélection, fermeture. */
  useEffect(() => {
    if (!armed) return;

    let noticeId = 0;
    const show = (text: string) => {
      noticeId += 1;
      setNotice({ id: noticeId, text });
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        if (optionsRef.current.onEscape?.()) return;
        show('Échap est verrouillé. Pour sortir, utilisez « Fin de test ».');
        return;
      }
      const reason = matchBlockedShortcut(event);
      if (!reason) return;
      event.preventDefault();
      event.stopPropagation();
      if (event.repeat) return;
      optionsRef.current.onBlockedInput();
      show(reason);
    };

    const blockAndCount = (event: Event) => {
      event.preventDefault();
      optionsRef.current.onBlockedInput();
      show(
        event.type === 'contextmenu'
          ? 'Clic droit désactivé pendant le test'
          : 'Copier-coller désactivé pendant le test',
      );
    };
    const blockSilently = (event: Event) => event.preventDefault();

    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      // La boîte de dialogue native retire le focus : ce n'est pas une sortie du candidat.
      graceUntilRef.current = Date.now() + TRANSITION_GRACE_MS;
      event.preventDefault();
      event.returnValue = '';
    };

    const counted = ['contextmenu', 'copy', 'cut', 'paste'] as const;
    const silent = ['dragstart', 'drop', 'selectstart'] as const;

    window.addEventListener('keydown', onKeyDown, { capture: true });
    for (const name of counted) document.addEventListener(name, blockAndCount, { capture: true });
    for (const name of silent) document.addEventListener(name, blockSilently, { capture: true });
    window.addEventListener('beforeunload', onBeforeUnload);
    document.documentElement.dataset.locked = 'true';

    return () => {
      window.removeEventListener('keydown', onKeyDown, { capture: true });
      for (const name of counted) {
        document.removeEventListener(name, blockAndCount, { capture: true });
      }
      for (const name of silent) {
        document.removeEventListener(name, blockSilently, { capture: true });
      }
      window.removeEventListener('beforeunload', onBeforeUnload);
      delete document.documentElement.dataset.locked;
    };
  }, [armed]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), NOTICE_MS);
    return () => clearTimeout(timer);
  }, [notice]);

  return {
    armed,
    breach,
    resumeError,
    escapeLocked,
    notice,
    engage,
    rearmAfterReload,
    resume,
    release,
  };
}
