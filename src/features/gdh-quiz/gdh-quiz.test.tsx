import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LearningSpaceHub } from '@/components/home/LearningSpaceHub';
import { MotionProvider } from '@/shared/motion/MotionProvider';
import { TooltipProvider } from '@/shared/ui/Tooltip';
import {
  countQuestionsByScope,
  DEFAULT_GDH_PARTS,
  filterQuizQuestions,
  GDH_COURSE_CONFIG,
  GDH_QUIZ_STORAGE_KEY,
  GDH_TOP_100_IDS,
  GdhQuizWorkspace,
  gradeMockExam,
  loadGdhQuizBank,
  loadGdhStudyGuide,
  loadGdhQuizState,
  normalizeMapFilter,
  parseStudyGuideText,
  PLDC_COURSE_CONFIG,
  preparePracticeDeck,
  prepareQuestion,
  QuestionMapPanel,
  recordMockExamSubmission,
  recordPracticeAttempt,
  removeWrongQuestion,
  resolveFilteredNavigation,
  sampleMockExamQuestions,
  stripLeadingOptionLabel,
  type GdhOptionIndex,
  type GdhPartId,
  type GdhQuizBank,
  type GdhQuizQuestion,
  type MapFilter,
} from './index';

// ============================================================================
// DỮ LIỆU KIỂM THỬ TỔNG HỢP (SYNTHETIC TEST FIXTURES — CHỈ PHỤC VỤ VITEST)
// ============================================================================

