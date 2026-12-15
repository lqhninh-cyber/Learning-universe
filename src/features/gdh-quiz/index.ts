export { GdhQuizWorkspace, type GdhQuizWorkspaceProps } from './GdhQuizWorkspace';
export { MockExamReportPanel, type MockExamReportPanelProps } from './MockExamReportPanel';
export {
  countQuestionsByScope,
  DEFAULT_GDH_PARTS,
  extractCloCodes,
  filterQuizQuestions,
  getScopeLabel,
  gradeMockExam,
  matchesQuizScope,
  MOCK_EXAM_DEFAULT_QUESTION_COUNT,
  MOCK_EXAM_DURATION_SECONDS,
  OPTION_LETTERS,
  preparePracticeDeck,
  prepareQuestion,
  type RandomFn,
  sampleMockExamQuestions,
  shuffleArray,
  stripLeadingOptionLabel,
} from './quizEngine';
export { getCachedGdhQuizBank, loadGdhQuizBank } from './quizLoader';
export { QuizQuestionCard, type QuizQuestionCardProps } from './QuizQuestionCard';
export {
  applyWrongBookAttempt,
  clearMockExamHistory,
  createDefaultQuizPersistedState,
  DEFAULT_GDH_QUIZ_PREFERENCES,
  GDH_QUIZ_STORAGE_KEY,
  loadGdhQuizState,
  MAX_MOCK_EXAM_HISTORY,
  recordMockExamSubmission,
  recordPracticeAttempt,
  removeWrongQuestion,
  resetPracticeProgress,
  saveGdhQuizState,
  updateQuizPreferences,
  WRONG_BOOK_GRADUATION_STREAK,
} from './quizStorage';
export type * from './types';
export { formatExamClock, useExamCountdown } from './useExamCountdown';
