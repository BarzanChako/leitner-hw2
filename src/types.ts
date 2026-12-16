/** Leitner box. A literal union so an invalid box (0, 6, 2.5) can't be typed. */
export type Box = 1 | 2 | 3 | 4 | 5;

/** Unit of the interval table: 'day' normally, 'minute' in test mode. */
export type IntervalUnit = 'day' | 'minute';

/** The fields Leitner logic reads and writes. Times are epoch milliseconds. */
export interface LeitnerState {
  box: Box;
  nextReviewAt: number;
}

export interface Deck {
  id: string;
  name: string;
  createdAt: number;
}

interface CardBase extends LeitnerState {
  id: string;
  deckId: string;
  createdAt: number;
}

export interface BasicCard extends CardBase {
  kind: 'basic';
  question: string;
  answer: string;
}

/**
 * One card per blank. Question and answer are not stored (they are derived):
 * question = `text` with this blank hidden as «[...]» and the other blanks revealed,
 * answer = `clozeAnswer`.
 */
export interface ClozeCard extends CardBase {
  kind: 'cloze';
  /** Shared by every card generated from the same source text. */
  noteId: string;
  /** Full source text, including the [[...]] markers. Same for all siblings. */
  text: string;
  /** Trimmed text inside this card's [[ ]]; identifies the blank across edits (case-sensitive). */
  clozeAnswer: string;
}

export type Flashcard = BasicCard | ClozeCard;

export interface Settings {
  /** The "test mode (minutes)" switch: on = 'minute', off = 'day'. */
  intervalUnit: IntervalUnit;
}

/** 'timeout' only happens in timed mode and counts as a wrong answer. */
export type AnswerOutcome = 'correct' | 'wrong' | 'timeout';

/**
 * One recorded answer. Holds the card state before and after the answer, so that
 * Undo can restore `prev*` and Redo can restore the exact same `answeredAt` and
 * `nextReviewAt`. `nextReviewAt` is stored rather than recomputed because the
 * interval unit setting may change between Undo and Redo. The new box is not
 * stored: it follows from `prevBox` and `outcome`.
 */
export interface SessionAnswer {
  cardId: string;
  outcome: AnswerOutcome;
  answeredAt: number;
  prevBox: Box;
  prevNextReviewAt: number;
  /** The card's nextReviewAt after this answer was applied. */
  nextReviewAt: number;
}

export interface StudySession {
  id: string;
  deckId: string;
  timed: boolean;
  startedAt: number;
  /** null = in progress; a timestamp = ended (result page stays visible after reload). */
  endedAt: number | null;
  /** Unanswered card ids in study order; queue[0] is the current card. */
  queue: readonly string[];
  /** Recorded answers in order. Session stats are computed from this. */
  answers: readonly SessionAnswer[];
}

export const SCHEMA_VERSION = 1;

/** Everything persisted to localStorage. */
export interface AppData {
  version: typeof SCHEMA_VERSION;
  decks: readonly Deck[];
  cards: readonly Flashcard[];
  settings: Settings;
  /** At most one session in the whole app. */
  session: StudySession | null;
}

/** Shape of the exported / imported JSON file (settings are not included). */
export interface ExportData {
  version: typeof SCHEMA_VERSION;
  decks: readonly Deck[];
  cards: readonly Flashcard[];
}

/** Outcome of an operation that can fail with a user-facing message. Never thrown. */
export type Result<T> = { ok: true; value: T } | { ok: false; error: string };

/** What loading persisted data produced. `error` set = data is empty because the store was unreadable. */
export interface LoadResult {
  data: AppData;
  warnings: readonly string[];
  error: string | null;
}
