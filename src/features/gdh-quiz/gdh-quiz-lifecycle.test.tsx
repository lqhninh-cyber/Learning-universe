import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  addQuestionsToWrongBook,
  applyProgressBackup,
  clearExamSession,
  createDefaultQuizPersistedState,
  DEFAULT_GDH_PARTS,
  filterReviewItems,
  findWeakestKey,
  GDH_EXAM_SESSION_STORAGE_KEY,
  GdhQuizWorkspace,
  gradeMockExam,
  loadExamSession,
  parseProgressBackup,
  preparePracticeDeck,
  restoreExamDeck,
  sampleMockExamQuestions,
  saveExamSession,
  serializeProgressBackup,
  type ExamSessionSnapshot,
  type GdhOptionIndex,
  type GdhOptionOrder,
  type GdhPartId,
  type GdhQuizBank,
  type GdhQuizQuestion,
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

function makeQuestion(
  id: string,
  part: GdhPartId,
  answerIndex: GdhOptionIndex = 1,
): GdhQuizQuestion {
  return {
    id,
    part,
    clo: `CLO${part + 2}`,
    isFinalFocus: part === 2 || part === 3 || part === 4,
    tier: 1,
    sourceExam: 'TEST-EXAM',
    sourceQuestion: 1,
    question: `[Dữ liệu kiểm thử] Câu ${id}?`,
    options: ['Nhiễu 0', 'Nhiễu 1', 'Nhiễu 2', 'Nhiễu 3'].map((text, idx) =>
      idx === answerIndex ? 'ĐÚNG' : text,
    ) as unknown as GdhQuizQuestion['options'],
    answerIndex,
    explanation: `Giải thích kiểm thử ${id}.`,
    sourceCorrected: false,
    flagged: false,
    flaggedNote: null,
  };
}

function makeBank(questions: readonly GdhQuizQuestion[]): GdhQuizBank {
  return {
    meta: {
      courseCode: 'EDUC2802',
      courseName: 'Giáo dục học (Fixture Kiểm thử)',
      institution: 'HCMUE',
      version: '1.0.0-test',
      totalQuestions: questions.length,
      tier1Count: questions.length,
      tier2Count: 0,
      finalFocusCount: questions.filter((q) => q.isFinalFocus).length,
      flaggedCount: 0,
      correctedFromSourceCount: 0,
      parts: DEFAULT_GDH_PARTS,
    },
    questions,
  };
}

function makePool(spec: ReadonlyArray<{ part: GdhPartId; count: number }>): GdhQuizQuestion[] {
  const pool: GdhQuizQuestion[] = [];
  for (const { part, count } of spec) {
    for (let i = 1; i <= count; i += 1) {
      pool.push(makeQuestion(`LC-P${part}-${i}`, part, (i % 4) as GdhOptionIndex));
    }
  }
  return pool;
}

