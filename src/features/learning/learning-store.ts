import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import {
  mergeExerciseStatus,
  mergeGlossaryMastery,
  mergeLastVisitedBySubject,
  notifyAccountSyncDirty,
  pickLatestVisited,
} from '@/services/supabase/account-sync-core';
import {
  syncBookmarkToSupabase,
  syncNoteToSupabase,
  syncProgressToSupabase,
} from '@/services/supabase/learning-sync';
import { safeStorage, STORAGE_KEYS } from '@/utils/safeStorage';

export type PendingLearningActionType =
  'complete' | 'bookmark' | 'note' | 'exam-problem' | 'glossary';

export type ExercisePracticeStatus = 'todo' | 'review' | 'done';

export type GlossaryMasteryStatus = 'pinned' | 'mastered';

export function buildExerciseStorageKey(lessonId: string, exerciseId: string): string {
  return `${lessonId}::${exerciseId}`;
}

export function getNextExerciseStatus(current: ExercisePracticeStatus): ExercisePracticeStatus {
  if (current === 'todo') return 'review';
  if (current === 'review') return 'done';
  return 'todo';
}

export interface PendingLearningAction {
  readonly type: PendingLearningActionType;
  readonly lessonId: string;
}

export interface LessonNoteEntry {
  readonly body: string;
  readonly updatedAt: string;
}

export interface LastVisitedEntry {
  readonly subjectId: string;
  readonly lessonId: string;
  readonly visitedAt: string;
}

export interface LearningState {
  /** Trạng thái đã đăng nhập / kích hoạt hồ sơ học viên (mặc định `false` = Guest theo D1). */
  readonly isAuthenticated: boolean;
  readonly currentUserId: string | null;
  readonly learnerName: string;
  /** Bản đồ `lessonId -> completedAt (ISO)`. */
  readonly completedLessons: Readonly<Record<string, string>>;
  /** Bản đồ `lessonId -> createdAt (ISO)`. */
  readonly bookmarkedLessons: Readonly<Record<string, string>>;
  /** Bản đồ `${lessonId}::${exerciseId} -> 'todo' | 'review' | 'done'`. */
  readonly exerciseStatus: Readonly<Record<string, ExercisePracticeStatus>>;
  /** Bản đồ `problemId -> 'review' | 'done'` cho Ngân hàng Đề thi tự luận (chỉ tài khoản). */
  readonly examProblemStatus: Readonly<Record<string, ExercisePracticeStatus>>;
  /** Bản đồ `termId -> 'pinned' | 'mastered'` cho Tủ Thuật ngữ cá nhân (chỉ tài khoản). */
  readonly glossaryMastery: Readonly<Record<string, GlossaryMasteryStatus>>;
  /** Bản đồ `lessonId -> LessonNoteEntry` (giữ tương thích đồng bộ Supabase). */
  readonly lessonNotes: Readonly<Record<string, LessonNoteEntry>>;
  /** Bài học mở gần nhất theo từng `subjectId` (lưu cho cả Guest theo D1). */
  readonly lastVisitedBySubject: Readonly<Record<string, LastVisitedEntry>>;
  /** Bài học mở gần nhất trên toàn hệ thống. */
  readonly lastVisitedGlobal: LastVisitedEntry | null;
  /** Thao tác đang chờ xác nhận đăng nhập (D1). */
  readonly pendingPromptAction: PendingLearningAction | null;
  /** Bật hoặc tắt tự động chú thích ký hiệu & thuật ngữ trong bài học (Zen Mode). Mặc định `true`. */
  readonly glossaryAnnotationsEnabled: boolean;

