import { AttemptTable } from '@/components/admin/AttemptTable';
import { StoreSetup } from '@/components/admin/StoreSetup';
import { listAttempts } from '@/lib/server/attempts';
import { requireAdmin } from '@/lib/server/auth';
import { getStore, StoreNotConfiguredError } from '@/lib/server/store';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  try {
    getStore();
  } catch (error) {
    if (error instanceof StoreNotConfiguredError) return <StoreSetup />;
    throw error;
  }
  await requireAdmin();
  return <AttemptTable attempts={await listAttempts()} />;
}
