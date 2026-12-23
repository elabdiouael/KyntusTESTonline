'use client';

import { LazyMotion, MotionConfig, domAnimation } from 'framer-motion';
import type { ReactNode } from 'react';
import { useTouchMorph } from '@/hooks/useMorphInput';
import styles from './Admin.module.css';

export function AdminShell({ children }: { readonly children: ReactNode }) {
  useTouchMorph();
  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">
        <div className={styles.shell}>{children}</div>
      </MotionConfig>
    </LazyMotion>
  );
}
