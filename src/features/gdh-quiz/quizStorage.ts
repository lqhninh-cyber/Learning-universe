import { safeStorage, type SyncSafeStorage } from '@/utils/safeStorage';
import type {
  GdhOptionIndex,
  GdhQuizPersistedState,
  GdhQuizPreferences,
  MockExamHistoryEntry,
  PersistedPracticeAnswer,
  QuizMode,
  QuizScopeFilter,
} from './types';

export const GDH_QUIZ_STORAGE_KEY = 'learning-universe-gdh-quiz-v1';
export const WRONG_BOOK_GRADUATION_STREAK = 2;
export const MAX_MOCK_EXAM_HISTORY = 30;

const VALID_SCOPES: ReadonlySet<QuizScopeFilter> = new Set<QuizScopeFilter>([
  'all',
  'final-focus',
  'tier-1',
  'part-1',
  'part-2',
  'part-3',
  'part-4',
  'part-5',
  'wrong-book',
]);

export const DEFAULT_GDH_QUIZ_PREFERENCES: GdhQuizPreferences = {
  lastMode: 'practice',
  scope: 'final-focus',
  hideFlagged: false,
  shuffleEnabled: false,
  lastPracticeQuestionId: null,
};

export function createDefaultQuizPersistedState(): GdhQuizPersistedState {
  return {
    schemaVersion: 1,
    preferences: DEFAULT_GDH_QUIZ_PREFERENCES,
    practiceAnswers: {},
    wrongQuestionIds: [],
    wrongRecoveryStreaks: {},
    mockExamHistory: [],
  };
}

function isValidOptionIndex(value: unknown): value is GdhOptionIndex {
  return value === 0 || value === 1 || value === 2 || value === 3;
}

function isValidMode(value: unknown): value is QuizMode {
  return value === 'practice' || value === 'exam';
}

function isValidScope(value: unknown): value is QuizScopeFilter {
  return typeof value === 'string' && VALID_SCOPES.has(value as QuizScopeFilter);
}

/**
 * Đọc trạng thái trắc nghiệm GDH từ `safeStorage`, tự hồi phục an toàn nếu JSON lỗi hoặc cũ.
 */
export function loadGdhQuizState(storage: SyncSafeStorage = safeStorage): GdhQuizPersistedState {
  const raw = storage.getItem(GDH_QUIZ_STORAGE_KEY);
  if (!raw) {
    return createDefaultQuizPersistedState();
  }

  try {
    const parsed = JSON.parse(raw) as Partial<GdhQuizPersistedState> | null;
    if (!parsed || typeof parsed !== 'object') {
      return createDefaultQuizPersistedState();
    }

    const rawPrefs = (parsed.preferences ?? {}) as Partial<GdhQuizPreferences>;
    const preferences: GdhQuizPreferences = {
      lastMode: isValidMode(rawPrefs.lastMode)
        ? rawPrefs.lastMode
        : DEFAULT_GDH_QUIZ_PREFERENCES.lastMode,
      scope: isValidScope(rawPrefs.scope) ? rawPrefs.scope : DEFAULT_GDH_QUIZ_PREFERENCES.scope,
      hideFlagged:
        typeof rawPrefs.hideFlagged === 'boolean'
          ? rawPrefs.hideFlagged
          : DEFAULT_GDH_QUIZ_PREFERENCES.hideFlagged,
      shuffleEnabled:
        typeof rawPrefs.shuffleEnabled === 'boolean'
          ? rawPrefs.shuffleEnabled
          : DEFAULT_GDH_QUIZ_PREFERENCES.shuffleEnabled,
      lastPracticeQuestionId:
        typeof rawPrefs.lastPracticeQuestionId === 'string'
          ? rawPrefs.lastPracticeQuestionId
          : null,
    };

    const practiceAnswers: Record<string, PersistedPracticeAnswer> = {};
    if (parsed.practiceAnswers && typeof parsed.practiceAnswers === 'object') {
      for (const [qid, entry] of Object.entries(parsed.practiceAnswers)) {
        if (
          entry &&
          typeof entry === 'object' &&
          isValidOptionIndex((entry as PersistedPracticeAnswer).selectedOption) &&
          typeof (entry as PersistedPracticeAnswer).isCorrect === 'boolean'
        ) {
          practiceAnswers[qid] = {
            selectedOption: (entry as PersistedPracticeAnswer).selectedOption,
            isCorrect: (entry as PersistedPracticeAnswer).isCorrect,
            updatedAt:
              typeof (entry as PersistedPracticeAnswer).updatedAt === 'string'
                ? (entry as PersistedPracticeAnswer).updatedAt
                : new Date(0).toISOString(),
          };
        }
      }
    }

    const wrongQuestionIds = Array.isArray(parsed.wrongQuestionIds)
      ? [
          ...new Set(
            parsed.wrongQuestionIds.filter(
              (id): id is string => typeof id === 'string' && id.length > 0,
            ),
          ),
        ]
      : [];
    const wrongSet = new Set(wrongQuestionIds);

    const wrongRecoveryStreaks: Record<string, number> = {};
    if (parsed.wrongRecoveryStreaks && typeof parsed.wrongRecoveryStreaks === 'object') {
      for (const [qid, count] of Object.entries(parsed.wrongRecoveryStreaks)) {
        if (wrongSet.has(qid) && typeof count === 'number' && Number.isFinite(count) && count > 0) {
          wrongRecoveryStreaks[qid] = Math.floor(count);
        }
      }
    }

    const mockExamHistory = Array.isArray(parsed.mockExamHistory)
      ? parsed.mockExamHistory
          .filter(
            (item): item is MockExamHistoryEntry =>
              Boolean(item) &&
              typeof item === 'object' &&
              typeof item.id === 'string' &&
              typeof item.scoreOn10 === 'number' &&
              typeof item.totalQuestions === 'number',
          )
          .slice(0, MAX_MOCK_EXAM_HISTORY)
      : [];

    return {
      schemaVersion: 1,
      preferences,
      practiceAnswers,
      wrongQuestionIds,
      wrongRecoveryStreaks,
      mockExamHistory,
    };
  } catch {
    return createDefaultQuizPersistedState();
  }
}

