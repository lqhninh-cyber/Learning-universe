import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it } from 'vitest';
import { GdhQuizWorkspace } from './GdhQuizWorkspace';
import { GdhStudyGuide } from './GdhStudyGuide';
import { PLDC_COURSE_CONFIG } from './quizCourses';
import {
  __resetQuizKatexCacheForTest,
  hasQuizMathSyntax,
  QuizMathText,
  splitQuizMathSegments,
} from './QuizMathText';
import { QuizQuestionCard } from './QuizQuestionCard';
import type { GdhQuizBank, PreparedQuizQuestion, StudyGuideData } from './types';

const QUIZ_UI_SOURCES = import.meta.glob<string>(['./*.tsx', '!./*.test.tsx'], {
  query: '?raw',
  import: 'default',
  eager: true,
});

function makePreparedMathQuestion(
  overrides: Partial<PreparedQuizQuestion> = {},
): PreparedQuizQuestion {
  return {
    id: overrides.id ?? 'math-q-1',
    part: overrides.part ?? 1,
    clo: overrides.clo ?? 'CLO1',
    isFinalFocus: overrides.isFinalFocus ?? true,
    tier: overrides.tier ?? 1,
    sourceExam: overrides.sourceExam ?? 'TEST-MATH',
    sourceQuestion: overrides.sourceQuestion ?? 1,
    question: overrides.question ?? 'Tính tích phân $$\\int_0^1 x\\,dx$$ với hàm $f(x) = x^2 + 1$.',
    options: overrides.options ?? [
      'Giá trị là $\\frac{1}{2}$',
      'Chi phí là $50 mỗi tháng',
      'Nghiệm $x = 1$',
      'Biểu thức $x^2 + 1$',
    ],
    answerIndex: overrides.answerIndex ?? 0,
    originalAnswerIndex: overrides.originalAnswerIndex ?? 0,
    optionOrder: overrides.optionOrder ?? [0, 1, 2, 3],
    isOptionsShuffled: overrides.isOptionsShuffled ?? false,
    explanation:
      overrides.explanation ??
      'Vì nguyên hàm của $x$ là $\\frac{x^2}{2}$ nên $$\\int_0^1 x\\,dx = \\frac{1}{2}$$.',
    sourceCorrected: false,
    flagged: false,
    flaggedNote: null,
  };
}

describe('QuizMathText & Lazy KaTeX — Fast path thuần text, tránh nhận nhầm tiền tệ và render công thức động', () => {
  afterEach(() => {
    cleanup();
    __resetQuizKatexCacheForTest();
  });

  it('nhận diện chính xác công thức $...$ / $$...$$ và bỏ qua tiền tệ ($50, $50-$100) hay khoảng trắng sát dấu $', () => {
    expect(hasQuizMathSyntax('Câu hỏi thuần tiếng Việt không có công thức.')).toBe(false);
    expect(hasQuizMathSyntax('Học phí là $50 mỗi tháng.')).toBe(false);
    expect(hasQuizMathSyntax('Giá dao động từ $50 đến $100 hoặc $50-$100.')).toBe(false);
    expect(hasQuizMathSyntax('Khoảng trắng $ 5 + 5 $ không phải công thức.')).toBe(false);
    expect(hasQuizMathSyntax('Ký hiệu \\$x\\$ đã được escape.')).toBe(false);

    expect(hasQuizMathSyntax('Tính giá trị $x^2 + 1$ tại $x = 2$.')).toBe(true);
    expect(hasQuizMathSyntax('Tích phân $$\\int_0^1 x\\,dx$$ bằng 1/2.')).toBe(true);

    // Chuỗi trộn tiền tệ $50 và biến toán học $x$ chỉ parse đúng $x$
    expect(splitQuizMathSegments('Giá $50 và biến $x$')).toEqual([
      { type: 'text', value: 'Giá $50 và biến ' },
      { type: 'math', expr: 'x', raw: '$x$', display: false },
    ]);
  });

  it('render đồng bộ chuỗi thường và tiền tệ $50 mà không tạo phần tử .katex', () => {
    const { container } = render(<QuizMathText text="Giá sách $50 và không có công thức." />);
    expect(container.textContent).toBe('Giá sách $50 và không có công thức.');
    expect(container.querySelector('.katex')).toBeNull();
  });

  it('render lazy inline $x^2 + 1$ và block $$\\int_0^1 x\\,dx$$ thành HTML KaTeX (.katex) trong QuizQuestionCard', async () => {
    const mathQuestion = makePreparedMathQuestion();

    const { container } = render(
      <QuizQuestionCard
        question={mathQuestion}
        questionNumber={1}
        totalQuestions={5}
        selectedOption={0}
        revealAnswer
        canSelect={false}
        onSelectOption={() => undefined}
        parts={[
          { id: 1, code: 'C1', title: 'Giải tích', clo: ['CLO1'], count: 5, isFinalFocus: true },
        ]}
      />,
    );

    await waitFor(() => {
      expect(container.querySelectorAll('.katex').length).toBeGreaterThanOrEqual(4);
      expect(container.querySelectorAll('.katex-display').length).toBeGreaterThanOrEqual(2);
    });

    // Phương án B chứa tiền tệ "$50" vẫn giữ nguyên text thường, không tạo .katex
    const optionB = screen.getByTestId('quiz-option-B');
    expect(optionB).toHaveTextContent('Chi phí là $50 mỗi tháng');
    expect(optionB.querySelector('.katex')).toBeNull();
  });

  it('xử lý an toàn công thức LaTeX lỗi cú pháp mà không làm crash component', async () => {
    const { container } = render(
      <QuizMathText text="Biểu thức lỗi $\\invalidcmd{\\frac{1}$ vẫn hiển thị an toàn." />,
    );

    await waitFor(() => {
      expect(container.querySelector('.katex-error, .katex')).not.toBeNull();
    });
    expect(container.textContent).toContain('Biểu thức lỗi');
    expect(container.textContent).toContain('vẫn hiển thị an toàn.');
  });
});

