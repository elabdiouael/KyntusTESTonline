'use client';

import { LogOut, Plus, RefreshCw, Search } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState, useTransition } from 'react';
import { logoutAction } from '@/app/admin/actions';
import { Button } from '@/components/ui/Button';
import { KineticText } from '@/components/ui/KineticText';
import { SolidGlyph } from '@/components/ui/SolidGlyph';
import { Wordmark } from '@/components/ui/Wordmark';
import { TIERS } from '@/config/exam';
import { useMounted } from '@/hooks/useMounted';
import { formatDate, formatDuration, plural } from '@/lib/format';
import type { AttemptSummary } from '@/types/attempt';
import styles from './Admin.module.css';
import { statusLabel } from './status';

type Sort = 'recent' | 'score';

const fold = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase();

function describe(attempts: readonly AttemptSummary[]): string {
  const finished = attempts.filter((attempt) => attempt.status === 'finished');
  const running = attempts.filter((attempt) => attempt.status === 'running').length;
  const parts = [plural(finished.length, 'test terminé', 'tests terminés')];
  if (running > 0) parts.push(`${running} en cours`);
  const total = finished[0]?.total;
  if (!total) return `${parts.join(', ')}.`;
  const mean = finished.reduce((sum, attempt) => sum + attempt.correct, 0) / finished.length;
  return `${parts.join(', ')}. Score moyen : ${mean.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} sur ${total}.`;
}

export function AttemptTable({ attempts }: { readonly attempts: readonly AttemptSummary[] }) {
  const router = useRouter();
  const mounted = useMounted();
  const [refreshing, startRefresh] = useTransition();
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<Sort>('recent');

  const visible = useMemo(() => {
    const needle = fold(query.trim());
    const list = attempts.filter((attempt) => fold(attempt.candidate).includes(needle));
    return sort === 'recent' ? list : list.sort((a, b) => b.correct - a.correct);
  }, [attempts, query, sort]);

  return (
    <main className={styles.page}>
      <header className={styles.bar}>
        <Wordmark />
        <form action={logoutAction}>
          <Button type="submit" variant="quiet">
            <LogOut size={17} aria-hidden="true" />
            Se déconnecter
          </Button>
        </form>
      </header>

      <div className={styles.heading}>
        <div>
          <h1>
            <KineticText text="Candidats" />
          </h1>
          <p className={styles.lead}>{describe(attempts)}</p>
        </div>
        <div className={styles.headingActions}>
          <Button onClick={() => router.push('/admin/ajouter')}>
            <Plus size={17} aria-hidden="true" />
            Ajouter un résultat
          </Button>
          <Button onClick={() => startRefresh(() => router.refresh())} aria-busy={refreshing}>
            <RefreshCw size={17} aria-hidden="true" className={refreshing ? styles.spin : undefined} />
            Actualiser
          </Button>
        </div>
      </div>

      {attempts.length === 0 ? (
        <p className={styles.empty}>
          Aucun test pour l’instant. Envoyez l’adresse du site à un candidat : son test apparaîtra ici
          dès qu’il commence.
        </p>
      ) : (
        <>
          <div className={styles.tools}>
            <label className={styles.search}>
              <span className="visually-hidden">Chercher un candidat</span>
              <Search size={18} aria-hidden="true" />
              <input
                className={styles.input}
                type="search"
                placeholder="Chercher un nom"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                data-morph=""
              />
            </label>
            <label className={styles.sort}>
              Trier par
              <select
                className={styles.input}
                value={sort}
                onChange={(event) => setSort(event.target.value as Sort)}
                data-morph=""
              >
                <option value="recent">Date</option>
                <option value="score">Score</option>
              </select>
            </label>
          </div>

          {visible.length === 0 ? (
            <p className={styles.empty}>Aucun candidat ne porte ce nom.</p>
          ) : (
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">Candidat</th>
                  <th scope="col">Score</th>
                  <th scope="col">Par palier</th>
                  <th scope="col">Violations</th>
                  <th scope="col">Durée</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((attempt) => (
                  <tr key={attempt.id} data-morph="">
                    <td>
                      <Link className={styles.name} href={`/admin/${attempt.id}`}>
                        {attempt.candidate}
                      </Link>
                      <span className={styles.meta}>
                        {mounted ? formatDate(attempt.createdAt) : '\u00a0'}
                      </span>
                      {attempt.finishReason === 'submitted' && !attempt.manual ? null : (
                        <span
                          className={styles.status}
                          data-status={attempt.manual ? 'manual' : attempt.status}
                        >
                          {statusLabel(attempt)}
                        </span>
                      )}
                    </td>
                    <td className={styles.score}>
                      {attempt.correct}
                      <small> / {attempt.total}</small>
                    </td>
                    <td>
                      <ul className={styles.tiers}>
                        {attempt.tiers.map((tier, index) => (
                          <li key={tier.difficulty} title={tier.difficulty}>
                            <SolidGlyph solid={TIERS[index]!.solid} size={20} />
                            <span className="visually-hidden">{tier.difficulty} : </span>
                            {tier.correct}/{tier.total}
                          </li>
                        ))}
                      </ul>
                    </td>
                    <td data-label="Violations" data-alert={attempt.violations > 0 || undefined}>
                      {attempt.manual ? 'Inconnues' : attempt.violations}
                    </td>
                    <td data-label="Durée">
                      {attempt.manual
                        ? 'Inconnue'
                        : attempt.durationMs === null
                          ? `${attempt.answered} réponses`
                          : formatDuration(attempt.durationMs)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </>
      )}
    </main>
  );
}