  recordLessonVisit: (subjectId: string, lessonId: string) => void;
  toggleLessonCompleted: (lessonId: string) => boolean;
  toggleLessonBookmark: (lessonId: string) => boolean;
  setExerciseStatus: (lessonId: string, exerciseId: string, status: ExercisePracticeStatus) => void;
  cycleExerciseStatus: (lessonId: string, exerciseId: string) => ExercisePracticeStatus;
  cycleExamProblemStatus: (problemId: string) => boolean;
  setExamProblemStatus: (problemId: string, status: ExercisePracticeStatus) => boolean;
  setGlossaryTermStatus: (termId: string, status: GlossaryMasteryStatus | null) => boolean;
  toggleGlossaryAnnotations: () => void;
  setGlossaryAnnotationsEnabled: (enabled: boolean) => void;
  saveLessonNote: (lessonId: string, body: string) => boolean;
  enableLearnerMode: (learnerName?: string, userId?: string) => void;
  mergeCloudLearningData: (data: {
    readonly completedLessons?: Record<string, string>;
    readonly bookmarkedLessons?: Record<string, string>;
    readonly lessonNotes?: Record<string, LessonNoteEntry>;
  }) => void;
  mergeExtendedLearningData: (data: {
    readonly exerciseStatus?: Readonly<Record<string, ExercisePracticeStatus>>;
    readonly examProblemStatus?: Readonly<Record<string, ExercisePracticeStatus>>;
    readonly glossaryMastery?: Readonly<Record<string, GlossaryMasteryStatus>>;
    readonly lastVisitedBySubject?: Readonly<Record<string, LastVisitedEntry>>;
    readonly lastVisitedGlobal?: LastVisitedEntry | null;
    readonly glossaryAnnotationsEnabled?: boolean;
  }) => void;
  importLearningSnapshot: (
    data: {
      readonly completedLessons: Readonly<Record<string, string>>;
      readonly bookmarkedLessons: Readonly<Record<string, string>>;
      readonly exerciseStatus: Readonly<Record<string, ExercisePracticeStatus>>;
      readonly lessonNotes?: Readonly<Record<string, LessonNoteEntry>>;
      readonly glossaryAnnotationsEnabled?: boolean;
    },
    mode: 'merge' | 'replace',
  ) => void;
  signOutLearnerMode: () => void;
  dismissPrompt: () => void;
  resetLearningStore: () => void;
}

const INITIAL_DATA = {
  isAuthenticated: false,
  currentUserId: null as string | null,
  learnerName: 'Sinh viên Sư phạm Toán',
  completedLessons: {} as Readonly<Record<string, string>>,
  bookmarkedLessons: {} as Readonly<Record<string, string>>,
  exerciseStatus: {} as Readonly<Record<string, ExercisePracticeStatus>>,
  examProblemStatus: {} as Readonly<Record<string, ExercisePracticeStatus>>,
  glossaryMastery: {} as Readonly<Record<string, GlossaryMasteryStatus>>,
  lessonNotes: {} as Readonly<Record<string, LessonNoteEntry>>,
  lastVisitedBySubject: {} as Readonly<Record<string, LastVisitedEntry>>,
  lastVisitedGlobal: null as LastVisitedEntry | null,
  pendingPromptAction: null as PendingLearningAction | null,
  glossaryAnnotationsEnabled: true,
};

export const LEARNING_STORE_PERSIST_VERSION = 1;

export type PersistedLearningSlice = Omit<typeof INITIAL_DATA, 'pendingPromptAction'>;

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function sanitizeStringRecord(raw: unknown): Record<string, string> {
  if (!isPlainRecord(raw)) return {};
  const result: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw)) {
    if (k && typeof v === 'string' && v.length > 0) {
      result[k] = v;
    }
  }
  return result;
}

function sanitizeExerciseStatusRecord(raw: unknown): Record<string, ExercisePracticeStatus> {
  if (!isPlainRecord(raw)) return {};
  const result: Record<string, ExercisePracticeStatus> = {};
  for (const [k, v] of Object.entries(raw)) {
    if (k && (v === 'todo' || v === 'review' || v === 'done')) {
      result[k] = v;
    }
  }
  return result;
}

function sanitizeGlossaryMasteryRecord(raw: unknown): Record<string, GlossaryMasteryStatus> {
  if (!isPlainRecord(raw)) return {};
  const result: Record<string, GlossaryMasteryStatus> = {};
  for (const [k, v] of Object.entries(raw)) {
    if (k && (v === 'pinned' || v === 'mastered')) {
      result[k] = v;
    }
  }
  return result;
}

function sanitizeLessonNotesRecord(raw: unknown): Record<string, LessonNoteEntry> {
  if (!isPlainRecord(raw)) return {};
  const result: Record<string, LessonNoteEntry> = {};
  for (const [k, v] of Object.entries(raw)) {
    if (!k || !isPlainRecord(v) || typeof v.body !== 'string') continue;
    const updatedAt =
      typeof v.updatedAt === 'string' && v.updatedAt.length > 0
        ? v.updatedAt
        : new Date(0).toISOString();
    result[k] = { body: v.body, updatedAt };
  }
  return result;
}

function sanitizeLastVisitedEntry(raw: unknown): LastVisitedEntry | null {
  if (!isPlainRecord(raw)) return null;
  if (
    typeof raw.subjectId !== 'string' ||
    !raw.subjectId ||
    typeof raw.lessonId !== 'string' ||
    !raw.lessonId ||
    typeof raw.visitedAt !== 'string' ||
    !raw.visitedAt
  ) {
    return null;
  }
  return {
    subjectId: raw.subjectId,
    lessonId: raw.lessonId,
    visitedAt: raw.visitedAt,
  };
}

