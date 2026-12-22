import { FileCode2 } from 'lucide-react';
import { memo } from 'react';
import { highlight, type TokenKind } from '@/lib/highlight';
import type { CodeSnippet } from '@/types/exam';
import styles from './CodeBlock.module.css';

const TOKEN_CLASS: Readonly<Record<TokenKind, string | undefined>> = {
  plain: styles.plain,
  keyword: styles.keyword,
  type: styles.type,
  function: styles.function,
  string: styles.string,
  number: styles.number_,
  comment: styles.comment,
  property: styles.property,
  tag: styles.tag,
  punctuation: styles.punctuation,
};

interface CodeBlockProps {
  readonly snippet: CodeSnippet;
  readonly className?: string;
}

export const CodeBlock = memo(function CodeBlock({ snippet, className }: CodeBlockProps) {
  const lines = highlight(snippet.code, snippet.language);

  return (
    <figure className={className ? `${styles.frame} ${className}` : styles.frame} data-morph="">
      <div className={styles.clip}>
      <figcaption className={styles.header}>
        <FileCode2 size={15} aria-hidden="true" />
        {snippet.filename}
      </figcaption>
      {/* Zone défilante : focusable pour rester utilisable au clavier. */}
      <div className={styles.scroller} tabIndex={0} role="region" aria-label={`Code ${snippet.filename}`}>
        <pre className={styles.pre}>
          <code>
            {lines.map((tokens, lineIndex) => (
              <span key={lineIndex} className={styles.line} data-morph="">
                <span className={styles.number} aria-hidden="true">
                  {lineIndex + 1}
                </span>
                <span className={styles.content}>
                  {tokens.map((token, tokenIndex) => (
                    <span key={tokenIndex} className={TOKEN_CLASS[token.kind]}>
                      {token.text}
                    </span>
                  ))}
                  {'\n'}
                </span>
              </span>
            ))}
          </code>
        </pre>
      </div>
      </div>
    </figure>
  );
});
