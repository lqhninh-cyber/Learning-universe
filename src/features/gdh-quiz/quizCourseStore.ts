import { safeStorage, type SyncSafeStorage } from '@/utils/safeStorage';
import { getQuizStorageKeys, type QuizCourseConfig } from './quizCourses';
import {
  addQuestionsToWrongBook,
  applyProgressBackup,
  clearExamSession,
  clearMockExamHistory,
  createDefaultQuizPersistedState,
  GDH_EXAM_SESSION_STORAGE_KEY,
  GDH_QUIZ_STORAGE_KEY,
  getValidScopesForCourse,
  loadExamSession,
  loadGdhQuizState,
  parseProgressBackup,
  recordMockExamSubmission,
  recordPracticeAttempt,
  removeWrongQuestion,
  resetPracticeProgress,
  saveExamSession,
  saveGdhQuizState,
  serializeProgressBackup,
  updateQuizPreferences,
} from './quizStorage';
import type { GdhQuizPersistedState } from './types';

/**
 * Bọc `storage` để ánh xạ 2 khóa lưu trữ mặc định của GDH sang khóa riêng của học phần.
 * Với GDH, hai khóa trùng khớp nên ánh xạ là đồng nhất (giữ nguyên dữ liệu cũ của người học).
 */
export function createCourseStorage(
  config: Pick<QuizCourseConfig, 'storagePrefix'>,
  base: SyncSafeStorage = safeStorage,
): SyncSafeStorage {
  const keys = getQuizStorageKeys(config);
  const mapKey = (name: string): string => {
    if (name === GDH_QUIZ_STORAGE_KEY) return keys.state;
    if (name === GDH_EXAM_SESSION_STORAGE_KEY) return keys.examSession;
    return name;
  };
  return {
    getItem: (name) => base.getItem(mapKey(name)),
    setItem: (name, value) => base.setItem(mapKey(name), value),
    removeItem: (name) => base.removeItem(mapKey(name)),
  };
}

type TailArgs<F> = F extends (...args: infer A) => unknown ? A : never;

/** Các hàm lưu trữ đã gắn với học phần (không cần truyền `storage`). */
export interface QuizCourseStore {
  readonly storage: SyncSafeStorage;
  readonly loadState: () => GdhQuizPersistedState;
  readonly saveRawState: (state: GdhQuizPersistedState, silent?: boolean) => void;
  readonly loadExamSession: () => ReturnType<typeof loadExamSession>;
  readonly saveExamSession: (session: TailArgs<typeof saveExamSession>[0]) => void;
  readonly clearExamSession: () => void;
  readonly recordPracticeAttempt: (
    ...args: [
      TailArgs<typeof recordPracticeAttempt>[0],
      TailArgs<typeof recordPracticeAttempt>[1],
      TailArgs<typeof recordPracticeAttempt>[2],
      TailArgs<typeof recordPracticeAttempt>[3],
    ]
  ) => ReturnType<typeof recordPracticeAttempt>;
  readonly recordMockExamSubmission: (
    ...args: [
      TailArgs<typeof recordMockExamSubmission>[0],
      TailArgs<typeof recordMockExamSubmission>[1],
      TailArgs<typeof recordMockExamSubmission>[2],
    ]
  ) => GdhQuizPersistedState;
  readonly updateQuizPreferences: (
    state: GdhQuizPersistedState,
    patch: TailArgs<typeof updateQuizPreferences>[1],
  ) => GdhQuizPersistedState;
  readonly resetPracticeProgress: (
    state: GdhQuizPersistedState,
    questionIds?: readonly string[],
  ) => GdhQuizPersistedState;
  readonly removeWrongQuestion: (
    state: GdhQuizPersistedState,
    questionId: string,
  ) => GdhQuizPersistedState;
  readonly addQuestionsToWrongBook: (
    state: GdhQuizPersistedState,
    questionIds: readonly string[],
  ) => GdhQuizPersistedState;
  readonly clearMockExamHistory: (state: GdhQuizPersistedState) => GdhQuizPersistedState;
  readonly applyProgressBackup: (
    state: GdhQuizPersistedState,
    backup: TailArgs<typeof applyProgressBackup>[1],
  ) => GdhQuizPersistedState;
  readonly serializeBackup: (state: GdhQuizPersistedState) => string;
  readonly parseBackup: (text: string) => ReturnType<typeof parseProgressBackup>;
}

