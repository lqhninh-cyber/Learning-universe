import { ArrowLeft, BookOpen } from 'lucide-react';
import { Link, useParams } from 'react-router';
import { getSubjectBySlug } from '@/content-runtime';
import { CtdsReviewWorkspace, getReviewCourseBySlug } from '@/features/ctds-review';
import { ROUTES } from '@/shared/config/routes';
import { FadeIn } from '@/shared/motion/FadeIn';
import { Button, Card } from '@/shared/ui';

export function SubjectReviewPage() {
  const { subjectSlug = '' } = useParams<{ subjectSlug?: string }>();
  const course = getReviewCourseBySlug(subjectSlug);
  const subject = subjectSlug ? getSubjectBySlug(subjectSlug) : undefined;

  if (!course) {
    const backHref = subject ? ROUTES.subjectOverview(subject.slug) : ROUTES.subjects;
    const backLabel = subject ? `Quay về môn ${subject.title}` : 'Danh sách môn học';

    return (
      <FadeIn className="mx-auto max-w-xl py-12 text-center">
        <Card className="space-y-4 border-[var(--border-hairline)] bg-[var(--bg-surface)] p-8">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--subject-tint)] text-[var(--subject-accent-ink)]">
            <BookOpen className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="font-serif text-2xl font-bold text-[var(--text-main)]">
            Chưa có không gian ôn tập tự luận
          </h1>
          <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
            Học phần{' '}
            <strong className="text-[var(--text-main)]">
              {subject?.title ?? (subjectSlug || 'này')}
            </strong>{' '}
            hiện chưa được cấu hình không gian ôn tập cuối kỳ chuyên biệt. Bạn có thể quay về trang
            tổng quan học phần để xem bài giảng và tài liệu.
          </p>
          <div className="flex flex-wrap justify-center gap-2.5 pt-2">
            <Button asChild variant="subject" size="sm">
              <Link to={backHref}>
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>{backLabel}</span>
              </Link>
            </Button>
          </div>
        </Card>
      </FadeIn>
    );
  }

  return (
    <FadeIn>
      <CtdsReviewWorkspace course={course} />
    </FadeIn>
  );
}

export default SubjectReviewPage;
