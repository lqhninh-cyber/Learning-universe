import {
  PLDC_CHAPTER_SUMMARIES,
  type QuizCourseChapterSummary,
} from '@/data/curriculumMetadata';
import { PLDC_COURSE_CONFIG } from '@/features/gdh-quiz/quizCourses';
import { ROUTES } from '@/shared/config/routes';
import { matchesVietnameseQuery } from '@/shared/lib/vietnamese';

export type QuizOnlyBranch = 'math' | 'pedagogy';

export interface QuizOnlyCourse {
  readonly id: string;
  readonly slug: string;
  readonly shortCode: string;
  readonly title: string;
  readonly courseCode: string;
  readonly categoryLabel: string;
  readonly branch: QuizOnlyBranch;
  readonly description: string;
  readonly quizPath: string;
  readonly questionCount: number;
  readonly partCount: number;
  readonly mockExamQuestionCount: number;
  readonly mockExamMinutes: number;
  readonly mockExamLabel: string;
  readonly chapters: readonly QuizCourseChapterSummary[];
}

/**
 * Học phần chính thức vận hành trên hệ thống ngân hàng trắc nghiệm (chưa có bài giảng MDX),
 * hiển thị ngang hàng trong lưới học phần chính và dẫn thẳng tới trang luyện tập / thi thử.
 */
export const QUIZ_ONLY_COURSES: readonly QuizOnlyCourse[] = [
  {
    id: PLDC_COURSE_CONFIG.courseId,
    slug: 'phap-luat-dai-cuong',
    shortCode: 'PLĐC',
    title: PLDC_COURSE_CONFIG.title,
    courseCode: PLDC_COURSE_CONFIG.courseCode,
    categoryLabel: 'Lý luận đại cương · Pháp luật',
    branch: 'pedagogy',
    description:
      'Hệ thống câu hỏi trắc nghiệm bao phủ 8 chương (C1–C8), hỗ trợ luyện tập theo chương, Sổ tay câu sai và thi thử chuẩn A.2.1.',
    quizPath: ROUTES.pldcQuiz,
    questionCount: PLDC_COURSE_CONFIG.bankSummary.totalQuestions,
    partCount: PLDC_COURSE_CONFIG.bankSummary.partCount,
    mockExamQuestionCount: PLDC_COURSE_CONFIG.mockExamConfig.questionCount,
    mockExamMinutes: PLDC_COURSE_CONFIG.mockExamConfig.durationMinutes,
    mockExamLabel: PLDC_COURSE_CONFIG.mockExamConfig.label,
    chapters: PLDC_CHAPTER_SUMMARIES,
  },
];

export function filterQuizOnlyCourses(
  activeBranch: 'all' | QuizOnlyBranch,
  query: string,
): readonly QuizOnlyCourse[] {
  return QUIZ_ONLY_COURSES.filter((course) => {
    if (activeBranch !== 'all' && course.branch !== activeBranch) return false;
    if (query.trim().length === 0) return true;
    const chapterText = course.chapters.map((ch) => `${ch.code} ${ch.title}`).join(' ');
    return matchesVietnameseQuery(
      `${course.title} ${course.shortCode} ${course.courseCode} ${course.categoryLabel} trắc nghiệm ôn tập ${course.description} ${chapterText}`,
      query,
    );
  });
}
