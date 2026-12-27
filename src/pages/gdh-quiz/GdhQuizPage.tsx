import { ArrowLeft, ClipboardList, Compass } from 'lucide-react';
import { type FC } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import { AtmosphericCanopy } from '@/components/atmosphere/AtmosphericCanopy';
import { getSubjectBySlug } from '@/content-runtime/manifest';
import {
  GDH_COURSE_CONFIG,
  GdhQuizWorkspace,
  getQuizCourseBySlug,
  getValidScopesForCourse,
  PLDC_COURSE_CONFIG,
  type QuizCourseConfig,
  type QuizMode,
  type QuizScopeFilter,
} from '@/features/gdh-quiz';
import { ROUTES } from '@/shared/config/routes';
import { FadeIn } from '@/shared/motion/FadeIn';
import { SubjectThemeProvider } from '@/shared/theme/SubjectThemeProvider';

function parseUrlMode(raw: string | null): QuizMode | undefined {
  if (raw === 'practice' || raw === 'exam' || raw === 'study-guide') return raw;
  return undefined;
}

function parseUrlScope(raw: string | null, config: QuizCourseConfig): QuizScopeFilter | undefined {
  if (!raw) return undefined;
  const validScopes = getValidScopesForCourse(config);
  return validScopes.has(raw as QuizScopeFilter) ? (raw as QuizScopeFilter) : undefined;
}

export const QuizCoursePage: FC<{ readonly config: QuizCourseConfig }> = ({ config }) => {
  const [searchParams] = useSearchParams();
  const initialMode = parseUrlMode(searchParams.get('mode'));
  const initialScope = parseUrlScope(searchParams.get('scope'), config);

  return (
    <SubjectThemeProvider subject={config.themeSlug}>
      <div className="relative min-h-screen w-full overflow-x-clip bg-[var(--bg-workspace)] text-[var(--text-main)]">
        {/* Dải sương khí quyển tràn mép ngang hòa tan mượt xuống bề mặt trang, không bị cắt viền */}
        <AtmosphericCanopy
          variant="subject"
          subjectSlug={config.themeSlug}
          backgroundOnly
          enableCelestialOverlay={false}
          testId={`${config.courseId}-quiz-atmospheric-wash`}
          className="inset-x-0 top-0 h-[210px] w-full sm:h-[245px]"
        />
        <FadeIn className="relative z-10 mx-auto w-full max-w-[1280px] px-4 pt-6 pb-16 sm:px-6 lg:px-8">
          <GdhQuizWorkspace
            key={config.courseId}
            config={config}
            initialMode={initialMode}
            initialScope={initialScope}
          />
        </FadeIn>
      </div>
    </SubjectThemeProvider>
  );
};

const QuizUnavailableState: FC<{ readonly subjectSlug?: string }> = ({ subjectSlug }) => {
  const normalizedSlug = subjectSlug?.trim();
  const matchedSubject = normalizedSlug ? getSubjectBySlug(normalizedSlug) : undefined;
  const backToSubjectHref = matchedSubject
    ? ROUTES.subjectOverview(matchedSubject.slug)
    : normalizedSlug
      ? ROUTES.subjectOverview(normalizedSlug)
      : ROUTES.subjects;

  return (
    <div className="min-h-[70vh] w-full bg-[var(--bg-workspace)] px-4 py-12 text-[var(--text-main)] sm:px-6 lg:px-8">
      <FadeIn className="mx-auto max-w-xl">
        <section
          data-testid="quiz-course-unavailable"
          aria-labelledby="quiz-unavailable-heading"
          className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 text-center shadow-[var(--shadow-card-mineral)] sm:p-8"
        >
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-workspace)] text-[var(--accent-os)]">
            <ClipboardList className="h-6 w-6" aria-hidden="true" />
          </div>

          <h1
            id="quiz-unavailable-heading"
            className="font-serif text-2xl font-bold text-[var(--text-main)]"
          >
            Chưa có ngân hàng trắc nghiệm
          </h1>

          <p className="mt-2.5 text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
            {matchedSubject ? (
              <>
                Học phần{' '}
                <strong className="font-semibold text-[var(--text-main)]">
                  {matchedSubject.title}
                </strong>{' '}
                hiện chưa có ngân hàng câu hỏi trắc nghiệm. Bạn có thể quay lại trang học phần để
                xem bài giảng và ngân hàng đề tự luận.
              </>
            ) : (
              'Học phần này hiện chưa có ngân hàng câu hỏi trắc nghiệm trên hệ thống.'
            )}
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link
              to={backToSubjectHref}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[var(--accent-os)] px-4 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90"
            >
              <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Quay lại trang học phần</span>
            </Link>

            <Link
              to={ROUTES.learningSpace}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-workspace)] px-4 py-2.5 text-sm font-semibold text-[var(--text-main)] transition-colors hover:bg-[var(--bg-sunken)]"
            >
              <Compass className="h-4 w-4 shrink-0 text-[var(--accent-os)]" aria-hidden="true" />
              <span>Về Không gian học tập</span>
            </Link>
          </div>
        </section>
      </FadeIn>
    </div>
  );
};

/**
 * Route động `/mon-hoc/:subjectSlug/trac-nghiem` và `/courses/:subjectSlug/trac-nghiem`:
 * chỉ mở ngân hàng trắc nghiệm khi `subjectSlug` đã đăng ký; KHÔNG fallback âm thầm về Giáo dục học.
 */
export const DynamicSubjectQuizPage: FC = () => {
  const { subjectSlug } = useParams<{ subjectSlug?: string }>();
  const config = getQuizCourseBySlug(subjectSlug);
  if (!config) {
    return <QuizUnavailableState subjectSlug={subjectSlug} />;
  }
  return <QuizCoursePage config={config} />;
};

export const GdhQuizPage: FC = () => <QuizCoursePage config={GDH_COURSE_CONFIG} />;

export const PldcQuizPage: FC = () => <QuizCoursePage config={PLDC_COURSE_CONFIG} />;

export default GdhQuizPage;
