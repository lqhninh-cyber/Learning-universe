import type { QuizCourseId } from '@/features/gdh-quiz/quizCourses';
import {
  createDefaultQuizPersistedState,
  GDH_EXAM_SESSION_STORAGE_KEY,
  GDH_QUIZ_STORAGE_KEY,
  loadGdhQuizState,
  MAX_MOCK_EXAM_HISTORY,
  saveGdhQuizState,
} from '@/features/gdh-quiz/quizStorage';
import type {
  GdhQuizPersistedState,
  MockExamHistoryEntry,
  PersistedPracticeAnswer,
  QuizScopeFilter,
} from '@/features/gdh-quiz/types';
import type {
  ExercisePracticeStatus,
  GlossaryMasteryStatus,
  LastVisitedEntry,
} from '@/features/learning/learning-store';
import type { UserInkBucket } from '@/features/math-ink/ink-store';
import type { InkNotebook } from '@/features/math-ink/types';
import type { DashboardLayoutConfig } from '@/features/workspace/types';
import { normalizeDashboardLayout } from '@/features/workspace/workspace-utils';
import { safeStorage, type SyncSafeStorage } from '@/utils/safeStorage';
import {
  ACCOUNT_SYNC_DIRTY_EVENT,
  mergeExerciseStatus,
  mergeGlossaryMastery,
  mergeInkBuckets,
  mergeLastVisitedBySubject,
  mergeReviewedLessons,
  notifyAccountSyncDirty,
  pickLatestVisited,
  QUIZ_CLOUD_MERGED_EVENT,
  QUIZ_STATE_CHANGED_EVENT,
} from './account-sync-core';
import { isSupabaseConfigured, supabase } from './client';

export {
  ACCOUNT_SYNC_DIRTY_EVENT,
  mergeExerciseStatus,
  mergeGlossaryMastery,
  mergeInkBuckets,
  mergeLastVisitedBySubject,
  mergeReviewedLessons,
  notifyAccountSyncDirty,
  pickLatestVisited,
  QUIZ_CLOUD_MERGED_EVENT,
  QUIZ_STATE_CHANGED_EVENT,
};

interface QuizSyncCourseSpec {
  readonly storagePrefix: string;
  readonly defaultScope: QuizScopeFilter;
  readonly hasFeaturedFilter: boolean;
  readonly hasStudyGuide: boolean;
}

const QUIZ_SYNC_COURSE_SPECS: Readonly<Record<QuizCourseId, QuizSyncCourseSpec>> = {
  gdh: {
    storagePrefix: 'learning-universe-gdh',
    defaultScope: 'final-focus',
    hasFeaturedFilter: true,
    hasStudyGuide: true,
  },
  pldc: {
    storagePrefix: 'learning-universe-pldc',
    defaultScope: 'all',
    hasFeaturedFilter: false,
    hasStudyGuide: false,
  },
};

function createCourseQuizSyncStorage(storagePrefix: string): SyncSafeStorage {
  const stateKey = `${storagePrefix}-quiz-v1`;
  const examSessionKey = `${storagePrefix}-exam-session-v1`;
  const mapKey = (name: string): string => {
    if (name === GDH_QUIZ_STORAGE_KEY) return stateKey;
    if (name === GDH_EXAM_SESSION_STORAGE_KEY) return examSessionKey;
    return name;
  };
  return {
    getItem: (name) => safeStorage.getItem(mapKey(name)),
    setItem: (name, value) => safeStorage.setItem(mapKey(name), value),
    removeItem: (name) => safeStorage.removeItem(mapKey(name)),
  };
}

function loadLocalCourseQuizState(courseId: QuizCourseId): GdhQuizPersistedState {
  const spec = QUIZ_SYNC_COURSE_SPECS[courseId];
  const storage = createCourseQuizSyncStorage(spec.storagePrefix);
  try {
    const state = loadGdhQuizState(storage);
    const invalidFinalFocus =
      spec.defaultScope !== 'final-focus' && state.preferences.scope === 'final-focus';
    const invalidFeatured = !spec.hasFeaturedFilter && state.preferences.scope === 'top-100';
    const nextScope =
      invalidFinalFocus || invalidFeatured ? spec.defaultScope : state.preferences.scope;
    const nextMode =
      state.preferences.lastMode === 'study-guide' && !spec.hasStudyGuide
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
      preferences: { ...fallback.preferences, scope: spec.defaultScope },
    };
  }
}

