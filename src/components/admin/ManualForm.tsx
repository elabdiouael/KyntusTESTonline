'use client';

import { ArrowLeft, CircleAlert } from 'lucide-react';
import Link from 'next/link';
import { useActionState, useId, useState } from 'react';
import { addManualAction, type ManualState } from '@/app/admin/actions';
import { Button } from '@/components/ui/Button';
import { SolidGlyph } from '@/components/ui/SolidGlyph';
import { TIERS } from '@/config/exam';
import styles from './Admin.module.css';

interface ManualFormProps {
  readonly candidate: string;
  /** Heure locale, au format d'un champ `datetime-local`. */
  readonly finishedAt: string;
  readonly tiers: readonly string[];
}

const INITIAL: ManualState = { error: null };

export function ManualForm(initial: ManualFormProps) {
  const [state, action, pending] = useActionState(addManualAction, INITIAL);
  // Champs contrôlés : React vide les autres après l'envoi, même refusé.
  const [candidate, setCandidate] = useState(initial.candidate);
  const [finishedAt, setFinishedAt] = useState(initial.finishedAt);
  const [tiers, setTiers] = useState(initial.tiers);
  const id = useId();

  const submit = (form: FormData) => {
    // Seul le navigateur connaît le fuseau horaire de l'heure saisie.
    form.set('finishedAt', String(new Date(finishedAt).getTime()));
    action(form);
  };

  return (
    <main className={styles.center}>
      <form className={styles.panel} action={submit} data-morph="">
        <Link className={styles.back} href="/admin" data-morph="">
          <ArrowLeft size={18} aria-hidden="true" />
          Tous les candidats
        </Link>
        <h1 className={styles.panelTitle}>Ajouter un résultat</h1>
        <p className={styles.panelText}>
          Pour un test dont les réponses n’ont pas été transmises. Il portera la mention « saisi à la
          main ».
        </p>
        <div className={styles.field}>
          <label htmlFor={`${id}-name`}>Prénom et nom du candidat</label>
          <input
            id={`${id}-name`}
            className={styles.input}
            name="candidate"
            autoComplete="off"
            required
            minLength={2}
            maxLength={60}
            value={candidate}
            onChange={(event) => setCandidate(event.target.value)}
            data-morph=""
          />
        </div>
        <div className={styles.field}>
          <label htmlFor={`${id}-end`}>Fin du test</label>
          <input
            id={`${id}-end`}
            className={styles.input}
            type="datetime-local"
            required
            value={finishedAt}
            onChange={(event) => setFinishedAt(event.target.value)}
            data-morph=""
          />
        </div>
        <fieldset className={styles.tierFields}>
          <legend>Bonnes réponses par palier</legend>
          {TIERS.map((tier, index) => (
            <label key={tier.difficulty} className={styles.tierField}>
              <SolidGlyph solid={tier.solid} size={26} />
              <span>{tier.difficulty}</span>
              <input
                className={styles.input}
                name={`tier-${index}`}
                type="number"
                inputMode="numeric"
                min={0}
                max={5}
                required
                value={tiers[index]}
                onChange={(event) =>
                  setTiers(tiers.map((value, at) => (at === index ? event.target.value : value)))
                }
                data-morph=""
              />
              <small>sur 5</small>
            </label>
          ))}
        </fieldset>
        {state.error ? (
          <p className={styles.error} role="alert">
            <CircleAlert size={16} aria-hidden="true" />
            {state.error}
          </p>
        ) : null}
        <Button type="submit" variant="primary" size="large" aria-busy={pending} disabled={pending}>
          {pending ? 'Enregistrement en cours' : 'Enregistrer le résultat'}
        </Button>
      </form>
    </main>
  );
}
