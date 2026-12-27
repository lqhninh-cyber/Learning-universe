import { safeStorage, type SyncSafeStorage } from '@/utils/safeStorage';
import type {
  ExamSessionSnapshot,
  GdhOptionIndex,
  GdhOptionOrder,
  GdhProgressBackup,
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

const BASE_QUIZ_SCOPES: ReadonlySet<string> = new Set<string>([
  'all',
  'final-focus',
  'top-100',
  'tier-1',
  'supplemental-new',
  'wrong-book',
]);

const PART_SCOPE_PATTERN = /^part-[1-9]\d*$/;

export interface QuizScopeSource {
  readonly parts?: readonly { readonly id: number }[];
  readonly bankSummary?: { readonly partCount: number };
  readonly showFinalFocusFilter?: boolean;
  readonly featuredFilter?: { readonly key: string };
}

/**
 * Sinh tập phạm vi câu hỏi hợp lệ động theo cấu hình học phần hoặc `meta.parts` của ngân hàng
 * (không khóa cứng `part-1..8`).
 */
export function getValidScopesForCourse(
  course?: QuizScopeSource | null,
): ReadonlySet<QuizScopeFilter> {
  const scopes = new Set<QuizScopeFilter>(['all', 'tier-1', 'supplemental-new', 'wrong-book']);

  if (!course || course.showFinalFocusFilter !== false) {
    scopes.add('final-focus');
  }
  if (!course || Boolean(course.featuredFilter)) {
    scopes.add('top-100');
  }

  if (course?.parts && course.parts.length > 0) {
    for (const part of course.parts) {
      if (Number.isInteger(part.id) && part.id >= 1) {
        scopes.add(`part-${part.id}`);
      }
    }
  } else {
    const partCount = course?.bankSummary?.partCount ?? 0;
    for (let i = 1; i <= partCount; i += 1) {
      scopes.add(`part-${i}`);
    }
  }

  return scopes;
}

/**
 * Kiểm tra chuỗi có phải phạm vi câu hỏi hợp lệ hay không.
 * Nếu truyền `course`, kiểm tra chính xác theo danh sách phạm vi của môn học đó.
 */
export function isValidQuizScope(
  value: unknown,
  course?: QuizScopeSource | null,
): value is QuizScopeFilter {
  if (typeof value !== 'string') return false;
  if (course) {
    return getValidScopesForCourse(course).has(value as QuizScopeFilter);
  }
  return BASE_QUIZ_SCOPES.has(value) || PART_SCOPE_PATTERN.test(value);
}

export const DEFAULT_GDH_QUIZ_PREFERENCES: GdhQuizPreferences = {
  lastMode: 'practice',
  scope: 'final-focus',
  hideFlagged: false,
  shuffleEnabled: false,
  focusMode: false,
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
  return value === 'practice' || value === 'exam' || value === 'study-guide';
}

function isValidScope(value: unknown): value is QuizScopeFilter {
  return isValidQuizScope(value);
}

function toFiniteNonNegInt(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
    ? Math.floor(value)
    : fallback;
}

function toFiniteNumber(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function sanitizeHistoryEntry(raw: unknown): MockExamHistoryEntry | null {
  if (!raw || typeof raw !== 'object') return null;
  const item = raw as Partial<MockExamHistoryEntry>;
  if (
    typeof item.id !== 'string' ||
    item.id.length === 0 ||
    typeof item.scoreOn10 !== 'number' ||
    !Number.isFinite(item.scoreOn10) ||
    typeof item.totalQuestions !== 'number' ||
    !Number.isFinite(item.totalQuestions) ||
    item.totalQuestions < 0
  ) {
    return null;
  }

  const totalQuestions = Math.floor(item.totalQuestions);
  const correctCount = Math.min(totalQuestions, toFiniteNonNegInt(item.correctCount, 0));
  const wrongCount = Math.min(
    Math.max(0, totalQuestions - correctCount),
    toFiniteNonNegInt(item.wrongCount, 0),
  );
  const unansweredCount = Math.max(0, totalQuestions - correctCount - wrongCount);

  return {
    id: item.id,
    completedAt:
      typeof item.completedAt === 'string' && item.completedAt.length > 0
        ? item.completedAt
        : new Date(0).toISOString(),
    scope: isValidScope(item.scope) ? item.scope : 'all',
    hideFlagged: typeof item.hideFlagged === 'boolean' ? item.hideFlagged : false,
    durationSecondsUsed: toFiniteNonNegInt(item.durationSecondsUsed, 0),
    totalQuestions,
    correctCount,
    wrongCount,
    unansweredCount,
    scoreOn10: Math.max(0, Math.min(10, toFiniteNumber(item.scoreOn10, 0))),
    accuracyPercent: Math.max(
      0,
      Math.min(
        100,
        toFiniteNumber(
          item.accuracyPercent,
          totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 1000) / 10 : 0,
        ),
      ),
    ),
    partBreakdown: Array.isArray(item.partBreakdown) ? item.partBreakdown : [],
    cloBreakdown: Array.isArray(item.cloBreakdown) ? item.cloBreakdown : [],
  };
}

/**
 * Đọc trạng thái trắc nghiệm GDH từ `safeStorage`, tự hồi phục an toàn nếu JSON lỗi hoặc cũ.
 */
export function loadGdhQuizState(storage: SyncSafeStorage = safeStorage): GdhQuizPersistedState {
  let raw: string | null;
  try {
    raw = storage.getItem(GDH_QUIZ_STORAGE_KEY);
  } catch {
    return createDefaultQuizPersistedState();
  }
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
      focusMode:
        typeof rawPrefs.focusMode === 'boolean'
          ? rawPrefs.focusMode
          : DEFAULT_GDH_QUIZ_PREFERENCES.focusMode,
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
          .map((item) => sanitizeHistoryEntry(item))
          .filter((item): item is MockExamHistoryEntry => item !== null)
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
  silent = false,
): void {
  storage.setItem(GDH_QUIZ_STORAGE_KEY, JSON.stringify(state));
  if (!silent && typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('lu_quiz_state_changed'));
  }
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

/**
 * Thêm hàng loạt câu vào Sổ tay câu sai (bỏ qua câu đã có, chuỗi gỡ sai bắt đầu từ 0).
 */
export function addQuestionsToWrongBook(
  state: GdhQuizPersistedState,
  questionIds: readonly string[],
  storage: SyncSafeStorage = safeStorage,
): GdhQuizPersistedState {
  const existing = new Set(state.wrongQuestionIds);
  const toAdd = [...new Set(questionIds)].filter((id) => id.length > 0 && !existing.has(id));
  if (toAdd.length === 0) return state;

  const streaks = { ...state.wrongRecoveryStreaks };
  for (const id of toAdd) streaks[id] = 0;

  const nextState: GdhQuizPersistedState = {
    ...state,
    wrongQuestionIds: [...state.wrongQuestionIds, ...toAdd],
    wrongRecoveryStreaks: streaks,
  };
  saveGdhQuizState(nextState, storage);
  return nextState;
}

// ============================================================================
// PHIÊN THI THỬ ĐANG LÀM DỞ
// ============================================================================

export const GDH_EXAM_SESSION_STORAGE_KEY = 'learning-universe-gdh-exam-session-v1';

function isOptionOrder(value: unknown): value is GdhOptionOrder {
  return (
    Array.isArray(value) &&
    value.length === 4 &&
    value.every((v) => isValidOptionIndex(v)) &&
    new Set(value).size === 4
  );
}

/**
 * Đọc và kiểm tra hợp lệ phiên thi đang làm dở; trả về `null` nếu không có hoặc dữ liệu hỏng.
 */
export function loadExamSession(
  storage: SyncSafeStorage = safeStorage,
): ExamSessionSnapshot | null {
  let raw: string | null;
  try {
    raw = storage.getItem(GDH_EXAM_SESSION_STORAGE_KEY);
  } catch {
    return null;
  }
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw) as Partial<ExamSessionSnapshot> | null;
    if (!parsed || typeof parsed !== 'object' || parsed.schemaVersion !== 1) return null;
    if (!Array.isArray(parsed.questionIds)) return null;

    const questionIds = parsed.questionIds.filter(
      (id): id is string => typeof id === 'string' && id.length > 0,
    );
    if (questionIds.length === 0 || questionIds.length !== parsed.questionIds.length) return null;

    const optionOrders: Record<string, GdhOptionOrder> = {};
    for (const id of questionIds) {
      const order: unknown = parsed.optionOrders?.[id];
      if (!isOptionOrder(order)) return null;
      optionOrders[id] = order;
    }

    const idSet = new Set(questionIds);
    const answers: Record<string, GdhOptionIndex> = {};
    for (const [id, value] of Object.entries(parsed.answers ?? {})) {
      if (idSet.has(id) && isValidOptionIndex(value)) answers[id] = value;
    }

    const flaggedIds = Array.isArray(parsed.flaggedIds)
      ? parsed.flaggedIds.filter((id): id is string => typeof id === 'string' && idSet.has(id))
      : [];

    const remaining = parsed.remainingSeconds;
    if (typeof remaining !== 'number' || !Number.isFinite(remaining) || remaining <= 0) return null;

    const config = parsed.config;
    if (
      !config ||
      !isValidScope(config.scope) ||
      typeof config.hideFlagged !== 'boolean' ||
      typeof config.shuffleOptions !== 'boolean'
    ) {
      return null;
    }

    return {
      schemaVersion: 1,
      questionIds,
      optionOrders,
      answers,
      flaggedIds,
      remainingSeconds: Math.floor(remaining),
      startedAt:
        typeof parsed.startedAt === 'string' ? parsed.startedAt : new Date(0).toISOString(),
      savedAt: typeof parsed.savedAt === 'string' ? parsed.savedAt : new Date(0).toISOString(),
      config: {
        scope: config.scope,
        hideFlagged: config.hideFlagged,
        shuffleOptions: config.shuffleOptions,
      },
    };
  } catch {
    return null;
  }
}