function saveLocalCourseQuizState(
  courseId: QuizCourseId,
  state: GdhQuizPersistedState,
  silent = false,
): void {
  const spec = QUIZ_SYNC_COURSE_SPECS[courseId];
  const storage = createCourseQuizSyncStorage(spec.storagePrefix);
  saveGdhQuizState(state, storage, silent);
}

export interface CloudReadingSettings {
  readonly theme?: 'light' | 'dark' | 'sepia';
  readonly fontFamily?: 'serif' | 'sans';
  readonly fontSize?: 'sm' | 'base' | 'lg' | 'xl';
  readonly fontScale?: number;
  readonly glossaryAnnotationsEnabled?: boolean;
  readonly eyeComfortWarmth?: boolean;
  readonly splitPaneOpen?: boolean;
}

export interface CloudAccountSyncPayload {
  readonly exerciseStatus: Readonly<Record<string, ExercisePracticeStatus>>;
  readonly examProblemStatus: Readonly<Record<string, ExercisePracticeStatus>>;
  readonly glossaryMastery: Readonly<Record<string, GlossaryMasteryStatus>>;
  readonly lastVisitedBySubject: Readonly<Record<string, LastVisitedEntry>>;
  readonly lastVisitedGlobal: LastVisitedEntry | null;
  readonly quizStates: Readonly<Partial<Record<QuizCourseId, GdhQuizPersistedState>>>;
  readonly readingSettings: CloudReadingSettings;
  readonly dashboardLayout?: DashboardLayoutConfig;
  readonly reviewedLessons: Readonly<Record<string, string>>;
  readonly inkWorkspace?: UserInkBucket | null;
  readonly updatedAt?: string;
}

const MAX_CLOUD_INK_JSON_BYTES = 280_000;

/**
 * Làm gọn Vở Bảng viết Math Ink trước khi đồng bộ lên đám mây:
 * giữ 100% dữ liệu vector (nét vẽ, hình 3D, đồ thị, bảng biến thiên, GeoGebra, hình mẫu, chữ)
 * và loại bỏ ảnh bitmap data-URL dung lượng lớn để đảm bảo đồng bộ nhanh & ổn định.
 */
export function sanitizeInkBucketForCloud(bucket: UserInkBucket): UserInkBucket | null {
  const sanitizedNotebooks: InkNotebook[] = bucket.notebooks.map((nb) => ({
    ...nb,
    pages: nb.pages.map((pg) => ({
      ...pg,
      images: pg.images.filter((im) => !im.dataUrl.startsWith('data:')),
      worksheetBackground:
        pg.worksheetBackground && !pg.worksheetBackground.dataUrl.startsWith('data:')
          ? pg.worksheetBackground
          : null,
    })),
  }));

  const candidate: UserInkBucket = {
    folders: bucket.folders,
    notebooks: sanitizedNotebooks,
    activeNotebookId: bucket.activeNotebookId,
  };

  try {
    if (JSON.stringify(candidate).length <= MAX_CLOUD_INK_JSON_BYTES) {
      return candidate;
    }
    const trimmedNotebooks = [...sanitizedNotebooks]
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .slice(0, 8);
    const trimmed: UserInkBucket = {
      folders: bucket.folders,
      notebooks: trimmedNotebooks,
      activeNotebookId: trimmedNotebooks.some((n) => n.id === bucket.activeNotebookId)
        ? bucket.activeNotebookId
        : (trimmedNotebooks[0]?.id ?? bucket.activeNotebookId),
    };
    if (JSON.stringify(trimmed).length <= MAX_CLOUD_INK_JSON_BYTES) {
      return trimmed;
    }
  } catch {
    return null;
  }

  return null;
}

/**
 * Hợp nhất dữ liệu trắc nghiệm (GDH / PLĐC) giữa máy cục bộ và đám mây:
 * - `practiceAnswers`: giữ lần trả lời có `updatedAt` mới hơn.
 * - `mockExamHistory`: gộp không trùng theo `id`, sắp xếp mới nhất trước.
 * - `wrongQuestionIds` & `wrongRecoveryStreaks`: gộp hợp lý, không làm mất câu đang ôn.
 */