export function saveGdhQuizState(
  state: GdhQuizPersistedState,
  storage: SyncSafeStorage = safeStorage,
): void {
  storage.setItem(GDH_QUIZ_STORAGE_KEY, JSON.stringify(state));
}

export interface WrongBookUpdateOutcome {
  readonly wrongQuestionIds: readonly string[];
  readonly wrongRecoveryStreaks: Readonly<Record<string, number>>;
  readonly addedToWrongBook: boolean;
  readonly graduatedFromWrongBook: boolean;
  readonly currentRecoveryStreak: number;
}

/**
 * Cập nhật `wrongQuestionIds` và chuỗi làm đúng liên tiếp cho 1 câu hỏi:
 * - Làm sai -> thêm vào sổ tay (nếu chưa có) và reset chuỗi đúng liên tiếp về 0.
 * - Làm đúng một câu đang có trong sổ tay -> tăng chuỗi đúng liên tiếp; đủ 2 lần liên tiếp sẽ tự xóa khỏi sổ tay.
 */
export function applyWrongBookAttempt(
  wrongQuestionIds: readonly string[],
  wrongRecoveryStreaks: Readonly<Record<string, number>>,
  questionId: string,
  isCorrect: boolean,
): WrongBookUpdateOutcome {
  const existsInWrongBook = wrongQuestionIds.includes(questionId);

  if (!isCorrect) {
    const nextWrongIds = existsInWrongBook
      ? [...wrongQuestionIds]
      : [...wrongQuestionIds, questionId];
    const nextStreaks = { ...wrongRecoveryStreaks, [questionId]: 0 };
    return {
      wrongQuestionIds: nextWrongIds,
      wrongRecoveryStreaks: nextStreaks,
      addedToWrongBook: !existsInWrongBook,
      graduatedFromWrongBook: false,
      currentRecoveryStreak: 0,
    };
  }

  if (!existsInWrongBook) {
    return {
      wrongQuestionIds,
      wrongRecoveryStreaks,
      addedToWrongBook: false,
      graduatedFromWrongBook: false,
      currentRecoveryStreak: 0,
    };
  }

  const nextStreak = (wrongRecoveryStreaks[questionId] ?? 0) + 1;
  if (nextStreak >= WRONG_BOOK_GRADUATION_STREAK) {
    const nextWrongIds = wrongQuestionIds.filter((id) => id !== questionId);
    const restStreaks = { ...wrongRecoveryStreaks };
    delete restStreaks[questionId];
    return {
      wrongQuestionIds: nextWrongIds,
      wrongRecoveryStreaks: restStreaks,
      addedToWrongBook: false,
      graduatedFromWrongBook: true,
      currentRecoveryStreak: nextStreak,
    };
  }

  return {
    wrongQuestionIds,
    wrongRecoveryStreaks: {
      ...wrongRecoveryStreaks,
      [questionId]: nextStreak,
    },
    addedToWrongBook: false,
    graduatedFromWrongBook: false,
    currentRecoveryStreak: nextStreak,
  };
}

export interface PracticeAttemptResult {
  readonly nextState: GdhQuizPersistedState;
  readonly addedToWrongBook: boolean;
  readonly graduatedFromWrongBook: boolean;
  readonly currentRecoveryStreak: number;
}

/**
 * Ghi nhận kết quả trả lời 1 câu hỏi trong chế độ Luyện tập và lưu qua `safeStorage`.
 */