function createSeededRng(seed = 123456789): () => number {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function makeMockQuestion(overrides: Partial<GdhQuizQuestion> & { id: string }): GdhQuizQuestion {
  const part: GdhPartId = overrides.part ?? 2;
  return {
    id: overrides.id,
    part,
    clo: overrides.clo ?? `CLO${part + 2}`,
    isFinalFocus: overrides.isFinalFocus ?? (part === 2 || part === 3 || part === 4),
    tier: overrides.tier ?? 1,
    sourceExam: overrides.sourceExam ?? 'TEST-EXAM-01',
    sourceQuestion: overrides.sourceQuestion ?? 1,
    question: overrides.question ?? `[Dữ liệu kiểm thử] Nội dung câu hỏi ${overrides.id}?`,
    options: overrides.options ?? [
      'Phương án nhiễu 1',
      'Phương án ĐÚNG chuẩn',
      'Phương án nhiễu 2',
      'Phương án nhiễu 3',
    ],
    answerIndex: overrides.answerIndex ?? 1,
    explanation: overrides.explanation ?? `Giải thích kiểm thử cho câu ${overrides.id}.`,
    sourceCorrected: overrides.sourceCorrected ?? false,
    flagged: overrides.flagged ?? false,
    flaggedNote: overrides.flaggedNote ?? null,
  };
}

function makeMockBank(questions: readonly GdhQuizQuestion[]): GdhQuizBank {
  return {
    meta: {
      courseCode: 'EDUC2802',
      courseName: 'Giáo dục học (Fixture Kiểm thử)',
      institution: 'HCMUE',
      version: '1.0.0-test',
      totalQuestions: questions.length,
      tier1Count: questions.filter((q) => q.tier === 1).length,
      tier2Count: questions.filter((q) => q.tier === 2).length,
      finalFocusCount: questions.filter((q) => q.isFinalFocus).length,
      flaggedCount: questions.filter((q) => q.flagged).length,
      correctedFromSourceCount: questions.filter((q) => q.sourceCorrected).length,
      parts: DEFAULT_GDH_PARTS,
    },
    questions,
  };
}

describe('quizEngine.ts — Lọc câu hỏi, Xáo trộn đáp án, Phân tầng đề 50 câu & Chấm điểm CLO', () => {
  const samplePool: GdhQuizQuestion[] = [
    makeMockQuestion({ id: 'Q-ND1-T1', part: 1, clo: 'CLO1', isFinalFocus: false, tier: 1 }),
    makeMockQuestion({
      id: 'Q-ND1-FLAG',
      part: 1,
      clo: 'CLO2',
      isFinalFocus: false,
      tier: 2,
      flagged: true,
      flaggedNote: 'Câu kiểm thử cắm cờ ND1',
    }),
    makeMockQuestion({
      id: 'Q-ND2-T1',
      part: 2,
      clo: 'CLO4',
      isFinalFocus: true,
      tier: 1,
      sourceCorrected: true,
    }),
    makeMockQuestion({
      id: 'Q-ND3-FLAG',
      part: 3,
      clo: 'CLO5',
      isFinalFocus: true,
      tier: 1,
      flagged: true,
      flaggedNote: 'Câu kiểm thử cắm cờ ND3',
    }),
    makeMockQuestion({ id: 'Q-ND4-T2', part: 4, clo: 'CLO7', isFinalFocus: true, tier: 2 }),
    makeMockQuestion({ id: 'Q-ND5-T1', part: 5, clo: 'CLO8', isFinalFocus: false, tier: 1 }),
  ];

  it('lọc chính xác theo isFinalFocus, tier-1, từng part ND1–ND5, wrong-book và tùy chọn hideFlagged', () => {
    expect(filterQuizQuestions(samplePool, { scope: 'all', hideFlagged: false })).toHaveLength(6);
    expect(filterQuizQuestions(samplePool, { scope: 'all', hideFlagged: true })).toHaveLength(4);

    const finalFocusAll = filterQuizQuestions(samplePool, {
      scope: 'final-focus',
      hideFlagged: false,
    });
    expect(finalFocusAll.map((q) => q.id)).toEqual(['Q-ND2-T1', 'Q-ND3-FLAG', 'Q-ND4-T2']);

    const finalFocusClean = filterQuizQuestions(samplePool, {
      scope: 'final-focus',
      hideFlagged: true,
    });
    expect(finalFocusClean.map((q) => q.id)).toEqual(['Q-ND2-T1', 'Q-ND4-T2']);

    const tier1Clean = filterQuizQuestions(samplePool, { scope: 'tier-1', hideFlagged: true });
    expect(tier1Clean.map((q) => q.id)).toEqual(['Q-ND1-T1', 'Q-ND2-T1', 'Q-ND5-T1']);

    expect(
      filterQuizQuestions(samplePool, { scope: 'part-1', hideFlagged: false }).map((q) => q.id),
    ).toEqual(['Q-ND1-T1', 'Q-ND1-FLAG']);
    expect(
      filterQuizQuestions(samplePool, { scope: 'part-1', hideFlagged: true }).map((q) => q.id),
    ).toEqual(['Q-ND1-T1']);

    expect(
      filterQuizQuestions(samplePool, { scope: 'wrong-book', hideFlagged: false }, [
        'Q-ND4-T2',
        'Q-ND3-FLAG',
      ]).map((q) => q.id),
    ).toEqual(['Q-ND3-FLAG', 'Q-ND4-T2']);

    const countsHidden = countQuestionsByScope(samplePool, true, ['Q-ND4-T2', 'Q-ND3-FLAG']);
    expect(countsHidden.all).toBe(4);
    expect(countsHidden['final-focus']).toBe(2);
    expect(countsHidden['wrong-book']).toBe(1);
  });

  it('shuffle đáp án A/B/C/D gỡ tiền tố thừa và luôn ánh xạ lại đúng answerIndex', () => {
    expect(stripLeadingOptionLabel('A. Hoạt động sư phạm')).toBe('Hoạt động sư phạm');
    expect(stripLeadingOptionLabel('c) Quá trình giáo dục')).toBe('Quá trình giáo dục');
    expect(stripLeadingOptionLabel('A2.4 là bài đánh giá cuối kỳ')).toBe(
      'A2.4 là bài đánh giá cuối kỳ',
    );

    const baseQuestion = makeMockQuestion({
      id: 'Q-SHUFFLE-1',
      options: [
        'A. Đáp án sai thứ nhất',
        'B. Đáp án sai thứ hai',
        'C. Đáp án ĐÚNG duy nhất',
        'D. Đáp án sai thứ ba',
      ],
      answerIndex: 2,
    });

    const rng = createSeededRng(98765);
    let sawReordered = false;

    for (let trial = 0; trial < 40; trial += 1) {
      const prepared = prepareQuestion(baseQuestion, true, rng);
      if (prepared.answerIndex !== baseQuestion.answerIndex) {
        sawReordered = true;
      }
      expect(prepared.originalAnswerIndex).toBe(2);
      expect(prepared.options[prepared.answerIndex]).toBe('Đáp án ĐÚNG duy nhất');
      expect(new Set(prepared.options).size).toBe(4);
    }

    expect(sawReordered).toBe(true);

    const deck = preparePracticeDeck(
      samplePool,
      { scope: 'final-focus', hideFlagged: false, shuffleQuestions: true, shuffleOptions: true },
      [],
      createSeededRng(42),
    );
    expect(deck).toHaveLength(3);
    for (const q of deck) {
      expect(q.options[q.answerIndex]).toBe('Phương án ĐÚNG chuẩn');
    }
  });

  it('bốc đề Thi thử 50 câu ưu tiên phân tầng cân đối theo Nội dung (ND) và Tầng 1/2', () => {
    const synthetic120: GdhQuizQuestion[] = [];
    // ND2: 60 câu, ND3: 36 câu, ND4: 24 câu (tỉ lệ 5 : 3 : 2 -> trên đề 50 câu sẽ là 25 : 15 : 10)
    const spec: ReadonlyArray<{ part: GdhPartId; count: number }> = [
      { part: 2, count: 60 },
      { part: 3, count: 36 },
      { part: 4, count: 24 },
    ];

    for (const { part, count } of spec) {
      for (let i = 1; i <= count; i += 1) {
        synthetic120.push(
          makeMockQuestion({
            id: `SYN-P${part}-${i}`,
            part,
            isFinalFocus: true,
            tier: i % 5 === 0 ? 2 : 1, // 80% Tầng 1, 20% Tầng 2
            answerIndex: (i % 4) as GdhOptionIndex,
            options: [
              i % 4 === 0 ? 'ĐÚNG' : 'Sai 0',
              i % 4 === 1 ? 'ĐÚNG' : 'Sai 1',
              i % 4 === 2 ? 'ĐÚNG' : 'Sai 2',
              i % 4 === 3 ? 'ĐÚNG' : 'Sai 3',
            ],
          }),
        );
      }
    }

    const sampled = sampleMockExamQuestions(
      synthetic120,
      {
        scope: 'final-focus',
        hideFlagged: true,
        shuffleQuestions: true,
        shuffleOptions: true,
      },
      [],
      50,
      createSeededRng(2026),
    );

    expect(sampled).toHaveLength(50);
    expect(new Set(sampled.map((q) => q.id)).size).toBe(50);
    expect(sampled.filter((q) => q.part === 2)).toHaveLength(25);
    expect(sampled.filter((q) => q.part === 3)).toHaveLength(15);
    expect(sampled.filter((q) => q.part === 4)).toHaveLength(10);

    for (const q of sampled) {
      expect(q.options[q.answerIndex]).toBe('ĐÚNG');
    }
  });

  it('chấm điểm chính xác trên thang 10 và thống kê tỉ lệ đúng theo ND1–ND5 & CLO', () => {
    const examQuestions: GdhQuizQuestion[] = [
      makeMockQuestion({ id: 'E1', part: 2, clo: 'CLO4', answerIndex: 0 }),
      makeMockQuestion({ id: 'E2', part: 2, clo: 'CLO4', answerIndex: 1 }),
      makeMockQuestion({ id: 'E3', part: 3, clo: 'CLO5', answerIndex: 2 }),
      makeMockQuestion({ id: 'E4', part: 3, clo: 'CLO6', answerIndex: 3 }),
      makeMockQuestion({ id: 'E5', part: 4, clo: 'CLO7', answerIndex: 1 }),
    ];

    // Đúng 3 câu (E1, E3, E5), sai 1 câu (E2), bỏ trống 1 câu (E4) => 3/5 = 6.00 / 10 (60%)
    const report = gradeMockExam(
      examQuestions,
      {
        E1: 0,
        E2: 3,
        E3: 2,
        E5: 1,
      },
      DEFAULT_GDH_PARTS,
      1420,
    );

    expect(report.totalQuestions).toBe(5);
    expect(report.answeredCount).toBe(4);
    expect(report.correctCount).toBe(3);
    expect(report.wrongCount).toBe(1);
    expect(report.unansweredCount).toBe(1);
    expect(report.scoreOn10).toBe(6);
    expect(report.accuracyPercent).toBe(60);
    expect(report.durationSecondsUsed).toBe(1420);

    const nd2 = report.partBreakdown.find((p) => p.code === 'ND2');
    const nd3 = report.partBreakdown.find((p) => p.code === 'ND3');
    const nd4 = report.partBreakdown.find((p) => p.code === 'ND4');
    expect(nd2).toMatchObject({ total: 2, answered: 2, correct: 1, accuracyPercent: 50 });
    expect(nd3).toMatchObject({ total: 2, answered: 1, correct: 1, accuracyPercent: 50 });
    expect(nd4).toMatchObject({ total: 1, answered: 1, correct: 1, accuracyPercent: 100 });

    expect(report.cloBreakdown).toEqual([
      { clo: 'CLO4', total: 2, answered: 2, correct: 1, accuracyPercent: 50 },
      { clo: 'CLO5', total: 1, answered: 1, correct: 1, accuracyPercent: 100 },
      { clo: 'CLO6', total: 1, answered: 0, correct: 0, accuracyPercent: 0 },
      { clo: 'CLO7', total: 1, answered: 1, correct: 1, accuracyPercent: 100 },
    ]);
  });
});

describe('quizStorage.ts — Lưu trữ an toàn qua safeStorage & Sổ tay câu hay sai (chuỗi đúng 2 lần)', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('thêm câu làm sai vào wrongQuestionIds, tự xóa khi làm đúng 2 lần liên tiếp và hỗ trợ bấm gỡ thủ công', () => {
    let state = loadGdhQuizState();
    expect(state.wrongQuestionIds).toEqual([]);

    // 1. Làm sai Q1 -> vào sổ tay câu hay sai
    const step1 = recordPracticeAttempt(state, 'GDH-001', 2, false);
    state = step1.nextState;
    expect(step1.addedToWrongBook).toBe(true);
    expect(state.wrongQuestionIds).toEqual(['GDH-001']);
    expect(state.wrongRecoveryStreaks['GDH-001']).toBe(0);

    // 2. Làm đúng lần 1 -> chuỗi gỡ = 1/2, vẫn còn trong sổ tay
    const step2 = recordPracticeAttempt(state, 'GDH-001', 1, true);
    state = step2.nextState;
    expect(step2.graduatedFromWrongBook).toBe(false);
    expect(step2.currentRecoveryStreak).toBe(1);
    expect(state.wrongQuestionIds).toEqual(['GDH-001']);

    // 3. Làm sai lại -> chuỗi gỡ reset về 0
    const step3 = recordPracticeAttempt(state, 'GDH-001', 0, false);
    state = step3.nextState;
    expect(state.wrongRecoveryStreaks['GDH-001']).toBe(0);
    expect(state.wrongQuestionIds).toEqual(['GDH-001']);

    // 4. Làm đúng 2 lần liên tiếp -> tự động gỡ khỏi wrongQuestionIds
    state = recordPracticeAttempt(state, 'GDH-001', 1, true).nextState;
    const step5 = recordPracticeAttempt(state, 'GDH-001', 1, true);
    state = step5.nextState;
    expect(step5.graduatedFromWrongBook).toBe(true);
    expect(state.wrongQuestionIds).toEqual([]);
    expect(state.wrongRecoveryStreaks['GDH-001']).toBeUndefined();

    // 5. Thêm Q2 rồi bấm gỡ thủ công
    state = recordPracticeAttempt(state, 'GDH-002', 3, false).nextState;
    expect(state.wrongQuestionIds).toEqual(['GDH-002']);
    state = removeWrongQuestion(state, 'GDH-002');
    expect(state.wrongQuestionIds).toEqual([]);

    // Kiểm tra đã đồng bộ thực tế xuống localStorage
    const reloaded = loadGdhQuizState();
    expect(reloaded.wrongQuestionIds).toEqual([]);
    expect(reloaded.practiceAnswers['GDH-001']?.isCorrect).toBe(true);
  });

  it('lưu lịch sử điểm thi thử và tự hồi phục an toàn nếu JSON trong localStorage bị hỏng', () => {
    window.localStorage.setItem(GDH_QUIZ_STORAGE_KEY, '{corrupted-json');
    const recovered = loadGdhQuizState();
    expect(recovered.schemaVersion).toBe(1);
    expect(recovered.mockExamHistory).toEqual([]);

    const updated = recordMockExamSubmission(
      recovered,
      {
        id: 'exam-test-1',
        completedAt: '2026-12-15T10:00:00.000Z',
        scope: 'final-focus',
        hideFlagged: false,
        durationSecondsUsed: 1800,
        totalQuestions: 50,
        correctCount: 44,
        wrongCount: 6,
        unansweredCount: 0,
        scoreOn10: 8.8,
        accuracyPercent: 88,
        partBreakdown: [],
        cloBreakdown: [],
      },
      [
        { questionId: 'GDH-010', isCorrect: false },
        { questionId: 'GDH-011', isCorrect: true },
      ],
    );

    expect(updated.mockExamHistory).toHaveLength(1);
    expect(updated.mockExamHistory[0]?.scoreOn10).toBe(8.8);
    expect(updated.wrongQuestionIds).toEqual(['GDH-010']);
  });
});