/**
 * Tạo bộ hàm lưu trữ riêng cho 1 học phần. `base` mặc định là `safeStorage`
 * (có thể thay bằng bộ nhớ giả trong kiểm thử).
 */
export function createCourseQuizStore(
  config: Pick<
    QuizCourseConfig,
    | 'storagePrefix'
    | 'backupAppId'
    | 'defaultScope'
    | 'featuredFilter'
    | 'hasStudyGuide'
    | 'showFinalFocusFilter'
    | 'bankSummary'
    | 'parts'
  >,
  base: SyncSafeStorage = safeStorage,
): QuizCourseStore {
  const storage = createCourseStorage(config, base);
  const validScopes = getValidScopesForCourse(config);
  const normalizeScopeForCourse = (scope: GdhQuizPersistedState['preferences']['scope']) => {
    const invalidFinalFocus = config.defaultScope !== 'final-focus' && scope === 'final-focus';
    const invalidFeatured = !config.featuredFilter && scope === 'top-100';
    if (invalidFinalFocus || invalidFeatured || !validScopes.has(scope)) {
      return config.defaultScope;
    }
    return scope;
  };

  return {
    storage,
    loadState: () => {
      try {
        const state = loadGdhQuizState(storage);
        const nextScope = normalizeScopeForCourse(state.preferences.scope);
        const nextMode =
          state.preferences.lastMode === 'study-guide' && !config.hasStudyGuide
            ? 'practice'
            : state.preferences.lastMode;
        if (nextScope !== state.preferences.scope || nextMode !== state.preferences.lastMode) {
          return {
            ...state,
            preferences: { ...state.preferences, scope: nextScope, lastMode: nextMode },
          };
        }
        return state;
      } catch {
        const fallback = createDefaultQuizPersistedState();
        return {
          ...fallback,
          preferences: { ...fallback.preferences, scope: config.defaultScope },
        };
      }
    },
    saveRawState: (state, silent = false) => saveGdhQuizState(state, storage, silent),
    loadExamSession: () => {
      try {
        const session = loadExamSession(storage);
        if (!session) return null;
        const normalizedScope = normalizeScopeForCourse(session.config.scope);
        if (normalizedScope !== session.config.scope) {
          return {
            ...session,
            config: { ...session.config, scope: normalizedScope },
          };
        }
        return session;
      } catch {
        return null;
      }
    },
    saveExamSession: (session) => saveExamSession(session, storage),
    clearExamSession: () => clearExamSession(storage),
    recordPracticeAttempt: (state, questionId, selectedOption, isCorrect) =>
      recordPracticeAttempt(
        state,
        questionId,
        selectedOption,
        isCorrect,
        new Date().toISOString(),
        storage,
      ),
    recordMockExamSubmission: (state, entry, outcomes) =>
      recordMockExamSubmission(state, entry, outcomes, storage),
    updateQuizPreferences: (state, patch) => updateQuizPreferences(state, patch, storage),
    resetPracticeProgress: (state, questionIds) =>
      resetPracticeProgress(state, questionIds, storage),
    removeWrongQuestion: (state, questionId) => removeWrongQuestion(state, questionId, storage),
    addQuestionsToWrongBook: (state, questionIds) =>
      addQuestionsToWrongBook(state, questionIds, storage),
    clearMockExamHistory: (state) => clearMockExamHistory(state, storage),
    applyProgressBackup: (state, backup) => applyProgressBackup(state, backup, storage),
    serializeBackup: (state) => serializeProgressBackup(state, config.backupAppId),
    parseBackup: (text) => parseProgressBackup(text, config.backupAppId),
  };
}