describe('Bốc đề thi thử cân bằng theo ma trận chuyên đề', () => {
  it('phân bổ 50 câu theo tỉ lệ thực tế giữa ND1–ND5 trong bộ lọc "Tất cả" và giữ đúng answerIndex sau xáo', () => {
    const pool = makePool([
      { part: 1, count: 40 },
      { part: 2, count: 60 },
      { part: 3, count: 50 },
      { part: 4, count: 30 },
      { part: 5, count: 20 },
    ]);

    const sampled = sampleMockExamQuestions(
      pool,
      { scope: 'all', hideFlagged: false, shuffleQuestions: true, shuffleOptions: true },
      [],
      50,
      createSeededRng(11),
    );

    expect(sampled).toHaveLength(50);
    expect(new Set(sampled.map((q) => q.id)).size).toBe(50);

    const expected: Record<1 | 2 | 3 | 4 | 5, number> = { 1: 10, 2: 15, 3: 12.5, 4: 7.5, 5: 5 };
    for (const part of [1, 2, 3, 4, 5] as const) {
      const got = sampled.filter((q) => q.part === part).length;
      expect(Math.abs(got - expected[part])).toBeLessThanOrEqual(0.5);
    }

    for (const q of sampled) {
      expect(q.options[q.answerIndex]).toBe('ĐÚNG');
    }
  });

  it('chỉ phân bổ cho các chuyên đề có mặt trong bộ lọc đang chọn', () => {
    const pool = makePool([
      { part: 1, count: 40 },
      { part: 2, count: 30 },
      { part: 5, count: 30 },
    ]);
    const sampled = sampleMockExamQuestions(
      pool,
      { scope: 'part-2', hideFlagged: false, shuffleQuestions: false, shuffleOptions: false },
      [],
      20,
      createSeededRng(5),
    );
    expect(sampled).toHaveLength(20);
    expect(sampled.every((q) => q.part === 2)).toBe(true);
  });

  it('Luyện tập "câu sai lên đầu" đẩy Sổ tay câu sai lên trước và giữ thứ tự tương đối', () => {
    const pool = makePool([{ part: 2, count: 6 }]);
    const deck = preparePracticeDeck(
      pool,
      {
        scope: 'all',
        hideFlagged: false,
        shuffleQuestions: false,
        shuffleOptions: false,
        wrongFirst: true,
      },
      ['LC-P2-5', 'LC-P2-2'],
    );
    expect(deck.map((q) => q.id)).toEqual([
      'LC-P2-2',
      'LC-P2-5',
      'LC-P2-1',
      'LC-P2-3',
      'LC-P2-4',
      'LC-P2-6',
    ]);
  });
});