describe('GdhQuizWorkspace & Dynamic JSON Loader — Kiểm thử tích hợp UI, Phím tắt & Nạp ngân hàng 400 câu', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('nạp động gdh-quiz-bank.json đúng cấu trúc 445 câu EDUC2802 (318 câu A2.4, 250 Tầng 1, 0 cắm cờ, 100 Bổ trợ)', async () => {
    const bank = await loadGdhQuizBank();
    expect(bank.meta.courseCode).toBe('EDUC2802');
    expect(bank.meta.totalQuestions).toBe(445);
    expect(bank.questions).toHaveLength(445);
    expect(bank.questions.filter((q) => q.isFinalFocus)).toHaveLength(318);
    expect(bank.questions.filter((q) => q.tier === 1)).toHaveLength(250);
    expect(bank.meta.flaggedCount).toBe(0);
    expect(bank.questions.filter((q) => q.flagged)).toHaveLength(0);
    expect(bank.questions.filter((q) => q.sourceExam.startsWith('Bổ trợ'))).toHaveLength(100);
  });

  it('bộ lọc Top 100 trả về đúng 100 câu hợp lệ theo thứ tự tuyển chọn, hiện nút trên GDH và tự ẩn ở PLĐC', async () => {
    const bank = await loadGdhQuizBank();
    const featured = GDH_COURSE_CONFIG.featuredFilter;
    expect(featured).toBeDefined();
    expect(PLDC_COURSE_CONFIG.featuredFilter).toBeUndefined();
    expect(GDH_TOP_100_IDS).toHaveLength(100);
    expect(new Set(GDH_TOP_100_IDS).size).toBe(100);

    const top100 = filterQuizQuestions(bank.questions, {
      scope: 'top-100',
      hideFlagged: false,
      featuredIds: featured?.ids,
    });
    expect(top100).toHaveLength(100);
    expect(top100.map((q) => q.id)).toEqual(GDH_TOP_100_IDS);
    expect(
      top100.every(
        (q) =>
          q.question.trim().length > 0 &&
          q.options.length === 4 &&
          q.answerIndex >= 0 &&
          q.answerIndex <= 3,
      ),
    ).toBe(true);

    const counts = countQuestionsByScope(bank.questions, false, [], featured?.ids);
    expect(counts['top-100']).toBe(100);

    render(
      <MemoryRouter>
        <GdhQuizWorkspace initialBank={bank} initialMode="practice" initialScope="final-focus" />
      </MemoryRouter>,
    );

    const top100Btn = screen.getByTestId('scope-filter-top-100');
    expect(top100Btn).toHaveTextContent('Top 100');
    expect(top100Btn).toHaveTextContent('100');

    fireEvent.click(top100Btn);
    expect(top100Btn).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('gdh-quiz-question-card')).toHaveTextContent('Câu 1/100');
    expect(screen.getByText(top100[0]!.question)).toBeInTheDocument();
  });

  it('Chế độ Luyện tập phản hồi ngay khi bấm phím tắt 1–4 / A–D, hiện giải thích gọn sạch, không hiện UI Có cờ thừa và chuyển câu bằng ← / →', () => {
    const mockBank = makeMockBank([
      makeMockQuestion({
        id: 'UI-Q1',
        part: 2,
        clo: 'CLO4',
        isFinalFocus: true,
        question: '[Test] Câu hỏi số 1 có hiệu đính?',
        options: ['Đáp án A sai', 'Đáp án B đúng', 'Đáp án C sai', 'Đáp án D sai'],
        answerIndex: 1,
        explanation: 'Trích Giáo trình Giáo dục học HCMUE trang 45.',
        sourceCorrected: true,
        flagged: true,
        flaggedNote: 'Ghi chú cũ không còn hiển thị trên thẻ câu hỏi.',
      }),
      makeMockQuestion({
        id: 'UI-Q2',
        part: 3,
        clo: 'CLO5',
        isFinalFocus: true,
        question: '[Test] Câu hỏi số 2 tiếp theo?',
        options: ['Phương án 1', 'Phương án 2', 'Phương án 3 đúng', 'Phương án 4'],
        answerIndex: 2,
      }),
    ]);

    render(
      <MemoryRouter>
        <GdhQuizWorkspace
          initialBank={mockBank}
          initialMode="practice"
          initialScope="final-focus"
        />
      </MemoryRouter>,
    );

    expect(screen.getByText('[Test] Câu hỏi số 1 có hiệu đính?')).toBeInTheDocument();

    // Không còn tab, chú giải hay tùy chọn liên quan tới "Có cờ" trên Bản đồ và Tùy chọn
    expect(screen.queryByTestId('map-filter-flagged')).not.toBeInTheDocument();
    expect(screen.queryByText(/^Có cờ$/i)).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId('quiz-options-btn'));
    expect(screen.queryByTestId('toggle-hide-flagged')).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId('quiz-options-btn'));

    // Chọn đáp án B bằng phím tắt bàn phím 'b'
    fireEvent.keyDown(window, { key: 'b' });

    expect(screen.getByTestId('quiz-answer-feedback')).toBeInTheDocument();
    expect(screen.getByText(/Chính xác · Đáp án B/i)).toBeInTheDocument();
    expect(screen.getByText('Giải thích')).toBeInTheDocument();
    expect(screen.getByText(/Trích Giáo trình Giáo dục học HCMUE trang 45/i)).toBeInTheDocument();
    expect(screen.queryByTestId('source-corrected-badge')).not.toBeInTheDocument();
    expect(screen.queryByText(/vị trí gốc/i)).not.toBeInTheDocument();
    expect(screen.queryByTestId('flagged-question-warning')).not.toBeInTheDocument();

    // Chuyển sang câu 2 bằng phím mũi tên phải (ArrowRight)
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(screen.getByText('[Test] Câu hỏi số 2 tiếp theo?')).toBeInTheDocument();

    // Chọn đáp án sai bằng phím số '1' (chọn A trong khi C đúng) -> lưu vào Sổ tay câu hay sai
    fireEvent.keyDown(window, { key: '1' });
    expect(screen.getByText(/Chưa đúng \(bạn chọn A\) · Đáp án đúng: C/i)).toBeInTheDocument();
    expect(screen.getByTestId('wrong-book-count')).toHaveTextContent('1');
  });

  it('resolveFilteredNavigation và normalizeMapFilter xử lý chuẩn ranh giới, câu vừa bị loại khỏi bộ lọc, mảng rỗng và fallback flagged -> all', () => {
    // Bộ lọc "all" [0..3]: liền kề, không quay vòng
    expect(resolveFilteredNavigation(0, [0, 1, 2, 3])).toEqual({ prevIndex: null, nextIndex: 1 });
    expect(resolveFilteredNavigation(2, [0, 1, 2, 3])).toEqual({ prevIndex: 1, nextIndex: 3 });
    expect(resolveFilteredNavigation(3, [0, 1, 2, 3])).toEqual({ prevIndex: 2, nextIndex: null });

    // Câu hiện tại (index 4) vừa trả lời xong nên bị loại khỏi mảng "Chưa làm" [1, 7]
    expect(resolveFilteredNavigation(4, [1, 7])).toEqual({ prevIndex: 1, nextIndex: 7 });

    // Đang xem câu đã làm (Câu 7 -> index 6), lọc "Chưa làm" là [0, 2, 9, 12]
    expect(resolveFilteredNavigation(6, [0, 2, 9, 12])).toEqual({ prevIndex: 2, nextIndex: 9 });

    // Bộ lọc rỗng -> cả prev và next đều null
    expect(resolveFilteredNavigation(2, [])).toEqual({ prevIndex: null, nextIndex: null });

    // Fallback an toàn từ 'flagged' / giá trị lạ về 'all'
    expect(normalizeMapFilter('flagged')).toBe('all');
    expect(normalizeMapFilter('unanswered')).toBe('unanswered');
    expect(normalizeMapFilter('wrong')).toBe('wrong');
    expect(normalizeMapFilter('unknown')).toBe('all');
    expect(normalizeMapFilter(undefined)).toBe('all');

    // QuestionMapPanel fallback an toàn nếu nhận filter 'flagged' cũ
    render(
      <QuestionMapPanel
        title="Bản đồ câu luyện tập"
        cells={[
          { index: 0, id: 'Q1', status: 'correct' },
          { index: 1, id: 'Q2', status: 'unanswered' },
        ]}
        currentIndex={0}
        filter={'flagged' as unknown as MapFilter}
        onFilterChange={() => {}}
        onSelect={() => {}}
        showWrongTab
      />,
    );
    expect(screen.getByTestId('map-filter-all')).toHaveAttribute('aria-selected', 'true');
    expect(screen.queryByTestId('map-filter-flagged')).not.toBeInTheDocument();
    expect(screen.getByTestId('map-cell-1')).toBeInTheDocument();
    expect(screen.getByTestId('map-cell-2')).toBeInTheDocument();
  });

  it('điều hướng theo bộ lọc Chưa làm và Sai (nút bấm + phím ← / →), giữ đúng vị trí sau khi trả lời và disable khi rỗng', () => {
    const scrollSpy = vi.fn();
    const origScrollIntoView = HTMLElement.prototype.scrollIntoView;
    HTMLElement.prototype.scrollIntoView = scrollSpy;

    try {
      const mockBank = makeMockBank([
        makeMockQuestion({ id: 'NAV-1', question: 'Câu NAV 1?', answerIndex: 0 }),
        makeMockQuestion({ id: 'NAV-2', question: 'Câu NAV 2?', answerIndex: 0 }),
        makeMockQuestion({ id: 'NAV-3', question: 'Câu NAV 3?', answerIndex: 0 }),
        makeMockQuestion({ id: 'NAV-4', question: 'Câu NAV 4?', answerIndex: 0 }),
        makeMockQuestion({ id: 'NAV-5', question: 'Câu NAV 5?', answerIndex: 0 }),
      ]);

      render(
        <MemoryRouter>
          <GdhQuizWorkspace
            initialBank={mockBank}
            initialMode="practice"
            initialScope="final-focus"
          />
        </MemoryRouter>,
      );

      const mapPanel = screen.getByTestId('mock-exam-question-grid');

      // Khi chưa có câu sai: lọc "Sai" (rỗng) phải disable cả 2 nút và không nhảy câu
      fireEvent.click(within(mapPanel).getByTestId('map-filter-wrong'));
      expect(screen.getByTestId('practice-nav-hint')).toHaveTextContent(
        '1-4chọn ·←→chuyển câu sai',
      );
      expect(screen.getByTestId('prev-question-btn')).toBeDisabled();
      expect(screen.getByTestId('next-question-btn')).toBeDisabled();
      expect(screen.getByTestId('prev-question-btn')).toHaveAttribute(
        'aria-label',
        'Câu sai trước đó',
      );
      expect(screen.getByTestId('next-question-btn')).toHaveAttribute(
        'aria-label',
        'Câu sai tiếp theo',
      );
      fireEvent.keyDown(window, { key: 'ArrowRight' });
      expect(screen.getByText('Câu NAV 1?')).toBeInTheDocument();

      // Trở về "Tất cả": trả lời Đúng câu 1 (A), Sai câu 2 (B), bỏ qua câu 3, Sai câu 4 (B), bỏ qua câu 5
      fireEvent.click(within(mapPanel).getByTestId('map-filter-all'));
      expect(screen.getByTestId('practice-nav-hint')).toHaveTextContent('1-4chọn ·←→chuyển câu');
      fireEvent.click(screen.getByTestId('quiz-option-A')); // Q1 đúng
      fireEvent.click(screen.getByTestId('next-question-btn')); // -> Q2
      fireEvent.click(screen.getByTestId('quiz-option-B')); // Q2 sai
      fireEvent.click(screen.getByTestId('next-question-btn')); // -> Q3 (chưa làm)
      fireEvent.click(screen.getByTestId('next-question-btn')); // -> Q4
      fireEvent.click(screen.getByTestId('quiz-option-B')); // Q4 sai
      // Nhảy về Q1 (index 0, đã làm)
      fireEvent.click(within(mapPanel).getByTestId('practice-grid-cell-1'));
      expect(screen.getByText('Câu NAV 1?')).toBeInTheDocument();

      // 1) Lọc "Sai" (indices [1, 3] = Q2, Q4): từ Q1 nhấn → tới Q2, nhấn → tới Q4, nhấn ← quay lại Q2
      fireEvent.click(within(mapPanel).getByTestId('map-filter-wrong'));
      expect(screen.getByTestId('prev-question-btn')).toBeDisabled();
      expect(screen.getByTestId('next-question-btn')).toBeEnabled();

      fireEvent.click(screen.getByTestId('next-question-btn'));
      expect(screen.getByText('Câu NAV 2?')).toBeInTheDocument();
      expect(scrollSpy).toHaveBeenCalledWith({ block: 'nearest' });

      fireEvent.keyDown(window, { key: 'ArrowRight' });
      expect(screen.getByText('Câu NAV 4?')).toBeInTheDocument();
      expect(screen.getByTestId('next-question-btn')).toBeDisabled();

      fireEvent.keyDown(window, { key: 'ArrowLeft' });
      expect(screen.getByText('Câu NAV 2?')).toBeInTheDocument();
      expect(screen.getByTestId('prev-question-btn')).toBeDisabled();

      // 2) Lọc "Chưa làm" (indices [2, 4] = Q3, Q5) khi đang đứng ở Q2 (đã làm, index 1)
      fireEvent.click(within(mapPanel).getByTestId('map-filter-unanswered'));
      expect(screen.getByTestId('practice-nav-hint')).toHaveTextContent(
        '1-4chọn ·←→chuyển câu chưa làm',
      );
      expect(screen.getByTestId('prev-question-btn')).toHaveAttribute(
        'aria-label',
        'Câu chưa làm trước đó',
      );
      expect(screen.getByTestId('next-question-btn')).toHaveAttribute(
        'aria-label',
        'Câu chưa làm tiếp theo',
      );
      expect(screen.getByTestId('prev-question-btn')).toBeDisabled();
      expect(screen.getByTestId('next-question-btn')).toBeEnabled();

      // Nhấn → nhảy thẳng tới Q3 (câu chưa làm gần nhất phía sau Q2)
      fireEvent.keyDown(window, { key: 'ArrowRight' });
      expect(screen.getByText('Câu NAV 3?')).toBeInTheDocument();

      // Trả lời xong Q3 -> Q3 bị loại khỏi danh sách "Chưa làm" (chỉ còn [4] = Q5)
      // Nhấn → phải đi tiếp tới Q5 chứ KHÔNG nhảy ngược về đầu danh sách
      fireEvent.click(screen.getByTestId('quiz-option-A'));
      expect(screen.getByTestId('next-question-btn')).toBeEnabled();
      fireEvent.keyDown(window, { key: 'ArrowRight' });
      expect(screen.getByText('Câu NAV 5?')).toBeInTheDocument();
      expect(screen.getByTestId('prev-question-btn')).toBeDisabled();
      expect(screen.getByTestId('next-question-btn')).toBeDisabled();

      // Trả lời nốt Q5 -> "Chưa làm" rỗng -> cả hai nút đều disable và phím mũi tên không di chuyển
      fireEvent.click(screen.getByTestId('quiz-option-A'));
      expect(screen.getByTestId('prev-question-btn')).toBeDisabled();
      expect(screen.getByTestId('next-question-btn')).toBeDisabled();
      fireEvent.keyDown(window, { key: 'ArrowLeft' });
      expect(screen.getByText('Câu NAV 5?')).toBeInTheDocument();
    } finally {
      HTMLElement.prototype.scrollIntoView = origScrollIntoView;
    }
  });

  it('Chế độ Thi thử A2.4 hiển thị đồng hồ 45:00, lưới số câu, cắm cờ xem lại và chấm điểm thang 10 không dùng modal che câu hỏi', () => {
    const mockBank = makeMockBank([
      makeMockQuestion({ id: 'EX-1', part: 2, clo: 'CLO4', isFinalFocus: true, answerIndex: 0 }),
      makeMockQuestion({ id: 'EX-2', part: 3, clo: 'CLO5', isFinalFocus: true, answerIndex: 1 }),
    ]);

    render(
      <MemoryRouter>
        <GdhQuizWorkspace
          initialBank={mockBank}
          initialMode="exam"
          initialScope="final-focus"
          rng={createSeededRng(7)}
        />
      </MemoryRouter>,
    );

    expect(screen.getByTestId('mock-exam-timer')).toHaveTextContent('45:00');
    const grid = screen.getByTestId('mock-exam-question-grid');
    expect(within(grid).getByTestId('exam-grid-cell-1')).toBeInTheDocument();
    expect(within(grid).getByTestId('exam-grid-cell-2')).toBeInTheDocument();

    // Cắm cờ xem lại bằng phím 'f' và chọn đáp án A cho câu hiện tại
    fireEvent.keyDown(window, { key: 'f' });
    expect(screen.getByTestId('toggle-review-flag-btn')).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(screen.getByTestId('quiz-option-A'));

    // Bấm nộp bài sớm khi còn 1 câu chưa làm -> hiện thanh xác nhận nội tuyến (không dùng dialog modal)
    fireEvent.click(screen.getByTestId('submit-exam-btn'));
    expect(screen.getByTestId('inline-submit-confirm')).toBeInTheDocument();
    expect(document.querySelector('[role="dialog"]')).toBeNull();

    fireEvent.click(screen.getByTestId('confirm-submit-exam-btn'));
    expect(screen.getByTestId('mock-exam-report-panel')).toBeInTheDocument();
    expect(screen.getByTestId('mock-exam-score-10')).toBeInTheDocument();
  });

  it('thẻ học phần Giáo dục học hiển thị nút "Ôn tập" trỏ tới trang ôn tập GDH và không còn nhãn "Trắc nghiệm (300 câu)"', () => {
    render(
      <MotionProvider>
        <TooltipProvider>
          <MemoryRouter>
            <LearningSpaceHub hubQuery="" onResetQuery={() => {}} />
          </MemoryRouter>
        </TooltipProvider>
      </MotionProvider>,
    );

    expect(screen.queryByText(/Trắc nghiệm \(300 câu\)/i)).not.toBeInTheDocument();
    const gdhCard = document.getElementById('atlas-subject-giao-duc-hoc');
    expect(gdhCard).not.toBeNull();
    const reviewLink = within(gdhCard!).getByRole('link', { name: /^Ôn tập$/i });
    expect(reviewLink).toHaveAttribute('href', '/mon-hoc/giao-duc-hoc/trac-nghiem');
  });
});

