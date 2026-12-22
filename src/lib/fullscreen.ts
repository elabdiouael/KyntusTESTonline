/**
 * Accès unifié aux API Fullscreen et Keyboard Lock.
 * Safari < 16.4 n'expose que les variantes préfixées `webkit`, et la Keyboard Lock API
 * n'existe que sur les navigateurs Chromium, en contexte sécurisé.
 */

interface KeyboardLockApi {
  lock?: (keyCodes?: readonly string[]) => Promise<void>;
  unlock?: () => void;
}

interface PrefixedDocument extends Document {
  readonly webkitFullscreenElement?: Element | null;
  readonly webkitFullscreenEnabled?: boolean;
  readonly webkitExitFullscreen?: () => Promise<void> | void;
}

interface PrefixedElement extends HTMLElement {
  readonly webkitRequestFullscreen?: () => Promise<void> | void;
}

export const FULLSCREEN_EVENTS = ['fullscreenchange', 'webkitfullscreenchange'] as const;

function getKeyboard(): KeyboardLockApi | undefined {
  return (navigator as Navigator & { keyboard?: KeyboardLockApi }).keyboard;
}

export function isFullscreenSupported(): boolean {
  const doc = document as PrefixedDocument;
  const root = document.documentElement as PrefixedElement;
  const enabled = doc.fullscreenEnabled ?? doc.webkitFullscreenEnabled ?? false;
  return (
    enabled &&
    (typeof root.requestFullscreen === 'function' ||
      typeof root.webkitRequestFullscreen === 'function')
  );
}

export function isKeyboardLockSupported(): boolean {
  return typeof getKeyboard()?.lock === 'function';
}

export function isFullscreenActive(): boolean {
  const doc = document as PrefixedDocument;
  return Boolean(doc.fullscreenElement ?? doc.webkitFullscreenElement);
}

/** Doit être appelé dans la continuité directe d'un geste utilisateur. */
export async function enterFullscreen(): Promise<boolean> {
  if (isFullscreenActive()) return true;
  const root = document.documentElement as PrefixedElement;
  try {
    if (typeof root.requestFullscreen === 'function') {
      await root.requestFullscreen({ navigationUI: 'hide' });
      return isFullscreenActive();
    }
    if (typeof root.webkitRequestFullscreen === 'function') {
      await root.webkitRequestFullscreen();
      // La variante préfixée ne renvoie pas de promesse : on laisse l'événement arriver.
      await new Promise((resolve) => setTimeout(resolve, 350));
      return isFullscreenActive();
    }
  } catch {
    return false;
  }
  return false;
}

export async function leaveFullscreen(): Promise<void> {
  if (!isFullscreenActive()) return;
  const doc = document as PrefixedDocument;
  try {
    if (typeof doc.exitFullscreen === 'function') await doc.exitFullscreen();
    else await doc.webkitExitFullscreen?.();
  } catch {
    // Le navigateur est déjà sorti du plein écran : rien à restaurer.
  }
}

export async function lockEscapeKey(): Promise<boolean> {
  try {
    const keyboard = getKeyboard();
    if (typeof keyboard?.lock !== 'function') return false;
    await keyboard.lock(['Escape']);
    return true;
  } catch {
    return false;
  }
}

export function unlockKeyboard(): void {
  try {
    getKeyboard()?.unlock?.();
  } catch {
    // Sans effet si aucun verrou n'était posé.
  }
}
