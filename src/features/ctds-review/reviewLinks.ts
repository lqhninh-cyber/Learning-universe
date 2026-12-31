import { ROUTES } from '@/shared/config/routes';
import type { ReviewLessonTarget } from './types';

const NUMERIC_PREFIX_RE = /^\d+-/;

/**
 * Chuẩn hóa slug chương/bài bằng cách bỏ tiền tố đánh số thư mục (vd `01-nhom-...` → `nhom-...`).
 */
export function normalizeContentSlug(slug: string): string {
  return slug.trim().replace(NUMERIC_PREFIX_RE, '');
}

/**
 * Tạo URL điều hướng tới đúng vị trí bài giảng (kèm `#anchorId` nếu có).
 * Fallback về trang tổng quan chương (`?chapter=...`) khi chưa khai báo `lessonSlug`.
 */
export function buildReviewLessonHref(subjectSlug: string, target: ReviewLessonTarget): string {
  const chapterSlug = normalizeContentSlug(target.chapterSlug);
  const lessonSlug = target.lessonSlug ? normalizeContentSlug(target.lessonSlug) : '';
  const anchorId = target.anchorId?.trim() ?? '';

  if (chapterSlug && lessonSlug) {
    const base = ROUTES.lesson(subjectSlug, chapterSlug, lessonSlug);
    return anchorId ? `${base}#${encodeURIComponent(anchorId)}` : base;
  }

  if (chapterSlug) {
    return `${ROUTES.subjectOverview(subjectSlug)}?chapter=${encodeURIComponent(chapterSlug)}`;
  }

  return ROUTES.subjectOverview(subjectSlug);
}
