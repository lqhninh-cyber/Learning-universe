import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { safeStorage, STORAGE_KEYS } from '@/utils/safeStorage';
import {
  mergeReviewedLessons,
  notifyAccountSyncDirty,
} from '@/services/supabase/account-sync-core';
import {
  deleteExamMilestoneFromSupabase,
  deleteStudyTaskFromSupabase,
  syncExamMilestoneToSupabase,
  syncStudyPreferencesToSupabase,
  syncStudyTaskToSupabase,
  type CloudWorkspacePayload,
} from '@/services/supabase/workspace-sync';
import {
  DEFAULT_DASHBOARD_LAYOUT,
  DEFAULT_WEEKLY_GOAL,
  isWorkspaceSubjectSlug,
  type DashboardSectionId,
  type ExamMilestoneItem,
  type StudyTaskItem,
  type TaskPriority,
  type UserWorkspaceBucket,
  type WeeklyStudyGoal,
  type WorkspaceSubjectSlug,
} from './types';
import { normalizeDashboardLayout, toLocalDateKey } from './workspace-utils';

export const GUEST_ACCOUNT_KEY = 'guest';

const EMPTY_WORKSPACE_BUCKET: UserWorkspaceBucket = Object.freeze({
  tasks: Object.freeze([]),
  milestones: Object.freeze([]),
  weeklyGoal: Object.freeze({ ...DEFAULT_WEEKLY_GOAL }),
  pomodoroLogs: Object.freeze([]),
  dashboardLayout: Object.freeze({
    order: Object.freeze([...DEFAULT_DASHBOARD_LAYOUT.order]),
    hidden: Object.freeze([]),
  }),
  reviewedLessons: Object.freeze({}),
  updatedAt: '1970-01-01T00:00:00.000Z',
});

function createEmptyBucket(): UserWorkspaceBucket {
  return {
    tasks: [],
    milestones: [],
    weeklyGoal: { ...DEFAULT_WEEKLY_GOAL },
    pomodoroLogs: [],
    dashboardLayout: {
      order: [...DEFAULT_DASHBOARD_LAYOUT.order],
      hidden: [],
    },
    reviewedLessons: {},
    updatedAt: new Date(0).toISOString(),
  };
}

function generateLocalId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}

export interface AddTaskInput {
  readonly title: string;
  readonly dueDate?: string;
  readonly dueTime?: string | null;
  readonly subjectSlug?: WorkspaceSubjectSlug | null;
  readonly priority?: TaskPriority;
}

export interface UpdateTaskInput {
  readonly title?: string;
  readonly dueDate?: string;
  readonly dueTime?: string | null;
  readonly subjectSlug?: WorkspaceSubjectSlug | null;
  readonly priority?: TaskPriority;
}

export interface AddMilestoneInput {
  readonly title: string;
  readonly examDate: string;
  readonly subjectSlug?: WorkspaceSubjectSlug | null;
}

export interface GuestMigrationSummary {
  readonly tasksCount: number;
  readonly milestonesCount: number;
  readonly pomodoroCount: number;
  readonly reviewedCount: number;
  readonly inkNotebooksCount?: number;
  readonly totalCount: number;
}

export interface WorkspaceState {
  /** Khóa tài khoản đang hoạt động (`user.id` khi đã đăng nhập, `'guest'` khi là khách) */
  readonly activeAccountKey: string;
  /** Lưu tách biệt hoàn toàn dữ liệu cá nhân theo từng tài khoản */
  readonly buckets: Readonly<Record<string, UserWorkspaceBucket>>;

