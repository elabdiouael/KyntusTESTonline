import type { SnippetLanguage } from '@/types/exam';

export type TokenKind =
  | 'plain'
  | 'keyword'
  | 'type'
  | 'function'
  | 'string'
  | 'number'
  | 'comment'
  | 'property'
  | 'tag'
  | 'punctuation';

export interface Token {
  readonly kind: TokenKind;
  readonly text: string;
}

interface Rule {
  readonly kind: TokenKind;
  readonly pattern: RegExp;
}

const JAVA_KEYWORDS =
  'abstract|boolean|break|byte|case|catch|char|class|continue|default|do|double|else|enum|extends|final|finally|float|for|if|implements|import|instanceof|int|interface|long|new|null|package|private|protected|public|record|return|short|static|super|switch|this|throw|throws|true|false|try|var|void|while';

const JS_KEYWORDS =
  'as|async|await|break|case|catch|class|const|continue|default|delete|do|else|export|extends|false|finally|for|from|function|if|import|in|instanceof|let|new|null|of|return|static|super|switch|this|throw|true|try|typeof|undefined|var|void|while|yield';

const COMMENT: Rule = { kind: 'comment', pattern: /\/\/[^\n]*|\/\*[\s\S]*?\*\//y };
const NUMBER: Rule = { kind: 'number', pattern: /\b\d[\d_]*(?:\.\d+)?[LlFfDd]?\b/y };
const PUNCTUATION: Rule = { kind: 'punctuation', pattern: /[{}()[\];,.<>=+\-*/%!&|?:^~@#]+/y };

const RULES: Readonly<Record<SnippetLanguage, readonly Rule[]>> = {
  java: [
    COMMENT,
    { kind: 'string', pattern: /"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'/y },
    { kind: 'keyword', pattern: new RegExp(`\\b(?:${JAVA_KEYWORDS})\\b`, 'y') },
    NUMBER,
    { kind: 'type', pattern: /\b[A-Z][A-Za-z0-9_]*\b/y },
    { kind: 'function', pattern: /\b[a-z_]\w*(?=\s*\()/y },
    PUNCTUATION,
  ],
  javascript: [
    COMMENT,
    { kind: 'string', pattern: /"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`/y },
    { kind: 'keyword', pattern: new RegExp(`\\b(?:${JS_KEYWORDS})\\b`, 'y') },
    NUMBER,
    { kind: 'type', pattern: /\b[A-Z][A-Za-z0-9_]*\b/y },
    { kind: 'function', pattern: /\b[a-z_$][\w$]*(?=\s*\()/y },
    PUNCTUATION,
  ],
  tsx: [
    COMMENT,
    { kind: 'string', pattern: /"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`/y },
    // Balises JSX : `<Onglets`, `</p`, mais pas les comparaisons `a < b`.
    { kind: 'tag', pattern: /<\/?[A-Za-z][\w.]*(?=[\s/>])/y },
    { kind: 'keyword', pattern: new RegExp(`\\b(?:${JS_KEYWORDS})\\b`, 'y') },
    NUMBER,
    { kind: 'type', pattern: /\b[A-Z][A-Za-z0-9_]*\b/y },
    { kind: 'function', pattern: /\b[a-z_$][\w$]*(?=\s*\()/y },
    PUNCTUATION,
  ],
  css: [
    COMMENT,
    { kind: 'type', pattern: /[.#][A-Za-z][\w-]*/y },
    { kind: 'property', pattern: /[a-z-]+(?=\s*:)/y },
    { kind: 'number', pattern: /-?\d+(?:\.\d+)?(?:px|ms|s|rem|em|%|deg|vh|vw)?/y },
    { kind: 'function', pattern: /[a-zA-Z-]+(?=\()/y },
    { kind: 'keyword', pattern: /[a-z][a-z-]*/y },
    PUNCTUATION,
  ],
};

/** Découpe le code en jetons, puis en lignes. Un commentaire multi-ligne reste coloré partout. */
export function highlight(code: string, language: SnippetLanguage): readonly (readonly Token[])[] {
  const rules = RULES[language];
  const lines: Token[][] = [[]];

  const push = (kind: TokenKind, text: string) => {
    text.split('\n').forEach((part, index) => {
      if (index > 0) lines.push([]);
      if (part === '') return;
      const line = lines[lines.length - 1]!;
      const previous = line[line.length - 1];
      if (previous?.kind === kind) line[line.length - 1] = { kind, text: previous.text + part };
      else line.push({ kind, text: part });
    });
  };

  let position = 0;
  while (position < code.length) {
    let matched = false;
    for (const rule of rules) {
      rule.pattern.lastIndex = position;
      const match = rule.pattern.exec(code);
      if (match && match[0] !== '') {
        push(rule.kind, match[0]);
        position += match[0].length;
        matched = true;
        break;
      }
    }
    if (matched) continue;
    // Un identifiant ordinaire est consommé d'un bloc, pour ne pas y chercher un mot-clé.
    const word = /[\p{L}\w$]+|[\s\S]/uy;
    word.lastIndex = position;
    const text = word.exec(code)?.[0] ?? code[position]!;
    push('plain', text);
    position += text.length;
  }
  return lines;
}