function sanitizeLastVisitedBySubject(raw: unknown): Record<string, LastVisitedEntry> {
  if (!isPlainRecord(raw)) return {};
  const result: Record<string, LastVisitedEntry> = {};
  for (const [k, v] of Object.entries(raw)) {
    if (!k) continue;
    const entry = sanitizeLastVisitedEntry(v);
    if (entry) result[k] = entry;
  }
  return result;
}

/**
 * Bộ làm sạch phòng thủ thuần TypeScript khi migrate / rehydrate `learning-store`:
 * phục hồi từng trường hỏng về mặc định an toàn mà không làm mất các trường hợp lệ còn lại.
 */
export function sanitizeLearningPersistedState(raw: unknown): PersistedLearningSlice {
  if (!isPlainRecord(raw)) {
    return {
      isAuthenticated: INITIAL_DATA.isAuthenticated,
      currentUserId: INITIAL_DATA.currentUserId,
      learnerName: INITIAL_DATA.learnerName,
      completedLessons: {},
      bookmarkedLessons: {},
      exerciseStatus: {},
      examProblemStatus: {},
      glossaryMastery: {},
      lessonNotes: {},
      lastVisitedBySubject: {},
      lastVisitedGlobal: null,
      glossaryAnnotationsEnabled: INITIAL_DATA.glossaryAnnotationsEnabled,
    };
  }

  return {
    isAuthenticated: typeof raw.isAuthenticated === 'boolean' ? raw.isAuthenticated : false,
    currentUserId:
      typeof raw.currentUserId === 'string' && raw.currentUserId.trim().length > 0
        ? raw.currentUserId
        : null,
    learnerName:
      typeof raw.learnerName === 'string' && raw.learnerName.trim().length > 0
        ? raw.learnerName
        : INITIAL_DATA.learnerName,
    completedLessons: sanitizeStringRecord(raw.completedLessons),
    bookmarkedLessons: sanitizeStringRecord(raw.bookmarkedLessons),
    exerciseStatus: sanitizeExerciseStatusRecord(raw.exerciseStatus),
    examProblemStatus: sanitizeExerciseStatusRecord(raw.examProblemStatus),
    glossaryMastery: sanitizeGlossaryMasteryRecord(raw.glossaryMastery),
    lessonNotes: sanitizeLessonNotesRecord(raw.lessonNotes),
    lastVisitedBySubject: sanitizeLastVisitedBySubject(raw.lastVisitedBySubject),
    lastVisitedGlobal: sanitizeLastVisitedEntry(raw.lastVisitedGlobal),
    glossaryAnnotationsEnabled:
      typeof raw.glossaryAnnotationsEnabled === 'boolean'
        ? raw.glossaryAnnotationsEnabled
        : INITIAL_DATA.glossaryAnnotationsEnabled,
  };
}

