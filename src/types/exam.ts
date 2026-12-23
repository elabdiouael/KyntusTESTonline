export type Difficulty = 'Facile' | 'Intermédiaire' | 'Avancé' | 'Expert' | 'Frontend';

export type Category = 'Java' | 'Frontend';

export type SnippetLanguage = 'java' | 'javascript' | 'tsx' | 'css';

export interface CodeSnippet {
  readonly language: SnippetLanguage;
  readonly filename: string;
  readonly code: string;
}

export type OptionIndex = 0 | 1 | 2 | 3;

export interface Question {
  readonly id: number;
  readonly category: Category;
  readonly difficulty: Difficulty;
  /** Titre court, affiché uniquement dans la correction (il donnerait un indice pendant le test). */
  readonly topic: string;
  readonly prompt: string;
  readonly codeSnippet?: CodeSnippet;
  readonly options: readonly [string, string, string, string];
  readonly correctIndex: OptionIndex;
  readonly explanation: string;
}

export type Answers = Readonly<Record<number, OptionIndex>>;

export type IncidentKind = 'fullscreen-exit' | 'tab-hidden' | 'window-blur' | 'page-reload';

export interface Incident {
  readonly id: string;
  readonly kind: IncidentKind;
  /** Horodatage (epoch, ms). */
  readonly at: number;
  /** Position de la question affichée au moment de l'incident (base 0). */
  readonly questionIndex: number;
  /** Durée d'absence, connue au retour du candidat. */
  readonly durationMs?: number;
}

export type FinishReason = 'submitted' | 'timeout' | 'violations';

export type Stage = 'briefing' | 'exam' | 'results';

export interface ExamSession {
  /** Identifie ce passage du test auprès du serveur. Vide avant le départ. */
  readonly id: string;
  readonly stage: Stage;
  readonly candidate: string;
  readonly startedAt: number | null;
  readonly endsAt: number | null;
  readonly finishedAt: number | null;
  readonly finishReason: FinishReason | null;
  readonly currentIndex: number;
  readonly answers: Answers;
  readonly flagged: readonly number[];
  readonly incidents: readonly Incident[];
  readonly blockedInputs: number;
  /** Faux quand le navigateur ne propose pas l'API plein écran (iPhone, iframe restreinte). */
  readonly fullscreenEnforced: boolean;
}
