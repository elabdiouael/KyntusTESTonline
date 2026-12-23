import { Wordmark } from '@/components/ui/Wordmark';
import styles from './Admin.module.css';

export function StoreSetup() {
  return (
    <main className={styles.center}>
      <div className={styles.panel} data-morph="">
        <Wordmark />
        <h1 className={styles.panelTitle}>Il manque la base de données</h1>
        <p className={styles.panelText}>
          Les tests ne sont pas encore enregistrés. Reliez une base au projet, une seule fois :
        </p>
        <ol className={styles.steps}>
          <li>Dans Vercel, ouvrez le projet, puis l’onglet Storage.</li>
          <li>Reliez une base Neon ou Prisma Postgres à ce projet (Connect).</li>
          <li>Dans Deployments, relancez le dernier déploiement (Redeploy).</li>
        </ol>
      </div>
    </main>
  );
}
