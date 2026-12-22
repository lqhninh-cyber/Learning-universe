export { GdhQuizWorkspace, type GdhQuizWorkspaceProps } from './GdhQuizWorkspace';
export { GdhStudyGuide, type GdhStudyGuideProps } from './GdhStudyGuide';
export { MockExamReportPanel, type MockExamReportPanelProps } from './MockExamReportPanel';
export {
  matchesMapFilter,
  normalizeMapFilter,
  QuestionMapPanel,
  type MapCellStatus,
  type MapFilter,
  type QuestionMapCell,
  type QuestionMapPanelProps,
} from './QuestionMapPanel';
export {
  countQuestionsByScope,
  DEFAULT_GDH_PARTS,
  extractCloCodes,
  filterQuizQuestions,
  filterReviewItems,
  findWeakestKey,
  getScopeLabel,
  gradeMockExam,
  matchesExamReviewFilter,
  isSupplementalNewQuestion,
  matchesQuizScope,
  MOCK_EXAM_DEFAULT_QUESTION_COUNT,
  MOCK_EXAM_DURATION_SECONDS,
  OPTION_LETTERS,
  preparePracticeDeck,
  prepareQuestion,
  type FilteredNavigationTargets,
  type RandomFn,
  resolveFilteredNavigation,
  restoreExamDeck,
  restorePreparedQuestion,
  sampleMockExamQuestions,
  shuffleArray,
  sortWrongFirst,
  stripLeadingOptionLabel,
} from './quizEngine';
export {
  createCourseQuizStore,
  createCourseStorage,
  type QuizCourseStore,
} from './quizCourseStore';
export {
  GDH_COURSE_CONFIG,
  GDH_STUDY_GUIDE,
  GDH_TOP_100_IDS,
  getMockExamDurationSeconds,
  getQuizStorageKeys,
  PLDC_COURSE_CONFIG,
  QUIZ_COURSE_CONFIGS,
  type QuizCourseConfig,
  type QuizCourseId,
  type QuizFeaturedFilter,
  type QuizMockExamConfig,
} from './quizCourses';
export {
  createQuizBankLoader,
  getCachedGdhQuizBank,
  gdhQuizBankLoader,
  loadGdhQuizBank,
  pldcQuizBankLoader,
  type QuizBankLoader,
} from './quizLoader';
export { QuizQuestionCard, type QuizQuestionCardProps } from './QuizQuestionCard';
export {
  addQuestionsToWrongBook,
  applyProgressBackup,
  applyWrongBookAttempt,
  buildProgressBackup,
  clearExamSession,
  clearMockExamHistory,
  createDefaultQuizPersistedState,
  DEFAULT_GDH_QUIZ_PREFERENCES,
  GDH_EXAM_SESSION_STORAGE_KEY,
  GDH_QUIZ_STORAGE_KEY,
  loadExamSession,
  loadGdhQuizState,
  MAX_MOCK_EXAM_HISTORY,
  recordMockExamSubmission,
  parseProgressBackup,
  recordPracticeAttempt,
  removeWrongQuestion,
  resetPracticeProgress,
  saveExamSession,
  saveGdhQuizState,
  serializeProgressBackup,
  updateQuizPreferences,
  WRONG_BOOK_GRADUATION_STREAK,
} from './quizStorage';
export {
  parseStudyGuideData,
  parseStudyGuideText,
  stripStudyGuideMarkup,
  type KeyedStudyGuideToken,
  type ParsedStudyGuidePart,
  type ParsedStudyGuideSection,
  type ParsedStudyGuideTable,
  type ParsedStudyGuideTrap,
  type StudyGuideToken,
} from './studyGuideParser';
export type * from './types';
export { formatExamClock, useExamCountdown } from './useExamCountdown';
