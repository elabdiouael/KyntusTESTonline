'use client';

import { CircleAlert } from 'lucide-react';
import { useId, useRef, useState, type FormEvent } from 'react';
import { MagneticButton } from '@/components/ui/Button';
import { EXAM_CONFIG } from '@/config/exam';
import type { EngageResult } from '@/hooks/useExamLockdown';
import styles from './Briefing.module.css';

interface StartFormProps {
  readonly initialName: string;
  readonly fullscreenAvailable: boolean;
  /** Doit demander le plein écran immédiatement : le navigateur exige un geste utilisateur. */
  readonly onStart: (candidate: string) => Promise<EngageResult>;
}

function ErrorText({ id, children }: { readonly id: string; readonly children: string }) {
  return (
    <p id={id} className={styles.error} role="alert">
      <CircleAlert size={16} aria-hidden="true" />
      {children}
    </p>
  );
}

export function StartForm({ initialName, fullscreenAvailable, onStart }: StartFormProps) {
  const [name, setName] = useState(initialName);
  const [accepted, setAccepted] = useState(false);
  const [nameError, setNameError] = useState<string | null>(null);
  const [consentError, setConsentError] = useState<string | null>(null);
  const [startError, setStartError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);
  const consentRef = useRef<HTMLInputElement>(null);
  const id = useId();

  const validateName = (value: string) =>
    value.trim().length >= 2 ? null : 'Indiquez votre nom : il figurera sur vos résultats.';

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (starting) return;

    const nextNameError = validateName(name);
    const nextConsentError = accepted
      ? null
      : 'Cochez cette case pour accepter le mode verrouillé et commencer.';
    setNameError(nextNameError);
    setConsentError(nextConsentError);
    setStartError(null);
    if (nextNameError) return nameRef.current?.focus();
    if (nextConsentError) return consentRef.current?.focus();

    setStarting(true);
    const result = await onStart(name.trim().replace(/\s+/g, ' '));
    setStarting(false);
    if (result === 'refused') {
      setStartError(
        'Le navigateur a refusé le plein écran. Autorisez-le pour ce site, puis cliquez à nouveau.',
      );
    }
  };

  return (
    <form className={styles.form} data-morph="" onSubmit={handleSubmit} noValidate>
      <div>
        <label className={styles.label} htmlFor={`${id}-name`}>
          Prénom et nom
        </label>
        <input
          ref={nameRef}
          id={`${id}-name`}
          className={styles.input}
          data-morph=""
          type="text"
          autoComplete="name"
          maxLength={60}
          value={name}
          aria-invalid={nameError ? true : undefined}
          aria-describedby={nameError ? `${id}-name-error` : undefined}
          onChange={(event) => {
            setName(event.target.value);
            setNameError(null);
          }}
          onBlur={() => {
            if (name !== '') setNameError(validateName(name));
          }}
        />
        {nameError ? <ErrorText id={`${id}-name-error`}>{nameError}</ErrorText> : null}
      </div>

      <div>
        <label className={styles.consent} data-morph="">
          <input
            ref={consentRef}
            className={styles.checkbox}
            type="checkbox"
            checked={accepted}
            aria-invalid={consentError ? true : undefined}
            aria-describedby={consentError ? `${id}-consent-error` : undefined}
            onChange={(event) => {
              setAccepted(event.target.checked);
              setConsentError(null);
            }}
          />
          <span>
            J’accepte le mode verrouillé (plein écran obligatoire, sorties enregistrées, arrêt après{' '}
            {EXAM_CONFIG.maxViolations} violations) et l’envoi de mes réponses au recruteur.
          </span>
        </label>
        {consentError ? <ErrorText id={`${id}-consent-error`}>{consentError}</ErrorText> : null}
      </div>

      <MagneticButton type="submit" className={styles.submit} aria-busy={starting}>
        {fullscreenAvailable ? 'Commencer le test (Plein écran)' : 'Commencer le test'}
      </MagneticButton>
      {startError ? <ErrorText id={`${id}-start-error`}>{startError}</ErrorText> : null}

      <a className={styles.rulesLink} data-morph="" href="#regles">
        Lire les règles du mode verrouillé
      </a>
    </form>
  );
}