export function mergeQuizPersistedState(
  local: GdhQuizPersistedState,
  cloud: GdhQuizPersistedState,
): GdhQuizPersistedState {
  const mergedAnswers: Record<string, PersistedPracticeAnswer> = { ...local.practiceAnswers };
  for (const [qid, cloudAns] of Object.entries(cloud.practiceAnswers)) {
    const localAns = mergedAnswers[qid];
    if (!localAns || cloudAns.updatedAt >= localAns.updatedAt) {
      mergedAnswers[qid] = cloudAns;
    }
  }

  const historyById = new Map<string, MockExamHistoryEntry>();
  for (const entry of local.mockExamHistory) {
    historyById.set(entry.id, entry);
  }
  for (const entry of cloud.mockExamHistory) {
    if (!historyById.has(entry.id)) {
      historyById.set(entry.id, entry);
    }
  }
  const mergedHistory = Array.from(historyById.values())
    .sort((a, b) => b.completedAt.localeCompare(a.completedAt))
    .slice(0, MAX_MOCK_EXAM_HISTORY);

  const wrongSet = new Set<string>([...local.wrongQuestionIds, ...cloud.wrongQuestionIds]);
  const mergedStreaks: Record<string, number> = {};
  for (const qid of wrongSet) {
    const localStreak = local.wrongRecoveryStreaks[qid] ?? 0;
    const cloudStreak = cloud.wrongRecoveryStreaks[qid] ?? 0;
    const best = Math.max(localStreak, cloudStreak);
    if (best > 0) {
      mergedStreaks[qid] = best;
    }
  }

  return {
    schemaVersion: 1,
    preferences: {
      ...cloud.preferences,
      ...local.preferences,
      lastPracticeQuestionId:
        local.preferences.lastPracticeQuestionId ?? cloud.preferences.lastPracticeQuestionId,
    },
    practiceAnswers: mergedAnswers,
    wrongQuestionIds: Array.from(wrongSet),
    wrongRecoveryStreaks: mergedStreaks,
    mockExamHistory: mergedHistory,
  };
}

export function readLocalReadingSettingsSnapshot(
  glossaryAnnotationsEnabled: boolean,
): CloudReadingSettings {
  const savedTheme = safeStorage.getItem('lu_reading_theme');
  const savedFamily = safeStorage.getItem('lu_reading_font_family');
  const savedSize = safeStorage.getItem('lu_reading_font_size');
  const savedScaleRaw = safeStorage.getItem('lu_island_font_scale');
  const savedScale = savedScaleRaw ? Number.parseFloat(savedScaleRaw) : NaN;
  const savedEye = safeStorage.getItem('lu_eye_comfort_warmth');
  const savedSplit = safeStorage.getItem('lu_split_pane_open');

  return {
    theme:
      savedTheme === 'dark' || savedTheme === 'sepia' || savedTheme === 'light'
        ? savedTheme
        : 'light',
    fontFamily: savedFamily === 'sans' || savedFamily === 'serif' ? savedFamily : 'serif',
    fontSize:
      savedSize === 'sm' || savedSize === 'base' || savedSize === 'lg' || savedSize === 'xl'
        ? savedSize
        : 'base',
    fontScale:
      Number.isFinite(savedScale) && savedScale >= 0.8 && savedScale <= 1.5
        ? savedScale
        : undefined,
    glossaryAnnotationsEnabled,
    eyeComfortWarmth: savedEye === 'true',
    splitPaneOpen: savedSplit === null ? true : savedSplit !== 'false',
  };
}

export function applyCloudReadingSettings(settings: CloudReadingSettings): void {
  if (settings.theme === 'light' || settings.theme === 'dark' || settings.theme === 'sepia') {
    const current = safeStorage.getItem('lu_reading_theme');
    if (current !== settings.theme) {
      safeStorage.setItem('lu_reading_theme', settings.theme);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent('lu_reading_theme_change', { detail: settings.theme }),
        );
      }
    }
  }
  if (settings.fontFamily === 'serif' || settings.fontFamily === 'sans') {
    safeStorage.setItem('lu_reading_font_family', settings.fontFamily);
  }
  if (
    settings.fontSize === 'sm' ||
    settings.fontSize === 'base' ||
    settings.fontSize === 'lg' ||
    settings.fontSize === 'xl'
  ) {
    const current = safeStorage.getItem('lu_reading_font_size');
    if (current !== settings.fontSize) {
      safeStorage.setItem('lu_reading_font_size', settings.fontSize);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent('lu_reading_font_size_change', { detail: settings.fontSize }),
        );
      }
    }
  }
  if (
    typeof settings.fontScale === 'number' &&
    Number.isFinite(settings.fontScale) &&
    settings.fontScale >= 0.8 &&
    settings.fontScale <= 1.5
  ) {
    safeStorage.setItem('lu_island_font_scale', String(settings.fontScale));
  }
  if (typeof settings.eyeComfortWarmth === 'boolean') {
    safeStorage.setItem('lu_eye_comfort_warmth', String(settings.eyeComfortWarmth));
  }
  if (typeof settings.splitPaneOpen === 'boolean') {
    safeStorage.setItem('lu_split_pane_open', String(settings.splitPaneOpen));
  }
}