export const useLearningStore = create<LearningState>()(
  persist(
    (set, get) => ({
      ...INITIAL_DATA,

      recordLessonVisit: (subjectId, lessonId) => {
        const entry: LastVisitedEntry = {
          subjectId,
          lessonId,
          visitedAt: new Date().toISOString(),
        };
        set((state) => ({
          lastVisitedBySubject: {
            ...state.lastVisitedBySubject,
            [subjectId]: entry,
          },
          lastVisitedGlobal: entry,
        }));
        if (get().currentUserId) {
          notifyAccountSyncDirty();
        }
      },

      toggleLessonCompleted: (lessonId) => {
        const state = get();
        if (!state.isAuthenticated) {
          set({ pendingPromptAction: { type: 'complete', lessonId } });
          return false;
        }

        const next = { ...state.completedLessons };
        const willBeCompleted = !next[lessonId];
        if (next[lessonId]) {
          delete next[lessonId];
        } else {
          next[lessonId] = new Date().toISOString();
        }
        set({ completedLessons: next });

        if (state.currentUserId) {
          void syncProgressToSupabase(state.currentUserId, lessonId, willBeCompleted);
        }
        return true;
      },

      toggleLessonBookmark: (lessonId) => {
        const state = get();
        if (!state.isAuthenticated) {
          set({ pendingPromptAction: { type: 'bookmark', lessonId } });
          return false;
        }

        const next = { ...state.bookmarkedLessons };
        const willBeBookmarked = !next[lessonId];
        if (next[lessonId]) {
          delete next[lessonId];
        } else {
          next[lessonId] = new Date().toISOString();
        }
        set({ bookmarkedLessons: next });

        if (state.currentUserId) {
          void syncBookmarkToSupabase(state.currentUserId, lessonId, willBeBookmarked);
        }
        return true;
      },

      setExerciseStatus: (lessonId, exerciseId, status) => {
        const key = buildExerciseStorageKey(lessonId, exerciseId);
        set((state) => {
          const next = { ...state.exerciseStatus };
          if (status === 'todo') {
            delete next[key];
          } else {
            next[key] = status;
          }
          return { exerciseStatus: next };
        });
        if (get().currentUserId) {
          notifyAccountSyncDirty();
        }
      },

      cycleExerciseStatus: (lessonId, exerciseId) => {
        const key = buildExerciseStorageKey(lessonId, exerciseId);
        const current = get().exerciseStatus[key] ?? 'todo';
        const nextStatus = getNextExerciseStatus(current);
        get().setExerciseStatus(lessonId, exerciseId, nextStatus);
        return nextStatus;
      },

      setExamProblemStatus: (problemId, status) => {
        const state = get();
        if (!state.isAuthenticated) {
          set({ pendingPromptAction: { type: 'exam-problem', lessonId: problemId } });
          return false;
        }
        const next = { ...state.examProblemStatus };
        if (status === 'todo') {
          delete next[problemId];
        } else {
          next[problemId] = status;
        }
        set({ examProblemStatus: next });
        if (state.currentUserId) {
          notifyAccountSyncDirty();
        }
        return true;
      },

      cycleExamProblemStatus: (problemId) => {
        const state = get();
        if (!state.isAuthenticated) {
          set({ pendingPromptAction: { type: 'exam-problem', lessonId: problemId } });
          return false;
        }
        const current = state.examProblemStatus[problemId] ?? 'todo';
        const nextStatus = getNextExerciseStatus(current);
        return get().setExamProblemStatus(problemId, nextStatus);
      },

      setGlossaryTermStatus: (termId, status) => {
        const state = get();
        if (!state.isAuthenticated) {
          set({ pendingPromptAction: { type: 'glossary', lessonId: termId } });
          return false;
        }
        const next = { ...state.glossaryMastery };
        if (status === null || next[termId] === status) {
          delete next[termId];
        } else {
          next[termId] = status;
        }
        set({ glossaryMastery: next });
        if (state.currentUserId) {
          notifyAccountSyncDirty();
        }
        return true;
      },

      toggleGlossaryAnnotations: () => {
        set((state) => ({ glossaryAnnotationsEnabled: !state.glossaryAnnotationsEnabled }));
        if (get().currentUserId) {
          notifyAccountSyncDirty();
        }
      },

      setGlossaryAnnotationsEnabled: (enabled) => {
        set({ glossaryAnnotationsEnabled: enabled });
        if (get().currentUserId) {
          notifyAccountSyncDirty();
        }
      },

      saveLessonNote: (lessonId, body) => {
        const state = get();
        if (!state.isAuthenticated) {
          set({ pendingPromptAction: { type: 'note', lessonId } });
          return false;
        }

        const trimmed = body.trim();
        const next = { ...state.lessonNotes };
        if (!trimmed) {
          delete next[lessonId];
        } else {
          next[lessonId] = {
            body,
            updatedAt: new Date().toISOString(),
          };
        }
        set({ lessonNotes: next });

        if (state.currentUserId) {
          void syncNoteToSupabase(state.currentUserId, lessonId, body);
        }
        return true;
      },

      enableLearnerMode: (learnerName, userId) => {
        const state = get();
        const pending = state.pendingPromptAction;
        const now = new Date().toISOString();

        const completedLessons = { ...state.completedLessons };
        const bookmarkedLessons = { ...state.bookmarkedLessons };
        const examProblemStatus = { ...state.examProblemStatus };
        const glossaryMastery = { ...state.glossaryMastery };

        if (pending?.type === 'complete') {
          completedLessons[pending.lessonId] = now;
        } else if (pending?.type === 'bookmark') {
          bookmarkedLessons[pending.lessonId] = now;
        } else if (pending?.type === 'exam-problem') {
          examProblemStatus[pending.lessonId] = 'review';
        } else if (pending?.type === 'glossary') {
          glossaryMastery[pending.lessonId] = 'pinned';
        }

        set({
          isAuthenticated: true,
          currentUserId: userId ?? state.currentUserId,
          learnerName: learnerName?.trim() || state.learnerName,
          completedLessons,
          bookmarkedLessons,
          examProblemStatus,
          glossaryMastery,
          pendingPromptAction: null,
        });

        if (userId && pending?.type === 'complete') {
          void syncProgressToSupabase(userId, pending.lessonId, true);
        } else if (userId && pending?.type === 'bookmark') {
          void syncBookmarkToSupabase(userId, pending.lessonId, true);
        }
      },

      mergeCloudLearningData: (cloudData) => {
        set((state) => ({
          completedLessons: {
            ...state.completedLessons,
            ...(cloudData.completedLessons ?? {}),
          },
          bookmarkedLessons: {
            ...state.bookmarkedLessons,
            ...(cloudData.bookmarkedLessons ?? {}),
          },
          lessonNotes: {
            ...state.lessonNotes,
            ...(cloudData.lessonNotes ?? {}),
          },
        }));
      },

      mergeExtendedLearningData: (data) => {
        set((state) => ({
          exerciseStatus: data.exerciseStatus
            ? mergeExerciseStatus(state.exerciseStatus, data.exerciseStatus)
            : state.exerciseStatus,
          examProblemStatus: data.examProblemStatus
            ? mergeExerciseStatus(state.examProblemStatus, data.examProblemStatus)
            : state.examProblemStatus,
          glossaryMastery: data.glossaryMastery
            ? mergeGlossaryMastery(state.glossaryMastery, data.glossaryMastery)
            : state.glossaryMastery,
          lastVisitedBySubject: data.lastVisitedBySubject
            ? mergeLastVisitedBySubject(state.lastVisitedBySubject, data.lastVisitedBySubject)
            : state.lastVisitedBySubject,
          lastVisitedGlobal: pickLatestVisited(
            state.lastVisitedGlobal,
            data.lastVisitedGlobal ?? null,
          ),
          glossaryAnnotationsEnabled:
            typeof data.glossaryAnnotationsEnabled === 'boolean'
              ? data.glossaryAnnotationsEnabled
              : state.glossaryAnnotationsEnabled,
        }));
      },

      importLearningSnapshot: (data, mode) => {
        set((state) => {
          if (mode === 'replace') {
            return {
              completedLessons: { ...data.completedLessons },
              bookmarkedLessons: { ...data.bookmarkedLessons },
              exerciseStatus: { ...data.exerciseStatus },
              lessonNotes: data.lessonNotes ? { ...data.lessonNotes } : {},
              glossaryAnnotationsEnabled:
                data.glossaryAnnotationsEnabled ?? state.glossaryAnnotationsEnabled,
            };
          }
          return {
            completedLessons: {
              ...state.completedLessons,
              ...data.completedLessons,
            },
            bookmarkedLessons: {
              ...state.bookmarkedLessons,
              ...data.bookmarkedLessons,
            },
            exerciseStatus: {
              ...state.exerciseStatus,
              ...data.exerciseStatus,
            },
            lessonNotes: {
              ...state.lessonNotes,
              ...(data.lessonNotes ?? {}),
            },
            glossaryAnnotationsEnabled:
              data.glossaryAnnotationsEnabled ?? state.glossaryAnnotationsEnabled,
          };
        });
      },

      signOutLearnerMode: () => {
        set({
          isAuthenticated: false,
          currentUserId: null,
          pendingPromptAction: null,
        });
      },

      dismissPrompt: () => {
        set({ pendingPromptAction: null });
      },

      resetLearningStore: () => {
        set({ ...INITIAL_DATA });
      },
    }),
    {
      name: STORAGE_KEYS.learningProgress,
      version: LEARNING_STORE_PERSIST_VERSION,
      storage: createJSONStorage(() => safeStorage),
      migrate: (persistedState: unknown) => sanitizeLearningPersistedState(persistedState),
      merge: (persistedState, currentState) => ({
        ...currentState,
        ...sanitizeLearningPersistedState(persistedState),
        pendingPromptAction: currentState.pendingPromptAction,
      }),
      partialize: (state) => ({
        isAuthenticated: state.isAuthenticated,
        currentUserId: state.currentUserId,
        learnerName: state.learnerName,
        completedLessons: state.completedLessons,
        bookmarkedLessons: state.bookmarkedLessons,
        exerciseStatus: state.exerciseStatus,
        examProblemStatus: state.examProblemStatus,
        glossaryMastery: state.glossaryMastery,
        lessonNotes: state.lessonNotes,
        lastVisitedBySubject: state.lastVisitedBySubject,
        lastVisitedGlobal: state.lastVisitedGlobal,
        glossaryAnnotationsEnabled: state.glossaryAnnotationsEnabled,
      }),
    },
  ),
);
