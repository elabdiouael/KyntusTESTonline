'use client';

import { CircleAlert } from 'lucide-react';
import { useActionState, useId } from 'react';
import { loginAction, type LoginState } from '@/app/admin/actions';
import { Button } from '@/components/ui/Button';
import { Wordmark } from '@/components/ui/Wordmark';
import styles from './Admin.module.css';

const INITIAL: LoginState = { username: '', error: null };

export function LoginForm() {
  const [state, action, pending] = useActionState(loginAction, INITIAL);
  const id = useId();
  const describedBy = state.error ? `${id}-error` : undefined;

  return (
    <main className={styles.center}>
      <form className={styles.panel} action={action} data-morph="">
        <Wordmark />
        <h1 className={styles.panelTitle}>Espace recruteur</h1>
        <div className={styles.field}>
          <label htmlFor={`${id}-user`}>Identifiant</label>
          <input
            id={`${id}-user`}
            className={styles.input}
            name="username"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            required
            defaultValue={state.username}
            aria-describedby={describedBy}
            data-morph=""
          />
        </div>
        <div className={styles.field}>
          <label htmlFor={`${id}-pass`}>Mot de passe</label>
          <input
            id={`${id}-pass`}
            className={styles.input}
            name="password"
            type="password"
            autoComplete="current-password"
            required
            aria-describedby={describedBy}
            data-morph=""
          />
        </div>
        {state.error ? (
          <p id={`${id}-error`} className={styles.error} role="alert">
            <CircleAlert size={16} aria-hidden="true" />
            {state.error}
          </p>
        ) : null}
        <Button type="submit" variant="primary" size="large" aria-busy={pending} disabled={pending}>
          {pending ? 'Connexion en cours' : 'Se connecter'}
        </Button>
      </form>
    </main>
  );
}