export function readAllLocalQuizStates(): Record<QuizCourseId, GdhQuizPersistedState> {
  return {
    gdh: loadLocalCourseQuizState('gdh'),
    pldc: loadLocalCourseQuizState('pldc'),
  };
}

export function mergeAndSaveAllQuizStates(
  cloudQuizStates: Readonly<Partial<Record<QuizCourseId, GdhQuizPersistedState>>>,
): Record<QuizCourseId, GdhQuizPersistedState> {
  const courseIds: readonly QuizCourseId[] = ['gdh', 'pldc'];
  const result = {} as Record<QuizCourseId, GdhQuizPersistedState>;
  let changedAny = false;

  for (const courseId of courseIds) {
    const local = loadLocalCourseQuizState(courseId);
    const cloud = cloudQuizStates[courseId];
    if (cloud && typeof cloud === 'object') {
      const merged = mergeQuizPersistedState(local, cloud);
      saveLocalCourseQuizState(courseId, merged, true);
      result[courseId] = merged;
      changedAny = true;
    } else {
      result[courseId] = local;
    }
  }

  if (changedAny && typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(QUIZ_CLOUD_MERGED_EVENT));
  }
  return result;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

export interface PushAccountSyncResult {
  readonly ok: boolean;
  readonly error?: string;
  readonly syncedAt?: string;
  readonly schemaUpgradeRequired?: boolean;
  readonly sessionMissing?: boolean;
}

export const ACCOUNT_SYNC_MIGRATION_SQL = `-- Chạy đoạn SQL này trong Supabase Dashboard -> SQL Editor
alter table public.profiles alter column status set default 'approved';
update public.profiles set status = 'approved', updated_at = now() where status = 'pending';

create table if not exists public.user_account_sync (
  user_id uuid references public.profiles(id) on delete cascade primary key,
  exercise_status jsonb not null default '{}'::jsonb,
  exam_problem_status jsonb not null default '{}'::jsonb,
  glossary_mastery jsonb not null default '{}'::jsonb,
  last_visited_by_subject jsonb not null default '{}'::jsonb,
  last_visited_global jsonb,
  quiz_states jsonb not null default '{}'::jsonb,
  reading_settings jsonb not null default '{}'::jsonb,
  dashboard_layout jsonb,
  reviewed_lessons jsonb not null default '{}'::jsonb,
  ink_workspace jsonb,
  updated_at timestamptz not null default now()
);

alter table public.user_account_sync
  add column if not exists exam_problem_status jsonb not null default '{}'::jsonb,
  add column if not exists glossary_mastery jsonb not null default '{}'::jsonb,
  add column if not exists ink_workspace jsonb;

alter table public.user_account_sync enable row level security;
drop policy if exists "account_sync_owner_all" on public.user_account_sync;
create policy "account_sync_owner_all"
on public.user_account_sync for all
using (auth.uid() = user_id)
with check (auth.uid() = user_id);`;

let missingAccountSyncTableDetected = false;

export function resetAccountSyncTableCheck(): void {
  missingAccountSyncTableDetected = false;
}

export function isMissingTableOrSchemaError(
  error:
    | { readonly code?: string; readonly message?: string; readonly status?: number }
    | null
    | undefined,
): boolean {
  if (!error) return false;
  if (error.code === 'PGRST205' || error.code === '42P01' || error.status === 404) {
    return true;
  }
  const msg = (error.message ?? '').toLowerCase();
  return (
    msg.includes('could not find the table') ||
    msg.includes('schema cache') ||
    msg.includes('does not exist')
  );
}

