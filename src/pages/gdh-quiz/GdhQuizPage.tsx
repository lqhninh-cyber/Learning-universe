import { type FC } from 'react';
import { useSearchParams } from 'react-router';
import { AtmosphericCanopy } from '@/components/atmosphere/AtmosphericCanopy';
import {
  GDH_COURSE_CONFIG,
  GdhQuizWorkspace,
  PLDC_COURSE_CONFIG,
  type QuizCourseConfig,
  type QuizMode,
  type QuizScopeFilter,
} from '@/features/gdh-quiz';
import { FadeIn } from '@/shared/motion/FadeIn';
import { SubjectThemeProvider } from '@/shared/theme/SubjectThemeProvider';

const VALID_URL_SCOPES: ReadonlySet<QuizScopeFilter> = new Set<QuizScopeFilter>([
  'all',
  'final-focus',
  'top-100',
  'tier-1',
  'supplemental-new',
  'part-1',
  'part-2',
  'part-3',
  'part-4',
  'part-5',
  'part-6',
  'part-7',
  'part-8',
  'wrong-book',
]);

function parseUrlMode(raw: string | null): QuizMode | undefined {
  if (raw === 'practice' || raw === 'exam' || raw === 'study-guide') return raw;
  return undefined;
}

function parseUrlScope(raw: string | null): QuizScopeFilter | undefined {
  if (raw && VALID_URL_SCOPES.has(raw as QuizScopeFilter)) {
    return raw as QuizScopeFilter;
  }
  return undefined;
}

export const QuizCoursePage: FC<{ readonly config: QuizCourseConfig }> = ({ config }) => {
  const [searchParams] = useSearchParams();
  const initialMode = parseUrlMode(searchParams.get('mode'));
  const initialScope = parseUrlScope(searchParams.get('scope'));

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

export const GdhQuizPage: FC = () => <QuizCoursePage config={GDH_COURSE_CONFIG} />;

export const PldcQuizPage: FC = () => <QuizCoursePage config={PLDC_COURSE_CONFIG} />;

export default GdhQuizPage;
