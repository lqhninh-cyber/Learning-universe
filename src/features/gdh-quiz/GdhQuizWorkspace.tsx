import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BookmarkCheck,
  Clock,
  Grid3x3,
  Keyboard,
  RotateCcw,
  Send,
  Shuffle,
  X,
} from 'lucide-react';
import { type FC, useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { Link } from 'react-router';
import { cn } from '@/shared/lib/cn';
import { Kbd, Skeleton } from '@/shared/ui';
import { GdhStudyGuide } from './GdhStudyGuide';
import { MockExamReportPanel } from './MockExamReportPanel';
import {
  matchesMapFilter,
  normalizeMapFilter,
  QuestionMapPanel,
  type MapFilter,
  type QuestionMapCell,
} from './QuestionMapPanel';
import {
  countQuestionsByScope,
  filterReviewItems,
  gradeMockExam,
  matchesQuizScope,
  preparePracticeDeck,
  type RandomFn,
  resolveFilteredNavigation,
  restoreExamDeck,
  sampleMockExamQuestions,
} from './quizEngine';
import { createCourseQuizStore } from './quizCourseStore';
import {
  GDH_COURSE_CONFIG,
  getMockExamDurationSeconds,
  getValidScopesForCourse,
  type QuizCourseConfig,
} from './quizCourses';
import { QuizOptionsPopover } from './QuizOptionsPopover';
import { QuizQuestionCard } from './QuizQuestionCard';
import type {
  ExamReviewFilter,
  ExamSessionConfig,
  ExamSessionSnapshot,
  GdhOptionIndex,
  GdhOptionOrder,
  GdhProgressBackup,
  GdhQuizBank,
  GdhQuizPartMeta,
  GdhQuizPersistedState,
  MockExamGradeReport,
  MockExamHistoryEntry,
  PreparedQuizQuestion,
  QuizMode,
  QuizScopeFilter,
  StudyGuideData,
} from './types';
import { formatExamClock, useExamCountdown } from './useExamCountdown';

export interface GdhQuizWorkspaceProps {
  /** Cho phép truyền sẵn ngân hàng câu hỏi trong kiểm thử đơn vị / tích hợp. */
  readonly initialBank?: GdhQuizBank | null;
  readonly initialMode?: QuizMode;
  readonly initialScope?: QuizScopeFilter;
  readonly rng?: RandomFn;
  /** Ẩn tiêu đề lớn khi nhúng trực tiếp bên trong tab môn học. */
  readonly embedded?: boolean;
  /** Cấu hình học phần trắc nghiệm; mặc định dùng cấu hình học phần chuẩn. */
  readonly config?: QuizCourseConfig;
  /** Tài liệu tổng hợp kiến thức cuối kỳ; chỉ render tab Tổng hợp khi được truyền hoặc cấu hình. */
  readonly studyGuide?: StudyGuideData;
}

interface ScopeChipItem {
  readonly id: QuizScopeFilter;
  readonly label: string;
  readonly tooltip?: string;
}

/** Dựng thanh lọc phạm vi động theo cấu hình học phần và danh mục chương của ngân hàng câu hỏi. */
function buildScopeChips(
  config: QuizCourseConfig,
  parts: readonly GdhQuizPartMeta[],
): readonly ScopeChipItem[] {
  return [
    { id: 'all', label: 'Tất cả', tooltip: config.allScopeTooltip },
    ...(config.showFinalFocusFilter
      ? [
          {
            id: 'final-focus',
            label: config.finalFocusLabel,
            tooltip: config.finalFocusTooltip,
          } satisfies ScopeChipItem,
        ]
      : []),
    ...(config.featuredFilter
      ? [
          {
            id: config.featuredFilter.key,
            label: config.featuredFilter.label,
            tooltip: config.featuredFilter.tooltip,
          } satisfies ScopeChipItem,
        ]
      : []),
    { id: 'tier-1', label: 'Tầng 1', tooltip: 'Câu cốt lõi bám sát Giáo trình HCMUE' },
    {
      id: 'supplemental-new',
      label: 'Bổ trợ',
      tooltip: 'Bộ câu hỏi bổ sung mới, luyện tập hoặc thi thử độc lập',
    },
    ...(parts ?? []).map((part): ScopeChipItem => {
      const cloList = Array.isArray(part.clo) ? part.clo : [];
      return {
        id: `part-${part.id}`,
        label: part.code,
        tooltip:
          cloList.length > 0
            ? `${part.code}: ${part.title} (${cloList.join(', ')})`
            : `${part.code}: ${part.title}`,
      };
    }),
    {
      id: 'wrong-book',
      label: 'Sổ tay sai',
      tooltip: 'Câu làm sai, tự gỡ khi trả lời đúng 2 lần liên tiếp',
    },
  ];
}

const DESKTOP_QUERY = '(min-width: 1024px)';

function subscribeDesktop(onChange: () => void): () => void {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return () => undefined;
  }
  const mql = window.matchMedia(DESKTOP_QUERY);
  mql.addEventListener('change', onChange);
  return () => mql.removeEventListener('change', onChange);
}

function getDesktopSnapshot(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return true;
  return window.matchMedia(DESKTOP_QUERY).matches;
}

function isInteractiveTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (target.isContentEditable) return true;
  if (typeof document !== 'undefined' && document.querySelector('[role="dialog"]')) {
    return true;
  }
  return false;
}

function resolveExamScope(
  scope: QuizScopeFilter,
  wrongIds: readonly string[],
  fallbackScope: QuizScopeFilter,
): QuizScopeFilter {
  return scope === 'wrong-book' && wrongIds.length === 0 ? fallbackScope : scope;
}