async function hasActiveSupabaseSessionForUser(userId: string): Promise<boolean> {
  if (!supabase || !isSupabaseConfigured) return false;
  try {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    return Boolean(session?.user && session.user.id === userId);
  } catch {
    return false;
  }
}

export async function fetchAccountSyncSnapshot(
  userId: string,
  options?: { readonly forceRetry?: boolean },
): Promise<CloudAccountSyncPayload | null> {
  if (!supabase || !isSupabaseConfigured || import.meta.env.MODE === 'test') return null;
  if (options?.forceRetry) {
    missingAccountSyncTableDetected = false;
  }
  if (missingAccountSyncTableDetected) return null;

  const hasSession = await hasActiveSupabaseSessionForUser(userId);
  if (!hasSession) return null;

  try {
    const { data, error } = await supabase
      .from('user_account_sync')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();

    if (error || !data) {
      if (error) {
        if (isMissingTableOrSchemaError(error)) {
          missingAccountSyncTableDetected = true;
        } else {
          console.warn('[Learning Universe] Chưa thể đọc bảng user_account_sync:', error.message);
        }
      }
      return null;
    }

    const row = data as Record<string, unknown>;
    const exerciseStatus: Record<string, ExercisePracticeStatus> = {};
    if (isRecord(row.exercise_status)) {
      for (const [k, v] of Object.entries(row.exercise_status)) {
        if (v === 'todo' || v === 'review' || v === 'done') {
          exerciseStatus[k] = v;
        }
      }
    }

    const examProblemStatus: Record<string, ExercisePracticeStatus> = {};
    if (isRecord(row.exam_problem_status)) {
      for (const [k, v] of Object.entries(row.exam_problem_status)) {
        if (v === 'todo' || v === 'review' || v === 'done') {
          examProblemStatus[k] = v;
        }
      }
    }

    const glossaryMastery: Record<string, GlossaryMasteryStatus> = {};
    if (isRecord(row.glossary_mastery)) {
      for (const [k, v] of Object.entries(row.glossary_mastery)) {
        if (v === 'pinned' || v === 'mastered') {
          glossaryMastery[k] = v;
        }
      }
    }

    const lastVisitedBySubject: Record<string, LastVisitedEntry> = {};
    if (isRecord(row.last_visited_by_subject)) {
      for (const [k, v] of Object.entries(row.last_visited_by_subject)) {
        if (
          isRecord(v) &&
          typeof v.subjectId === 'string' &&
          typeof v.lessonId === 'string' &&
          typeof v.visitedAt === 'string'
        ) {
          lastVisitedBySubject[k] = {
            subjectId: v.subjectId,
            lessonId: v.lessonId,
            visitedAt: v.visitedAt,
          };
        }
      }
    }

    let lastVisitedGlobal: LastVisitedEntry | null = null;
    if (
      isRecord(row.last_visited_global) &&
      typeof row.last_visited_global.subjectId === 'string' &&
      typeof row.last_visited_global.lessonId === 'string' &&
      typeof row.last_visited_global.visitedAt === 'string'
    ) {
      lastVisitedGlobal = {
        subjectId: row.last_visited_global.subjectId,
        lessonId: row.last_visited_global.lessonId,
        visitedAt: row.last_visited_global.visitedAt,
      };
    }

    const quizStates: Partial<Record<QuizCourseId, GdhQuizPersistedState>> = {};
    if (isRecord(row.quiz_states)) {
      if (isRecord(row.quiz_states.gdh)) {
        quizStates.gdh = row.quiz_states.gdh as unknown as GdhQuizPersistedState;
      }
      if (isRecord(row.quiz_states.pldc)) {
        quizStates.pldc = row.quiz_states.pldc as unknown as GdhQuizPersistedState;
      }
    }

    const readingSettings: CloudReadingSettings = isRecord(row.reading_settings)
      ? (row.reading_settings as unknown as CloudReadingSettings)
      : {};

    const dashboardLayout = isRecord(row.dashboard_layout)
      ? normalizeDashboardLayout(row.dashboard_layout as unknown as DashboardLayoutConfig)
      : undefined;

    const reviewedLessons: Record<string, string> = {};
    if (isRecord(row.reviewed_lessons)) {
      for (const [k, v] of Object.entries(row.reviewed_lessons)) {
        if (typeof v === 'string' && v) {
          reviewedLessons[k] = v;
        }
      }
    }

    let inkWorkspace: UserInkBucket | null = null;
    if (
      isRecord(row.ink_workspace) &&
      Array.isArray(row.ink_workspace.notebooks) &&
      Array.isArray(row.ink_workspace.folders) &&
      typeof row.ink_workspace.activeNotebookId === 'string'
    ) {
      inkWorkspace = row.ink_workspace as unknown as UserInkBucket;
    }

    return {
      exerciseStatus,
      examProblemStatus,
      glossaryMastery,
      lastVisitedBySubject,
      lastVisitedGlobal,
      quizStates,
      readingSettings,
      dashboardLayout,
      reviewedLessons,
      inkWorkspace,
      updatedAt: typeof row.updated_at === 'string' ? row.updated_at : undefined,
    };
  } catch (err) {
    console.warn('[Learning Universe] Ngoại lệ khi nạp user_account_sync:', err);
    return null;
  }
}

