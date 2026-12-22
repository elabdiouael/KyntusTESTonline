'use client';

import { useEffect, useState } from 'react';
import { isFullscreenSupported, isKeyboardLockSupported } from '@/lib/fullscreen';

export interface SystemStatus {
  readonly fullscreen: boolean;
  readonly keyboardLock: boolean;
  readonly wideScreen: boolean;
}

/** `null` pendant le rendu serveur et la première image. */
export function useSystemStatus(): SystemStatus | null {
  const [status, setStatus] = useState<SystemStatus | null>(null);

  useEffect(() => {
    const read = () =>
      setStatus({
        fullscreen: isFullscreenSupported(),
        keyboardLock: isKeyboardLockSupported(),
        wideScreen: window.innerWidth >= 1080,
      });
    read();
    window.addEventListener('resize', read);
    return () => window.removeEventListener('resize', read);
  }, []);

  return status;
}
