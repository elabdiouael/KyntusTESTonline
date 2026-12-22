'use client';

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react';
import { SolidGlyph } from '@/components/ui/SolidGlyph';
import { TIERS } from '@/config/exam';
import styles from './SceneAnchor.module.css';

interface SceneAnchorValue {
  readonly anchorRef: RefObject<HTMLElement | null>;
  /** WebGL absent ou en échec : l'ancre dessine elle-même les solides, à plat. */
  readonly unavailable: boolean;
  readonly reportUnavailable: () => void;
}

const SceneAnchorContext = createContext<SceneAnchorValue | null>(null);

/**
 * La scène 3D est unique et persistante. Chaque écran lui réserve une zone vide dans sa mise
 * en page (l'ancre) et la composition vient s'y loger : c'est le CSS qui place la 3D.
 */
export function SceneAnchorProvider({ children }: { readonly children: ReactNode }) {
  const anchorRef = useRef<HTMLElement | null>(null);
  const [unavailable, setUnavailable] = useState(false);
  const reportUnavailable = useCallback(() => setUnavailable(true), []);
  const value = useMemo(
    () => ({ anchorRef, unavailable, reportUnavailable }),
    [unavailable, reportUnavailable],
  );
  return <SceneAnchorContext value={value}>{children}</SceneAnchorContext>;
}

export function useSceneAnchor(): SceneAnchorValue {
  const value = useContext(SceneAnchorContext);
  if (!value) throw new Error('useSceneAnchor doit être utilisé dans SceneAnchorProvider');
  return value;
}

export function SceneAnchor({ className }: { readonly className?: string }) {
  const { anchorRef, unavailable } = useSceneAnchor();
  const attach = useCallback(
    (element: HTMLDivElement | null) => {
      if (!element) return;
      anchorRef.current = element;
      return () => {
        if (anchorRef.current === element) anchorRef.current = null;
      };
    },
    [anchorRef],
  );
  return (
    <div ref={attach} className={className} aria-hidden="true">
      {unavailable ? (
        <div className={styles.fallback}>
          {TIERS.map((tier) => (
            <SolidGlyph
              key={tier.solid}
              solid={tier.solid}
              size={48}
              tone="light"
              className={styles[tier.solid]}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}
