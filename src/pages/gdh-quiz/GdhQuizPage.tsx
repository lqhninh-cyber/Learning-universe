import { type FC } from 'react';
import { useSearchParams } from 'react-router';
import { AtmosphericCanopy } from '@/components/atmosphere/AtmosphericCanopy';
import { GdhQuizWorkspace, type QuizMode, type QuizScopeFilter } from '@/features/gdh-quiz';
import { FadeIn } from '@/shared/motion/FadeIn';
import { SubjectThemeProvider } from '@/shared/theme/SubjectThemeProvider';

const VALID_URL_SCOPES: ReadonlySet<QuizScopeFilter> = new Set<QuizScopeFilter>([
  'all',
  'final-focus',
  'tier-1',
  'supplemental-new',
  'part-1',
  'part-2',
  'part-3',
  'part-4',
  'part-5',
  'wrong-book',
]);

function parseUrlMode(raw: string | null): QuizMode | undefined {
  if (raw === 'practice' || raw === 'exam') return raw;
  return undefined;
}

function parseUrlScope(raw: string | null): QuizScopeFilter | undefined {
  if (raw && VALID_URL_SCOPES.has(raw as QuizScopeFilter)) {
    return raw as QuizScopeFilter;
  }
  return undefined;
}

export const GdhQuizPage: FC = () => {
  const [searchParams] = useSearchParams();
  const initialMode = parseUrlMode(searchParams.get('mode'));
  const initialScope = parseUrlScope(searchParams.get('scope'));

  return (
    <SubjectThemeProvider subject="giao-duc-hoc">
      <div className="relative min-h-screen w-full overflow-x-clip bg-[var(--bg-workspace)] text-[var(--text-main)]">
        {/* Dải sương khí quyển tràn mép ngang hòa tan mượt xuống bề mặt trang, không bị cắt viền */}
        <AtmosphericCanopy
          variant="subject"
          subjectSlug="giao-duc-hoc"
          backgroundOnly
          enableCelestialOverlay={false}
          testId="gdh-quiz-atmospheric-wash"
          className="inset-x-0 top-0 h-[210px] w-full sm:h-[245px]"
        />
        <FadeIn className="relative z-10 mx-auto w-full max-w-[1280px] px-4 pt-6 pb-16 sm:px-6 lg:px-8">
          <GdhQuizWorkspace initialMode={initialMode} initialScope={initialScope} />
        </FadeIn>
      </div>
    </SubjectThemeProvider>
  );
};

export default GdhQuizPage;