  setActiveAccount: (userId: string | null) => void;
  addTask: (input: AddTaskInput) => StudyTaskItem | null;
  updateTask: (taskId: string, patch: UpdateTaskInput) => void;
  toggleTask: (taskId: string) => void;
  toggleTaskPriority: (taskId: string) => void;
  deleteTask: (taskId: string) => void;
  addMilestone: (input: AddMilestoneInput) => ExamMilestoneItem | null;
  deleteMilestone: (milestoneId: string) => void;
  updateWeeklyGoal: (goal: Partial<WeeklyStudyGoal>) => void;
  recordPomodoroCompleted: (completedAtIso?: string) => void;
  toggleDashboardSection: (sectionId: DashboardSectionId) => void;
  moveDashboardSection: (sectionId: DashboardSectionId, direction: 'up' | 'down') => void;
  resetDashboardLayout: () => void;
  markLessonReviewed: (lessonId: string, dateKey?: string) => void;
  migrateGuestBucketToAccount: (userId: string) => GuestMigrationSummary;
  mergeCloudWorkspaceData: (userId: string, cloud: CloudWorkspacePayload) => void;
  mergeExtendedWorkspaceData: (
    userId: string,
    data: {
      readonly dashboardLayout?: {
        readonly order: readonly DashboardSectionId[];
        readonly hidden: readonly DashboardSectionId[];
      };
      readonly reviewedLessons?: Readonly<Record<string, string>>;
    },
  ) => void;
  resetWorkspaceStore: () => void;
}

export function selectActiveWorkspaceBucket(state: WorkspaceState): UserWorkspaceBucket {
  return state.buckets[state.activeAccountKey] ?? EMPTY_WORKSPACE_BUCKET;
}

function clampGoalValue(value: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.max(min, Math.min(max, Math.round(value)));
}

export const WORKSPACE_STORE_PERSIST_VERSION = 1;