describe('Lưu và khôi phục phiên thi đang làm', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  const buildSession = (deckIds: string[], orders: Record<string, GdhOptionOrder>) => {
    const session: ExamSessionSnapshot = {
      schemaVersion: 1,
      questionIds: deckIds,
      optionOrders: orders,
      answers: { [deckIds[0]!]: 2 },
      flaggedIds: [deckIds[1]!],
      remainingSeconds: 1234,
      startedAt: '2026-12-18T05:00:00.000Z',
      savedAt: '2026-12-18T05:10:00.000Z',
      config: { scope: 'all', hideFlagged: false, shuffleOptions: true },
    };
    return session;
  };

  it('ghi rồi đọc lại đúng nguyên trạng và dựng lại bộ đề với đúng ánh xạ đáp án', () => {
    const pool = makePool([
      { part: 2, count: 8 },
      { part: 3, count: 8 },
    ]);
    const deck = sampleMockExamQuestions(
      pool,
      { scope: 'all', hideFlagged: false, shuffleQuestions: true, shuffleOptions: true },
      [],
      10,
      createSeededRng(99),
    );
    const orders = Object.fromEntries(deck.map((q) => [q.id, q.optionOrder]));
    saveExamSession(
      buildSession(
        deck.map((q) => q.id),
        orders,
      ),
    );

    const loaded = loadExamSession();
    expect(loaded).not.toBeNull();
    expect(loaded?.remainingSeconds).toBe(1234);
    expect(loaded?.flaggedIds).toEqual([deck[1]!.id]);
    expect(loaded?.answers[deck[0]!.id]).toBe(2);

    const restored = restoreExamDeck(pool, loaded!);
    expect(restored).not.toBeNull();
    expect(restored!.map((q) => q.id)).toEqual(deck.map((q) => q.id));
    restored!.forEach((q, idx) => {
      expect(q.options).toEqual(deck[idx]!.options);
      expect(q.answerIndex).toBe(deck[idx]!.answerIndex);
      expect(q.options[q.answerIndex]).toBe('ĐÚNG');
    });

    clearExamSession();
    expect(loadExamSession()).toBeNull();
  });

  it('từ chối phiên hỏng hoặc hết giờ, và bỏ phiên khi ngân hàng thiếu câu', () => {
    window.localStorage.setItem(GDH_EXAM_SESSION_STORAGE_KEY, '{hỏng');
    expect(loadExamSession()).toBeNull();

    const pool = makePool([{ part: 2, count: 3 }]);
    const ids = pool.map((q) => q.id);
    const orders = Object.fromEntries(ids.map((id) => [id, [0, 1, 2, 3] as GdhOptionOrder]));

    saveExamSession({ ...buildSession(ids, orders), remainingSeconds: 0 });
    expect(loadExamSession()).toBeNull();

    saveExamSession({
      ...buildSession(ids, { ...orders, [ids[0]!]: [0, 0, 1, 2] as unknown as GdhOptionOrder }),
    });
    expect(loadExamSession()).toBeNull();

    saveExamSession(
      buildSession([...ids, 'KHONG-TON-TAI'], { ...orders, 'KHONG-TON-TAI': [0, 1, 2, 3] }),
    );
    const loaded = loadExamSession();
    expect(loaded).not.toBeNull();
    expect(restoreExamDeck(pool, loaded!)).toBeNull();
  });

  it('giao diện hiện Làm tiếp / Hủy phiên cũ và khôi phục đáp án, cờ, đồng hồ cảnh báo dưới 05:00', () => {
    const pool = makePool([
      { part: 2, count: 3 },
      { part: 3, count: 3 },
    ]);
    const ids = pool.map((q) => q.id);
    const orders = Object.fromEntries(ids.map((id) => [id, [0, 1, 2, 3] as GdhOptionOrder]));
    saveExamSession({
      ...buildSession(ids, orders),
      remainingSeconds: 250,
      config: { scope: 'all', hideFlagged: false, shuffleOptions: false },
    });

    render(
      <MemoryRouter>
        <GdhQuizWorkspace initialBank={makeBank(pool)} initialMode="exam" initialScope="all" />
      </MemoryRouter>,
    );

    expect(screen.getByTestId('resume-session-banner')).toBeInTheDocument();
    expect(screen.queryByTestId('mock-exam-timer')).not.toBeInTheDocument();

    fireEvent.click(screen.getByTestId('resume-session-btn'));

    expect(screen.queryByTestId('resume-session-banner')).not.toBeInTheDocument();
    const timer = screen.getByTestId('mock-exam-timer');
    expect(timer).toHaveTextContent('04:10');
    expect(timer).toHaveAttribute('data-warning', 'true');
    expect(screen.getByTestId('exam-grid-cell-1')).toHaveAttribute(
      'aria-label',
      expect.stringContaining('đã làm'),
    );
    expect(screen.getByTestId('exam-grid-cell-2')).toHaveAttribute(
      'aria-label',
      expect.stringContaining('có cờ'),
    );
  });

  it('Hủy phiên cũ xóa phiên đã lưu và phát đề mới đồng hồ 45:00', () => {
    const pool = makePool([{ part: 2, count: 3 }]);
    const ids = pool.map((q) => q.id);
    const orders = Object.fromEntries(ids.map((id) => [id, [0, 1, 2, 3] as GdhOptionOrder]));
    saveExamSession(buildSession(ids, orders));

    render(
      <MemoryRouter>
        <GdhQuizWorkspace
          initialBank={makeBank(pool)}
          initialMode="exam"
          initialScope="all"
          rng={createSeededRng(3)}
        />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByTestId('discard-session-btn'));
    expect(screen.queryByTestId('resume-session-banner')).not.toBeInTheDocument();
    expect(screen.getByTestId('mock-exam-timer')).toHaveTextContent('45:00');
  });
});

