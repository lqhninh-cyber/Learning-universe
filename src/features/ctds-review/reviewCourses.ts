import type { SubjectThemeId } from '@/shared/theme/subject-themes';
import type { CourseReviewGuideData } from './types';

export interface ReviewCourseConfig {
  readonly courseId: string;
  readonly subjectSlug: string;
  readonly slugs: readonly string[];
  readonly courseCode: string;
  readonly title: string;
  readonly themeSlug: SubjectThemeId;
  readonly storageKey: string;
  readonly loadGuide: () => Promise<CourseReviewGuideData>;
  readonly getCachedGuide: () => CourseReviewGuideData | null;
}

let cachedCtdsReviewGuide: CourseReviewGuideData | null = null;
let inflightCtdsReviewGuide: Promise<CourseReviewGuideData> | null = null;

export function getCachedCtdsReviewGuide(): CourseReviewGuideData | null {
  return cachedCtdsReviewGuide;
}

/**
 * Nạp lazy tệp `ctds-review-guide.json` (tách thành chunk độc lập, chỉ tải khi vào trang ôn tập CTĐS).
 */
export function loadCtdsReviewGuide(): Promise<CourseReviewGuideData> {
  if (cachedCtdsReviewGuide) {
    return Promise.resolve(cachedCtdsReviewGuide);
  }
  if (!inflightCtdsReviewGuide) {
    inflightCtdsReviewGuide = import('@/data/ctds-review-guide.json')
      .then((mod) => {
        const data = (mod.default ?? mod) as CourseReviewGuideData;
        cachedCtdsReviewGuide = data;
        return data;
      })
      .finally(() => {
        inflightCtdsReviewGuide = null;
      });
  }
  return inflightCtdsReviewGuide;
}

export const CTDS_REVIEW_COURSE_CONFIG: ReviewCourseConfig = {
  courseId: 'ctds',
  subjectSlug: 'cau-truc-dai-so',
  slugs: ['cau-truc-dai-so', 'algebraic-structures', 'ctds', 'math1301'],
  courseCode: 'MATH1301',
  title: 'Cấu trúc đại số',
  themeSlug: 'algebraic-structures',
  storageKey: 'learning-universe-ctds-review-v1',
  loadGuide: loadCtdsReviewGuide,
  getCachedGuide: getCachedCtdsReviewGuide,
};

export const REVIEW_COURSE_CONFIGS: readonly ReviewCourseConfig[] = [CTDS_REVIEW_COURSE_CONFIG];

/**
 * Tra cứu cấu hình phân hệ ôn tập tự luận theo `subjectSlug`, `id` hoặc mã học phần.
 */
export function getReviewCourseBySlug(slug?: string | null): ReviewCourseConfig | undefined {
  const normalized = slug?.trim().toLowerCase();
  if (!normalized) return undefined;

  return REVIEW_COURSE_CONFIGS.find(
    (config) =>
      config.subjectSlug.toLowerCase() === normalized ||
      config.courseId.toLowerCase() === normalized ||
      config.courseCode.toLowerCase() === normalized ||
      config.slugs.some((alias) => alias.toLowerCase() === normalized),
  );
}

/**
 * Kiểm tra học phần đã có phân hệ ôn tập cuối kỳ (`/on-tap`) hay chưa.
 */
export function hasCourseReviewGuide(slug?: string | null): boolean {
  return getReviewCourseBySlug(slug) !== undefined;
}
