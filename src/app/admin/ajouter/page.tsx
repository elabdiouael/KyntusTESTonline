import { ManualForm } from '@/components/admin/ManualForm';
import { TIERS } from '@/config/exam';
import { requireAdmin } from '@/lib/server/auth';

export const dynamic = 'force-dynamic';

interface AddPageProps {
  readonly searchParams: Promise<Record<string, string | string[] | undefined>>;
}

/** Le formulaire peut être prérempli : ?nom=…&fin=2026-01-31T16:00&scores=5,5,5,4,4 */
export default async function AddPage({ searchParams }: AddPageProps) {
  await requireAdmin();
  const params = await searchParams;
  const text = (name: string) => {
    const value = params[name];
    return typeof value === 'string' ? value : '';
  };
  const scores = text('scores').split(',');
  return (
    <ManualForm
      candidate={text('nom').slice(0, 60)}
      finishedAt={/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(text('fin')) ? text('fin') : ''}
      tiers={TIERS.map((_, index) => (/^\d$/.test(scores[index] ?? '') ? scores[index]! : ''))}
    />
  );
}