describe('GdhStudyGuide — Tab Tổng hợp kiến thức (ND1–ND5), Lọc A2.4, Active Recall & Điều hướng Luyện tập', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('parseStudyGuideText tách đúng {{keyword}} và inline code `gdh-xxx` thành mảng token typed', () => {
    expect(parseStudyGuideText('Truyền thụ = {{Dạy học}} (`gdh-278`).')).toEqual([
      { type: 'text', value: 'Truyền thụ = ' },
      { type: 'keyword', value: 'Dạy học' },
      { type: 'text', value: ' (' },
      { type: 'code', value: 'gdh-278' },
      { type: 'text', value: ').' },
    ]);
  });

  it('mặc định mở ND2, hiển thị đủ 5 phần ND1–ND5 (62, 128, 118, 72, 65), hỗ trợ lọc Chỉ A2.4, Active Recall và ẩn hàng chip rỗng ở nd3-5', async () => {
    const [bank, studyGuide] = await Promise.all([loadGdhQuizBank(), loadGdhStudyGuide()]);

    render(
      <MemoryRouter>
        <GdhQuizWorkspace
          initialBank={bank}
          initialMode="practice"
          initialScope="final-focus"
          studyGuide={studyGuide}
        />
      </MemoryRouter>,
    );

    const studyTab = screen.getByTestId('mode-tab-study-guide');
    expect(studyTab).toHaveTextContent('Tổng hợp kiến thức');
    fireEvent.click(studyTab);

    expect(screen.getByTestId('gdh-study-guide')).toBeInTheDocument();
    expect(screen.getByTestId('study-guide-scope-note')).toHaveTextContent(/ND2, ND3, ND4/);

    // Mặc định mở ND2 (phần đầu tiên có isFinalFocus: true)
    const nd1Btn = screen.getByTestId('study-guide-part-tab-1');
    const nd2Btn = screen.getByTestId('study-guide-part-tab-2');
    const nd3Btn = screen.getByTestId('study-guide-part-tab-3');
    const nd4Btn = screen.getByTestId('study-guide-part-tab-4');
    const nd5Btn = screen.getByTestId('study-guide-part-tab-5');

    expect(nd2Btn).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('study-guide-part-header-2')).toBeInTheDocument();
    expect(screen.getByTestId('study-guide-focus-badge-2')).toHaveTextContent('Trọng tâm A2.4');
    expect(screen.getByTestId('study-guide-part-header-2')).toHaveTextContent('CLO4');

    // Kiểm tra đủ 5 phần với đúng số câu (62, 128, 118, 72, 65) và phân biệt A2.4 vs mở rộng
    expect(nd1Btn).toHaveTextContent(/ND1.*62/);
    expect(nd1Btn).toHaveAttribute('data-final-focus', 'false');
    expect(nd2Btn).toHaveTextContent(/ND2.*128.*A2\.4/);
    expect(nd2Btn).toHaveAttribute('data-final-focus', 'true');
    expect(nd3Btn).toHaveTextContent(/ND3.*118.*A2\.4/);
    expect(nd3Btn).toHaveAttribute('data-final-focus', 'true');
    expect(nd4Btn).toHaveTextContent(/ND4.*72.*A2\.4/);
    expect(nd4Btn).toHaveAttribute('data-final-focus', 'true');
    expect(nd5Btn).toHaveTextContent(/ND5.*65/);
    expect(nd5Btn).toHaveAttribute('data-final-focus', 'false');

    // Chuyển sang ND1 (mở rộng) -> hiện badge Mở rộng toàn học phần & CLO2/CLO3
    fireEvent.click(nd1Btn);
    expect(nd1Btn).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('study-guide-focus-badge-1')).toHaveTextContent(
      'Mở rộng toàn học phần',
    );
    expect(screen.getByTestId('study-guide-part-header-1')).toHaveTextContent('CLO2');
    expect(screen.getByTestId('study-guide-part-header-1')).toHaveTextContent('CLO3');

    // Bật công tắc "Chỉ A2.4 (ND2–ND4)" khi đang đứng ở ND1 -> ẩn ND1, ND5 và tự chuyển về ND2
    const a24Toggle = screen.getByTestId('study-guide-a24-filter-toggle');
    expect(a24Toggle).toHaveAttribute('aria-checked', 'false');
    fireEvent.click(a24Toggle);
    expect(a24Toggle).toHaveAttribute('aria-checked', 'true');
    expect(screen.queryByTestId('study-guide-part-tab-1')).not.toBeInTheDocument();
    expect(screen.queryByTestId('study-guide-part-tab-5')).not.toBeInTheDocument();
    expect(screen.getByTestId('study-guide-part-tab-2')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('study-guide-part-header-2')).toBeInTheDocument();

    // Tắt lọc Chỉ A2.4 -> hiện lại đủ 5 phần
    fireEvent.click(a24Toggle);
    expect(screen.getByTestId('study-guide-part-tab-1')).toBeInTheDocument();
    expect(screen.getByTestId('study-guide-part-tab-5')).toBeInTheDocument();

    // Bật Che từ khóa (Active Recall): toàn bộ chip bị che, click 1 chip lật mở đúng chip đó, bấm Che lại ẩn về ban đầu
    const recallSwitch = screen.getByTestId('study-guide-recall-toggle');
    expect(recallSwitch).toHaveAttribute('aria-checked', 'false');
    expect(screen.queryByTestId('study-guide-hide-all')).not.toBeInTheDocument();

    fireEvent.click(recallSwitch);
    expect(recallSwitch).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByTestId('study-guide-reveal-all')).toBeInTheDocument();
    expect(screen.getByTestId('study-guide-hide-all')).toBeInTheDocument();

    const chips = screen.getAllByTestId('recall-keyword-chip');
    expect(chips.length).toBeGreaterThan(10);
    expect(chips[0]).toHaveAttribute('data-revealed', 'false');
    expect(chips[0]).toHaveClass('text-transparent');
    expect(screen.getByTestId('study-guide-recall-progress')).toHaveTextContent(
      `Đã lật 0/${chips.length}`,
    );

    fireEvent.click(chips[0]!);
    expect(chips[0]).toHaveAttribute('data-revealed', 'true');
    expect(chips[0]).not.toHaveClass('text-transparent');
    expect(chips[1]).toHaveAttribute('data-revealed', 'false');
    expect(screen.getByTestId('study-guide-recall-progress')).toHaveTextContent(
      `Đã lật 1/${chips.length}`,
    );

    fireEvent.click(screen.getByTestId('study-guide-hide-all'));
    expect(chips[0]).toHaveAttribute('data-revealed', 'false');
    expect(chips[0]).toHaveClass('text-transparent');
    expect(screen.getByTestId('study-guide-recall-progress')).toHaveTextContent(
      `Đã lật 0/${chips.length}`,
    );

    // Chuyển sang ND3: kiểm tra mục nd3-5 (relatedIds: []) không render hàng nút chip rỗng và inline code ở nd3-3 render <code>
    fireEvent.click(screen.getByTestId('study-guide-part-tab-3'));
    const nd3Section5 = screen.getByTestId('study-guide-section-nd3-5');
    expect(nd3Section5).toBeInTheDocument();
    expect(
      within(nd3Section5).queryByTestId('study-guide-trap-links-nd3-5-0'),
    ).not.toBeInTheDocument();
    expect(within(nd3Section5).queryByText(/Câu liên quan:/i)).not.toBeInTheDocument();

    const nd3Section3 = screen.getByTestId('study-guide-section-nd3-3');
    expect(
      within(nd3Section3)
        .getAllByText('gdh-237')
        .some((el) => el.tagName === 'CODE'),
    ).toBe(true);
    expect(nd3Section3.textContent).not.toContain('`gdh-237`');

    // Tìm kiếm không khớp -> hiển thị trạng thái rỗng kèm nút Xóa bộ lọc
    const searchInput = screen.getByTestId('study-guide-search-input');
    fireEvent.change(searchInput, { target: { value: 'chuoi-khong-ton-tai-xyz' } });
    expect(screen.getByTestId('study-guide-empty-search')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('study-guide-clear-filter-btn'));
    expect(screen.getByTestId('study-guide-section-nd3-5')).toBeInTheDocument();
  });

  it('click Luyện ngay phần này ở ND1/ND3/ND5 và click chip ND1 (gdh-003), ND2 (gdh-053), ND5 (gdh-036) nhảy đúng câu dù đang bật lọc A2.4 hoặc Top 100', async () => {
    const [bank, studyGuide] = await Promise.all([loadGdhQuizBank(), loadGdhStudyGuide()]);

    render(
      <MemoryRouter>
        <GdhQuizWorkspace
          initialBank={bank}
          initialMode="study-guide"
          initialScope="final-focus"
          studyGuide={studyGuide}
        />
      </MemoryRouter>,
    );

    // 1) Chọn ND1 rồi bấm "Luyện ngay phần này" -> tự xả lọc Trọng tâm A2.4, chuyển sang ND1
    fireEvent.click(screen.getByTestId('study-guide-part-tab-1'));
    fireEvent.click(screen.getByTestId('study-guide-practice-part-1'));

    expect(screen.getByTestId('mode-tab-practice')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('scope-filter-part-1')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('scope-filter-final-focus')).toHaveAttribute('aria-pressed', 'false');
    const firstNd1Question = bank.questions.find((q) => q.part === 1);
    expect(firstNd1Question).toBeDefined();
    expect(screen.getByTestId('gdh-quiz-question-card')).toHaveAttribute(
      'data-question-id',
      firstNd1Question!.id,
    );

    // 2) Bật lại lọc Trọng tâm A2.4, vào Tổng hợp kiến thức -> click chip ND1 (gdh-003) nhảy đúng tới gdh-003
    fireEvent.click(screen.getByTestId('scope-filter-final-focus'));
    expect(screen.getByTestId('scope-filter-final-focus')).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(screen.getByTestId('mode-tab-study-guide'));
    fireEvent.click(screen.getByTestId('study-guide-part-tab-1'));
    fireEvent.click(screen.getByTestId('study-guide-question-chip-gdh-003'));

    expect(screen.getByTestId('mode-tab-practice')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('scope-filter-part-1')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('gdh-quiz-question-card')).toHaveAttribute(
      'data-question-id',
      'gdh-003',
    );

    // 3) Chọn ND5 -> bấm "Luyện ngay phần này" chuyển đúng sang bộ câu hỏi ND5; click chip gdh-036 khi đang lọc A2.4 nhảy đúng tới gdh-036
    fireEvent.click(screen.getByTestId('scope-filter-final-focus'));
    fireEvent.click(screen.getByTestId('mode-tab-study-guide'));
    fireEvent.click(screen.getByTestId('study-guide-part-tab-5'));
    fireEvent.click(screen.getByTestId('study-guide-practice-part-5'));

    expect(screen.getByTestId('scope-filter-part-5')).toHaveAttribute('aria-pressed', 'true');
    const firstNd5Question = bank.questions.find((q) => q.part === 5);
    expect(firstNd5Question).toBeDefined();
    expect(screen.getByTestId('gdh-quiz-question-card')).toHaveAttribute(
      'data-question-id',
      firstNd5Question!.id,
    );

    fireEvent.click(screen.getByTestId('scope-filter-final-focus'));
    fireEvent.click(screen.getByTestId('mode-tab-study-guide'));
    fireEvent.click(screen.getByTestId('study-guide-part-tab-5'));
    fireEvent.click(screen.getByTestId('study-guide-question-chip-gdh-036'));

    expect(screen.getByTestId('mode-tab-practice')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('scope-filter-part-5')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('gdh-quiz-question-card')).toHaveAttribute(
      'data-question-id',
      'gdh-036',
    );

    // 4) Kiểm tra nhảy tới ND3 và chip gdh-053 / gdh-410 (khi đang bật Top 100)
    fireEvent.click(screen.getByTestId('scope-filter-top-100'));
    expect(screen.getByTestId('scope-filter-top-100')).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(screen.getByTestId('mode-tab-study-guide'));
    fireEvent.click(screen.getByTestId('study-guide-part-tab-2'));
    fireEvent.click(screen.getByTestId('study-guide-question-chip-gdh-410'));

    expect(screen.getByTestId('mode-tab-practice')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('scope-filter-top-100')).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByTestId('gdh-quiz-question-card')).toHaveAttribute(
      'data-question-id',
      'gdh-410',
    );
  });
});