describe('Chuẩn hóa đa môn — Không rò rỉ nhãn A2.4 và không còn mã màu đỏ GDH cứng trong src/features/gdh-quiz/*.tsx', () => {
  afterEach(() => {
    cleanup();
    window.localStorage.clear();
  });

  it('giao diện PLĐC gắn data-subject="phap-luat-dai-cuong" và không rò rỉ chuỗi A2.4 ở trạng thái rỗng/luyện tập', () => {
    const miniPldcBank: GdhQuizBank = {
      meta: {
        courseCode: 'POLI1903',
        courseName: 'Pháp luật đại cương',
        institution: 'HCMUE',
        version: '1.0.0-test',
        totalQuestions: 1,
        tier1Count: 1,
        tier2Count: 0,
        finalFocusCount: 1,
        flaggedCount: 0,
        correctedFromSourceCount: 0,
        parts: [
          { id: 1, code: 'C1', title: 'Chương 1', clo: ['CLO1'], count: 1, isFinalFocus: true },
        ],
      },
      questions: [
        {
          id: 'pldc-test-1',
          part: 1,
          clo: 'CLO1',
          isFinalFocus: true,
          tier: 1,
          sourceExam: 'TEST',
          sourceQuestion: 1,
          question: 'Nội dung câu hỏi PLĐC?',
          options: ['Đáp án A', 'Đáp án B', 'Đáp án C', 'Đáp án D'],
          answerIndex: 0,
          explanation: 'Giải thích PLĐC.',
          sourceCorrected: false,
          flagged: false,
          flaggedNote: null,
        },
      ],
    };

    const { container } = render(
      <MemoryRouter>
        <GdhQuizWorkspace
          config={PLDC_COURSE_CONFIG}
          initialBank={miniPldcBank}
          initialMode="practice"
          initialScope="all"
        />
      </MemoryRouter>,
    );

    const workspace = screen.getByTestId('gdh-quiz-workspace');
    expect(workspace).toHaveAttribute('data-subject', 'phap-luat-dai-cuong');
    expect(container.textContent).not.toContain('A2.4');

    // Chuyển sang Sổ tay sai (trạng thái rỗng) -> nút CTA không được chứa "A2.4"
    fireEvent.click(screen.getByTestId('scope-filter-wrong-book'));
    expect(screen.getByTestId('practice-empty-state')).toBeInTheDocument();
    expect(container.textContent).not.toContain('A2.4');
  });

  it('GdhStudyGuide không fallback về chuỗi A2.4 khi tài liệu không khai báo examCode', () => {
    const genericGuide: StudyGuideData = {
      meta: {
        courseCode: 'MATH101',
        courseName: 'Giải tích 1',
        institution: 'HCMUE',
        examCode: '',
        examTitle: 'Đánh giá cuối kỳ',
        examWeight: '60%',
        cloFocus: ['CLO1'],
        version: '1.0.0',
        totalParts: 1,
        totalFinalQuestions: 10,
        totalQuestions: 10,
        markupHint: 'Dùng {{từ khóa}} để đánh dấu.',
      },
      parts: [
        {
          part: 1,
          code: 'C1',
          title: 'Giới hạn hàm số',
          clo: ['CLO1'],
          isFinalFocus: true,
          questionCount: 10,
          summary: 'Tóm tắt chương 1',
          sections: [
            {
              id: 'c1-1',
              title: 'Định nghĩa giới hạn',
              sourceRef: 'Chương 1',
              bullets: ['Tính {{liên tục}} của hàm số'],
              traps: [],
            },
          ],
        },
      ],
    };

    const { container } = render(
      <GdhStudyGuide
        studyGuide={genericGuide}
        onPracticePart={() => undefined}
        onJumpToQuestion={() => undefined}
      />,
    );

    expect(screen.getByTestId('study-guide-focus-badge-1')).toHaveTextContent('Trọng tâm cuối kỳ');
    expect(container.textContent).not.toContain('A2.4');
  });

  it('toàn bộ tệp UI src/features/gdh-quiz/*.tsx không còn chứa mã hex đỏ GDH cứng', () => {
    const legacyGdhHexPattern = new RegExp(['#', '8F3D35'].join(''), 'i');
    const entries = Object.entries(QUIZ_UI_SOURCES);

    expect(entries.length).toBeGreaterThanOrEqual(6);

    for (const [file, content] of entries) {
      expect(content, `Tệp ${file} vẫn còn mã màu đỏ GDH cứng`).not.toMatch(legacyGdhHexPattern);
    }
  });
});
