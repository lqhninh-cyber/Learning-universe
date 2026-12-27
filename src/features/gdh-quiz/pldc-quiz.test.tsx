import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { PLDC_CHAPTER_SUMMARIES } from '@/data/curriculumMetadata';
import type { SyncSafeStorage } from '@/utils/safeStorage';
import {
  countQuestionsByScope,
  createCourseQuizStore,
  GDH_COURSE_CONFIG,
  GDH_EXAM_SESSION_STORAGE_KEY,
  GDH_QUIZ_STORAGE_KEY,
  GdhQuizWorkspace,
  getQuizStorageKeys,
  gradeMockExam,
  isSupplementalNewQuestion,
  PLDC_COURSE_CONFIG,
  sampleMockExamQuestions,
  type GdhOptionIndex,
  type GdhQuizBank,
} from './index';

function createMemoryStorage(): SyncSafeStorage & { readonly map: Map<string, string> } {
  const map = new Map<string, string>();
  return {
    map,
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
    removeItem: (key) => {
      map.delete(key);
    },
  };
}

function createSeededRng(seed = 2026): () => number {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

describe('Phân hệ Pháp luật đại cương (POLI1903) — Ngân hàng 334 câu & Quiz Engine dùng chung', () => {
  let pldcBank: GdhQuizBank;

  beforeEach(async () => {
    window.localStorage.clear();
    pldcBank = await PLDC_COURSE_CONFIG.loadBank();
  });

  afterEach(() => {
    cleanup();
    window.localStorage.clear();
  });

  it('nạp động pldc-quiz-bank.json đúng cấu trúc 334 câu (299 Tầng 1, 35 Bổ trợ, 0 cắm cờ, 8 chương C1–C8)', () => {
    expect(pldcBank.meta.courseCode).toBe('POLI1903');
    expect(pldcBank.meta.courseName).toBe('Pháp luật đại cương');
    expect(pldcBank.meta.institution).toBe('HCMUE');
    expect(pldcBank.meta.totalQuestions).toBe(334);
    expect(pldcBank.meta.tier1Count).toBe(299);
    expect(pldcBank.meta.tier2Count).toBe(35);
    expect(pldcBank.meta.finalFocusCount).toBe(334);
    expect(pldcBank.meta.flaggedCount).toBe(0);
    expect(pldcBank.meta.correctedFromSourceCount).toBe(3);
    expect(pldcBank.questions).toHaveLength(334);

    // Đồng bộ cấu hình tóm tắt & danh mục 8 chương trên thẻ /learning-space
    expect(PLDC_COURSE_CONFIG.bankSummary).toEqual({
      totalQuestions: 334,
      partCount: 8,
    });
    expect(PLDC_CHAPTER_SUMMARIES).toHaveLength(8);
    expect(
      PLDC_CHAPTER_SUMMARIES.map((ch) => ({
        id: ch.id,
        code: ch.code,
        title: ch.title,
        count: ch.questionCount,
      })),
    ).toEqual(
      pldcBank.meta.parts.map((p) => ({
        id: p.id,
        code: p.code,
        title: p.title,
        count: p.count,
      })),
    );

    // Kiểm tra 8 chương C1..C8
    expect(pldcBank.meta.parts).toHaveLength(8);
    expect(pldcBank.meta.parts.map((p) => p.id)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(pldcBank.meta.parts.map((p) => p.code)).toEqual([
      'C1',
      'C2',
      'C3',
      'C4',
      'C5',
      'C6',
      'C7',
      'C8',
    ]);
    expect(pldcBank.meta.parts.every((p) => p.isFinalFocus)).toBe(true);

    const scopeCounts = countQuestionsByScope(pldcBank.questions, false);
    expect(scopeCounts.all).toBe(334);
    expect(scopeCounts['tier-1']).toBe(299);
    expect(scopeCounts['supplemental-new']).toBe(35);
    expect(scopeCounts['final-focus']).toBe(334);

    const tier2Questions = pldcBank.questions.filter((q) => q.tier === 2);
    expect(tier2Questions).toHaveLength(35);
    expect(tier2Questions.every((q) => isSupplementalNewQuestion(q))).toBe(true);

    expect(pldcBank.questions.filter((q) => q.flagged)).toHaveLength(
      pldcBank.meta.flaggedCount ?? 0,
    );
    expect(pldcBank.questions.filter((q) => q.sourceCorrected)).toHaveLength(3);

    let sumPartCounts = 0;
    for (const part of pldcBank.meta.parts) {
      const actualCount = pldcBank.questions.filter((q) => q.part === part.id).length;
      expect(actualCount).toBe(part.count);
      expect(scopeCounts[`part-${part.id}`]).toBe(part.count);
      sumPartCounts += part.count;
    }
    expect(sumPartCounts).toBe(334);

    const uniqueIds = new Set(pldcBank.questions.map((q) => q.id));
    expect(uniqueIds.size).toBe(334);
    expect(pldcBank.questions[0]?.id).toBe('pldc-001');
    expect(pldcBank.questions[333]?.id).toBe('pldc-334');
    expect(
      pldcBank.questions.every(
        (q) =>
          q.options.length === 4 &&
          q.answerIndex >= 0 &&
          q.answerIndex <= 3 &&
          q.question.trim().length > 0,
      ),
    ).toBe(true);
  });

  it('bốc đề Thi thử A.2.1 đúng 40 câu cân bằng theo tỉ lệ 8 chương C1–C8 và chấm điểm phân tích C1–C8 & CLO', () => {
    const targetCount = PLDC_COURSE_CONFIG.mockExamConfig.questionCount;
    expect(targetCount).toBe(40);
    expect(PLDC_COURSE_CONFIG.mockExamConfig.durationMinutes).toBe(45);
    expect(PLDC_COURSE_CONFIG.mockExamConfig.label).toBe('Thi thử A.2.1');

    const examDeck = sampleMockExamQuestions(
      pldcBank.questions,
      {
        scope: 'all',
        hideFlagged: false,
        shuffleQuestions: true,
        shuffleOptions: true,
      },
      [],
      targetCount,
      createSeededRng(1903),
    );

    expect(examDeck).toHaveLength(40);
    expect(new Set(examDeck.map((q) => q.id)).size).toBe(40);

    // Kiểm tra phân bổ cân bằng theo tỉ lệ từng chương (Hamilton / Largest Remainder)
    for (const part of pldcBank.meta.parts) {
      const pickedInPart = examDeck.filter((q) => q.part === part.id).length;
      const expectedExact = (part.count / pldcBank.meta.totalQuestions) * targetCount;
      expect(pickedInPart).toBeGreaterThanOrEqual(Math.floor(expectedExact));
      expect(pickedInPart).toBeLessThanOrEqual(Math.ceil(expectedExact));
      expect(pickedInPart).toBeGreaterThan(0);
    }

    // Chấm điểm toàn bộ đúng để xác nhận partBreakdown (C1..C8) và cloBreakdown (CLO1..CLO3)
    const allCorrectAnswers: Record<string, GdhOptionIndex> = {};
    for (const q of examDeck) {
      allCorrectAnswers[q.id] = q.answerIndex;
    }

    const report = gradeMockExam(examDeck, allCorrectAnswers, pldcBank.meta.parts, 1200);
    expect(report.totalQuestions).toBe(40);
    expect(report.correctCount).toBe(40);
    expect(report.scoreOn10).toBe(10);
    expect(report.partBreakdown.map((p) => p.code)).toEqual([
      'C1',
      'C2',
      'C3',
      'C4',
      'C5',
      'C6',
      'C7',
      'C8',
    ]);
    expect(report.partBreakdown.reduce((sum, p) => sum + p.total, 0)).toBe(40);
    expect(report.cloBreakdown.length).toBeGreaterThan(0);
    expect(report.cloBreakdown.every((c) => c.accuracyPercent === 100)).toBe(true);
  });

  it('cô lập hoàn toàn localStorage và tệp sao lưu JSON giữa PLĐC và GDH (GDH giữ nguyên khóa cũ)', () => {
    const sharedStorage = createMemoryStorage();
    const gdhKeys = getQuizStorageKeys(GDH_COURSE_CONFIG);
    const pldcKeys = getQuizStorageKeys(PLDC_COURSE_CONFIG);

    // GDH giữ nguyên 100% khóa cũ để không mất dữ liệu người học
    expect(gdhKeys.state).toBe(GDH_QUIZ_STORAGE_KEY);
    expect(gdhKeys.examSession).toBe(GDH_EXAM_SESSION_STORAGE_KEY);
    expect(pldcKeys.state).not.toBe(gdhKeys.state);
    expect(pldcKeys.examSession).not.toBe(gdhKeys.examSession);
    expect(pldcKeys.state).toContain('pldc');
    expect(pldcKeys.examSession).toContain('pldc');

    const gdhStore = createCourseQuizStore(GDH_COURSE_CONFIG, sharedStorage);
    const pldcStore = createCourseQuizStore(PLDC_COURSE_CONFIG, sharedStorage);

    // Ghi dữ liệu vào GDH
    const gdhInitial = gdhStore.loadState();
    const gdhAfter = gdhStore.recordPracticeAttempt(gdhInitial, 'gdh-001', 0, false).nextState;
    gdhStore.saveExamSession({
      schemaVersion: 1,
      questionIds: ['gdh-001'],
      optionOrders: { 'gdh-001': [0, 1, 2, 3] },
      answers: { 'gdh-001': 0 },
      flaggedIds: [],
      remainingSeconds: 2000,
      startedAt: '2026-01-01T00:00:00.000Z',
      savedAt: '2026-01-01T00:01:00.000Z',
      config: { scope: 'final-focus', hideFlagged: false, shuffleOptions: false },
    });

    // Ghi dữ liệu khác vào PLĐC
    const pldcInitial = pldcStore.loadState();
    expect(pldcInitial.preferences.scope).toBe('all');
    expect(pldcInitial.wrongQuestionIds).toEqual([]);
    expect(pldcStore.loadExamSession()).toBeNull();

    const pldcAfter = pldcStore.recordPracticeAttempt(pldcInitial, 'pldc-001', 2, false).nextState;
    pldcStore.saveExamSession({
      schemaVersion: 1,
      questionIds: ['pldc-001'],
      optionOrders: { 'pldc-001': [0, 1, 2, 3] },
      answers: { 'pldc-001': 2 },
      flaggedIds: ['pldc-001'],
      remainingSeconds: 2500,
      startedAt: '2026-01-01T00:00:00.000Z',
      savedAt: '2026-01-01T00:01:00.000Z',
      config: { scope: 'all', hideFlagged: false, shuffleOptions: false },
    });

    // Kiểm tra đọc lại hoàn toàn độc lập
    expect(gdhStore.loadState().wrongQuestionIds).toEqual(['gdh-001']);
    expect(pldcStore.loadState().wrongQuestionIds).toEqual(['pldc-001']);
    expect(gdhStore.loadExamSession()?.questionIds).toEqual(['gdh-001']);
    expect(pldcStore.loadExamSession()?.questionIds).toEqual(['pldc-001']);

    // Xóa phiên PLĐC không ảnh hưởng phiên GDH
    pldcStore.clearExamSession();
    expect(pldcStore.loadExamSession()).toBeNull();
    expect(gdhStore.loadExamSession()?.questionIds).toEqual(['gdh-001']);

    // Tệp sao lưu JSON của môn này không thể khôi phục nhầm sang môn kia
    const gdhBackupJson = gdhStore.serializeBackup(gdhAfter);
    const pldcBackupJson = pldcStore.serializeBackup(pldcAfter);

    expect(pldcStore.parseBackup(gdhBackupJson).ok).toBe(false);
    expect(gdhStore.parseBackup(pldcBackupJson).ok).toBe(false);

    const parsedPldc = pldcStore.parseBackup(pldcBackupJson);
    expect(parsedPldc.ok).toBe(true);
    if (parsedPldc.ok) {
      expect(parsedPldc.backup.app).toBe(PLDC_COURSE_CONFIG.backupAppId);
      expect(parsedPldc.backup.wrongQuestionIds).toEqual(['pldc-001']);
    }
  });

  it('hiển thị đúng giao diện PLĐC (ẩn Trọng tâm, lọc C1–C8, Bổ trợ, Thi thử A.2.1 40 câu / 45 phút)', async () => {
    render(
      <MemoryRouter>
        <GdhQuizWorkspace
          config={PLDC_COURSE_CONFIG}
          initialBank={pldcBank}
          rng={createSeededRng(77)}
        />
      </MemoryRouter>,
    );

    expect(screen.getByText('POLI1903')).toBeInTheDocument();
    expect(screen.getByText(/Ôn tập và thi thử Pháp luật đại cương/i)).toBeInTheDocument();
    expect(screen.getByTestId('mode-tab-exam')).toHaveTextContent('Thi thử A.2.1');
    expect(PLDC_COURSE_CONFIG.hasStudyGuide).toBe(false);
    expect(PLDC_COURSE_CONFIG.loadStudyGuide).toBeUndefined();
    expect(screen.queryByTestId('mode-tab-study-guide')).not.toBeInTheDocument();
    expect(screen.queryByText(/Tổng hợp kiến thức/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Tổng hợp A2\.4/i)).not.toBeInTheDocument();

    // Ẩn nút Trọng tâm (showFinalFocusFilter: false), hiển thị đầy đủ C1..C8, Tầng 1, Bổ trợ, Sổ tay sai
    expect(screen.queryByTestId('scope-filter-final-focus')).not.toBeInTheDocument();
    expect(screen.getByTestId('scope-filter-all')).toHaveTextContent('334');
    expect(screen.getByTestId('scope-filter-tier-1')).toHaveTextContent('299');
    expect(screen.getByTestId('scope-filter-supplemental-new')).toHaveTextContent('35');
    for (let i = 1; i <= 8; i += 1) {
      expect(screen.getByTestId(`scope-filter-part-${i}`)).toHaveTextContent(`C${i}`);
    }
    expect(screen.getByTestId('scope-filter-wrong-book')).toBeInTheDocument();

    // Thẻ câu hỏi hiển thị mã chương C1 và không hiện huy hiệu Trọng tâm A2.4
    const card = screen.getByTestId('gdh-quiz-question-card');
    expect(card).toHaveTextContent('C1');
    expect(card).not.toHaveTextContent('Trọng tâm A2.4');

    // Chuyển sang Thi thử A.2.1 -> đề 40 câu / đồng hồ 45:00 -> nộp bài -> báo cáo C1–C8
    fireEvent.click(screen.getByTestId('mode-tab-exam'));
    expect(await screen.findByTestId('mock-exam-timer')).toHaveTextContent('45:00');
    expect(screen.getByTestId('gdh-quiz-question-card')).toHaveTextContent('Câu 1/40');

    fireEvent.click(screen.getByTestId('submit-exam-btn'));
    fireEvent.click(screen.getByTestId('confirm-submit-exam-btn'));

    const reportPanel = await screen.findByTestId('mock-exam-report-panel');
    expect(reportPanel).toHaveTextContent('Tỉ lệ đúng theo chương (C1–C8)');
    expect(reportPanel).toHaveTextContent('Phát đề mới 40 câu');

    await waitFor(() => {
      expect(screen.getByTestId('part-breakdown-C1')).toBeInTheDocument();
      expect(screen.getByTestId('part-breakdown-C8')).toBeInTheDocument();
    });
  });

  it('PLĐC gỡ hoàn toàn UI Có cờ và chuyển câu ← / → theo bộ lọc Chưa làm / Sai', () => {
    const miniPldcBank: GdhQuizBank = {
      ...pldcBank,
      meta: { ...pldcBank.meta, totalQuestions: 4 },
      questions: pldcBank.questions.slice(0, 4),
    };

    render(
      <MemoryRouter>
        <GdhQuizWorkspace
          config={PLDC_COURSE_CONFIG}
          initialBank={miniPldcBank}
          initialMode="practice"
          initialScope="all"
        />
      </MemoryRouter>,
    );

    const mapPanel = screen.getByTestId('mock-exam-question-grid');
    expect(within(mapPanel).queryByTestId('map-filter-flagged')).not.toBeInTheDocument();
    expect(within(mapPanel).queryByText(/^Có cờ$/i)).not.toBeInTheDocument();

    const q1 = miniPldcBank.questions[0]!;
    const q2 = miniPldcBank.questions[1]!;
    const q3 = miniPldcBank.questions[2]!;
    const q4 = miniPldcBank.questions[3]!;
    const letters = ['A', 'B', 'C', 'D'] as const;
    const wrongLetterFor = (answerIndex: GdhOptionIndex) => letters[(answerIndex + 1) % 4]!;

    // Trả lời sai Q1, trả lời đúng Q2, để trống Q3 và Q4
    fireEvent.click(screen.getByTestId(`quiz-option-${wrongLetterFor(q1.answerIndex)}`));
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    fireEvent.click(screen.getByTestId(`quiz-option-${letters[q2.answerIndex]}`));

    // Lọc "Chưa làm" (Q3, Q4) khi đang đứng ở Q2 (đã làm)
    fireEvent.click(within(mapPanel).getByTestId('map-filter-unanswered'));
    expect(screen.getByTestId('prev-question-btn')).toBeDisabled();
    expect(screen.getByTestId('next-question-btn')).toBeEnabled();

    // Nhấn → nhảy tới Q3, trả lời xong Q3 rồi nhấn → tiếp sang Q4
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(screen.getByTestId('gdh-quiz-question-card')).toHaveAttribute('data-question-id', q3.id);

    fireEvent.click(screen.getByTestId(`quiz-option-${wrongLetterFor(q3.answerIndex)}`));
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(screen.getByTestId('gdh-quiz-question-card')).toHaveAttribute('data-question-id', q4.id);
    expect(screen.getByTestId('next-question-btn')).toBeDisabled();

    // Chuyển sang lọc "Sai" (Q1, Q3): đang ở Q4 -> nhấn ← về Q3, nhấn ← tiếp về Q1
    fireEvent.click(within(mapPanel).getByTestId('map-filter-wrong'));
    expect(screen.getByTestId('next-question-btn')).toBeDisabled();
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    expect(screen.getByTestId('gdh-quiz-question-card')).toHaveAttribute('data-question-id', q3.id);
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    expect(screen.getByTestId('gdh-quiz-question-card')).toHaveAttribute('data-question-id', q1.id);
    expect(screen.getByTestId('prev-question-btn')).toBeDisabled();
  });
});
