import { redirect } from 'next/navigation';
import { LoginForm } from '@/components/admin/LoginForm';
import { StoreSetup } from '@/components/admin/StoreSetup';
import { isAdmin } from '@/lib/server/auth';
import { getStore, StoreNotConfiguredError } from '@/lib/server/store';

export const dynamic = 'force-dynamic';

export default async function LoginPage() {
  try {
    getStore();
  } catch (error) {
    if (error instanceof StoreNotConfiguredError) return <StoreSetup />;
    throw error;
  }
  if (await isAdmin()) redirect('/admin');
  return <LoginForm />;
}
