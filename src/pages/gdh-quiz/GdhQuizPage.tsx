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
      <FadeIn className="relative mx-auto w-full max-w-[1320px] pb-16">
        <AtmosphericCanopy
          variant="subject"
          subjectSlug="giao-duc-hoc"
          backgroundOnly
          enableCelestialOverlay={false}
          testId="gdh-quiz-atmospheric-wash"
          className="h-[150px] rounded-t-2xl sm:h-[175px]"
        />
        <div className="relative z-10 px-1 pt-2 sm:px-3">
          <GdhQuizWorkspace initialMode={initialMode} initialScope={initialScope} />
        </div>
      </FadeIn>
    </SubjectThemeProvider>
  );
};

export default GdhQuizPage;
