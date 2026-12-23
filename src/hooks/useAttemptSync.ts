'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { isDelivered, markDelivered } from '@/lib/storage';
import type { ExamSession } from '@/types/exam';

export type SyncStatus = 'idle' | 'sending' | 'sent' | 'failed';

const PROGRESS_DELAY_MS = 3000;
const RETRY_DELAYS_MS = [0, 2000, 6000, 15000] as const;

async function send(session: ExamSession): Promise<boolean> {
  try {
    const response = await fetch('/api/tentatives', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(session),
      // L'envoi aboutit même si l'onglet se ferme juste après « Fin de test ».
      keepalive: true,
    });
    return response.ok;
  } catch {
    return false;
  }
}

/**
 * Transmet le test au recruteur : l'avancement de temps en temps, puis le résultat final,
 * avec plusieurs essais. Un échec pendant le test reste silencieux pour ne pas déranger.
 */
export function useAttemptSync(session: ExamSession) {
  const [status, setStatus] = useState<SyncStatus>('idle');
  const [round, setRound] = useState(0);
  const latest = useRef(session);
  // Un envoi à la fois : un avancement en retard ne peut pas suivre le résultat final.
  const queue = useRef<Promise<unknown>>(Promise.resolve());

  useEffect(() => {
    latest.current = session;
  }, [session]);

  const { stage, id, answers, incidents } = session;

  useEffect(() => {
    if (stage !== 'exam') return;
    const timer = setTimeout(() => {
      queue.current = queue.current.then(() => send(latest.current));
    }, PROGRESS_DELAY_MS);
    return () => clearTimeout(timer);
  }, [stage, id, answers, incidents]);

  useEffect(() => {
    if (stage !== 'results') {
      setStatus('idle');
      return;
    }
    if (isDelivered(id)) {
      setStatus('sent');
      return;
    }
    let cancelled = false;
    setStatus('sending');
    void (async () => {
      await queue.current;
      for (const delay of RETRY_DELAYS_MS) {
        if (delay > 0) await new Promise((resolve) => setTimeout(resolve, delay));
        if (cancelled) return;
        if (await send(latest.current)) {
          markDelivered(id);
          if (!cancelled) setStatus('sent');
          return;
        }
      }
      if (!cancelled) setStatus('failed');
    })();
    return () => {
      cancelled = true;
    };
  }, [stage, id, round]);

  const retry = useCallback(() => setRound((value) => value + 1), []);

  useEffect(() => {
    if (status !== 'failed') return;
    window.addEventListener('online', retry);
    return () => window.removeEventListener('online', retry);
  }, [status, retry]);

  return { status, retry };
}
