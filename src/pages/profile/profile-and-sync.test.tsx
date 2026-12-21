import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { routes } from '@/app/router';
import {
  createCourseQuizStore,
  createDefaultQuizPersistedState,
  QUIZ_COURSE_CONFIGS,
} from '@/features/gdh-quiz';
import { useLearningStore } from '@/features/learning';
import {
  GUEST_ACCOUNT_KEY,
  selectActiveWorkspaceBucket,
  useWorkspaceStore,
} from '@/features/workspace';
import {
  mergeExerciseStatus,
  mergeLastVisitedBySubject,
  mergeQuizPersistedState,
  mergeReviewedLessons,
} from '@/services/supabase/account-sync';
import { MotionProvider } from '@/shared/motion/MotionProvider';
import { TooltipProvider } from '@/shared/ui/Tooltip';

function renderRoute(initialEntry: string) {
  const router = createMemoryRouter(routes, { initialEntries: [initialEntry] });
  return {
    router,
    ...render(
      <MotionProvider>
        <TooltipProvider>
          <RouterProvider router={router} />
        </TooltipProvider>
      </MotionProvider>,
    ),
  };
}

describe('Nâng cấp Đặc quyền Tài khoản, Đồng bộ Đám mây & Trang Hồ sơ (/ho-so)', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.localStorage.setItem('lu_rail_collapsed', 'false');
    useLearningStore.getState().resetLearningStore();
    useWorkspaceStore.getState().resetWorkspaceStore();
  });

  it('1. Hợp nhất thông minh dữ liệu đám mây (bài tập, vị trí đọc, lịch ôn tập, trắc nghiệm GDH/PLĐC)', () => {
    // Bài tập: ưu tiên trạng thái tiến xa hơn (done > review > todo)
    const mergedEx = mergeExerciseStatus(
      { 'l1::ex1': 'review', 'l1::ex2': 'done' },
      { 'l1::ex1': 'done', 'l1::ex2': 'review', 'l2::ex1': 'review' },
    );
    expect(mergedEx).toEqual({
      'l1::ex1': 'done',
      'l1::ex2': 'done',
      'l2::ex1': 'review',
    });

    // Vị trí đọc gần nhất: giữ visitedAt mới hơn
    const mergedVisited = mergeLastVisitedBySubject(
      {
        algebra: { subjectId: 'algebra', lessonId: 'old', visitedAt: '2026-12-01T10:00:00.000Z' },
      },
      {
        algebra: { subjectId: 'algebra', lessonId: 'new', visitedAt: '2026-12-05T10:00:00.000Z' },
        affine: { subjectId: 'affine', lessonId: 'af-1', visitedAt: '2026-12-02T08:00:00.000Z' },
      },
    );
    expect(mergedVisited.algebra?.lessonId).toBe('new');
    expect(mergedVisited.affine?.lessonId).toBe('af-1');

    // Ôn tập ngắt quãng: giữ ngày mới hơn
    const mergedReviewed = mergeReviewedLessons(
      { 'lesson-a': '2026-12-01' },
      { 'lesson-a': '2026-12-04', 'lesson-b': '2026-12-03' },
    );
    expect(mergedReviewed).toEqual({
      'lesson-a': '2026-12-04',
      'lesson-b': '2026-12-03',
    });

    // Trắc nghiệm: gộp câu đã luyện theo updatedAt, không trùng lịch sử thi, giữ sổ tay sai
    const localQuiz = {
      ...createDefaultQuizPersistedState(),
      practiceAnswers: {
        'gdh-001': {
          selectedOption: 0 as const,
          isCorrect: false,
          updatedAt: '2026-12-01T10:00:00.000Z',
        },
      },
      wrongQuestionIds: ['gdh-001'],
      wrongRecoveryStreaks: { 'gdh-001': 1 },
      mockExamHistory: [
        {
          id: 'exam-1',
          completedAt: '2026-12-01T10:00:00.000Z',
          scoreOn10: 7.5,
          correctCount: 38,
          wrongCount: 12,
          unansweredCount: 0,
          accuracyPercent: 76,
          totalQuestions: 50,
          durationSecondsUsed: 1200,
          scope: 'final-focus' as const,
          hideFlagged: false,
          partBreakdown: [],
          cloBreakdown: [],
        },
      ],
    };
    const cloudQuiz = {
      ...createDefaultQuizPersistedState(),
      practiceAnswers: {
        'gdh-001': {
          selectedOption: 1 as const,
          isCorrect: true,
          updatedAt: '2026-12-05T10:00:00.000Z',
        },
        'gdh-002': {
          selectedOption: 2 as const,
          isCorrect: true,
          updatedAt: '2026-12-04T10:00:00.000Z',
        },
      },
      wrongQuestionIds: ['gdh-003'],
      wrongRecoveryStreaks: { 'gdh-003': 0 },
      mockExamHistory: [
        {
          id: 'exam-1',
          completedAt: '2026-12-01T10:00:00.000Z',
          scoreOn10: 7.5,
          correctCount: 38,
          wrongCount: 12,
          unansweredCount: 0,
          accuracyPercent: 76,
          totalQuestions: 50,
          durationSecondsUsed: 1200,
          scope: 'final-focus' as const,
          hideFlagged: false,
          partBreakdown: [],
          cloBreakdown: [],
        },
        {
          id: 'exam-2',
          completedAt: '2026-12-06T12:00:00.000Z',
          scoreOn10: 9.2,
          correctCount: 46,
          wrongCount: 4,
          unansweredCount: 0,
          accuracyPercent: 92,
          totalQuestions: 50,
          durationSecondsUsed: 1100,
          scope: 'final-focus' as const,
          hideFlagged: false,
          partBreakdown: [],
          cloBreakdown: [],
        },
      ],
    };

    const mergedQuiz = mergeQuizPersistedState(localQuiz, cloudQuiz);
    expect(mergedQuiz.practiceAnswers['gdh-001']?.isCorrect).toBe(true);
    expect(mergedQuiz.practiceAnswers['gdh-002']?.selectedOption).toBe(2);
    expect(mergedQuiz.wrongQuestionIds).toEqual(expect.arrayContaining(['gdh-001', 'gdh-003']));
    expect(mergedQuiz.mockExamHistory).toHaveLength(2);
    expect(mergedQuiz.mockExamHistory[0]?.id).toBe('exam-2');
  });

  it('2. Khách truy cập /ho-so: thấy bảng so sánh, bản xem trước dữ liệu máy và tự động gộp khi đăng nhập', async () => {
    const user = userEvent.setup();

    // Khách tạo dữ liệu trước khi đăng nhập (nhiệm vụ, mốc thi, bài tập, thi thử GDH)
    useWorkspaceStore.getState().addTask({ title: 'Ôn định lý Lagrange', dueDate: '2026-12-25' });
    useWorkspaceStore
      .getState()
      .addMilestone({ title: 'Thi Cấu trúc đại số', examDate: '2026-12-30' });
    useLearningStore
      .getState()
      .setExerciseStatus('nua-nhom-vi-nhom-va-tien-de-nhom', 'ex-1', 'done');

    const gdhStore = createCourseQuizStore(QUIZ_COURSE_CONFIGS.gdh);
    const baseQuiz = gdhStore.loadState();
    gdhStore.recordMockExamSubmission(
      baseQuiz,
      {
        id: 'gdh-exam-demo-1',
        completedAt: '2026-12-20T09:00:00.000Z',
        scoreOn10: 8.6,
        correctCount: 43,
        wrongCount: 7,
        unansweredCount: 0,
        accuracyPercent: 86,
        totalQuestions: 50,
        durationSecondsUsed: 1500,
        scope: 'final-focus',
        hideFlagged: false,
        partBreakdown: [],
        cloBreakdown: [],
      },
      [{ questionId: 'gdh-001', isCorrect: false }],
    );

    renderRoute('/ho-so');

    expect(await screen.findByTestId('profile-guest-view')).toBeInTheDocument();
    expect(screen.getByTestId('profile-guest-local-preview')).toHaveTextContent(
      /1 bài tập tự luận.*1 lượt thi thử.*1 nhiệm vụ.*1 mốc thi/i,
    );

    // Mở AuthModal từ trang Hồ sơ và đăng nhập (tự động kích hoạt tức thì)
    await user.click(screen.getByTestId('profile-guest-login-btn'));
    expect(
      await screen.findByRole('heading', { name: /Đăng nhập Không gian Học viên/i }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Đăng nhập với Google/i }));

    // Đã chuyển sang chế độ Đã đăng nhập & hiển thị dải thông báo tự động gộp dữ liệu Khách
    expect(await screen.findByTestId('profile-authenticated-view')).toBeInTheDocument();
    expect(screen.getByTestId('guest-merge-banner')).toHaveTextContent(
      /Đã tự động gộp 2 mục từ phiên Khách/i,
    );

    // Kiểm tra bucket của tài khoản mới đã nhận dữ liệu từ Khách và dọn bucket guest
    const activeBucket = selectActiveWorkspaceBucket(useWorkspaceStore.getState());
    expect(activeBucket.tasks).toHaveLength(1);
    expect(activeBucket.milestones).toHaveLength(1);
    expect(useWorkspaceStore.getState().buckets[GUEST_ACCOUNT_KEY]).toBeUndefined();

    // Kiểm tra tên & trạng thái đồng bộ hiển thị trên LeftRail
    expect(screen.getByTestId('rail-account-name')).toHaveTextContent('Nguyễn Văn Minh');
    expect(screen.getByTestId('rail-sync-status')).toHaveTextContent(/Đã đồng bộ/i);

    // Kiểm tra đổi tên hiển thị inline
    await user.click(screen.getByTestId('profile-edit-name-btn'));
    const nameInput = screen.getByTestId('profile-name-input');
    await user.clear(nameInput);
    await user.type(nameInput, 'Nguyễn Minh Toán');
    await user.click(screen.getByTestId('profile-name-save-btn'));
    expect(await screen.findByTestId('profile-display-name')).toHaveTextContent('Nguyễn Minh Toán');

    // Chuyển tab Trắc nghiệm & Thi thử -> thấy lịch sử thi GDH vừa nộp
    await user.click(screen.getByTestId('profile-tab-quizzes'));
    const quizzesPanel = screen.getByTestId('profile-panel-quizzes');
    expect(within(quizzesPanel).getByText('8.60 đ')).toBeInTheDocument();
    expect(within(quizzesPanel).getByText('43/50 câu đúng')).toBeInTheDocument();
  });

  it('3. Trang Hồ sơ (/ho-so) quản lý Bài đã lưu, Sổ ghi chú và Menu tài khoản không còn nút lưu cục bộ', async () => {
    const user = userEvent.setup();
    renderRoute('/ho-so');

    // Kiểm tra Menu tài khoản ở trạng thái Khách không còn nút "Bật lưu tiến độ trình duyệt"
    const accountTrigger = await screen.findByTestId('account-menu-trigger');
    await user.click(accountTrigger);
    expect(
      screen.queryByRole('button', { name: /Bật lưu tiến độ trình duyệt/i }),
    ).not.toBeInTheDocument();

    // Đăng nhập qua nút trong menu tài khoản
    await user.click(screen.getByTestId('account-menu-login-btn'));
    await user.click(await screen.findByRole('button', { name: /Đăng nhập với Google/i }));
    expect(await screen.findByTestId('profile-authenticated-view')).toBeInTheDocument();

    // Thêm 1 bài yêu thích & 1 ghi chú bài giảng
    act(() => {
      useLearningStore.getState().toggleLessonBookmark('nua-nhom-vi-nhom-va-tien-de-nhom');
      useLearningStore
        .getState()
        .saveLessonNote(
          'nua-nhom-vi-nhom-va-tien-de-nhom',
          'Nhớ kiểm tra tính kết hợp và phần tử đơn vị',
        );
    });

    // Tab Bài đã lưu
    await user.click(screen.getByTestId('profile-tab-bookmarks'));
    const bookmarksPanel = screen.getByTestId('profile-panel-bookmarks');
    expect(
      within(bookmarksPanel).getByText('Nửa nhóm, vị nhóm, nhóm và các hệ quả đầu tiên'),
    ).toBeInTheDocument();

    // Tab Sổ ghi chú & chỉnh sửa ghi chú trực tiếp
    await user.click(screen.getByTestId('profile-tab-notes'));
    const notesPanel = screen.getByTestId('profile-panel-notes');
    expect(
      within(notesPanel).getByText('Nhớ kiểm tra tính kết hợp và phần tử đơn vị'),
    ).toBeInTheDocument();

    await user.click(within(notesPanel).getByRole('button', { name: /Sửa/i }));
    const textarea = within(notesPanel).getByRole('textbox');
    await user.clear(textarea);
    await user.type(textarea, 'Ghi chú đã cập nhật mới');
    await user.click(within(notesPanel).getByRole('button', { name: /Lưu ghi chú/i }));

    expect(within(notesPanel).getByText('Ghi chú đã cập nhật mới')).toBeInTheDocument();
    expect(useLearningStore.getState().lessonNotes['nua-nhom-vi-nhom-va-tien-de-nhom']?.body).toBe(
      'Ghi chú đã cập nhật mới',
    );
  });
});
