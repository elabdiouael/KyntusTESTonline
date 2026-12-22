'use client';

import dynamic from 'next/dynamic';
import { useReducedMotion } from 'framer-motion';
import { Component, useEffect, useRef, useState, type ReactNode } from 'react';
import { TIERS } from '@/config/exam';
import type { TierScore } from '@/lib/scoring';
import type { Stage } from '@/types/exam';
import { useSceneAnchor } from './SceneAnchor';
import styles from './Scene.module.css';

const SceneCanvas = dynamic(() => import('./SceneCanvas'), { ssr: false });

interface SceneLayerProps {
  readonly stage: Stage;
  readonly answered: readonly boolean[];
  readonly tierScores: readonly TierScore[] | null;
  readonly highlightedTier: number | null;
  readonly onHighlightTier: (tier: number | null) => void;
}

interface SceneBoundaryProps {
  readonly children: ReactNode;
  readonly onFailure: () => void;
}

/** Si WebGL échoue, la page garde toutes ses fonctions et l'ancre affiche les solides en 2D. */
class SceneBoundary extends Component<SceneBoundaryProps, { failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  override componentDidCatch() {
    this.props.onFailure();
  }

  override render() {
    return this.state.failed ? null : this.props.children;
  }
}

function detectWebGL(): boolean {
  try {
    return Boolean(document.createElement('canvas').getContext('webgl2'));
  } catch {
    return false;
  }
}

export function SceneLayer(props: SceneLayerProps) {
  const layerRef = useRef<HTMLDivElement>(null);
  const labelRefs = useRef<(HTMLElement | null)[]>([]);
  const { anchorRef, reportUnavailable } = useSceneAnchor();
  const reducedMotion = useReducedMotion() ?? false;
  const [supported, setSupported] = useState(false);
  const [inView, setInView] = useState(true);

  // La 3D attend que la page soit affichée et le navigateur au repos.
  useEffect(() => {
    const begin = () => {
      if (detectWebGL()) setSupported(true);
      else reportUnavailable();
    };
    if (typeof window.requestIdleCallback === 'function') {
      const handle = window.requestIdleCallback(begin, { timeout: 600 });
      return () => window.cancelIdleCallback(handle);
    }
    const handle = setTimeout(begin, 120);
    return () => clearTimeout(handle);
  }, [reportUnavailable]);

  // Hors de l'écran (lecture de la correction), le rendu s'arrête complètement.
  useEffect(() => {
    const layer = layerRef.current;
    if (!layer) return;
    const observer = new IntersectionObserver(([entry]) => setInView(entry?.isIntersecting ?? true));
    observer.observe(layer);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <div className={styles.backdrop} aria-hidden="true" />
      <div
        ref={layerRef}
        className={styles.layer}
        data-stage={props.stage}
        data-ready={supported || undefined}
        aria-hidden="true"
      >
        {supported ? (
          <SceneBoundary onFailure={reportUnavailable}>
            <SceneCanvas
              {...props}
              anchorRef={anchorRef}
              labelRefs={labelRefs}
              reducedMotion={reducedMotion}
              running={inView}
            />
            {props.stage === 'results' && props.tierScores
              ? props.tierScores.map((score, index) => (
                  <div
                    key={score.difficulty}
                    ref={(element) => {
                      labelRefs.current[index] = element;
                    }}
                    className={styles.labelSlot}
                  >
                    <div
                      className={styles.columnLabel}
                      data-active={props.highlightedTier === index || undefined}
                    >
                      <span>
                        {score.correct}/{score.total}
                      </span>
                      {TIERS[index]?.difficulty}
                    </div>
                  </div>
                ))
              : null}
          </SceneBoundary>
        ) : null}
      </div>
    </>
  );
}
