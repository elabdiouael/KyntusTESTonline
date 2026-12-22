'use client';

import * as m from 'framer-motion/m';
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { useFocusTrap } from '@/hooks/useFocusTrap';
import styles from './Dialog.module.css';

interface DialogProps {
  readonly title: string;
  readonly children: ReactNode;
  readonly actions: ReactNode;
  readonly illustration?: ReactNode;
  /** `shield` : opaque, au-dessus de tout, sans autre issue que ses boutons. */
  readonly variant?: 'dialog' | 'shield';
  /** Fermeture par Échap. Pendant le test, c'est le verrouillage qui intercepte la touche. */
  readonly onDismiss?: () => void;
}

/** À placer dans un `AnimatePresence`. L'appelant rend le reste de l'interface inerte. */
export function Dialog({
  title,
  children,
  actions,
  illustration,
  variant = 'dialog',
  onDismiss,
}: DialogProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const bodyId = useId();
  useFocusTrap(panelRef);

  useEffect(() => {
    if (!onDismiss) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onDismiss();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onDismiss]);

  return (
    <div className={variant === 'shield' ? `${styles.overlay} ${styles.shield}` : styles.overlay}>
      <m.div
        className={styles.veil}
        // Le bouclier masque sans délai : une transition laisserait lire la question.
        initial={{ opacity: variant === 'shield' ? 1 : 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
      />
      <m.div
        ref={panelRef}
        className={styles.panel}
        data-morph=""
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={bodyId}
        tabIndex={-1}
        initial={{ opacity: 0, transform: 'perspective(900px) translateY(18px) rotateX(-7deg) scale(0.97)' }}
        animate={{ opacity: 1, transform: 'perspective(900px) translateY(0px) rotateX(0deg) scale(1)' }}
        exit={{ opacity: 0, transform: 'perspective(900px) translateY(8px) rotateX(0deg) scale(0.98)' }}
        transition={{ type: 'spring', duration: 0.42, bounce: 0.16 }}
      >
        {illustration}
        <h2 id={titleId} className={styles.title} data-morph="text">
          {title}
        </h2>
        <div id={bodyId} className={styles.body}>
          {children}
        </div>
        <div className={styles.actions}>{actions}</div>
      </m.div>
    </div>
  );
}
