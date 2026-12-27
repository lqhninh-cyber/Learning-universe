import { beforeEach, describe, expect, it } from 'vitest';
import { STORAGE_KEYS } from '@/utils/safeStorage';
import { DEFAULT_DASHBOARD_LAYOUT, DEFAULT_WEEKLY_GOAL } from './types';
import {
  GUEST_ACCOUNT_KEY,
  sanitizeWorkspacePersistedState,
  selectActiveWorkspaceBucket,
  useWorkspaceStore,
  WORKSPACE_STORE_PERSIST_VERSION,
} from './workspace-store';

describe('workspace-store persist migration (v0 -> v1) & defensive sanitizer', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useWorkspaceStore.getState().resetWorkspaceStore();
  });

  it('migrate mượt dữ liệu legacy version 0 sang version 1 mà không mất nhiệm vụ, mốc thi, mục tiêu hay pomodoro', async () => {
    const legacy = {
      version: 0,
      state: {
        activeAccountKey: 'student-1',
        buckets: {
          'student-1': {
            tasks: [
              {
                id: 'task-1',
                title: 'Ôn định lý đồng cấu thứ nhất',
                dueDate: '2026-12-28',
                dueTime: '20:00',
                subjectSlug: 'cau-truc-dai-so',
                priority: 'high',
                completed: false,
                completedAt: null,
                createdAt: '2026-12-20T08:00:00.000Z',
                updatedAt: '2026-12-20T08:00:00.000Z',
              },
            ],
            milestones: [
              {
                id: 'exam-1',
                title: 'Thi cuối kỳ CTĐS',
                examDate: '2027-01-10',
                subjectSlug: 'cau-truc-dai-so',
                createdAt: '2026-12-20T08:00:00.000Z',
              },
            ],
            weeklyGoal: { targetLessons: 6, targetPomodoros: 12 },
            pomodoroLogs: ['2026-12-20T09:00:00.000Z'],
            reviewedLessons: { 'nhom-con': '2026-12-20' },
            updatedAt: '2026-12-20T09:00:00.000Z',
          },
        },
      },
    };

    window.localStorage.setItem(STORAGE_KEYS.workspace, JSON.stringify(legacy));
    await useWorkspaceStore.persist.rehydrate();

    const state = useWorkspaceStore.getState();
    expect(state.activeAccountKey).toBe('student-1');
    const bucket = selectActiveWorkspaceBucket(state);
    expect(bucket.tasks).toHaveLength(1);
    expect(bucket.tasks[0]?.title).toBe('Ôn định lý đồng cấu thứ nhất');
    expect(bucket.milestones).toHaveLength(1);
    expect(bucket.weeklyGoal).toEqual({ targetLessons: 6, targetPomodoros: 12 });
    expect(bucket.pomodoroLogs).toEqual(['2026-12-20T09:00:00.000Z']);
    expect(bucket.reviewedLessons).toEqual({ 'nhom-con': '2026-12-20' });
    expect(bucket.dashboardLayout?.order).toEqual(DEFAULT_DASHBOARD_LAYOUT.order);
  });

  it('cô lập và phục hồi từng trường/phần tử hỏng (null, NaN, sai kiểu) mà không xóa dữ liệu hợp lệ còn lại', async () => {
    const corrupted = {
      activeAccountKey: 12345,
      buckets: {
        badBucket: null,
        guest: {
          tasks: [
            null,
            { id: '', title: 'Thiếu id' },
            {
              id: 't-valid',
              title: 'Bài tập Affine',
              dueDate: '2026-12-29',
              subjectSlug: 'invalid-slug',
              priority: 'urgent',
              completed: 'yes',
            },
          ],
          milestones: [
            null,
            { id: 'm-bad', title: 'Thiếu ngày' },
            { id: 'm-ok', title: 'Thi Hình học Affine', examDate: '2027-01-15' },
          ],
          weeklyGoal: { targetLessons: Number.NaN, targetPomodoros: 999 },
          pomodoroLogs: [null, 42, '', '2026-12-21T10:00:00.000Z'],
          dashboardLayout: 'not-an-object',
          reviewedLessons: { validLesson: '2026-12-21', badVal: 99, '': '2026-12-21' },
        },
      },
    };

    const sanitized = sanitizeWorkspacePersistedState(corrupted);
    expect(sanitized.activeAccountKey).toBe(GUEST_ACCOUNT_KEY);
    expect(sanitized.buckets.badBucket).toBeUndefined();

    const guest = sanitized.buckets.guest!;
    expect(guest.tasks).toHaveLength(1);
    expect(guest.tasks[0]?.id).toBe('t-valid');
    expect(guest.tasks[0]?.subjectSlug).toBeNull();
    expect(guest.tasks[0]?.priority).toBe('normal');
    expect(guest.tasks[0]?.completed).toBe(false);

    expect(guest.milestones).toHaveLength(1);
    expect(guest.milestones[0]?.id).toBe('m-ok');
    expect(guest.weeklyGoal).toEqual({
      targetLessons: DEFAULT_WEEKLY_GOAL.targetLessons,
      targetPomodoros: 40,
    });
    expect(guest.pomodoroLogs).toEqual(['2026-12-21T10:00:00.000Z']);
    expect(guest.dashboardLayout?.order).toEqual(DEFAULT_DASHBOARD_LAYOUT.order);
    expect(guest.reviewedLessons).toEqual({ validLesson: '2026-12-21' });

    // Rehydrate trực tiếp version 1 bị hỏng trong localStorage -> vẫn gọi được action
    window.localStorage.setItem(
      STORAGE_KEYS.workspace,
      JSON.stringify({ version: WORKSPACE_STORE_PERSIST_VERSION, state: corrupted }),
    );
    await useWorkspaceStore.persist.rehydrate();
    const added = useWorkspaceStore.getState().addTask({ title: 'Nhiệm vụ mới sau phục hồi' });
    expect(added?.title).toBe('Nhiệm vụ mới sau phục hồi');
  });
});
