import { describe, expect, it } from 'vitest';
import {
  countQuestionsByScope,
  filterQuizQuestions,
  sampleMockExamQuestions,
  type GdhPartId,
  type GdhQuizQuestion,
} from './index';

// DỮ LIỆU KIỂM THỬ TỔNG HỢP — CHỈ PHỤC VỤ VITEST, KHÔNG PHẢI NỘI DUNG HỌC THUẬT.
function makeQuestion(id: string, part: GdhPartId, sourceExam: string): GdhQuizQuestion {
  return {
    id,
    part,
    clo: `CLO${part}`,
    isFinalFocus: part >= 2 && part <= 4,
    tier: part % 2 === 0 ? 1 : 2,
    sourceExam,
    sourceQuestion: 1,
    question: `[Dữ liệu kiểm thử] ${id}?`,
    options: ['A1', 'B1', 'C1', 'D1'],
    answerIndex: 1,
    explanation: 'Giải thích kiểm thử.',
    sourceCorrected: false,
    flagged: false,
    flaggedNote: null,
  };
}

const PARTS: readonly GdhPartId[] = [1, 2, 3, 4, 5];
const OLD = PARTS.flatMap((p) =>
  Array.from({ length: 6 }, (_, i) => makeQuestion(`old-${p}-${i}`, p, 'TEST-EXAM-01')),
);
const NEW = PARTS.flatMap((p) =>
  Array.from({ length: 4 }, (_, i) => makeQuestion(`new-${p}-${i}`, p, 'Bổ trợ (kiểm thử)')),
);
const ALL = [...OLD, ...NEW];

function seeded(seed = 42): () => number {
  let s = seed >>> 0;
  return () => {
    s = (1664525 * s + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

describe('Phạm vi "Bổ trợ" (supplemental-new)', () => {
  it('chỉ trả về câu có sourceExam bắt đầu bằng "Bổ trợ"', () => {
    const result = filterQuizQuestions(ALL, { scope: 'supplemental-new', hideFlagged: false });
    expect(result).toHaveLength(NEW.length);
    expect(result.every((q) => q.sourceExam.startsWith('Bổ trợ'))).toBe(true);
  });

  it('đếm số câu động từ danh sách', () => {
    expect(countQuestionsByScope(ALL, false)['supplemental-new']).toBe(NEW.length);
    expect(countQuestionsByScope(OLD, false)['supplemental-new']).toBe(0);
  });

  it('thi thử không lọt câu ngoài phạm vi và cân bằng theo 5 chương', () => {
    const exam = sampleMockExamQuestions(
      ALL,
      {
        scope: 'supplemental-new',
        hideFlagged: false,
        shuffleQuestions: false,
        shuffleOptions: false,
      },
      [],
      10,
      seeded(),
    );
    expect(exam).toHaveLength(10);
    expect(exam.every((q) => q.sourceExam.startsWith('Bổ trợ'))).toBe(true);
    for (const p of PARTS) {
      expect(exam.filter((q) => q.part === p)).toHaveLength(2);
    }
  });
});
