'use client';

import { useSyncExternalStore } from 'react';

const subscribe = () => () => undefined;

/** Faux au rendu serveur : le serveur ne connaît pas le fuseau horaire du lecteur. */
export function useMounted(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}
