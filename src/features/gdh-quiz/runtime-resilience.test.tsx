import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { getCurriculumSource, getLessonClos } from '@/data/curriculumMetadata';
import { GdhQuizWorkspace } from './GdhQuizWorkspace';
import { GdhStudyGuide } from './GdhStudyGuide';
import { normalizeMapFilter } from './QuestionMapPanel';
import { createCourseQuizStore } from './quizCourseStore';
import { GDH_COURSE_CONFIG, getQuizStorageKeys, PLDC_COURSE_CONFIG } from './quizCourses';
import { getScopeLabel } from './quizEngine';
import { GDH_QUIZ_STORAGE_KEY, loadGdhQuizState } from './quizStorage';
import { parseStudyGuideData } from './studyGuideParser';
import type { GdhQuizBank, StudyGuideData } from './types';

const MINIMAL_BANK: GdhQuizBank = {
  meta: {
    courseCode: 'EDUC2802',
    courseName: 'Giáo dục học',
    institution: 'HCMUE',
    version: '1.0',
    totalQuestions: 1,
    tier1Count: 1,
    tier2Count: 0,
    finalFocusCount: 1,
    correctedFromSourceCount: 0,
    parts: [
      {
        id: 2,
        code: 'ND2',
        title: 'Những vấn đề chung',
        clo: undefined as unknown as readonly string[],
        isFinalFocus: true,
        count: 1,
      },
    ],
  },
  questions: [
    {
      id: 'gdh-test-1',
      part: 2,
      clo: undefined as unknown as string,
      isFinalFocus: true,
      tier: 1,
      sourceExam: undefined as unknown as string,
      sourceQuestion: 1,
      question: 'Câu hỏi kiểm thử độ bền runtime?',
      options: ['Phương án A', 'Phương án B', 'Phương án C', 'Phương án D'],
      answerIndex: 0,
      explanation: 'Giải thích chuẩn.',
      sourceCorrected: false,
    },
  ],
};

describe('Runtime resilience: localStorage cũ/hỏng & dữ liệu thiếu trường tùy chọn', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('tự động fallback an toàn khi localStorage chứa bộ lọc "flagged" cũ, JSON hỏng hoặc lịch sử thi thiếu trường', () => {
    expect(normalizeMapFilter('flagged')).toBe('all');
    expect(normalizeMapFilter(undefined)).toBe('all');
    expect(getScopeLabel(undefined as unknown as 'all')).toBe('Tất cả ngân hàng');

    window.localStorage.setItem(GDH_QUIZ_STORAGE_KEY, '{corrupt-json');
    const fromCorrupt = loadGdhQuizState();
    expect(fromCorrupt.preferences.scope).toBe('final-focus');
    expect(fromCorrupt.mockExamHistory).toEqual([]);

    window.localStorage.setItem(
      GDH_QUIZ_STORAGE_KEY,
      JSON.stringify({
        schemaVersion: 1,
        preferences: {
          lastMode: 'legacy-mode',
          scope: 'flagged',
        },
        mockExamHistory: [
          {
            id: 'legacy-exam-1',
            scoreOn10: 8.5,
            totalQuestions: 50,
            scope: 'flagged',
          },
          {
            id: 'broken-exam-nan',
            scoreOn10: Number.NaN,
            totalQuestions: 50,
          },
        ],
      }),
    );

    const sanitized = loadGdhQuizState();
    expect(sanitized.preferences.lastMode).toBe('practice');
    expect(sanitized.preferences.scope).toBe('final-focus');
    expect(sanitized.mockExamHistory).toHaveLength(1);
    expect(sanitized.mockExamHistory[0]?.scope).toBe('all');
    expect(sanitized.mockExamHistory[0]?.durationSecondsUsed).toBe(0);
    expect(sanitized.mockExamHistory[0]?.partBreakdown).toEqual([]);
  });

  it('khôi phục an toàn trạng thái PLĐC khi localStorage chứa scope/mode không thuộc học phần', () => {
    const pldcKeys = getQuizStorageKeys(PLDC_COURSE_CONFIG);
    window.localStorage.setItem(
      pldcKeys.state,
      JSON.stringify({
        schemaVersion: 1,
        preferences: {
          lastMode: 'study-guide',
          scope: 'final-focus',
        },
      }),
    );

    const pldcStore = createCourseQuizStore(PLDC_COURSE_CONFIG);
    const loaded = pldcStore.loadState();
    expect(loaded.preferences.lastMode).toBe('practice');
    expect(loaded.preferences.scope).toBe('all');
  });

  it('render GdhQuizWorkspace không sập khi localStorage hỏng và metadata câu hỏi thiếu clo/sourceExam', () => {
    window.localStorage.setItem(GDH_QUIZ_STORAGE_KEY, 'not-json!!!');

    render(
      <MemoryRouter>
        <GdhQuizWorkspace initialBank={MINIMAL_BANK} config={GDH_COURSE_CONFIG} />
      </MemoryRouter>,
    );

    expect(screen.getByTestId('gdh-quiz-workspace')).toBeInTheDocument();
    expect(screen.getByText('Câu hỏi kiểm thử độ bền runtime?')).toBeInTheDocument();
  });

  it('parseStudyGuideData và GdhStudyGuide chịu lỗi tốt khi thiếu clo, relatedIds, table hoặc isFinalFocus', () => {
    const partialGuide = {
      meta: {
        courseCode: 'EDUC2802',
        courseName: 'Giáo dục học',
        institution: 'HCMUE',
        examCode: '',
        examTitle: 'Tổng hợp',
        examWeight: '50%',
        cloFocus: [],
        version: '1.0',
        totalParts: 1,
        totalFinalQuestions: 10,
        markupHint: '',
      },
      parts: [
        {
          part: 2,
          code: 'ND2',
          title: 'Phần kiểm thử thiếu trường',
          clo: undefined,
          isFinalFocus: undefined,
          questionCount: 10,
          summary: 'Tóm tắt kiểm thử',
          sections: [
            {
              id: 'sec-1',
              title: 'Mục 1',
              sourceRef: 'Nguồn kiểm thử',
              bullets: ['Ý chính {{từ khóa}}'],
              table: undefined,
              traps: [
                {
                  title: 'Bẫy kiểm thử',
                  detail: 'Chi tiết {{bẫy}}',
                  relatedIds: undefined,
                },
              ],
            },
          ],
        },
      ],
    } as unknown as StudyGuideData;

    const parsed = parseStudyGuideData(partialGuide);
    expect(parsed).toHaveLength(1);
    expect(parsed[0]?.clo).toEqual([]);
    expect(parsed[0]?.isFinalFocus).toBe(false);
    expect(parsed[0]?.sections[0]?.traps[0]?.relatedIds).toEqual([]);

    render(
      <GdhStudyGuide
        studyGuide={partialGuide}
        onPracticePart={() => undefined}
        onJumpToQuestion={() => undefined}
      />,
    );

    expect(screen.getByTestId('gdh-study-guide')).toBeInTheDocument();
    expect(screen.getByText('Phần kiểm thử thiếu trường')).toBeInTheDocument();
  });

  it('curriculumMetadata xử lý an toàn slug/tags bất thường', () => {
    expect(getCurriculumSource('')).toBeTruthy();
    expect(getLessonClos(undefined, 'phap-luat-dai-cuong').length).toBeGreaterThan(0);
    expect(getLessonClos(['CLO1: Kiến thức nền'], 'unknown-slug')).toHaveLength(1);
  });
});