export function recordPracticeAttempt(
  state: GdhQuizPersistedState,
  questionId: string,
  selectedOption: GdhOptionIndex,
  isCorrect: boolean,
  nowIso: string = new Date().toISOString(),
  storage: SyncSafeStorage = safeStorage,
): PracticeAttemptResult {
  const wrongOutcome = applyWrongBookAttempt(
    state.wrongQuestionIds,
    state.wrongRecoveryStreaks,
    questionId,
    isCorrect,
  );

  const nextState: GdhQuizPersistedState = {
    ...state,
    preferences: {
      ...state.preferences,
      lastPracticeQuestionId: questionId,
    },
    practiceAnswers: {
      ...state.practiceAnswers,
      [questionId]: {
        selectedOption,
        isCorrect,
        updatedAt: nowIso,
      },
    },
    wrongQuestionIds: wrongOutcome.wrongQuestionIds,
    wrongRecoveryStreaks: wrongOutcome.wrongRecoveryStreaks,
  };

  saveGdhQuizState(nextState, storage);
  return {
    nextState,
    addedToWrongBook: wrongOutcome.addedToWrongBook,
    graduatedFromWrongBook: wrongOutcome.graduatedFromWrongBook,
    currentRecoveryStreak: wrongOutcome.currentRecoveryStreak,
  };
}

/**
 * Gỡ thủ công 1 câu hỏi khỏi Sổ tay câu hay sai theo yêu cầu người dùng.
 */
export function removeWrongQuestion(
  state: GdhQuizPersistedState,
  questionId: string,
  storage: SyncSafeStorage = safeStorage,
): GdhQuizPersistedState {
  if (!state.wrongQuestionIds.includes(questionId)) {
    return state;
  }

  const nextStreaks = { ...state.wrongRecoveryStreaks };
  delete nextStreaks[questionId];

  const nextState: GdhQuizPersistedState = {
    ...state,
    wrongQuestionIds: state.wrongQuestionIds.filter((id) => id !== questionId),
    wrongRecoveryStreaks: nextStreaks,
  };

  saveGdhQuizState(nextState, storage);
  return nextState;
}

/**
 * Xóa tiến độ trả lời của các câu chỉ định (hoặc toàn bộ tiến độ Luyện tập nếu không truyền `questionIds`).
 * Giữ nguyên Sổ tay câu hay sai và Lịch sử thi thử.
 */
export function resetPracticeProgress(
  state: GdhQuizPersistedState,
  questionIds?: readonly string[],
  storage: SyncSafeStorage = safeStorage,
): GdhQuizPersistedState {
  let nextAnswers: Record<string, PersistedPracticeAnswer> = {};
  if (questionIds && questionIds.length > 0) {
    const removeSet = new Set(questionIds);
    nextAnswers = Object.fromEntries(
      Object.entries(state.practiceAnswers).filter(([qid]) => !removeSet.has(qid)),
    );
  }

  const nextState: GdhQuizPersistedState = {
    ...state,
    practiceAnswers: nextAnswers,
  };

  saveGdhQuizState(nextState, storage);
  return nextState;
}

/**
 * Ghi nhận bài nộp Thi thử A2.4 vào lịch sử, đồng thời cập nhật Sổ tay câu hay sai
 * đối với các câu học viên đã chọn đáp án.
 */
export function recordMockExamSubmission(
  state: GdhQuizPersistedState,
  historyEntry: MockExamHistoryEntry,
  answeredOutcomes: ReadonlyArray<{ readonly questionId: string; readonly isCorrect: boolean }>,
  storage: SyncSafeStorage = safeStorage,
): GdhQuizPersistedState {
  let wrongIds = state.wrongQuestionIds;
  let streaks = state.wrongRecoveryStreaks;

  for (const outcome of answeredOutcomes) {
    const updated = applyWrongBookAttempt(wrongIds, streaks, outcome.questionId, outcome.isCorrect);
    wrongIds = updated.wrongQuestionIds;
    streaks = updated.wrongRecoveryStreaks;
  }

  const nextHistory = [historyEntry, ...state.mockExamHistory].slice(0, MAX_MOCK_EXAM_HISTORY);
  const nextState: GdhQuizPersistedState = {
    ...state,
    wrongQuestionIds: wrongIds,
    wrongRecoveryStreaks: streaks,
    mockExamHistory: nextHistory,
  };

  saveGdhQuizState(nextState, storage);
  return nextState;
}

export function clearMockExamHistory(
  state: GdhQuizPersistedState,
  storage: SyncSafeStorage = safeStorage,
): GdhQuizPersistedState {
  const nextState: GdhQuizPersistedState = {
    ...state,
    mockExamHistory: [],
  };
  saveGdhQuizState(nextState, storage);
  return nextState;
}

export function updateQuizPreferences(
  state: GdhQuizPersistedState,
  patch: Partial<GdhQuizPreferences>,
  storage: SyncSafeStorage = safeStorage,
): GdhQuizPersistedState {
  const nextState: GdhQuizPersistedState = {
    ...state,
    preferences: {
      ...state.preferences,
      ...patch,
    },
  };
  saveGdhQuizState(nextState, storage);
  return nextState;
}
