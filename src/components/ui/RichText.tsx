import { Fragment } from 'react';
import { typo } from '@/lib/format';
import styles from './RichText.module.css';

/** Affiche un texte où les segments entre `accents graves` passent en police de code. */
export function RichText({ text }: { readonly text: string }) {
  return text.split('`').map((segment, index) =>
    index % 2 === 1 ? (
      <code
        key={index}
        data-morph=""
        className={segment.length <= 22 ? `${styles.code} ${styles.short}` : styles.code}
      >
        {segment}
      </code>
    ) : (
      <Fragment key={index}>{typo(segment)}</Fragment>
    ),
  );
}
