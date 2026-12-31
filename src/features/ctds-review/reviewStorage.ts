import { safeStorage, type SyncSafeStorage } from '@/utils/safeStorage';
import { REVIEW_STORAGE_VERSION, type ReviewProgressState } from './types';

export function createEmptyReviewProgress(): ReviewProgressState {
  return {
    version: REVIEW_STORAGE_VERSION,
    masteredProofIds: [],
    completedExerciseIds: [],
    flaggedExerciseIds: [],
    checkedChecklistByExercise: {},
  };
}

function sanitizeStringIdList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of value) {
    if (typeof item === 'string') {
      const trimmed = item.trim();
      if (trimmed.length > 0 && !seen.has(trimmed)) {
        seen.add(trimmed);
        result.push(trimmed);
      }
    }
  }
  return result;
}

function sanitizeChecklistMap(value: unknown): Record<string, number[]> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return {};
  }

  const record = value as Record<string, unknown>;
  const result: Record<string, number[]> = {};

  for (const [exerciseId, rawIndices] of Object.entries(record)) {
    const trimmedId = exerciseId.trim();
    if (!trimmedId || !Array.isArray(rawIndices)) continue;

    const uniqueIndices = new Set<number>();
    for (const idx of rawIndices) {
      if (typeof idx === 'number' && Number.isInteger(idx) && idx >= 0) {
        uniqueIndices.add(idx);
      }
    }

    if (uniqueIndices.size > 0) {
      result[trimmedId] = Array.from(uniqueIndices).sort((a, b) => a - b);
    }
  }

  return result;
}

/**
 * Chuẩn hóa dữ liệu tiến độ ôn tập từ JSON chưa tin cậy.
 * Trả về trạng thái rỗng sạch nếu sai kiểu hoặc lệch phiên bản `REVIEW_STORAGE_VERSION`.
 */
export function sanitizeReviewProgress(raw: unknown): ReviewProgressState {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return createEmptyReviewProgress();
  }

  const candidate = raw as Record<string, unknown>;
  if (candidate.version !== REVIEW_STORAGE_VERSION) {
    return createEmptyReviewProgress();
  }

  return {
    version: REVIEW_STORAGE_VERSION,
    masteredProofIds: sanitizeStringIdList(candidate.masteredProofIds),
    completedExerciseIds: sanitizeStringIdList(candidate.completedExerciseIds),
    flaggedExerciseIds: sanitizeStringIdList(candidate.flaggedExerciseIds),
    checkedChecklistByExercise: sanitizeChecklistMap(candidate.checkedChecklistByExercise),
  };
}

export function loadReviewProgress(
  storageKey: string,
  storage: SyncSafeStorage = safeStorage,
): ReviewProgressState {
  const raw = storage.getItem(storageKey);
  if (!raw) {
    return createEmptyReviewProgress();
  }

  try {
    const parsed: unknown = JSON.parse(raw);
    return sanitizeReviewProgress(parsed);
  } catch {
    return createEmptyReviewProgress();
  }
}

export function saveReviewProgress(
  storageKey: string,
  state: ReviewProgressState,
  storage: SyncSafeStorage = safeStorage,
): void {
  const sanitized = sanitizeReviewProgress(state);
  try {
    storage.setItem(storageKey, JSON.stringify(sanitized));
  } catch {
    // safeStorage đã tự xử lý và phát cảnh báo quota/security
  }
}

function toggleId(list: readonly string[], id: string): readonly string[] {
  return list.includes(id) ? list.filter((item) => item !== id) : [...list, id];
}

export function toggleProofMastered(
  state: ReviewProgressState,
  proofId: string,
): ReviewProgressState {
  return {
    ...state,
    masteredProofIds: toggleId(state.masteredProofIds, proofId),
  };
}

export function toggleExerciseCompleted(
  state: ReviewProgressState,
  exerciseId: string,
): ReviewProgressState {
  return {
    ...state,
    completedExerciseIds: toggleId(state.completedExerciseIds, exerciseId),
  };
}

export function toggleExerciseFlagged(
  state: ReviewProgressState,
  exerciseId: string,
): ReviewProgressState {
  return {
    ...state,
    flaggedExerciseIds: toggleId(state.flaggedExerciseIds, exerciseId),
  };
}

export function toggleExerciseChecklistItem(
  state: ReviewProgressState,
  exerciseId: string,
  itemIndex: number,
): ReviewProgressState {
  if (!Number.isInteger(itemIndex) || itemIndex < 0) return state;

  const current = state.checkedChecklistByExercise[exerciseId] ?? [];
  const nextIndices = current.includes(itemIndex)
    ? current.filter((idx) => idx !== itemIndex)
    : [...current, itemIndex].sort((a, b) => a - b);

  const nextMap: Record<string, readonly number[]> = {
    ...state.checkedChecklistByExercise,
  };

  if (nextIndices.length === 0) {
    delete nextMap[exerciseId];
  } else {
    nextMap[exerciseId] = nextIndices;
  }

  return {
    ...state,
    checkedChecklistByExercise: nextMap,
  };
}
