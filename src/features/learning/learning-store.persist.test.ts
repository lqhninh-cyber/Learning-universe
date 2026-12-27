import { beforeEach, describe, expect, it } from 'vitest';
import { STORAGE_KEYS } from '@/utils/safeStorage';
import {
  LEARNING_STORE_PERSIST_VERSION,
  sanitizeLearningPersistedState,
  useLearningStore,
} from './learning-store';

describe('learning-store persist migration (v0 -> v1) & defensive sanitizer', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useLearningStore.getState().resetLearningStore();
  });

  it('migrate mượt dữ liệu legacy version 0 sang version 1 mà không mất tiến độ, bookmark hay ghi chú', async () => {
    const legacy = {
      version: 0,
      state: {
        isAuthenticated: true,
        currentUserId: 'uid-99',
        learnerName: 'Nguyễn Minh',
        completedLessons: { 'lesson-1': '2026-12-01T10:00:00.000Z' },
        bookmarkedLessons: { 'lesson-2': '2026-12-02T10:00:00.000Z' },
        exerciseStatus: { 'lesson-1::ex-1': 'done' },
        lessonNotes: {
          'lesson-1': { body: 'Ghi chú nhóm cyclic', updatedAt: '2026-12-01T12:00:00.000Z' },
        },
        lastVisitedBySubject: {
          'algebraic-structures': {
            subjectId: 'algebraic-structures',
            lessonId: 'lesson-1',
            visitedAt: '2026-12-01T12:00:00.000Z',
          },
        },
        lastVisitedGlobal: {
          subjectId: 'algebraic-structures',
          lessonId: 'lesson-1',
          visitedAt: '2026-12-01T12:00:00.000Z',
        },
        glossaryAnnotationsEnabled: false,
      },
    };

    window.localStorage.setItem(STORAGE_KEYS.learningProgress, JSON.stringify(legacy));
    await useLearningStore.persist.rehydrate();

    const state = useLearningStore.getState();
    expect(state.isAuthenticated).toBe(true);
    expect(state.currentUserId).toBe('uid-99');
    expect(state.learnerName).toBe('Nguyễn Minh');
    expect(state.completedLessons['lesson-1']).toBe('2026-12-01T10:00:00.000Z');
    expect(state.bookmarkedLessons['lesson-2']).toBe('2026-12-02T10:00:00.000Z');
    expect(state.exerciseStatus['lesson-1::ex-1']).toBe('done');
    expect(state.examProblemStatus).toEqual({});
    expect(state.glossaryMastery).toEqual({});
    expect(state.lessonNotes['lesson-1']?.body).toBe('Ghi chú nhóm cyclic');
    expect(state.lastVisitedGlobal?.lessonId).toBe('lesson-1');
    expect(state.glossaryAnnotationsEnabled).toBe(false);
  });

  it('phục hồi từng trường bị hỏng kiểu (null, array, giá trị enum sai) mà vẫn bảo toàn trường hợp lệ còn lại', async () => {
    const partiallyCorrupted = {
      isAuthenticated: 'yes',
      currentUserId: 123,
      learnerName: '   ',
      completedLessons: ['invalid-array'],
      bookmarkedLessons: { 'lesson-ok': '2026-12-05T00:00:00.000Z', 'lesson-bad': null },
      exerciseStatus: { 'l1::e1': 'review', 'l1::e2': 'hacked-status' },
      examProblemStatus: null,
      glossaryMastery: { g1: 'mastered', g2: 'unknown' },
      lessonNotes: {
        ok: { body: 'Giữ nguyên ghi chú này' },
        bad: null,
      },
      lastVisitedBySubject: {
        ok: { subjectId: 's1', lessonId: 'l1', visitedAt: '2026-12-05T00:00:00.000Z' },
        bad: { subjectId: 's2' },
      },
      lastVisitedGlobal: { subjectId: null },
      glossaryAnnotationsEnabled: 'nope',
    };

    const sanitized = sanitizeLearningPersistedState(partiallyCorrupted);
    expect(sanitized.isAuthenticated).toBe(false);
    expect(sanitized.currentUserId).toBeNull();
    expect(sanitized.learnerName).toBe('Sinh viên Sư phạm Toán');
    expect(sanitized.completedLessons).toEqual({});
    expect(sanitized.bookmarkedLessons).toEqual({ 'lesson-ok': '2026-12-05T00:00:00.000Z' });
    expect(sanitized.exerciseStatus).toEqual({ 'l1::e1': 'review' });
    expect(sanitized.examProblemStatus).toEqual({});
    expect(sanitized.glossaryMastery).toEqual({ g1: 'mastered' });
    expect(sanitized.lessonNotes.ok?.body).toBe('Giữ nguyên ghi chú này');
    expect(sanitized.lessonNotes.bad).toBeUndefined();
    expect(sanitized.lastVisitedBySubject.ok?.lessonId).toBe('l1');
    expect(sanitized.lastVisitedBySubject.bad).toBeUndefined();
    expect(sanitized.lastVisitedGlobal).toBeNull();
    expect(sanitized.glossaryAnnotationsEnabled).toBe(true);

    // Rehydrate trực tiếp version 1 bị hỏng trong localStorage -> action vẫn chạy bình thường
    window.localStorage.setItem(
      STORAGE_KEYS.learningProgress,
      JSON.stringify({ version: LEARNING_STORE_PERSIST_VERSION, state: partiallyCorrupted }),
    );
    await useLearningStore.persist.rehydrate();
    const state = useLearningStore.getState();
    expect(state.bookmarkedLessons['lesson-ok']).toBe('2026-12-05T00:00:00.000Z');
    state.setExerciseStatus('l2', 'e1', 'done');
    expect(useLearningStore.getState().exerciseStatus['l2::e1']).toBe('done');
  });
});