export function saveExamSession(
  session: ExamSessionSnapshot,
  storage: SyncSafeStorage = safeStorage,
): void {
  storage.setItem(GDH_EXAM_SESSION_STORAGE_KEY, JSON.stringify(session));
}

export function clearExamSession(storage: SyncSafeStorage = safeStorage): void {
  storage.removeItem(GDH_EXAM_SESSION_STORAGE_KEY);
}

// ============================================================================
// XUẤT / NHẬP TIẾN ĐỘ JSON
// ============================================================================

export const GDH_BACKUP_APP_ID = 'learning-universe-gdh-quiz';

export function buildProgressBackup(
  state: GdhQuizPersistedState,
  nowIso: string = new Date().toISOString(),
  backupAppId: string = GDH_BACKUP_APP_ID,
): GdhProgressBackup {
  return {
    app: backupAppId,
    schemaVersion: 1,
    exportedAt: nowIso,
    wrongQuestionIds: state.wrongQuestionIds,
    wrongRecoveryStreaks: state.wrongRecoveryStreaks,
    practiceAnswers: state.practiceAnswers,
    mockExamHistory: state.mockExamHistory,
  };
}

/** Chuỗi JSON gọn (không thụt lề) để tải về dưới dạng tệp `.json`. */
export function serializeProgressBackup(
  state: GdhQuizPersistedState,
  backupAppId: string = GDH_BACKUP_APP_ID,
): string {
  return JSON.stringify(buildProgressBackup(state, new Date().toISOString(), backupAppId));
}

