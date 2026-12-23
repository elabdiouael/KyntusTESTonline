import { notFound } from 'next/navigation';
import { AttemptDetail } from '@/components/admin/AttemptDetail';
import { getAttempt, getStatus } from '@/lib/server/attempts';
import { requireAdmin } from '@/lib/server/auth';

export const dynamic = 'force-dynamic';

export default async function AttemptPage({ params }: { readonly params: Promise<{ id: string }> }) {
  await requireAdmin();
  const attempt = await getAttempt((await params).id);
  if (!attempt) notFound();
  return <AttemptDetail attempt={attempt} status={getStatus(attempt)} />;
}