export async function pushAccountSyncSnapshot(
  userId: string,
  payload: CloudAccountSyncPayload,
  options?: { readonly forceRetry?: boolean },
): Promise<PushAccountSyncResult> {
  const now = new Date().toISOString();
  if (!supabase || !isSupabaseConfigured || import.meta.env.MODE === 'test') {
    return { ok: true, syncedAt: now };
  }

  if (options?.forceRetry) {
    missingAccountSyncTableDetected = false;
  }
  if (missingAccountSyncTableDetected) {
    return { ok: true, syncedAt: now, schemaUpgradeRequired: true };
  }

  const hasSession = await hasActiveSupabaseSessionForUser(userId);
  if (!hasSession) {
    return {
      ok: false,
      sessionMissing: true,
      error: 'Phiên đăng nhập Supabase đã hết hạn. Vui lòng đăng xuất và đăng nhập lại.',
    };
  }

  try {
    const baseRecord = {
      user_id: userId,
      exercise_status: payload.exerciseStatus,
      last_visited_by_subject: payload.lastVisitedBySubject,
      last_visited_global: payload.lastVisitedGlobal,
      quiz_states: payload.quizStates,
      reading_settings: payload.readingSettings,
      dashboard_layout: payload.dashboardLayout ?? null,
      reviewed_lessons: payload.reviewedLessons,
      updated_at: now,
    };

    const { error } = await supabase.from('user_account_sync').upsert(
      {
        ...baseRecord,
        exam_problem_status: payload.examProblemStatus,
        glossary_mastery: payload.glossaryMastery,
        ink_workspace: payload.inkWorkspace ?? null,
      },
      { onConflict: 'user_id' },
    );

    if (error) {
      if (isMissingTableOrSchemaError(error)) {
        missingAccountSyncTableDetected = true;
        return { ok: true, syncedAt: now, schemaUpgradeRequired: true };
      }

      // Dự phòng nếu migration giai đoạn 2 (3 cột mới) chưa chạy trên Supabase
      const fallback = await supabase
        .from('user_account_sync')
        .upsert(baseRecord, { onConflict: 'user_id' });
      if (fallback.error) {
        if (isMissingTableOrSchemaError(fallback.error)) {
          missingAccountSyncTableDetected = true;
          return { ok: true, syncedAt: now, schemaUpgradeRequired: true };
        }
        console.warn('[Learning Universe] Lỗi đồng bộ user_account_sync:', fallback.error.message);
        return { ok: false, error: fallback.error.message };
      }
    }

    missingAccountSyncTableDetected = false;
    return { ok: true, syncedAt: now };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Lỗi kết nối đồng bộ đám mây';
    console.warn('[Learning Universe] Ngoại lệ đồng bộ user_account_sync:', err);
    return { ok: false, error: message };
  }
}

export async function updateOwnProfileFullName(
  userId: string,
  fullName: string,
): Promise<{ readonly ok: boolean; readonly error?: string }> {
  const trimmed = fullName.trim();
  if (!trimmed) {
    return { ok: false, error: 'Họ và tên không được để trống.' };
  }

  if (!supabase || !isSupabaseConfigured || import.meta.env.MODE === 'test') {
    return { ok: true };
  }

  try {
    const { error } = await supabase
      .from('profiles')
      .update({
        full_name: trimmed,
        updated_at: new Date().toISOString(),
      })
      .eq('id', userId);

    if (error) {
      return { ok: false, error: error.message };
    }
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Không thể cập nhật họ và tên.',
    };
  }
}
