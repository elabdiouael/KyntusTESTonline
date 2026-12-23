'use client';

import { Button } from '@/components/ui/Button';
import styles from '@/components/admin/Admin.module.css';

export default function AdminError({ reset }: { readonly reset: () => void }) {
  return (
    <main className={styles.center}>
      <div className={styles.panel}>
        <h1 className={styles.panelTitle}>Les résultats ne se chargent pas</h1>
        <p className={styles.panelText}>
          La base de données n’a pas répondu. Vérifiez qu’elle est active dans Vercel, puis réessayez.
        </p>
        <Button variant="primary" onClick={() => reset()}>
          Réessayer
        </Button>
      </div>
    </main>
  );
}
