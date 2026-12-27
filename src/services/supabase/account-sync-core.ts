import type {
  ExercisePracticeStatus,
  GlossaryMasteryStatus,
  LastVisitedEntry,
} from '@/features/learning/learning-store';
import type { UserInkBucket } from '@/features/math-ink/ink-store';

export const ACCOUNT_SYNC_DIRTY_EVENT = 'lu_account_sync_dirty';
export const QUIZ_STATE_CHANGED_EVENT = 'lu_quiz_state_changed';
export const QUIZ_CLOUD_MERGED_EVENT = 'lu_quiz_cloud_merged';

export function notifyAccountSyncDirty(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(ACCOUNT_SYNC_DIRTY_EVENT));
}

const EXERCISE_RANK: Record<ExercisePracticeStatus, number> = {
  todo: 0,
  review: 1,
  done: 2,
};

/**
 * Hợp nhất trạng thái bài tập tự luận giữa máy cục bộ và đám mây:
 * ưu tiên trạng thái tiến xa hơn (`done` > `review` > `todo`).
 */
export function mergeExerciseStatus(
  local: Readonly<Record<string, ExercisePracticeStatus>>,
  cloud: Readonly<Record<string, ExercisePracticeStatus>>,
): Record<string, ExercisePracticeStatus> {
  const merged: Record<string, ExercisePracticeStatus> = { ...local };
  for (const [key, cloudVal] of Object.entries(cloud)) {
    if (cloudVal !== 'todo' && cloudVal !== 'review' && cloudVal !== 'done') continue;
    const localVal = merged[key];
    if (!localVal || EXERCISE_RANK[cloudVal] >= EXERCISE_RANK[localVal]) {
      merged[key] = cloudVal;
    }
  }
  return merged;
}

const GLOSSARY_MASTERY_RANK: Record<GlossaryMasteryStatus, number> = {
  pinned: 1,
  mastered: 2,
};

/**
 * Hợp nhất tủ thuật ngữ cá nhân (`termId -> 'pinned' | 'mastered'`):
 * ưu tiên trạng thái đã thuộc (`mastered`) khi hợp nhất hai thiết bị.
 */
export function mergeGlossaryMastery(
  local: Readonly<Record<string, GlossaryMasteryStatus>>,
  cloud: Readonly<Record<string, GlossaryMasteryStatus>>,
): Record<string, GlossaryMasteryStatus> {
  const merged: Record<string, GlossaryMasteryStatus> = { ...local };
  for (const [termId, cloudVal] of Object.entries(cloud)) {
    if (cloudVal !== 'pinned' && cloudVal !== 'mastered') continue;
    const localVal = merged[termId];
    if (!localVal || GLOSSARY_MASTERY_RANK[cloudVal] >= GLOSSARY_MASTERY_RANK[localVal]) {
      merged[termId] = cloudVal;
    }
  }
  return merged;
}

export function mergeInkBuckets(local: UserInkBucket, cloud: UserInkBucket): UserInkBucket {
  const folderMap = new Map(local.folders.map((f) => [f.id, f]));
  for (const folder of cloud.folders) {
    if (!folderMap.has(folder.id)) {
      folderMap.set(folder.id, folder);
    }
  }

  const notebookMap = new Map(local.notebooks.map((nb) => [nb.id, nb]));
  for (const nb of cloud.notebooks) {
    const existing = notebookMap.get(nb.id);
    if (!existing || nb.updatedAt > existing.updatedAt) {
      notebookMap.set(nb.id, nb);
    }
  }

  const mergedNotebooks = Array.from(notebookMap.values()).sort((a, b) =>
    b.updatedAt.localeCompare(a.updatedAt),
  );
  const activeNotebookId = mergedNotebooks.some((n) => n.id === local.activeNotebookId)
    ? local.activeNotebookId
    : (mergedNotebooks[0]?.id ?? cloud.activeNotebookId);

  return {
    folders: Array.from(folderMap.values()),
    notebooks: mergedNotebooks,
    activeNotebookId,
  };
}

/**
 * Hợp nhất vị trí bài học mở gần nhất theo từng môn: luôn giữ `visitedAt` mới hơn.
 */
export function mergeLastVisitedBySubject(
  local: Readonly<Record<string, LastVisitedEntry>>,
  cloud: Readonly<Record<string, LastVisitedEntry>>,
): Record<string, LastVisitedEntry> {
  const merged: Record<string, LastVisitedEntry> = { ...local };
  for (const [subjectId, entry] of Object.entries(cloud)) {
    if (!entry || typeof entry.lessonId !== 'string' || typeof entry.visitedAt !== 'string') {
      continue;
    }
    const existing = merged[subjectId];
    if (!existing || entry.visitedAt >= existing.visitedAt) {
      merged[subjectId] = entry;
    }
  }
  return merged;
}

export function pickLatestVisited(
  a: LastVisitedEntry | null,
  b: LastVisitedEntry | null,
): LastVisitedEntry | null {
  if (!a) return b;
  if (!b) return a;
  return b.visitedAt >= a.visitedAt ? b : a;
}

/**
 * Hợp nhất lịch ôn tập ngắt quãng (`lessonId -> YYYY-MM-DD`): giữ ngày ôn gần nhất.
 */
export function mergeReviewedLessons(
  local: Readonly<Record<string, string>>,
  cloud: Readonly<Record<string, string>>,
): Record<string, string> {
  const merged: Record<string, string> = { ...local };
  for (const [lessonId, dateKey] of Object.entries(cloud)) {
    if (typeof dateKey !== 'string' || !dateKey) continue;
    const existing = merged[lessonId];
    if (!existing || dateKey >= existing) {
      merged[lessonId] = dateKey;
    }
  }
  return merged;
}