export interface PersistedWorkspaceSlice {
  readonly activeAccountKey: string;
  readonly buckets: Readonly<Record<string, UserWorkspaceBucket>>;
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function sanitizeStudyTaskItem(raw: unknown): StudyTaskItem | null {
  if (!isPlainRecord(raw)) return null;
  if (
    typeof raw.id !== 'string' ||
    !raw.id.trim() ||
    typeof raw.title !== 'string' ||
    !raw.title.trim()
  ) {
    return null;
  }
  const fallbackIso = new Date(0).toISOString();
  const createdAt =
    typeof raw.createdAt === 'string' && raw.createdAt.length > 0 ? raw.createdAt : fallbackIso;
  const updatedAt =
    typeof raw.updatedAt === 'string' && raw.updatedAt.length > 0 ? raw.updatedAt : createdAt;
  const dueDate =
    typeof raw.dueDate === 'string' && raw.dueDate.trim().length > 0
      ? raw.dueDate.trim()
      : toLocalDateKey(new Date());
  const dueTime =
    typeof raw.dueTime === 'string' && raw.dueTime.trim().length > 0 ? raw.dueTime.trim() : null;
  const subjectSlug =
    typeof raw.subjectSlug === 'string' && isWorkspaceSubjectSlug(raw.subjectSlug)
      ? raw.subjectSlug
      : null;
  const priority: TaskPriority = raw.priority === 'high' ? 'high' : 'normal';
  const completed = typeof raw.completed === 'boolean' ? raw.completed : false;
  const completedAt =
    completed && typeof raw.completedAt === 'string' && raw.completedAt.length > 0
      ? raw.completedAt
      : null;

  return {
    id: raw.id,
    title: raw.title.trim(),
    dueDate,
    dueTime,
    subjectSlug,
    priority,
    completed,
    completedAt,
    createdAt,
    updatedAt,
  };
}

function sanitizeExamMilestoneItem(raw: unknown): ExamMilestoneItem | null {
  if (!isPlainRecord(raw)) return null;
  if (
    typeof raw.id !== 'string' ||
    !raw.id.trim() ||
    typeof raw.title !== 'string' ||
    !raw.title.trim() ||
    typeof raw.examDate !== 'string' ||
    !raw.examDate.trim()
  ) {
    return null;
  }
  const subjectSlug =
    typeof raw.subjectSlug === 'string' && isWorkspaceSubjectSlug(raw.subjectSlug)
      ? raw.subjectSlug
      : null;
  const createdAt =
    typeof raw.createdAt === 'string' && raw.createdAt.length > 0
      ? raw.createdAt
      : new Date(0).toISOString();

  return {
    id: raw.id,
    title: raw.title.trim(),
    examDate: raw.examDate.trim(),
    subjectSlug,
    createdAt,
  };
}

function sanitizeWorkspaceBucket(raw: unknown): UserWorkspaceBucket {
  if (!isPlainRecord(raw)) return createEmptyBucket();

  const tasks = Array.isArray(raw.tasks)
    ? raw.tasks
        .map((item) => sanitizeStudyTaskItem(item))
        .filter((item): item is StudyTaskItem => item !== null)
    : [];

  const milestones = Array.isArray(raw.milestones)
    ? raw.milestones
        .map((item) => sanitizeExamMilestoneItem(item))
        .filter((item): item is ExamMilestoneItem => item !== null)
    : [];

  const rawGoal = isPlainRecord(raw.weeklyGoal) ? raw.weeklyGoal : {};
  const weeklyGoal: WeeklyStudyGoal = {
    targetLessons: clampGoalValue(
      typeof rawGoal.targetLessons === 'number' ? rawGoal.targetLessons : NaN,
      1,
      30,
      DEFAULT_WEEKLY_GOAL.targetLessons,
    ),
    targetPomodoros: clampGoalValue(
      typeof rawGoal.targetPomodoros === 'number' ? rawGoal.targetPomodoros : NaN,
      1,
      40,
      DEFAULT_WEEKLY_GOAL.targetPomodoros,
    ),
  };

  const pomodoroLogs = Array.isArray(raw.pomodoroLogs)
    ? raw.pomodoroLogs
        .filter((entry): entry is string => typeof entry === 'string' && entry.length > 0)
        .slice(-240)
    : [];

  const rawLayout = isPlainRecord(raw.dashboardLayout) ? raw.dashboardLayout : undefined;
  const dashboardLayout = normalizeDashboardLayout(
    rawLayout
      ? {
          order: Array.isArray(rawLayout.order) ? (rawLayout.order as DashboardSectionId[]) : [],
          hidden: Array.isArray(rawLayout.hidden) ? (rawLayout.hidden as DashboardSectionId[]) : [],
        }
      : undefined,
  );

  const reviewedLessons: Record<string, string> = {};
  if (isPlainRecord(raw.reviewedLessons)) {
    for (const [lessonId, dateKey] of Object.entries(raw.reviewedLessons)) {
      if (lessonId.trim() && typeof dateKey === 'string' && dateKey.trim().length > 0) {
        reviewedLessons[lessonId] = dateKey;
      }
    }
  }

  const updatedAt =
    typeof raw.updatedAt === 'string' && raw.updatedAt.length > 0
      ? raw.updatedAt
      : new Date(0).toISOString();

  return {
    tasks,
    milestones,
    weeklyGoal,
    pomodoroLogs,
    dashboardLayout,
    reviewedLessons,
    updatedAt,
  };
}

/**
 * Bộ làm sạch phòng thủ thuần TypeScript khi migrate / rehydrate `workspace-store`:
 * bảo toàn 100% dữ liệu hợp lệ (nhiệm vụ, mốc thi, mục tiêu tuần, pomodoro, bố cục)
 * và cô lập phục hồi từng phần tử/trường hỏng kiểu.
 */
export function sanitizeWorkspacePersistedState(raw: unknown): PersistedWorkspaceSlice {
  if (!isPlainRecord(raw)) {
    return {
      activeAccountKey: GUEST_ACCOUNT_KEY,
      buckets: {},
    };
  }

  const activeAccountKey =
    typeof raw.activeAccountKey === 'string' && raw.activeAccountKey.trim().length > 0
      ? raw.activeAccountKey.trim()
      : GUEST_ACCOUNT_KEY;

  const buckets: Record<string, UserWorkspaceBucket> = {};
  if (isPlainRecord(raw.buckets)) {
    for (const [key, bucket] of Object.entries(raw.buckets)) {
      if (!key.trim() || !isPlainRecord(bucket)) continue;
      buckets[key] = sanitizeWorkspaceBucket(bucket);
    }
  }

  return {
    activeAccountKey,
    buckets,
  };
}

export const useWorkspaceStore = create<WorkspaceState>()(
  persist(
    (set, get) => ({
      activeAccountKey: GUEST_ACCOUNT_KEY,
      buckets: {},

      setActiveAccount: (userId) => {
        const nextKey = userId?.trim() || GUEST_ACCOUNT_KEY;
        set((state) => {
          if (state.activeAccountKey === nextKey) return state;
          return { activeAccountKey: nextKey };
        });
      },

      addTask: (input) => {
        const trimmed = input.title.trim();
        if (!trimmed) return null;

        const state = get();
        const accountKey = state.activeAccountKey;
        const currentBucket = state.buckets[accountKey] ?? createEmptyBucket();
        const nowIso = new Date().toISOString();
        const dueDate = input.dueDate?.trim() || toLocalDateKey(new Date());

        const newTask: StudyTaskItem = {
          id: generateLocalId('task'),
          title: trimmed,
          dueDate,
          dueTime: input.dueTime?.trim() || null,
          subjectSlug: input.subjectSlug ?? null,
          priority: input.priority ?? 'normal',
          completed: false,
          completedAt: null,
          createdAt: nowIso,
          updatedAt: nowIso,
        };

        set({
          buckets: {
            ...state.buckets,
            [accountKey]: {
              ...currentBucket,
              tasks: [newTask, ...currentBucket.tasks],
              updatedAt: nowIso,
            },
          },
        });

        if (accountKey !== GUEST_ACCOUNT_KEY) {
          void syncStudyTaskToSupabase(accountKey, newTask);
        }
        return newTask;
      },

      updateTask: (taskId, patch) => {
        const state = get();
        const accountKey = state.activeAccountKey;
        const currentBucket = state.buckets[accountKey];
        if (!currentBucket) return;

        const nowIso = new Date().toISOString();
        let updatedTask: StudyTaskItem | null = null;
        const nextTasks = currentBucket.tasks.map((task) => {
          if (task.id !== taskId) return task;
          const nextTitle = patch.title !== undefined ? patch.title.trim() : task.title;
          if (!nextTitle) return task;
          updatedTask = {
            ...task,
            title: nextTitle,
            dueDate: patch.dueDate?.trim() || task.dueDate,
            dueTime:
              patch.dueTime !== undefined ? patch.dueTime?.trim() || null : (task.dueTime ?? null),
            subjectSlug: patch.subjectSlug !== undefined ? patch.subjectSlug : task.subjectSlug,
            priority: patch.priority ?? task.priority,
            updatedAt: nowIso,
          };
          return updatedTask;
        });

        if (!updatedTask) return;

        set({
          buckets: {
            ...state.buckets,
            [accountKey]: {
              ...currentBucket,
              tasks: nextTasks,
              updatedAt: nowIso,
            },
          },
        });

        if (accountKey !== GUEST_ACCOUNT_KEY) {
          void syncStudyTaskToSupabase(accountKey, updatedTask);
        }
      },

      toggleTask: (taskId) => {
        const state = get();
        const accountKey = state.activeAccountKey;
        const currentBucket = state.buckets[accountKey];
        if (!currentBucket) return;

        const nowIso = new Date().toISOString();
        let updatedTask: StudyTaskItem | null = null;
        const nextTasks = currentBucket.tasks.map((task) => {
          if (task.id !== taskId) return task;
          const nextCompleted = !task.completed;
          updatedTask = {
            ...task,
            completed: nextCompleted,
            completedAt: nextCompleted ? nowIso : null,
            updatedAt: nowIso,
          };
          return updatedTask;
        });

        if (!updatedTask) return;

        set({
          buckets: {
            ...state.buckets,
            [accountKey]: {
              ...currentBucket,
              tasks: nextTasks,
              updatedAt: nowIso,
            },
          },
        });

        if (accountKey !== GUEST_ACCOUNT_KEY) {
          void syncStudyTaskToSupabase(accountKey, updatedTask);
        }
      },

      toggleTaskPriority: (taskId) => {
        const state = get();
        const accountKey = state.activeAccountKey;
        const currentBucket = state.buckets[accountKey];
        if (!currentBucket) return;

        const nowIso = new Date().toISOString();
        let updatedTask: StudyTaskItem | null = null;
        const nextTasks = currentBucket.tasks.map((task) => {
          if (task.id !== taskId) return task;
          updatedTask = {
            ...task,
            priority: task.priority === 'high' ? 'normal' : 'high',
            updatedAt: nowIso,
          };
          return updatedTask;
        });

        if (!updatedTask) return;

        set({
          buckets: {
            ...state.buckets,
            [accountKey]: {
              ...currentBucket,
              tasks: nextTasks,
              updatedAt: nowIso,
            },
          },
        });

        if (accountKey !== GUEST_ACCOUNT_KEY) {
          void syncStudyTaskToSupabase(accountKey, updatedTask);
        }
      },

      deleteTask: (taskId) => {
        const state = get();
        const accountKey = state.activeAccountKey;
        const currentBucket = state.buckets[accountKey];
        if (!currentBucket) return;

        const nextTasks = currentBucket.tasks.filter((task) => task.id !== taskId);
        if (nextTasks.length === currentBucket.tasks.length) return;

        set({
          buckets: {
            ...state.buckets,
            [accountKey]: {
              ...currentBucket,
              tasks: nextTasks,
              updatedAt: new Date().toISOString(),
            },
          },
        });

        if (accountKey !== GUEST_ACCOUNT_KEY) {
          void deleteStudyTaskFromSupabase(accountKey, taskId);
        }
      },

      addMilestone: (input) => {
        const trimmed = input.title.trim();
        const examDate = input.examDate.trim();
        if (!trimmed || !examDate) return null;

        const state = get();
        const accountKey = state.activeAccountKey;
        const currentBucket = state.buckets[accountKey] ?? createEmptyBucket();
        const nowIso = new Date().toISOString();

        const milestone: ExamMilestoneItem = {
          id: generateLocalId('exam'),
          title: trimmed,
          examDate,
          subjectSlug: input.subjectSlug ?? null,
          createdAt: nowIso,
        };

        const nextMilestones = [...currentBucket.milestones, milestone].sort((a, b) =>
          a.examDate.localeCompare(b.examDate),
        );

        set({
          buckets: {
            ...state.buckets,
            [accountKey]: {
              ...currentBucket,
              milestones: nextMilestones,
              updatedAt: nowIso,
            },
          },
        });

        if (accountKey !== GUEST_ACCOUNT_KEY) {
          void syncExamMilestoneToSupabase(accountKey, milestone);
        }
        return milestone;
      },

      deleteMilestone: (milestoneId) => {
        const state = get();
        const accountKey = state.activeAccountKey;
        const currentBucket = state.buckets[accountKey];
        if (!currentBucket) return;

        const nextMilestones = currentBucket.milestones.filter((m) => m.id !== milestoneId);
        if (nextMilestones.length === currentBucket.milestones.length) return;

        set({
          buckets: {
            ...state.buckets,
            [accountKey]: {
              ...currentBucket,
              milestones: nextMilestones,
              updatedAt: new Date().toISOString(),
            },
          },
        });

        if (accountKey !== GUEST_ACCOUNT_KEY) {
          void deleteExamMilestoneFromSupabase(accountKey, milestoneId);
        }
      },

      updateWeeklyGoal: (goalPatch) => {
        const state = get();
        const accountKey = state.activeAccountKey;
        const currentBucket = state.buckets[accountKey] ?? createEmptyBucket();
        const nextGoal: WeeklyStudyGoal = {
          targetLessons: clampGoalValue(
            goalPatch.targetLessons ?? currentBucket.weeklyGoal.targetLessons,
            1,
            30,
            DEFAULT_WEEKLY_GOAL.targetLessons,
          ),
          targetPomodoros: clampGoalValue(
            goalPatch.targetPomodoros ?? currentBucket.weeklyGoal.targetPomodoros,
            1,
            40,
            DEFAULT_WEEKLY_GOAL.targetPomodoros,
          ),
        };

        set({
          buckets: {
            ...state.buckets,
            [accountKey]: {
              ...currentBucket,
              weeklyGoal: nextGoal,
              updatedAt: new Date().toISOString(),
            },
          },
        });

        if (accountKey !== GUEST_ACCOUNT_KEY) {
          void syncStudyPreferencesToSupabase(accountKey, nextGoal, currentBucket.pomodoroLogs);
        }
      },

      recordPomodoroCompleted: (completedAtIso) => {
        const state = get();
        const accountKey = state.activeAccountKey;
        const currentBucket = state.buckets[accountKey] ?? createEmptyBucket();
        const stamp = completedAtIso ?? new Date().toISOString();
        const nextLogs = [...currentBucket.pomodoroLogs, stamp].slice(-240);

        set({
          buckets: {
            ...state.buckets,
            [accountKey]: {
              ...currentBucket,
              pomodoroLogs: nextLogs,
              updatedAt: stamp,
            },
          },
        });

        if (accountKey !== GUEST_ACCOUNT_KEY) {
          void syncStudyPreferencesToSupabase(accountKey, currentBucket.weeklyGoal, nextLogs);
        }
      },

      toggleDashboardSection: (sectionId) => {
        const state = get();
        const accountKey = state.activeAccountKey;
        const currentBucket = state.buckets[accountKey] ?? createEmptyBucket();
        const currentLayout = normalizeDashboardLayout(currentBucket.dashboardLayout);
        const isHidden = currentLayout.hidden.includes(sectionId);
        const nextHidden = isHidden
          ? currentLayout.hidden.filter((id) => id !== sectionId)
          : [...currentLayout.hidden, sectionId];

        set({
          buckets: {
            ...state.buckets,
            [accountKey]: {
              ...currentBucket,
              dashboardLayout: {
                order: currentLayout.order,
                hidden: nextHidden,
              },
              updatedAt: new Date().toISOString(),
            },
          },
        });
        if (accountKey !== GUEST_ACCOUNT_KEY) {
          notifyAccountSyncDirty();
        }
      },

      moveDashboardSection: (sectionId, direction) => {
        const state = get();
        const accountKey = state.activeAccountKey;
        const currentBucket = state.buckets[accountKey] ?? createEmptyBucket();
        const currentLayout = normalizeDashboardLayout(currentBucket.dashboardLayout);
        const nextOrder = [...currentLayout.order];
        const idx = nextOrder.indexOf(sectionId);
        if (idx === -1) return;

        const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
        if (targetIdx < 0 || targetIdx >= nextOrder.length) return;

        const swapped = nextOrder[targetIdx];
        if (!swapped) return;
        nextOrder[targetIdx] = sectionId;
        nextOrder[idx] = swapped;

        set({
          buckets: {
            ...state.buckets,
            [accountKey]: {
              ...currentBucket,
              dashboardLayout: {
                order: nextOrder,
                hidden: currentLayout.hidden,
              },
              updatedAt: new Date().toISOString(),
            },
          },
        });
        if (accountKey !== GUEST_ACCOUNT_KEY) {
          notifyAccountSyncDirty();
        }
      },

      resetDashboardLayout: () => {
        const state = get();
        const accountKey = state.activeAccountKey;
        const currentBucket = state.buckets[accountKey] ?? createEmptyBucket();

        set({
          buckets: {
            ...state.buckets,
            [accountKey]: {
              ...currentBucket,
              dashboardLayout: {
                order: [...DEFAULT_DASHBOARD_LAYOUT.order],
                hidden: [],
              },
              updatedAt: new Date().toISOString(),
            },
          },
        });
        if (accountKey !== GUEST_ACCOUNT_KEY) {
          notifyAccountSyncDirty();
        }
      },

      markLessonReviewed: (lessonId, dateKey) => {
        const cleanId = lessonId.trim();
        if (!cleanId) return;
        const state = get();
        const accountKey = state.activeAccountKey;
        const currentBucket = state.buckets[accountKey] ?? createEmptyBucket();
        const stampKey = dateKey?.trim() || toLocalDateKey(new Date());

        set({
          buckets: {
            ...state.buckets,
            [accountKey]: {
              ...currentBucket,
              reviewedLessons: {
                ...(currentBucket.reviewedLessons ?? {}),
                [cleanId]: stampKey,
              },
              updatedAt: new Date().toISOString(),
            },
          },
        });
        if (accountKey !== GUEST_ACCOUNT_KEY) {
          notifyAccountSyncDirty();
        }
      },

      migrateGuestBucketToAccount: (userId) => {
        const cleanId = userId.trim();
        if (!cleanId || cleanId === GUEST_ACCOUNT_KEY) {
          return {
            tasksCount: 0,
            milestonesCount: 0,
            pomodoroCount: 0,
            reviewedCount: 0,
            totalCount: 0,
          };
        }

        const state = get();
        const guest = state.buckets[GUEST_ACCOUNT_KEY];
        if (!guest) {
          return {
            tasksCount: 0,
            milestonesCount: 0,
            pomodoroCount: 0,
            reviewedCount: 0,
            totalCount: 0,
          };
        }

        const guestReviewed = guest.reviewedLessons ?? {};
        const guestReviewedKeys = Object.keys(guestReviewed);
        const hasGuestData =
          guest.tasks.length > 0 ||
          guest.milestones.length > 0 ||
          guest.pomodoroLogs.length > 0 ||
          guestReviewedKeys.length > 0;

        if (!hasGuestData) {
          return {
            tasksCount: 0,
            milestonesCount: 0,
            pomodoroCount: 0,
            reviewedCount: 0,
            totalCount: 0,
          };
        }

        const target = state.buckets[cleanId] ?? createEmptyBucket();

        const taskById = new Map<string, StudyTaskItem>();
        for (const t of target.tasks) taskById.set(t.id, t);
        const addedTasks: StudyTaskItem[] = [];
        for (const t of guest.tasks) {
          if (!taskById.has(t.id)) {
            taskById.set(t.id, t);
            addedTasks.push(t);
          }
        }

        const milestoneById = new Map<string, ExamMilestoneItem>();
        for (const m of target.milestones) milestoneById.set(m.id, m);
        const addedMilestones: ExamMilestoneItem[] = [];
        for (const m of guest.milestones) {
          if (!milestoneById.has(m.id)) {
            milestoneById.set(m.id, m);
            addedMilestones.push(m);
          }
        }

        const targetLogSet = new Set(target.pomodoroLogs);
        const addedPomodoros = guest.pomodoroLogs.filter((stamp) => !targetLogSet.has(stamp));
        const mergedLogs = Array.from(new Set([...target.pomodoroLogs, ...guest.pomodoroLogs]))
          .sort()
          .slice(-240);

        const targetReviewed = target.reviewedLessons ?? {};
        const addedReviewedCount = guestReviewedKeys.filter((k) => !targetReviewed[k]).length;
        const mergedReviewed = mergeReviewedLessons(targetReviewed, guestReviewed);

        const nextBuckets = { ...state.buckets };
        nextBuckets[cleanId] = {
          ...target,
          tasks: Array.from(taskById.values()).sort((a, b) =>
            b.createdAt.localeCompare(a.createdAt),
          ),
          milestones: Array.from(milestoneById.values()).sort((a, b) =>
            a.examDate.localeCompare(b.examDate),
          ),
          pomodoroLogs: mergedLogs,
          reviewedLessons: mergedReviewed,
          updatedAt: new Date().toISOString(),
        };
        delete nextBuckets[GUEST_ACCOUNT_KEY];

        set({ buckets: nextBuckets });

        for (const task of addedTasks) {
          void syncStudyTaskToSupabase(cleanId, task);
        }
        for (const milestone of addedMilestones) {
          void syncExamMilestoneToSupabase(cleanId, milestone);
        }
        if (addedPomodoros.length > 0) {
          void syncStudyPreferencesToSupabase(cleanId, nextBuckets[cleanId].weeklyGoal, mergedLogs);
        }

        const summary: GuestMigrationSummary = {
          tasksCount: addedTasks.length,
          milestonesCount: addedMilestones.length,
          pomodoroCount: addedPomodoros.length,
          reviewedCount: addedReviewedCount,
          totalCount:
            addedTasks.length + addedMilestones.length + addedPomodoros.length + addedReviewedCount,
        };
        return summary;
      },

      mergeExtendedWorkspaceData: (userId, data) => {
        if (!userId) return;
        set((state) => {
          const local = state.buckets[userId] ?? createEmptyBucket();
          return {
            buckets: {
              ...state.buckets,
              [userId]: {
                ...local,
                dashboardLayout: data.dashboardLayout
                  ? normalizeDashboardLayout(data.dashboardLayout)
                  : local.dashboardLayout,
                reviewedLessons: data.reviewedLessons
                  ? mergeReviewedLessons(local.reviewedLessons ?? {}, data.reviewedLessons)
                  : local.reviewedLessons,
                updatedAt: new Date().toISOString(),
              },
            },
          };
        });
      },

      mergeCloudWorkspaceData: (userId, cloud) => {
        if (!userId) return;
        set((state) => {
          const local = state.buckets[userId] ?? createEmptyBucket();

          const taskById = new Map<string, StudyTaskItem>();
          for (const t of local.tasks) taskById.set(t.id, t);
          for (const t of cloud.tasks) {
            const existing = taskById.get(t.id);
            if (!existing || t.updatedAt >= existing.updatedAt) {
              taskById.set(t.id, t);
            }
          }

          const milestoneById = new Map<string, ExamMilestoneItem>();
          for (const m of local.milestones) milestoneById.set(m.id, m);
          for (const m of cloud.milestones) milestoneById.set(m.id, m);

          const mergedLogs = Array.from(
            new Set([...local.pomodoroLogs, ...(cloud.pomodoroLogs ?? [])]),
          )
            .sort()
            .slice(-240);

          return {
            buckets: {
              ...state.buckets,
              [userId]: {
                tasks: Array.from(taskById.values()).sort((a, b) =>
                  b.createdAt.localeCompare(a.createdAt),
                ),
                milestones: Array.from(milestoneById.values()).sort((a, b) =>
                  a.examDate.localeCompare(b.examDate),
                ),
                weeklyGoal: cloud.weeklyGoal ?? local.weeklyGoal,
                pomodoroLogs: mergedLogs,
                dashboardLayout: local.dashboardLayout,
                reviewedLessons: local.reviewedLessons,
                updatedAt: new Date().toISOString(),
              },
            },
          };
        });
      },

      resetWorkspaceStore: () => {
        set({
          activeAccountKey: GUEST_ACCOUNT_KEY,
          buckets: {},
        });
      },
    }),
    {
      name: STORAGE_KEYS.workspace,
      version: WORKSPACE_STORE_PERSIST_VERSION,
      storage: createJSONStorage(() => safeStorage),
      migrate: (persistedState: unknown) => sanitizeWorkspacePersistedState(persistedState),
      merge: (persistedState, currentState) => ({
        ...currentState,
        ...sanitizeWorkspacePersistedState(persistedState),
      }),
      partialize: (state) => ({
        activeAccountKey: state.activeAccountKey,
        buckets: state.buckets,
      }),
    },
  ),
);