function downloadTextFile(filename: string, text: string): void {
  const blob = new Blob([text], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

const MAP_FILTER_NAV_HINT: Readonly<Record<MapFilter, string>> = {
  all: 'chuyển câu',
  unanswered: 'chuyển câu chưa làm',
  wrong: 'chuyển câu sai',
};

const MAP_FILTER_NAV_LABELS: Readonly<
  Record<MapFilter, { readonly prev: string; readonly next: string }>
> = {
  all: {
    prev: 'Câu trước',
    next: 'Câu tiếp theo',
  },
  unanswered: {
    prev: 'Câu chưa làm trước đó',
    next: 'Câu chưa làm tiếp theo',
  },
  wrong: {
    prev: 'Câu sai trước đó',
    next: 'Câu sai tiếp theo',
  },
};

const NAV_BUTTON_CLASS =
  'inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-workspace)] px-4 py-2 text-[15px] font-bold text-[var(--text-main)] transition-colors duration-150 hover:border-[var(--border-strong)] focus-visible:ring-2 focus-visible:ring-[var(--subject-accent)] focus-visible:outline-none active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 sm:text-[15px]';
const PRIMARY_BUTTON_CLASS =
  'inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-xl bg-[var(--subject-accent-solid)] px-4 py-2 text-[15px] font-bold text-white transition-colors duration-150 hover:bg-[var(--subject-accent-solid-hover)] focus-visible:ring-2 focus-visible:ring-[var(--subject-accent)] focus-visible:outline-none active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 sm:text-[15px]';
const SMALL_BUTTON_CLASS =
  'inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-workspace)] px-2.5 py-1 text-[15px] font-semibold text-[var(--text-secondary)] transition-colors hover:border-[var(--subject-accent)] hover:text-[var(--subject-accent)] focus-visible:ring-2 focus-visible:ring-[var(--subject-accent)] focus-visible:outline-none';

export const GdhQuizWorkspace: FC<GdhQuizWorkspaceProps> = ({
  initialBank = null,
  initialMode,
  initialScope,
  rng = Math.random,
  embedded = false,
  config = GDH_COURSE_CONFIG,
  studyGuide,
}) => {
  const hasStudyGuide = Boolean(studyGuide || (config.hasStudyGuide && config.loadStudyGuide));
  const initialStudyGuide = studyGuide ?? config.getCachedStudyGuide?.() ?? undefined;
  const store = useMemo(() => createCourseQuizStore(config), [config]);
  const validCourseScopes = useMemo(() => getValidScopesForCourse(config), [config]);
  const examDurationSeconds = getMockExamDurationSeconds(config);
  const examQuestionCount = config.mockExamConfig.questionCount;
  const examLabelCode = config.mockExamConfig.label.replace(/^Thi thử\s*/, '');
  const fallbackScope: QuizScopeFilter = config.showFinalFocusFilter ? 'final-focus' : 'all';
  const [persisted, setPersisted] = useState<GdhQuizPersistedState>(() => store.loadState());
  const isDesktop = useSyncExternalStore(subscribeDesktop, getDesktopSnapshot, () => true);

  // Tự động làm mới trạng thái trắc nghiệm nếu đồng bộ đám mây vừa hợp nhất dữ liệu mới
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onCloudMerged = () => {
      setPersisted(store.loadState());
    };
    window.addEventListener('lu_quiz_cloud_merged', onCloudMerged);
    return () => window.removeEventListener('lu_quiz_cloud_merged', onCloudMerged);
  }, [store]);

  const featuredIds = config.featuredFilter?.ids;
  const rawInitialMode: QuizMode = initialMode ?? persisted.preferences.lastMode;
  const resolvedInitialMode: QuizMode =
    rawInitialMode === 'study-guide' && !hasStudyGuide ? 'practice' : rawInitialMode;
  const rawInitialScope: QuizScopeFilter = initialScope ?? persisted.preferences.scope;
  const resolvedInitialScope: QuizScopeFilter =
    (!config.showFinalFocusFilter && rawInitialScope === 'final-focus') ||
    (!config.featuredFilter && rawInitialScope === 'top-100') ||
    !validCourseScopes.has(rawInitialScope)
      ? config.defaultScope
      : rawInitialScope;

  const [bank, setBank] = useState<GdhQuizBank | null>(() => initialBank ?? config.getCachedBank());
  const [loadError, setLoadError] = useState<string | null>(null);

  const [mode, setMode] = useState<QuizMode>(resolvedInitialMode);
  const [scope, setScope] = useState<QuizScopeFilter>(resolvedInitialScope);
  const hideFlagged = false;
  const [shuffleEnabled, setShuffleEnabled] = useState<boolean>(
    persisted.preferences.shuffleEnabled,
  );
  const [focusMode, setFocusMode] = useState<boolean>(persisted.preferences.focusMode);
  const [wrongFirst, setWrongFirst] = useState<boolean>(false);

  const [mapFilter, setMapFilter] = useState<MapFilter>('all');
  const effectiveMapFilter = normalizeMapFilter(mapFilter);
  const handleMapFilterChange = useCallback((nextFilter: MapFilter) => {
    setMapFilter(normalizeMapFilter(nextFilter));
  }, []);
  const [mapSheetOpen, setMapSheetOpen] = useState<boolean>(false);

  // Phiên thi đang làm dở từ lần trước (chờ người học chọn Làm tiếp / Hủy phiên cũ)
  const [resumeSession, setResumeSession] = useState<ExamSessionSnapshot | null>(() =>
    store.loadExamSession(),
  );

  // =========================================================================
  // LUYỆN TẬP
  // =========================================================================
  const [practiceDeck, setPracticeDeck] = useState<readonly PreparedQuizQuestion[]>(() => {
    const readyBank = initialBank ?? config.getCachedBank();
    if (!readyBank) return [];
    return preparePracticeDeck(
      readyBank.questions,
      {
        scope: resolvedInitialScope,
        hideFlagged: false,
        shuffleQuestions: false,
        shuffleOptions: false,
        featuredIds,
      },
      persisted.wrongQuestionIds,
    );
  });

  const [practiceIndex, setPracticeIndex] = useState<number>(() => {
    const lastId = persisted.preferences.lastPracticeQuestionId;
    if (!lastId || practiceDeck.length === 0) return 0;
    const foundIdx = practiceDeck.findIndex((q) => q.id === lastId);
    return foundIdx >= 0 ? foundIdx : 0;
  });

  const [graduatedNoticeIds, setGraduatedNoticeIds] = useState<Readonly<Record<string, boolean>>>(
    {},
  );

  // =========================================================================
  // THI THỬ CHUẨN (SỐ CÂU / THỜI LƯỢNG THEO CẤU HÌNH HỌC PHẦN)
  // =========================================================================
  const [examDeck, setExamDeck] = useState<readonly PreparedQuizQuestion[]>(() => {
    const readyBank = initialBank ?? config.getCachedBank();
    if (!readyBank || resolvedInitialMode !== 'exam' || resumeSession) return [];
    return sampleMockExamQuestions(
      readyBank.questions,
      {
        scope: resolveExamScope(resolvedInitialScope, persisted.wrongQuestionIds, fallbackScope),
        hideFlagged: false,
        shuffleQuestions: false,
        shuffleOptions: false,
        featuredIds,
      },
      persisted.wrongQuestionIds,
      examQuestionCount,
    );
  });
  const [examIndex, setExamIndex] = useState<number>(0);
  const [examAnswers, setExamAnswers] = useState<Readonly<Record<string, GdhOptionIndex>>>({});
  const [examReviewFlags, setExamReviewFlags] = useState<Readonly<Record<string, boolean>>>({});
  const [examSessionNonce, setExamSessionNonce] = useState<number>(1);
  const [examStartSeconds, setExamStartSeconds] = useState<number>(examDurationSeconds);
  const [examStartedAt, setExamStartedAt] = useState<string>(() => new Date().toISOString());
  const [examConfig, setExamConfig] = useState<ExamSessionConfig>(() => ({
    scope: resolveExamScope(resolvedInitialScope, persisted.wrongQuestionIds, fallbackScope),
    hideFlagged: false,
    shuffleOptions: false,
  }));
  const [examReport, setExamReport] = useState<MockExamGradeReport | null>(null);
  const [confirmEarlySubmit, setConfirmEarlySubmit] = useState<boolean>(false);
  const [pendingExamRedealtNotice, setPendingExamRedealtNotice] = useState<boolean>(false);
  const [reviewFilter, setReviewFilter] = useState<ExamReviewFilter>('all');

  const isExamRunning =
    mode === 'exam' && examDeck.length > 0 && examReport === null && resumeSession === null;

  const flaggedSet = useMemo(
    () => new Set(Object.keys(examReviewFlags).filter((id) => examReviewFlags[id])),
    [examReviewFlags],
  );

  const submitCurrentExam = useCallback(
    (elapsedSec: number) => {
      if (!bank || examDeck.length === 0 || examReport !== null) return;

      const report = gradeMockExam(examDeck, examAnswers, bank.meta.parts, elapsedSec);
      setExamReport(report);
      setConfirmEarlySubmit(false);
      setPendingExamRedealtNotice(false);
      setReviewFilter('all');
      setMapFilter('all');
      store.clearExamSession();

      const answeredOutcomes = report.items
        .filter((item) => item.isAnswered)
        .map((item) => ({
          questionId: item.question.id,
          isCorrect: item.isCorrect,
        }));

      const historyEntry: MockExamHistoryEntry = {
        id: `${config.courseId}-exam-${examSessionNonce}-${report.totalQuestions}-${report.correctCount}-${Date.now()}`,
        completedAt: new Date().toISOString(),
        scope: examConfig.scope,
        hideFlagged: examConfig.hideFlagged,
        durationSecondsUsed: report.durationSecondsUsed,
        totalQuestions: report.totalQuestions,
        correctCount: report.correctCount,
        wrongCount: report.wrongCount,
        unansweredCount: report.unansweredCount,
        scoreOn10: report.scoreOn10,
        accuracyPercent: report.accuracyPercent,
        partBreakdown: report.partBreakdown,
        cloBreakdown: report.cloBreakdown,
      };

      setPersisted((prev) => store.recordMockExamSubmission(prev, historyEntry, answeredOutcomes));
    },
    [bank, config.courseId, examAnswers, examConfig, examDeck, examReport, examSessionNonce, store],
  );

  const handleTimerExpire = useCallback(() => {
    submitCurrentExam(examDurationSeconds);
  }, [examDurationSeconds, submitCurrentExam]);

  const { remainingSeconds, elapsedSeconds } = useExamCountdown({
    durationSeconds: examDurationSeconds,
    isRunning: isExamRunning,
    sessionNonce: examSessionNonce,
    startSeconds: examStartSeconds,
    onExpire: handleTimerExpire,
  });

  // Tự động lưu phiên thi đang làm để tải lại trang vẫn khôi phục nguyên trạng
  useEffect(() => {
    if (!isExamRunning) return;
    const optionOrders: Record<string, GdhOptionOrder> = {};
    for (const q of examDeck) optionOrders[q.id] = q.optionOrder;
    store.saveExamSession({
      schemaVersion: 1,
      questionIds: examDeck.map((q) => q.id),
      optionOrders,
      answers: examAnswers,
      flaggedIds: [...flaggedSet],
      remainingSeconds,
      startedAt: examStartedAt,
      savedAt: new Date().toISOString(),
      config: examConfig,
    });
  }, [
    examAnswers,
    examConfig,
    examDeck,
    examStartedAt,
    flaggedSet,
    isExamRunning,
    remainingSeconds,
    store,
  ]);

  // Nạp bất đồng bộ ngân hàng câu hỏi khi chưa có trong bộ nhớ đệm
  useEffect(() => {
    if (bank) return;
    let cancelled = false;

    config
      .loadBank()
      .then((loadedBank) => {
        if (cancelled) return;
        setBank(loadedBank);

        const nextPractice = preparePracticeDeck(
          loadedBank.questions,
          {
            scope,
            hideFlagged,
            shuffleQuestions: shuffleEnabled,
            shuffleOptions: shuffleEnabled,
            featuredIds,
          },
          persisted.wrongQuestionIds,
          rng,
        );
        setPracticeDeck(nextPractice);

        const savedQuestionId = persisted.preferences.lastPracticeQuestionId;
        const foundIdx = savedQuestionId
          ? nextPractice.findIndex((q) => q.id === savedQuestionId)
          : -1;
        setPracticeIndex(foundIdx >= 0 ? foundIdx : 0);

        if (mode === 'exam' && resumeSession === null) {
          const effectiveScope = resolveExamScope(scope, persisted.wrongQuestionIds, fallbackScope);
          const nextExam = sampleMockExamQuestions(
            loadedBank.questions,
            {
              scope: effectiveScope,
              hideFlagged,
              shuffleQuestions: true,
              shuffleOptions: shuffleEnabled,
              featuredIds,
            },
            persisted.wrongQuestionIds,
            examQuestionCount,
            rng,
          );
          setExamDeck(nextExam);
          setExamIndex(0);
          setExamConfig({ scope: effectiveScope, hideFlagged, shuffleOptions: shuffleEnabled });
          setExamStartedAt(new Date().toISOString());
          setExamSessionNonce((n) => n + 1);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setLoadError(
            `Không thể tải ngân hàng câu hỏi ${config.title} (${config.courseCode}). Vui lòng kiểm tra kết nối và thử lại.`,
          );
        }
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bank]);

  const scopeCounts = useMemo(() => {
    if (!bank) return null;
    return countQuestionsByScope(
      bank.questions,
      hideFlagged,
      persisted.wrongQuestionIds,
      featuredIds,
    );
  }, [bank, featuredIds, hideFlagged, persisted.wrongQuestionIds]);

  const scopeChips = useMemo(
    () => buildScopeChips(config, bank ? bank.meta.parts : []),
    [bank, config],
  );

  const rebuildPracticeDeck = useCallback(
    (
      targetBank: GdhQuizBank,
      options: {
        readonly scope: QuizScopeFilter;
        readonly hideFlagged: boolean;
        readonly shuffle: boolean;
        readonly wrongFirst: boolean;
      },
      wrongIds: readonly string[],
    ) => {
      const nextDeck = preparePracticeDeck(
        targetBank.questions,
        {
          scope: options.scope,
          hideFlagged: options.hideFlagged,
          shuffleQuestions: options.shuffle,
          shuffleOptions: options.shuffle,
          wrongFirst: options.wrongFirst,
          featuredIds,
        },
        wrongIds,
        rng,
      );
      setPracticeDeck(nextDeck);
      setPracticeIndex(0);
      setGraduatedNoticeIds({});
      setMapFilter('all');
    },
    [featuredIds, rng],
  );

  const startFreshMockExam = useCallback(
    (
      targetBank: GdhQuizBank,
      targetScope: QuizScopeFilter,
      targetHideFlagged: boolean,
      targetShuffle: boolean,
      wrongIds: readonly string[],
    ) => {
      const effectiveScope = resolveExamScope(targetScope, wrongIds, fallbackScope);
      if (effectiveScope !== targetScope) {
        setScope(effectiveScope);
      }

      const nextExamDeck = sampleMockExamQuestions(
        targetBank.questions,
        {
          scope: effectiveScope,
          hideFlagged: targetHideFlagged,
          shuffleQuestions: true,
          shuffleOptions: targetShuffle,
          featuredIds,
        },
        wrongIds,
        examQuestionCount,
        rng,
      );

      setExamDeck(nextExamDeck);
      setExamIndex(0);
      setExamAnswers({});
      setExamReviewFlags({});
      setExamReport(null);
      setConfirmEarlySubmit(false);
      setPendingExamRedealtNotice(false);
      setReviewFilter('all');
      setMapFilter('all');
      setExamStartSeconds(examDurationSeconds);
      setExamStartedAt(new Date().toISOString());
      setExamConfig({
        scope: effectiveScope,
        hideFlagged: targetHideFlagged,
        shuffleOptions: targetShuffle,
      });
      setExamSessionNonce((n) => n + 1);
    },
    [examDurationSeconds, examQuestionCount, fallbackScope, featuredIds, rng],
  );

  /** Sau khi đổi bộ lọc/tùy chọn: phát đề mới nếu chưa làm dở, ngược lại hỏi người học. */
  const refreshExamAfterConfigChange = (
    targetBank: GdhQuizBank,
    nextScope: QuizScopeFilter,
    nextHide: boolean,
    nextShuffle: boolean,
  ) => {
    if (mode !== 'exam' || resumeSession !== null) return;
    if (examReport !== null || Object.keys(examAnswers).length === 0) {
      startFreshMockExam(targetBank, nextScope, nextHide, nextShuffle, persisted.wrongQuestionIds);
    } else {
      setPendingExamRedealtNotice(true);
    }
  };

  const handleSwitchMode = (nextMode: QuizMode) => {
    if (nextMode === mode) return;
    if (nextMode === 'study-guide' && !hasStudyGuide) return;
    setMode(nextMode);
    setConfirmEarlySubmit(false);
    setMapFilter('all');
    setMapSheetOpen(false);
    setPersisted((prev) => store.updateQuizPreferences(prev, { lastMode: nextMode }));

    if (nextMode === 'exam' && bank && examDeck.length === 0 && resumeSession === null) {
      startFreshMockExam(bank, scope, hideFlagged, shuffleEnabled, persisted.wrongQuestionIds);
    }
  };

  const handlePracticePartFromGuide = useCallback(
    (part: number) => {
      const candidateScope = `part-${part}` as QuizScopeFilter;
      const dynamicScopes = getValidScopesForCourse({
        parts: bank?.meta.parts,
        bankSummary: config.bankSummary,
        showFinalFocusFilter: config.showFinalFocusFilter,
        featuredFilter: config.featuredFilter,
      });
      const targetScope: QuizScopeFilter =
        Number.isInteger(part) && dynamicScopes.has(candidateScope)
          ? candidateScope
          : fallbackScope;

      setMode('practice');
      setScope(targetScope);
      setConfirmEarlySubmit(false);
      setMapSheetOpen(false);
      setMapFilter('all');
      setPersisted((prev) =>
        store.updateQuizPreferences(prev, { lastMode: 'practice', scope: targetScope }),
      );

      if (!bank) return;
      const nextDeck = preparePracticeDeck(
        bank.questions,
        {
          scope: targetScope,
          hideFlagged,
          shuffleQuestions: shuffleEnabled,
          shuffleOptions: shuffleEnabled,
          wrongFirst,
          featuredIds,
        },
        persisted.wrongQuestionIds,
        rng,
      );
      setPracticeDeck(nextDeck);
      setPracticeIndex(0);
      setGraduatedNoticeIds({});
    },
    [
      bank,
      config.bankSummary,
      config.featuredFilter,
      config.showFinalFocusFilter,
      fallbackScope,
      featuredIds,
      hideFlagged,
      persisted.wrongQuestionIds,
      rng,
      shuffleEnabled,
      store,
      wrongFirst,
    ],
  );

  const handleJumpToQuestionFromGuide = useCallback(
    (questionId: string) => {
      setMode('practice');
      setConfirmEarlySubmit(false);
      setMapSheetOpen(false);
      setMapFilter('all');

      if (!bank) {
        setPersisted((prev) => store.updateQuizPreferences(prev, { lastMode: 'practice' }));
        return;
      }

      const targetQuestion = bank.questions.find((q) => q.id === questionId);
      const wrongSet = new Set(persisted.wrongQuestionIds);
      const featuredSet = featuredIds ? new Set(featuredIds) : undefined;

      let nextScope: QuizScopeFilter = scope;
      if (targetQuestion) {
        const matchesCurrent = matchesQuizScope(targetQuestion, scope, wrongSet, featuredSet);
        if (!matchesCurrent) {
          nextScope = `part-${targetQuestion.part}` as QuizScopeFilter;
        }
      } else {
        nextScope = 'all';
      }

      let nextDeck = preparePracticeDeck(
        bank.questions,
        {
          scope: nextScope,
          hideFlagged,
          shuffleQuestions: shuffleEnabled,
          shuffleOptions: shuffleEnabled,
          wrongFirst,
          featuredIds,
        },
        persisted.wrongQuestionIds,
        rng,
      );

      let targetIndex = nextDeck.findIndex((q) => q.id === questionId);
      if (targetIndex < 0 && nextScope !== 'all') {
        nextScope = 'all';
        nextDeck = preparePracticeDeck(
          bank.questions,
          {
            scope: nextScope,
            hideFlagged,
            shuffleQuestions: shuffleEnabled,
            shuffleOptions: shuffleEnabled,
            wrongFirst,
            featuredIds,
          },
          persisted.wrongQuestionIds,
          rng,
        );
        targetIndex = nextDeck.findIndex((q) => q.id === questionId);
      }

      setScope(nextScope);
      setPracticeDeck(nextDeck);
      setPracticeIndex(targetIndex >= 0 ? targetIndex : 0);
      setGraduatedNoticeIds({});
      setPersisted((prev) =>
        store.updateQuizPreferences(prev, {
          lastMode: 'practice',
          scope: nextScope,
          lastPracticeQuestionId:
            targetIndex >= 0 ? questionId : prev.preferences.lastPracticeQuestionId,
        }),
      );
    },
    [
      bank,
      featuredIds,
      hideFlagged,
      persisted.wrongQuestionIds,
      rng,
      scope,
      shuffleEnabled,
      store,
      wrongFirst,
    ],
  );

  const handleSelectScope = (nextScope: QuizScopeFilter) => {
    setScope(nextScope);
    setPersisted((prev) => store.updateQuizPreferences(prev, { scope: nextScope }));
    if (!bank) return;

    rebuildPracticeDeck(
      bank,
      { scope: nextScope, hideFlagged, shuffle: shuffleEnabled, wrongFirst },
      persisted.wrongQuestionIds,
    );
    refreshExamAfterConfigChange(bank, nextScope, hideFlagged, shuffleEnabled);
  };

  const handleToggleShuffle = () => {
    const nextShuffle = !shuffleEnabled;
    setShuffleEnabled(nextShuffle);
    setPersisted((prev) => store.updateQuizPreferences(prev, { shuffleEnabled: nextShuffle }));
    if (!bank) return;

    rebuildPracticeDeck(
      bank,
      { scope, hideFlagged, shuffle: nextShuffle, wrongFirst },
      persisted.wrongQuestionIds,
    );
    refreshExamAfterConfigChange(bank, scope, hideFlagged, nextShuffle);
  };

  const handleToggleFocusMode = () => {
    const nextFocus = !focusMode;
    setFocusMode(nextFocus);
    setPersisted((prev) => store.updateQuizPreferences(prev, { focusMode: nextFocus }));
  };

  const handleToggleWrongFirst = () => {
    const nextWrongFirst = !wrongFirst;
    setWrongFirst(nextWrongFirst);
    if (!bank) return;
    rebuildPracticeDeck(
      bank,
      { scope, hideFlagged, shuffle: shuffleEnabled, wrongFirst: nextWrongFirst },
      persisted.wrongQuestionIds,
    );
  };

  // =========================================================================
  // KHÔI PHỤC / HỦY PHIÊN THI CŨ
  // =========================================================================
  const handleResumeSession = () => {
    if (!bank || !resumeSession) return;
    const restoredDeck = restoreExamDeck(bank.questions, resumeSession);
    if (!restoredDeck) {
      store.clearExamSession();
      setResumeSession(null);
      return;
    }

    const firstEmpty = restoredDeck.findIndex((q) => resumeSession.answers[q.id] === undefined);
    setMode('exam');
    setPersisted((prev) => store.updateQuizPreferences(prev, { lastMode: 'exam' }));
    setScope(resumeSession.config.scope);
    setExamDeck(restoredDeck);
    setExamAnswers(resumeSession.answers);
    setExamReviewFlags(Object.fromEntries(resumeSession.flaggedIds.map((id) => [id, true])));
    setExamIndex(firstEmpty >= 0 ? firstEmpty : 0);
    setExamReport(null);
    setConfirmEarlySubmit(false);
    setPendingExamRedealtNotice(false);
    setMapFilter('all');
    setExamStartSeconds(resumeSession.remainingSeconds);
    setExamStartedAt(resumeSession.startedAt);
    setExamConfig(resumeSession.config);
    setExamSessionNonce((n) => n + 1);
    setResumeSession(null);
    rebuildPracticeDeck(
      bank,
      {
        scope: resumeSession.config.scope,
        hideFlagged: resumeSession.config.hideFlagged,
        shuffle: shuffleEnabled,
        wrongFirst,
      },
      persisted.wrongQuestionIds,
    );
  };

  const handleDiscardSession = () => {
    store.clearExamSession();
    setResumeSession(null);
    if (mode === 'exam' && bank) {
      startFreshMockExam(bank, scope, hideFlagged, shuffleEnabled, persisted.wrongQuestionIds);
    }
  };

  // =========================================================================
  // CÂU HỎI ĐANG HIỂN THỊ & HÀNH ĐỘNG CHỌN ĐÁP ÁN
  // =========================================================================
  const postExamFilteredIndices = useMemo<readonly number[]>(() => {
    if (!examReport) return examDeck.map((_, idx) => idx);
    return filterReviewItems(examReport.items, flaggedSet, reviewFilter);
  }, [examDeck, examReport, flaggedSet, reviewFilter]);

  const safePracticeIndex =
    practiceDeck.length > 0 ? Math.min(practiceIndex, practiceDeck.length - 1) : 0;
  const currentPracticeQuestion = practiceDeck[safePracticeIndex] ?? null;

  const safeExamIndex = examDeck.length > 0 ? Math.min(examIndex, examDeck.length - 1) : 0;
  const currentExamQuestion = examDeck[safeExamIndex] ?? null;

  // =========================================================================
  // BẢN ĐỒ SỐ CÂU & ĐIỀU HƯỚNG THEO BỘ LỌC
  // =========================================================================
  const practiceCells = useMemo<readonly QuestionMapCell[]>(
    () =>
      practiceDeck.map((q, index) => {
        const answer = persisted.practiceAnswers[q.id];
        return {
          index,
          id: q.id,
          status: answer ? (answer.isCorrect ? 'correct' : 'wrong') : 'unanswered',
        };
      }),
    [persisted.practiceAnswers, practiceDeck],
  );

  const examCells = useMemo<readonly QuestionMapCell[]>(
    () =>
      examDeck.map((q, index) => {
        let status: QuestionMapCell['status'];
        if (examReport) {
          const item = examReport.items[index];
          status = !item || !item.isAnswered ? 'unanswered' : item.isCorrect ? 'correct' : 'wrong';
        } else {
          status = examAnswers[q.id] !== undefined ? 'answered' : 'unanswered';
        }
        return { index, id: q.id, status };
      }),
    [examAnswers, examDeck, examReport],
  );

  const practiceFilteredIndices = useMemo<readonly number[]>(
    () =>
      practiceCells
        .filter((cell) => matchesMapFilter(cell, effectiveMapFilter))
        .map((cell) => cell.index),
    [effectiveMapFilter, practiceCells],
  );

  const practiceNavTargets = useMemo(
    () => resolveFilteredNavigation(safePracticeIndex, practiceFilteredIndices),
    [practiceFilteredIndices, safePracticeIndex],
  );

  const examMapFilteredIndices = useMemo<readonly number[]>(
    () =>
      examCells
        .filter((cell) => matchesMapFilter(cell, effectiveMapFilter))
        .map((cell) => cell.index),
    [effectiveMapFilter, examCells],
  );

  const examNavIndices = useMemo<readonly number[]>(() => {
    if (examReport) {
      return effectiveMapFilter !== 'all' ? examMapFilteredIndices : postExamFilteredIndices;
    }
    return examMapFilteredIndices;
  }, [effectiveMapFilter, examMapFilteredIndices, examReport, postExamFilteredIndices]);

  const examNavTargets = useMemo(
    () => resolveFilteredNavigation(safeExamIndex, examNavIndices),
    [examNavIndices, safeExamIndex],
  );

  const activeQuestion =
    mode === 'practice'
      ? currentPracticeQuestion
      : mode === 'exam' && !resumeSession
        ? currentExamQuestion
        : null;

  const practicePersistedAnswer = currentPracticeQuestion
    ? (persisted.practiceAnswers[currentPracticeQuestion.id] ?? null)
    : null;

  const activePracticeSelectedOption: GdhOptionIndex | null = useMemo(() => {
    if (!currentPracticeQuestion || !practicePersistedAnswer) return null;
    if (!currentPracticeQuestion.isOptionsShuffled) {
      return practicePersistedAnswer.selectedOption;
    }
    const mapped = currentPracticeQuestion.optionOrder.indexOf(
      practicePersistedAnswer.selectedOption,
    );
    return mapped >= 0 ? (mapped as GdhOptionIndex) : null;
  }, [currentPracticeQuestion, practicePersistedAnswer]);

  const handleSelectOption = useCallback(
    (optionIndex: GdhOptionIndex) => {
      if (mode === 'study-guide') return;
      if (mode === 'practice') {
        if (!currentPracticeQuestion) return;
        if (activePracticeSelectedOption !== null) return;

        const isCorrect = optionIndex === currentPracticeQuestion.answerIndex;
        const originalOptionIndex = currentPracticeQuestion.optionOrder[optionIndex]!;

        const outcome = store.recordPracticeAttempt(
          persisted,
          currentPracticeQuestion.id,
          originalOptionIndex,
          isCorrect,
        );
        setPersisted(outcome.nextState);

        if (outcome.graduatedFromWrongBook) {
          setGraduatedNoticeIds((prev) => ({
            ...prev,
            [currentPracticeQuestion.id]: true,
          }));
        }
        return;
      }

      if (!currentExamQuestion || examReport !== null || resumeSession !== null) return;
      setExamAnswers((prev) => ({
        ...prev,
        [currentExamQuestion.id]: optionIndex,
      }));
    },
    [
      activePracticeSelectedOption,
      currentExamQuestion,
      currentPracticeQuestion,
      examReport,
      mode,
      persisted,
      resumeSession,
      store,
    ],
  );

  const handleGoPrev = useCallback(() => {
    if (mode === 'study-guide') return;
    if (mode === 'practice') {
      if (practiceNavTargets.prevIndex !== null) {
        setPracticeIndex(practiceNavTargets.prevIndex);
      }
      return;
    }
    if (examNavTargets.prevIndex !== null) {
      setExamIndex(examNavTargets.prevIndex);
    }
  }, [examNavTargets.prevIndex, mode, practiceNavTargets.prevIndex]);

  const handleGoNext = useCallback(() => {
    if (mode === 'study-guide') return;
    if (mode === 'practice') {
      if (practiceNavTargets.nextIndex !== null) {
        setPracticeIndex(practiceNavTargets.nextIndex);
      }
      return;
    }
    if (examNavTargets.nextIndex !== null) {
      setExamIndex(examNavTargets.nextIndex);
    }
  }, [examNavTargets.nextIndex, mode, practiceNavTargets.nextIndex]);

  const handleToggleCurrentExamReviewFlag = useCallback(() => {
    if (mode !== 'exam' || !currentExamQuestion || examReport !== null) return;
    setExamReviewFlags((prev) => ({
      ...prev,
      [currentExamQuestion.id]: !prev[currentExamQuestion.id],
    }));
  }, [currentExamQuestion, examReport, mode]);

  // Phím tắt: 1–4 / A–D chọn đáp án, ← / → chuyển câu, F cắm cờ xem lại
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (isInteractiveTypingTarget(event.target)) return;
      if (!activeQuestion) return;

      const key = event.key;
      if (key === '1' || key === 'a' || key === 'A') {
        event.preventDefault();
        handleSelectOption(0);
      } else if (key === '2' || key === 'b' || key === 'B') {
        event.preventDefault();
        handleSelectOption(1);
      } else if (key === '3' || key === 'c' || key === 'C') {
        event.preventDefault();
        handleSelectOption(2);
      } else if (key === '4' || key === 'd' || key === 'D') {
        event.preventDefault();
        handleSelectOption(3);
      } else if (key === 'ArrowLeft') {
        event.preventDefault();
        handleGoPrev();
      } else if (key === 'ArrowRight') {
        event.preventDefault();
        handleGoNext();
      } else if ((key === 'f' || key === 'F') && mode === 'exam' && examReport === null) {
        event.preventDefault();
        handleToggleCurrentExamReviewFlag();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [
    activeQuestion,
    examReport,
    handleGoNext,
    handleGoPrev,
    handleSelectOption,
    handleToggleCurrentExamReviewFlag,
    mode,
  ]);

  const handleRetryCurrentPracticeQuestion = () => {
    if (!currentPracticeQuestion) return;
    const qid = currentPracticeQuestion.id;
    setGraduatedNoticeIds((prev) => {
      const next = { ...prev };
      delete next[qid];
      return next;
    });
    setPersisted((prev) => store.resetPracticeProgress(prev, [qid]));
  };

  const handleResetActiveScopePractice = () => {
    const ids = practiceDeck.map((q) => q.id);
    setGraduatedNoticeIds({});
    setPracticeIndex(0);
    setPersisted((prev) => store.resetPracticeProgress(prev, ids));
  };

  const handleRemoveFromWrongBook = (questionId: string) => {
    setPersisted((prev) => store.removeWrongQuestion(prev, questionId));
  };

  const handleExportProgress = () => {
    const stamp = new Date().toISOString().slice(0, 10);
    downloadTextFile(`${config.backupFilePrefix}-${stamp}.json`, store.serializeBackup(persisted));
  };

  const handleApplyBackup = (backup: GdhProgressBackup) => {
    const nextState = store.applyProgressBackup(persisted, backup);
    setPersisted(nextState);
    setGraduatedNoticeIds({});
    if (bank) {
      rebuildPracticeDeck(
        bank,
        { scope, hideFlagged, shuffle: shuffleEnabled, wrongFirst },
        nextState.wrongQuestionIds,
      );
    }
  };

  const examAnsweredCount = useMemo(
    () => examDeck.filter((q) => examAnswers[q.id] !== undefined).length,
    [examAnswers, examDeck],
  );
  const examUnansweredCount = Math.max(0, examDeck.length - examAnsweredCount);

  const practiceMasteredStats = useMemo(() => {
    const entries = Object.values(persisted.practiceAnswers);
    const totalDone = entries.length;
    const totalRight = entries.filter((item) => item.isCorrect).length;
    const accuracy = totalDone > 0 ? Math.round((totalRight / totalDone) * 100) : 0;
    return { totalDone, totalRight, accuracy };
  }, [persisted.practiceAnswers]);

  const addableWrongIds = useMemo(() => {
    if (!examReport) return [];
    const inBook = new Set(persisted.wrongQuestionIds);
    return examReport.items
      .filter((item) => !item.isCorrect && !inBook.has(item.question.id))
      .map((item) => item.question.id);
  }, [examReport, persisted.wrongQuestionIds]);

  // =========================================================================
  // SKELETON & LỖI
  // =========================================================================
  if (loadError) {
    return (
      <div
        role="alert"
        data-subject={config.themeSlug}
        className="mx-auto max-w-2xl rounded-2xl border border-red-700/40 bg-[var(--bg-workspace)] p-8 text-center shadow-xs dark:border-red-400/40"
      >
        <AlertCircle
          className="mx-auto h-10 w-10 text-red-700 dark:text-red-400"
          aria-hidden="true"
        />
        <h2 className="mt-3 font-serif text-xl font-bold text-[var(--text-main)]">
          Tải ngân hàng câu hỏi thất bại
        </h2>
        <p className="mt-2 text-[15px] text-[var(--text-secondary)]">{loadError}</p>
        <button
          type="button"
          onClick={() => {
            setLoadError(null);
            setBank(null);
          }}
          className="mt-5 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl bg-[var(--subject-accent-solid)] px-5 py-2.5 text-[15px] font-semibold text-white transition-colors hover:bg-[var(--subject-accent-solid-hover)] focus-visible:ring-2 focus-visible:ring-[var(--subject-accent)] focus-visible:outline-none"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          <span>Thử tải lại</span>
        </button>
      </div>
    );
  }

  if (!bank) {
    return (
      <div
        data-testid="gdh-quiz-skeleton"
        data-subject={config.themeSlug}
        aria-busy="true"
        aria-label={`Đang tải ngân hàng ${config.bankSummary.totalQuestions} câu ôn tập ${config.title}`}
        className="space-y-4"
      >
        <Skeleton className="h-[88px] w-full rounded-2xl" />
        <Skeleton className="h-12 w-full rounded-xl" />
        <div className="space-y-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-workspace)] p-6">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-7 w-full" />
          <Skeleton className="h-11 w-full rounded-xl" />
          <Skeleton className="h-11 w-full rounded-xl" />
          <Skeleton className="h-11 w-full rounded-xl" />
          <Skeleton className="h-11 w-full rounded-xl" />
        </div>
      </div>
    );
  }

  const isPractice = mode === 'practice';
  const isExam = mode === 'exam';
  const isStudyGuide = mode === 'study-guide' && hasStudyGuide;
  const examIsReview = examReport !== null;
  const showAside = !isStudyGuide && isDesktop && !focusMode;
  const showMapFab = !isStudyGuide && !showAside;
  const showWrongTab = isPractice || examIsReview;

  const modeTabs: readonly { readonly id: QuizMode; readonly label: string }[] = [
    { id: 'practice', label: 'Luyện tập' },
    { id: 'exam', label: config.mockExamConfig.label },
    ...(hasStudyGuide
      ? [
          {
            id: 'study-guide' as const,
            label: 'Tổng hợp kiến thức',
          },
        ]
      : []),
  ];

  const practiceDoneCount = practiceCells.filter((c) => c.status !== 'unanswered').length;
  const practiceProgressPercent =
    practiceDeck.length > 0 ? Math.round((practiceDoneCount / practiceDeck.length) * 100) : 0;
  const examProgressPercent =
    examDeck.length > 0 ? Math.round((examAnsweredCount / examDeck.length) * 100) : 0;

  const activeCells = isPractice ? practiceCells : examCells;
  const activeIndex = isPractice ? safePracticeIndex : safeExamIndex;
  const handleMapSelect = (index: number) => {
    if (isPractice) setPracticeIndex(index);
    else setExamIndex(index);
    setMapSheetOpen(false);
  };

  const timerWarn = remainingSeconds <= 300;
  const timerCritical = remainingSeconds <= 60;
  const showMap =
    (isPractice && practiceDeck.length > 0) || (isExam && examDeck.length > 0 && !resumeSession);

  const mapPanel = showMap ? (
    <QuestionMapPanel
      cells={activeCells}
      currentIndex={activeIndex}
      filter={effectiveMapFilter}
      onFilterChange={handleMapFilterChange}
      onSelect={handleMapSelect}
      showWrongTab={showWrongTab}
      testIdPrefix={isPractice ? 'practice-grid-cell' : 'exam-grid-cell'}
      title={
        isPractice ? 'Bản đồ câu luyện tập' : examIsReview ? 'Bản đồ xem lại' : 'Phiếu trả lời'
      }
    />
  ) : null;

  const statStyle = 'flex min-w-[84px] flex-col';

  return (
    <div data-testid="gdh-quiz-workspace" data-subject={config.themeSlug} className="space-y-4">
      {/* =====================================================================
          1. HEADER TĨNH GỌN (88px): tiêu đề + 3 chỉ số trên 1 dải, nền loang mờ dần
          ===================================================================== */}
      {!focusMode && (
        <header
          aria-label={`Tổng quan ôn tập ${config.title}`}
          className="relative isolate flex min-h-[88px] flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3 sm:h-[88px] sm:flex-nowrap sm:px-6 sm:py-0"
        >
          <div
            aria-hidden="true"
            className="absolute inset-0 -z-10 rounded-2xl bg-gradient-to-br from-[var(--subject-hero-from,var(--subject-tint))] via-[var(--subject-hero-via,var(--subject-surface))] to-transparent"
            style={{
              maskImage: 'linear-gradient(to bottom, black 55%, transparent 100%)',
              WebkitMaskImage: 'linear-gradient(to bottom, black 55%, transparent 100%)',
            }}
          />

          <div className="min-w-0 space-y-0.5">
            <div className="flex items-center gap-2 text-[15px] text-[var(--text-secondary)]">
              <Link
                to={config.backLink}
                className="inline-flex items-center gap-1 font-semibold transition-colors hover:text-[var(--subject-accent)]"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{config.backLabel}</span>
              </Link>
              <span aria-hidden="true">·</span>
              <span className="font-mono">{bank.meta.courseCode}</span>
            </div>
            {embedded ? (
              <p className="truncate font-serif text-xl font-semibold text-[var(--text-main)]">
                {bank.meta.courseName}
              </p>
            ) : (
              <h1 className="truncate font-serif text-xl font-semibold text-[var(--text-main)] sm:text-2xl">
                Ôn tập và thi thử {bank.meta.courseName}
              </h1>
            )}
          </div>

          <dl className="flex shrink-0 items-center gap-5 font-mono tabular-nums">
            <div className={statStyle}>
              <dt className="text-[13.5px] font-medium text-[var(--text-secondary)]">Tổng câu</dt>
              <dd className="text-lg font-bold text-[var(--text-main)]">
                {bank.meta.totalQuestions}
              </dd>
            </div>
            <div className={statStyle}>
              <dt className="text-[13.5px] font-medium text-[var(--text-secondary)]">Đã làm</dt>
              <dd className="text-lg font-bold text-[var(--text-main)]">
                {practiceMasteredStats.totalDone}
              </dd>
            </div>
            <div className={statStyle}>
              <dt className="text-[13.5px] font-medium text-[var(--text-secondary)]">
                Độ chính xác
              </dt>
              <dd className="text-lg font-bold text-[#1B5E4A] dark:text-[#6EE7B7]">
                {practiceMasteredStats.totalDone > 0 ? `${practiceMasteredStats.accuracy}%` : '—'}
              </dd>
            </div>
          </dl>
        </header>
      )}

      {/* =====================================================================
          2. MỘT THANH ĐIỀU KHIỂN DUY NHẤT
          ===================================================================== */}
      <div
        data-testid="quiz-control-bar"
        className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-workspace)] p-2"
      >
        <div
          role="group"
          aria-label="Chế độ ôn tập"
          className="inline-flex shrink-0 flex-wrap rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-0.5"
        >
          {modeTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              data-testid={`mode-tab-${tab.id}`}
              aria-pressed={mode === tab.id}
              onClick={() => handleSwitchMode(tab.id)}
              className={cn(
                'min-h-8 cursor-pointer rounded-md px-3.5 text-[15px] font-semibold transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-[var(--subject-accent)] focus-visible:outline-none',
                mode === tab.id
                  ? 'bg-[var(--subject-accent-solid)] text-white'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-main)]',
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {!isStudyGuide && (
          <div
            role="group"
            aria-label="Phạm vi câu hỏi"
            className="order-3 flex w-full min-w-0 items-center gap-1.5 overflow-x-auto pb-0.5 lg:order-none lg:w-auto lg:flex-1"
          >
            {scopeChips.map((chip) => {
              const isSelected = scope === chip.id;
              const count = scopeCounts ? (scopeCounts[chip.id] ?? 0) : 0;
              return (
                <button
                  key={chip.id}
                  type="button"
                  title={chip.tooltip}
                  data-testid={`scope-filter-${chip.id}`}
                  aria-pressed={isSelected}
                  onClick={() => handleSelectScope(chip.id)}
                  className={cn(
                    'inline-flex min-h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 text-[15px] font-semibold transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-[var(--subject-accent)] focus-visible:outline-none active:scale-[0.98]',
                    isSelected
                      ? 'border-[var(--subject-accent-solid)] bg-[var(--subject-accent-solid)] text-white'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--subject-accent)]/40 hover:text-[var(--text-main)]',
                  )}
                >
                  <span>{chip.label}</span>
                  <span
                    data-testid={chip.id === 'wrong-book' ? 'wrong-book-count' : undefined}
                    className={cn(
                      'font-mono text-[13.5px] tabular-nums',
                      isSelected ? 'text-white/90' : 'text-[var(--text-secondary)]',
                    )}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        <div className={cn('ml-auto', !isStudyGuide && 'lg:ml-0')}>
          <QuizOptionsPopover
            shuffleEnabled={shuffleEnabled}
            focusMode={focusMode}
            onToggleShuffle={handleToggleShuffle}
            onToggleFocusMode={handleToggleFocusMode}
            onExport={handleExportProgress}
            onApplyBackup={handleApplyBackup}
            backupAppId={config.backupAppId}
          />
        </div>
      </div>

      {mode === 'exam' && pendingExamRedealtNotice && examReport === null && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/40 bg-amber-500/12 px-3.5 py-2.5 text-[15px] text-amber-950 dark:text-amber-100">
          <span>
            Bạn vừa đổi bộ lọc khi đang làm dở đề ({examAnsweredCount}/{examDeck.length} câu). Phát
            đề {examQuestionCount} câu mới theo bộ lọc vừa chọn?
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                startFreshMockExam(
                  bank,
                  scope,
                  hideFlagged,
                  shuffleEnabled,
                  persisted.wrongQuestionIds,
                )
              }
              className="min-h-8 cursor-pointer rounded-lg bg-[var(--subject-accent-solid)] px-3 font-bold text-white transition-colors hover:bg-[var(--subject-accent-solid-hover)] focus-visible:ring-2 focus-visible:ring-[var(--subject-accent)] focus-visible:outline-none"
            >
              Phát đề mới
            </button>
            <button
              type="button"
              onClick={() => setPendingExamRedealtNotice(false)}
              className="min-h-8 cursor-pointer rounded-lg border border-amber-600/40 px-2.5 font-semibold hover:bg-amber-500/15"
            >
              Giữ đề hiện tại
            </button>
          </div>
        </div>
      )}

      {/* Phiên thi đang làm dở: Làm tiếp / Hủy phiên cũ */}
      {resumeSession && !isStudyGuide && (
        <div
          data-testid="resume-session-banner"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--subject-accent)]/45 bg-[var(--subject-tint)] px-4 py-3 text-[15px] text-[var(--text-main)]"
        >
          <p className="min-w-0 flex-1">
            <strong>Có một phiên thi thử đang làm dở</strong> — đã chọn{' '}
            {Object.keys(resumeSession.answers).length}/{resumeSession.questionIds.length} câu, còn{' '}
            <span className="font-mono font-bold tabular-nums">
              {formatExamClock(resumeSession.remainingSeconds)}
            </span>
            . Giờ làm bài giữ nguyên từ lúc bạn rời đi.
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              data-testid="resume-session-btn"
              onClick={handleResumeSession}
              className={PRIMARY_BUTTON_CLASS}
            >
              <span>Làm tiếp</span>
            </button>
            <button
              type="button"
              data-testid="discard-session-btn"
              onClick={handleDiscardSession}
              className={NAV_BUTTON_CLASS}
            >
              <span>Hủy phiên cũ</span>
            </button>
          </div>
        </div>
      )}

      {/* Bảng kết quả thi thử (sau khi nộp) */}
      {mode === 'exam' && examReport && (
        <MockExamReportPanel
          report={examReport}
          history={persisted.mockExamHistory}
          flaggedIds={flaggedSet}
          reviewFilter={reviewFilter}
          onReviewFilterChange={(filter) => {
            setReviewFilter(filter);
            setMapFilter('all');
            const first = filterReviewItems(examReport.items, flaggedSet, filter)[0];
            if (first !== undefined) setExamIndex(first);
          }}
          addableWrongCount={addableWrongIds.length}
          onAddWrongToBook={() =>
            setPersisted((prev) => store.addQuestionsToWrongBook(prev, addableWrongIds))
          }
          onStartNewExam={() =>
            startFreshMockExam(bank, scope, hideFlagged, shuffleEnabled, persisted.wrongQuestionIds)
          }
          onClearHistory={() => setPersisted((prev) => store.clearMockExamHistory(prev))}
          durationSeconds={examDurationSeconds}
          examQuestionCount={examQuestionCount}
          parts={bank.meta.parts}
        />
      )}

      {/* =====================================================================
          2b. CHẾ ĐỘ TỔNG HỢP KIẾN THỨC CUỐI KỲ VỚI ACTIVE RECALL
          ===================================================================== */}
      {isStudyGuide && (
        <GdhStudyGuide
          studyGuide={initialStudyGuide}
          loadStudyGuide={config.loadStudyGuide}
          onPracticePart={handlePracticePartFromGuide}
          onJumpToQuestion={handleJumpToQuestionFromGuide}
        />
      )}

      {/* =====================================================================
          3. KHUNG 2 CỘT: câu hỏi (≤ 720px) | bản đồ số câu (288px, sticky)
          ===================================================================== */}
      {!isStudyGuide && !(isExam && resumeSession) && (
        <div
          className={cn(
            'grid gap-5',
            showAside && 'lg:grid-cols-[minmax(0,820px)_320px] lg:justify-center',
          )}
        >
          <div className="mx-auto w-full max-w-[820px] min-w-0 space-y-3">
            {/* ---------- Thanh trạng thái (cùng chiều cao cho cả 2 chế độ) ---------- */}
            {isPractice && practiceDeck.length > 0 && (
              <div className="flex min-h-12 flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-workspace)] px-3 py-1.5">
                <span className="text-[15px] font-semibold text-[var(--text-main)] tabular-nums">
                  Đã làm {practiceDoneCount}/{practiceDeck.length}
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    data-testid="toggle-wrong-first"
                    aria-pressed={wrongFirst}
                    onClick={handleToggleWrongFirst}
                    title="Đẩy các câu trong Sổ tay câu sai lên đầu bộ đề"
                    className={cn(
                      SMALL_BUTTON_CLASS,
                      wrongFirst &&
                        'border-[var(--subject-accent)] bg-[var(--subject-tint)] text-[var(--subject-accent-ink)]',
                    )}
                  >
                    <BookmarkCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Câu sai lên đầu</span>
                  </button>
                  {shuffleEnabled && (
                    <button
                      type="button"
                      onClick={() =>
                        rebuildPracticeDeck(
                          bank,
                          { scope, hideFlagged, shuffle: true, wrongFirst },
                          persisted.wrongQuestionIds,
                        )
                      }
                      className={SMALL_BUTTON_CLASS}
                    >
                      <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Xáo lại</span>
                    </button>
                  )}
                  {practiceDoneCount > 0 && (
                    <button
                      type="button"
                      data-testid="reset-scope-practice-btn"
                      onClick={handleResetActiveScopePractice}
                      title="Xóa lựa chọn của bộ lọc hiện tại để luyện lại từ đầu"
                      className={SMALL_BUTTON_CLASS}
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Làm lại bộ này</span>
                    </button>
                  )}
                </div>
              </div>
            )}

            {isExam && examDeck.length > 0 && (
              <div className="flex min-h-12 flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-workspace)] px-3 py-1.5">
                {examReport === null ? (
                  <>
                    <div className="flex items-center gap-3">
                      <div
                        data-testid="mock-exam-timer"
                        role="timer"
                        aria-label="Thời gian còn lại"
                        data-warning={timerWarn ? 'true' : undefined}
                        className={cn(
                          'inline-flex items-center gap-2 rounded-lg px-2 py-0.5 font-mono text-xl font-bold tabular-nums transition-colors',
                          timerCritical
                            ? 'bg-red-600/12 text-red-800 motion-safe:animate-pulse dark:bg-red-500/20 dark:text-red-300'
                            : timerWarn
                              ? 'bg-amber-500/15 text-amber-800 motion-safe:animate-pulse dark:bg-amber-400/18 dark:text-amber-300'
                              : 'text-[var(--text-main)]',
                        )}
                      >
                        <Clock className="h-5 w-5 shrink-0" aria-hidden="true" />
                        <span>{formatExamClock(remainingSeconds)}</span>
                      </div>
                      <span className="text-[15px] text-[var(--text-secondary)] tabular-nums">
                        Đã làm{' '}
                        <strong className="text-[var(--text-main)]">
                          {examAnsweredCount}/{examDeck.length}
                        </strong>
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          startFreshMockExam(
                            bank,
                            scope,
                            hideFlagged,
                            shuffleEnabled,
                            persisted.wrongQuestionIds,
                          )
                        }
                        title={`Phát một đề ngẫu nhiên ${examQuestionCount} câu mới`}
                        className={SMALL_BUTTON_CLASS}
                      >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Đổi đề</span>
                      </button>
                      <button
                        type="button"
                        data-testid="submit-exam-btn"
                        onClick={() => {
                          if (examUnansweredCount > 0) {
                            setConfirmEarlySubmit(true);
                          } else {
                            submitCurrentExam(elapsedSeconds);
                          }
                        }}
                        className={cn(PRIMARY_BUTTON_CLASS, 'min-h-9 py-1.5')}
                      >
                        <Send className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>Nộp bài</span>
                      </button>
                    </div>
                  </>
                ) : (
                  <span className="text-[15px] font-semibold text-[var(--text-main)]">
                    Đang xem lại bài làm · {postExamFilteredIndices.length} câu khớp bộ lọc
                  </span>
                )}
              </div>
            )}

            {/* Hộp xác nhận nộp bài gọn (không che câu hỏi) */}
            {isExam && examReport === null && confirmEarlySubmit && (
              <div
                data-testid="inline-submit-confirm"
                className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-amber-600/45 bg-amber-500/12 p-3 text-[15px]"
              >
                <p className="font-semibold text-amber-950 dark:text-amber-100">
                  Còn {examUnansweredCount} câu chưa chọn đáp án. Bạn vẫn muốn nộp bài?
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    data-testid="jump-first-empty-btn"
                    onClick={() => {
                      const firstEmpty = examDeck.findIndex((q) => examAnswers[q.id] === undefined);
                      if (firstEmpty >= 0) setExamIndex(firstEmpty);
                      setConfirmEarlySubmit(false);
                    }}
                    className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-amber-700/50 bg-[var(--bg-workspace)] px-3 font-semibold text-[var(--text-main)] hover:bg-amber-500/15"
                  >
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Tới câu bỏ trống đầu tiên</span>
                  </button>
                  <button
                    type="button"
                    data-testid="confirm-submit-exam-btn"
                    onClick={() => submitCurrentExam(elapsedSeconds)}
                    className="min-h-9 cursor-pointer rounded-lg bg-[var(--subject-accent-solid)] px-3 font-bold text-white transition-colors hover:bg-[var(--subject-accent-solid-hover)] focus-visible:ring-2 focus-visible:ring-[var(--subject-accent)] focus-visible:outline-none"
                  >
                    Vẫn nộp bài
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmEarlySubmit(false)}
                    className="min-h-9 cursor-pointer rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-workspace)] px-3 font-semibold text-[var(--text-main)]"
                  >
                    Làm tiếp
                  </button>
                </div>
              </div>
            )}

            {/* ---------- Thẻ câu hỏi ---------- */}
            {isPractice ? (
              practiceDeck.length === 0 || !currentPracticeQuestion ? (
                <div
                  data-testid="practice-empty-state"
                  className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-workspace)] p-10 text-center shadow-xs"
                >
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[#1B5E4A]/30 bg-[#1B5E4A]/10 text-[#1B5E4A] dark:text-[#6EE7B7]">
                    <BookmarkCheck className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <h2 className="mt-4 font-serif text-xl font-bold text-[var(--text-main)]">
                    {scope === 'wrong-book'
                      ? 'Sổ tay câu hay sai hiện đang trống'
                      : 'Không có câu hỏi khớp bộ lọc hiện tại'}
                  </h2>
                  <p className="mx-auto mt-1.5 max-w-lg text-[15px] leading-relaxed text-[var(--text-secondary)]">
                    {scope === 'wrong-book'
                      ? 'Các câu trả lời sai trong lúc ôn luyện hoặc thi thử sẽ tự động lưu vào đây và tự gỡ khi bạn trả lời đúng 2 lần liên tiếp.'
                      : 'Hãy thử đổi phạm vi chuyên đề khác.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => handleSelectScope(fallbackScope)}
                    className={cn(PRIMARY_BUTTON_CLASS, 'mt-5 min-h-11 px-5')}
                  >
                    <span>
                      {config.showFinalFocusFilter
                        ? `Ôn ${config.finalFocusLabel.charAt(0).toLowerCase()}${config.finalFocusLabel.slice(1)} (${bank.meta.finalFocusCount} câu)`
                        : `Xem toàn bộ ngân hàng (${bank.meta.totalQuestions} câu)`}
                    </span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              ) : (
                <QuizQuestionCard
                  question={currentPracticeQuestion}
                  parts={bank.meta.parts}
                  finalFocusLabel={config.showFinalFocusFilter ? config.finalFocusLabel : null}
                  questionNumber={safePracticeIndex + 1}
                  totalQuestions={practiceDeck.length}
                  selectedOption={activePracticeSelectedOption}
                  revealAnswer={activePracticeSelectedOption !== null}
                  canSelect={activePracticeSelectedOption === null}
                  onSelectOption={handleSelectOption}
                  deckProgressPercent={practiceProgressPercent}
                  onRetryQuestion={
                    activePracticeSelectedOption !== null
                      ? handleRetryCurrentPracticeQuestion
                      : undefined
                  }
                  isInWrongBook={persisted.wrongQuestionIds.includes(currentPracticeQuestion.id)}
                  wrongRecoveryStreak={
                    persisted.wrongRecoveryStreaks[currentPracticeQuestion.id] ?? 0
                  }
                  justGraduatedFromWrongBook={Boolean(
                    graduatedNoticeIds[currentPracticeQuestion.id],
                  )}
                  onRemoveFromWrongBook={() =>
                    handleRemoveFromWrongBook(currentPracticeQuestion.id)
                  }
                  footerSlot={
                    <div className="flex items-center justify-between gap-3">
                      <button
                        type="button"
                        data-testid="prev-question-btn"
                        aria-label={MAP_FILTER_NAV_LABELS[effectiveMapFilter].prev}
                        disabled={practiceNavTargets.prevIndex === null}
                        onClick={handleGoPrev}
                        className={cn(NAV_BUTTON_CLASS, 'transition-opacity duration-150')}
                      >
                        <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>Câu trước</span>
                      </button>

                      <div
                        data-testid="practice-nav-hint"
                        className="hidden items-center gap-1.5 text-[13.5px] text-[var(--text-secondary)] md:flex"
                      >
                        <Keyboard className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <Kbd className="px-1 py-0 text-xs">1-4</Kbd>
                        <span>chọn ·</span>
                        <Kbd className="px-1 py-0 text-xs">←</Kbd>
                        <Kbd className="px-1 py-0 text-xs">→</Kbd>
                        <span>{MAP_FILTER_NAV_HINT[effectiveMapFilter]}</span>
                      </div>

                      <button
                        type="button"
                        data-testid="next-question-btn"
                        aria-label={MAP_FILTER_NAV_LABELS[effectiveMapFilter].next}
                        disabled={practiceNavTargets.nextIndex === null}
                        onClick={handleGoNext}
                        className={cn(PRIMARY_BUTTON_CLASS, 'transition-opacity duration-150')}
                      >
                        <span>Câu tiếp</span>
                        <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                      </button>
                    </div>
                  }
                />
              )
            ) : examDeck.length === 0 || !currentExamQuestion ? (
              <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-workspace)] p-8 text-center">
                <p className="text-[15px] text-[var(--text-secondary)]">
                  Không đủ câu hỏi trong bộ lọc hiện tại để tạo đề thi thử.
                </p>
                <button
                  type="button"
                  onClick={() =>
                    startFreshMockExam(
                      bank,
                      fallbackScope,
                      hideFlagged,
                      shuffleEnabled,
                      persisted.wrongQuestionIds,
                    )
                  }
                  className={cn(PRIMARY_BUTTON_CLASS, 'mt-4 min-h-11 px-5')}
                >
                  <span>
                    Phát đề chuẩn {examLabelCode} ({examQuestionCount} câu)
                  </span>
                </button>
              </div>
            ) : (
              <QuizQuestionCard
                question={currentExamQuestion}
                parts={bank.meta.parts}
                finalFocusLabel={config.showFinalFocusFilter ? config.finalFocusLabel : null}
                questionNumber={safeExamIndex + 1}
                totalQuestions={examDeck.length}
                selectedOption={examAnswers[currentExamQuestion.id] ?? null}
                revealAnswer={examReport !== null}
                canSelect={examReport === null}
                onSelectOption={handleSelectOption}
                deckProgressPercent={examProgressPercent}
                isMarkedForReview={Boolean(examReviewFlags[currentExamQuestion.id])}
                onToggleMarkForReview={
                  examReport === null ? handleToggleCurrentExamReviewFlag : undefined
                }
                isInWrongBook={
                  examReport !== null && persisted.wrongQuestionIds.includes(currentExamQuestion.id)
                }
                wrongRecoveryStreak={persisted.wrongRecoveryStreaks[currentExamQuestion.id] ?? 0}
                onRemoveFromWrongBook={
                  examReport !== null
                    ? () => handleRemoveFromWrongBook(currentExamQuestion.id)
                    : undefined
                }
                footerSlot={
                  <div className="flex items-center justify-between gap-3">
                    <button
                      type="button"
                      data-testid="prev-question-btn"
                      aria-label={MAP_FILTER_NAV_LABELS[effectiveMapFilter].prev}
                      disabled={examNavTargets.prevIndex === null}
                      onClick={handleGoPrev}
                      className={cn(NAV_BUTTON_CLASS, 'transition-opacity duration-150')}
                    >
                      <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>Câu trước</span>
                    </button>

                    <span
                      data-testid="exam-nav-hint"
                      className="hidden text-[13.5px] text-[var(--text-secondary)] md:inline"
                    >
                      {examReport === null
                        ? `Phím 1-4 / A-D chọn · ← → ${MAP_FILTER_NAV_HINT[effectiveMapFilter]} · F cắm cờ`
                        : `1-4 chọn · ← → ${MAP_FILTER_NAV_HINT[effectiveMapFilter]}`}
                    </span>

                    <button
                      type="button"
                      data-testid="next-question-btn"
                      aria-label={MAP_FILTER_NAV_LABELS[effectiveMapFilter].next}
                      disabled={examNavTargets.nextIndex === null}
                      onClick={handleGoNext}
                      className={cn(PRIMARY_BUTTON_CLASS, 'transition-opacity duration-150')}
                    >
                      <span>Câu tiếp</span>
                      <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                    </button>
                  </div>
                }
              />
            )}
          </div>

          {/* ---------- Cột phải: bản đồ số câu (desktop) ---------- */}
          {showAside && mapPanel && (
            <aside
              data-testid="mock-exam-question-grid"
              aria-label="Bản đồ số câu hỏi"
              className="self-start rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-workspace)] p-4 shadow-[var(--shadow-card-mineral)] lg:sticky lg:top-4"
            >
              {mapPanel}
            </aside>
          )}
        </div>
      )}

      {/* ---------- Màn hình nhỏ / chế độ tập trung: nút nổi + Bottom Sheet ---------- */}
      {!isStudyGuide && showMapFab && mapPanel && !(isExam && resumeSession) && (
        <>
          <button
            type="button"
            data-testid="open-map-sheet-btn"
            onClick={() => setMapSheetOpen(true)}
            className="fixed right-4 bottom-4 z-30 inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-full bg-[var(--subject-accent-solid)] px-4 text-[15px] font-bold text-white shadow-lg transition-transform duration-150 hover:bg-[var(--subject-accent-solid-hover)] focus-visible:ring-2 focus-visible:ring-[var(--subject-accent)] focus-visible:ring-offset-2 focus-visible:outline-none active:scale-95"
          >
            <Grid3x3 className="h-4 w-4" aria-hidden="true" />
            <span>
              Câu {activeIndex + 1}/{activeCells.length}
            </span>
          </button>

          <div
            aria-hidden="true"
            onClick={() => setMapSheetOpen(false)}
            className={cn(
              'fixed inset-0 z-40 bg-black/40 transition-opacity duration-200',
              mapSheetOpen ? 'opacity-100' : 'pointer-events-none opacity-0',
            )}
          />
          <div
            data-testid="mock-exam-question-grid"
            role={mapSheetOpen ? 'dialog' : undefined}
            aria-modal={mapSheetOpen ? true : undefined}
            aria-label="Bản đồ số câu hỏi"
            inert={!mapSheetOpen}
            className={cn(
              'fixed inset-x-0 bottom-0 z-50 max-h-[80vh] overflow-y-auto rounded-t-2xl border border-b-0 border-[var(--border-hairline)] bg-[var(--bg-workspace)] p-4 pb-6 shadow-2xl transition-transform duration-200',
              mapSheetOpen ? 'translate-y-0' : 'translate-y-full',
            )}
          >
            <div className="mb-2 flex justify-end">
              <button
                type="button"
                onClick={() => setMapSheetOpen(false)}
                aria-label="Đóng bản đồ câu"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-main)]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            {mapPanel}
          </div>
        </>
      )}
    </div>
  );
};