export type ParseBackupResult =
  | { readonly ok: true; readonly backup: GdhProgressBackup }
  | { readonly ok: false; readonly error: string };

/**
 * Kiểm tra định dạng tệp sao lưu trước khi cho phép ghi đè tiến độ hiện tại.
 */
export function parseProgressBackup(
  text: string,
  backupAppId: string = GDH_BACKUP_APP_ID,
): ParseBackupResult {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, error: 'Tệp không phải JSON hợp lệ.' };
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return { ok: false, error: 'Cấu trúc tệp sao lưu không hợp lệ.' };
  }

  const candidate = data as Record<string, unknown>;
  if (candidate.app !== backupAppId) {
    return {
      ok: false,
      error:
        backupAppId === GDH_BACKUP_APP_ID
          ? 'Đây không phải tệp sao lưu tiến độ Trắc nghiệm Giáo dục học.'
          : 'Đây không phải tệp sao lưu tiến độ của học phần này.',
    };
  }
  if (candidate.schemaVersion !== 1) {
    return { ok: false, error: 'Phiên bản tệp sao lưu không được hỗ trợ.' };
  }
  if (!Array.isArray(candidate.wrongQuestionIds)) {
    return { ok: false, error: 'Thiếu danh sách Sổ tay câu sai (wrongQuestionIds).' };
  }
  if (!Array.isArray(candidate.mockExamHistory)) {
    return { ok: false, error: 'Thiếu lịch sử thi thử (mockExamHistory).' };
  }
  if (
    !candidate.practiceAnswers ||
    typeof candidate.practiceAnswers !== 'object' ||
    Array.isArray(candidate.practiceAnswers)
  ) {
    return { ok: false, error: 'Thiếu thống kê luyện tập (practiceAnswers).' };
  }

  // Tái sử dụng bộ làm sạch của loadGdhQuizState để loại phần tử sai kiểu.
  const serialized = JSON.stringify({
    schemaVersion: 1,
    wrongQuestionIds: candidate.wrongQuestionIds,
    wrongRecoveryStreaks: candidate.wrongRecoveryStreaks,
    practiceAnswers: candidate.practiceAnswers,
    mockExamHistory: candidate.mockExamHistory,
  });
  const sanitized = loadGdhQuizState({
    getItem: () => serialized,
    setItem: () => undefined,
    removeItem: () => undefined,
  });

  return {
    ok: true,
    backup: {
      app: backupAppId,
      schemaVersion: 1,
      exportedAt: typeof candidate.exportedAt === 'string' ? candidate.exportedAt : '',
      wrongQuestionIds: sanitized.wrongQuestionIds,
      wrongRecoveryStreaks: sanitized.wrongRecoveryStreaks,
      practiceAnswers: sanitized.practiceAnswers,
      mockExamHistory: sanitized.mockExamHistory,
    },
  };
}

/** Ghi đè tiến độ bằng dữ liệu sao lưu đã kiểm tra, giữ nguyên tùy chọn giao diện. */
export function applyProgressBackup(
  state: GdhQuizPersistedState,
  backup: GdhProgressBackup,
  storage: SyncSafeStorage = safeStorage,
): GdhQuizPersistedState {
  const nextState: GdhQuizPersistedState = {
    ...state,
    wrongQuestionIds: backup.wrongQuestionIds,
    wrongRecoveryStreaks: backup.wrongRecoveryStreaks,
    practiceAnswers: backup.practiceAnswers,
    mockExamHistory: backup.mockExamHistory,
  };
  saveGdhQuizState(nextState, storage);
  return nextState;
}
