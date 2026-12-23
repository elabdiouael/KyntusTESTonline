import { FINISH_LABEL } from '@/lib/format';
import type { AttemptStatus } from '@/types/attempt';
import type { FinishReason } from '@/types/exam';

export function statusLabel(attempt: {
  readonly status: AttemptStatus;
  readonly finishReason: FinishReason | null;
  readonly manual: boolean;
}): string {
  if (attempt.manual) return 'Résultat saisi à la main';
  if (attempt.status === 'running') return 'Test en cours';
  if (attempt.status === 'abandoned') return 'Test quitté avant la fin';
  return FINISH_LABEL[attempt.finishReason ?? 'submitted'];
}