describe('Xem lại thi thử: nhóm "Đúng nhưng có cờ"', () => {
  it('tách đúng nhóm câu đoán may (đúng nhưng đã cắm cờ), câu sai, bỏ trống và có cờ', () => {
    const questions = [
      makeQuestion('R1', 2, 0),
      makeQuestion('R2', 2, 1),
      makeQuestion('R3', 3, 2),
      makeQuestion('R4', 3, 3),
    ];
    const report = gradeMockExam(questions, { R1: 0, R2: 3, R3: 2 });
    const flagged = new Set(['R1', 'R2', 'R4']);

    expect(filterReviewItems(report.items, flagged, 'all')).toEqual([0, 1, 2, 3]);
    expect(filterReviewItems(report.items, flagged, 'wrong')).toEqual([1]);
    expect(filterReviewItems(report.items, flagged, 'unanswered')).toEqual([3]);
    expect(filterReviewItems(report.items, flagged, 'flagged')).toEqual([0, 1, 3]);
    expect(filterReviewItems(report.items, flagged, 'correct-flagged')).toEqual([0]);
  });

  it('chuyên đề yếu nhất chỉ được làm nổi bật khi có chênh lệch rõ', () => {
    const items = [
      { code: 'ND2', total: 10, accuracyPercent: 80 },
      { code: 'ND3', total: 10, accuracyPercent: 40 },
      { code: 'ND4', total: 0, accuracyPercent: 0 },
    ];
    expect(findWeakestKey(items, (i) => i.code)).toBe('ND3');
    expect(findWeakestKey(items.slice(0, 1), (i) => i.code)).toBeNull();
    expect(
      findWeakestKey(
        [
          { code: 'A', total: 5, accuracyPercent: 60 },
          { code: 'B', total: 5, accuracyPercent: 60 },
        ],
        (i) => i.code,
      ),
    ).toBeNull();
  });
});

describe('Xuất / Nhập tiến độ JSON', () => {
  it('xuất gọn, nhập lại hợp lệ và ghi đè đúng phần tiến độ', () => {
    let state = createDefaultQuizPersistedState();
    state = addQuestionsToWrongBook(state, ['Q-1', 'Q-2', 'Q-1']);
    expect(state.wrongQuestionIds).toEqual(['Q-1', 'Q-2']);
    expect(state.wrongRecoveryStreaks).toEqual({ 'Q-1': 0, 'Q-2': 0 });

    const text = serializeProgressBackup({
      ...state,
      practiceAnswers: { 'Q-1': { selectedOption: 2, isCorrect: false, updatedAt: '2026-12-18' } },
    });
    expect(text).not.toContain('\n');

    const parsed = parseProgressBackup(text);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.backup.wrongQuestionIds).toEqual(['Q-1', 'Q-2']);

    const applied = applyProgressBackup(createDefaultQuizPersistedState(), parsed.backup);
    expect(applied.wrongQuestionIds).toEqual(['Q-1', 'Q-2']);
    expect(applied.practiceAnswers['Q-1']?.selectedOption).toBe(2);
    expect(applied.preferences).toEqual(createDefaultQuizPersistedState().preferences);
  });

  it('từ chối tệp sai định dạng trước khi ghi đè và làm sạch phần tử sai kiểu', () => {
    expect(parseProgressBackup('không phải json').ok).toBe(false);
    expect(parseProgressBackup('[]').ok).toBe(false);
    expect(parseProgressBackup(JSON.stringify({ app: 'khac', schemaVersion: 1 })).ok).toBe(false);

    const base = {
      app: 'learning-universe-gdh-quiz',
      schemaVersion: 1,
      wrongQuestionIds: ['A'],
      practiceAnswers: {},
      mockExamHistory: [],
    };
    expect(parseProgressBackup(JSON.stringify({ ...base, schemaVersion: 2 })).ok).toBe(false);
    expect(parseProgressBackup(JSON.stringify({ ...base, wrongQuestionIds: 'A' })).ok).toBe(false);
    expect(parseProgressBackup(JSON.stringify({ ...base, mockExamHistory: null })).ok).toBe(false);

    const cleaned = parseProgressBackup(
      JSON.stringify({ ...base, wrongQuestionIds: ['A', 5, '', 'A'], practiceAnswers: { X: 1 } }),
    );
    expect(cleaned.ok).toBe(true);
    if (cleaned.ok) {
      expect(cleaned.backup.wrongQuestionIds).toEqual(['A']);
      expect(cleaned.backup.practiceAnswers).toEqual({});
    }
  });
});
