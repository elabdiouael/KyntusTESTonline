import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { AdminShell } from '@/components/admin/AdminShell';
import { EXAM_CONFIG } from '@/config/exam';

export const metadata: Metadata = {
  title: `Espace recruteur, ${EXAM_CONFIG.brand}`,
  description: 'Résultats des candidats.',
};

export default function AdminLayout({ children }: { readonly children: ReactNode }) {
  return <AdminShell>{children}</AdminShell>;
}
