import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BookmarkCheck,
  CheckCircle2,
  Clock,
  EyeOff,
  FileCheck2,
  GraduationCap,
  Keyboard,
  RotateCcw,
  Send,
  Shuffle,
  Sparkles,
} from 'lucide-react';
import { type FC, useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { BlueprintSectionFrame, SlidingTabBar, TelemetrySpecBar } from '@/components/fx';
import { ROUTES } from '@/shared/config/routes';
import { cn } from '@/shared/lib/cn';
import { Kbd, Skeleton } from '@/shared/ui';
import { MockExamReportPanel } from './MockExamReportPanel';
import {
  countQuestionsByScope,
  DEFAULT_GDH_PARTS,
  gradeMockExam,
  MOCK_EXAM_DEFAULT_QUESTION_COUNT,
  MOCK_EXAM_DURATION_SECONDS,
  preparePracticeDeck,
  type RandomFn,
  sampleMockExamQuestions,
} from './quizEngine';
import { getCachedGdhQuizBank, loadGdhQuizBank } from './quizLoader';
import { QuizQuestionCard } from './QuizQuestionCard';
import {
  clearMockExamHistory,
  loadGdhQuizState,
  recordMockExamSubmission,
  recordPracticeAttempt,
  removeWrongQuestion,
  resetPracticeProgress,
  updateQuizPreferences,
} from './quizStorage';
import type {
  GdhOptionIndex,
  GdhQuizBank,
  GdhQuizPersistedState,
  MockExamGradeReport,
  MockExamHistoryEntry,
  PreparedQuizQuestion,
  QuizMode,
  QuizScopeFilter,
} from './types';
import { formatExamClock, useExamCountdown } from './useExamCountdown';

export interface GdhQuizWorkspaceProps {
  /** Cho phép truyền sẵn ngân hàng câu hỏi trong kiểm thử đơn vị / tích hợp. */
  readonly initialBank?: GdhQuizBank | null;
  readonly initialMode?: QuizMode;
  readonly initialScope?: QuizScopeFilter;
  readonly rng?: RandomFn;
  /** Ẩn khối tiêu đề lớn khi nhúng trực tiếp bên trong tab môn học. */
  readonly embedded?: boolean;
}

type PostExamReviewFilter = 'all' | 'wrong' | 'unanswered' | 'flagged';

interface ScopeOptionItem {
  readonly id: QuizScopeFilter;
  readonly shortLabel: string;
  readonly tooltip?: string;
}

const PRIMARY_SCOPE_OPTIONS: readonly ScopeOptionItem[] = [
  {
    id: 'final-focus',
    shortLabel: 'Trọng tâm A2.4 (ND2–4)',
    tooltip: '199 câu trọng tâm thi kết thúc học phần A2.4 (Nội dung 2, 3, 4)',
  },
  {
    id: 'all',
    shortLabel: 'Toàn bộ ngân hàng',
    tooltip: 'Đầy đủ 300 câu hỏi bao phủ toàn bộ 5 Nội dung học phần EDUC2802',
  },
  {
    id: 'tier-1',
    shortLabel: 'Chuẩn HCMUE Tầng 1',
    tooltip: '250 câu hỏi cốt lõi bám sát Giáo trình Giáo dục học HCMUE',
  },
  {
    id: 'wrong-book',
    shortLabel: 'Sổ tay câu sai',
    tooltip: 'Các câu làm sai được lưu tự động và tự gỡ khi trả lời đúng 2 lần liên tiếp',
  },
];

const PART_SCOPE_OPTIONS: readonly ScopeOptionItem[] = DEFAULT_GDH_PARTS.map((part) => ({
  id: `part-${part.id}` as QuizScopeFilter,
  shortLabel: part.code,
  tooltip: `${part.code}: ${part.title} (${part.clo.join(', ')})`,
}));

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

export const GdhQuizWorkspace: FC<GdhQuizWorkspaceProps> = ({
  initialBank = null,
  initialMode,
  initialScope,
  rng = Math.random,
  embedded = false,
}) => {
  const [persisted, setPersisted] = useState<GdhQuizPersistedState>(() => loadGdhQuizState());

  const resolvedInitialMode: QuizMode = initialMode ?? persisted.preferences.lastMode;
  const resolvedInitialScope: QuizScopeFilter = initialScope ?? persisted.preferences.scope;

  const [bank, setBank] = useState<GdhQuizBank | null>(() => initialBank ?? getCachedGdhQuizBank());
  const [loadError, setLoadError] = useState<string | null>(null);

  const [mode, setMode] = useState<QuizMode>(resolvedInitialMode);
  const [scope, setScope] = useState<QuizScopeFilter>(resolvedInitialScope);
  const [hideFlagged, setHideFlagged] = useState<boolean>(persisted.preferences.hideFlagged);
  const [shuffleEnabled, setShuffleEnabled] = useState<boolean>(
    persisted.preferences.shuffleEnabled,
  );

  // =========================================================================
  // TRẠNG THÁI CHẾ ĐỘ LUYỆN TẬP (PRACTICE)
  // =========================================================================
  const [practiceDeck, setPracticeDeck] = useState<readonly PreparedQuizQuestion[]>(() => {
    const readyBank = initialBank ?? getCachedGdhQuizBank();
    if (!readyBank) return [];
    return preparePracticeDeck(
      readyBank.questions,
      {
        scope: resolvedInitialScope,
        hideFlagged: persisted.preferences.hideFlagged,
        shuffleQuestions: false,
        shuffleOptions: false,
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
  // TRẠNG THÁI CHẾ ĐỘ THI THỬ CHUẨN A2.4 (MOCK EXAM — 50 CÂU / 45 PHÚT)
  // =========================================================================
  const [examDeck, setExamDeck] = useState<readonly PreparedQuizQuestion[]>(() => {
    const readyBank = initialBank ?? getCachedGdhQuizBank();
    if (!readyBank || resolvedInitialMode !== 'exam') return [];
    const examScope =
      resolvedInitialScope === 'wrong-book' && persisted.wrongQuestionIds.length === 0
        ? 'final-focus'
        : resolvedInitialScope;
    return sampleMockExamQuestions(
      readyBank.questions,
      {
        scope: examScope,
        hideFlagged: persisted.preferences.hideFlagged,
        shuffleQuestions: false,
        shuffleOptions: false,
      },
      persisted.wrongQuestionIds,
      MOCK_EXAM_DEFAULT_QUESTION_COUNT,
    );
  });
  const [examIndex, setExamIndex] = useState<number>(0);
  const [examAnswers, setExamAnswers] = useState<Readonly<Record<string, GdhOptionIndex>>>({});
  const [examReviewFlags, setExamReviewFlags] = useState<Readonly<Record<string, boolean>>>({});
  const [examSessionNonce, setExamSessionNonce] = useState<number>(1);
  const [examReport, setExamReport] = useState<MockExamGradeReport | null>(null);
  const [confirmEarlySubmit, setConfirmEarlySubmit] = useState<boolean>(false);
  const [pendingExamRedealtNotice, setPendingExamRedealtNotice] = useState<boolean>(false);
  const [postExamFilter, setPostExamFilter] = useState<PostExamReviewFilter>('all');

  const isExamRunning = mode === 'exam' && examDeck.length > 0 && examReport === null;

  const submitCurrentExam = useCallback(
    (elapsedSec: number) => {
      if (!bank || examDeck.length === 0 || examReport !== null) return;

      const report = gradeMockExam(examDeck, examAnswers, bank.meta.parts, elapsedSec);
      setExamReport(report);
      setConfirmEarlySubmit(false);
      setPendingExamRedealtNotice(false);
      setPostExamFilter('all');

      const answeredOutcomes = report.items
        .filter((item) => item.isAnswered)
        .map((item) => ({
          questionId: item.question.id,
          isCorrect: item.isCorrect,
        }));

      const historyEntry: MockExamHistoryEntry = {
        id: `gdh-exam-${examSessionNonce}-${report.totalQuestions}-${report.correctCount}`,
        completedAt: new Date().toISOString(),
        scope,
        hideFlagged,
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

      setPersisted((prev) => recordMockExamSubmission(prev, historyEntry, answeredOutcomes));
    },
    [bank, examAnswers, examDeck, examReport, examSessionNonce, hideFlagged, scope],
  );

  const handleTimerExpire = useCallback(() => {
    submitCurrentExam(MOCK_EXAM_DURATION_SECONDS);
  }, [submitCurrentExam]);

  const { remainingSeconds, elapsedSeconds } = useExamCountdown({
    durationSeconds: MOCK_EXAM_DURATION_SECONDS,
    isRunning: isExamRunning,
    sessionNonce: examSessionNonce,
    onExpire: handleTimerExpire,
  });

  // Nạp bất đồng bộ ngân hàng câu hỏi khi chưa có trong bộ nhớ đệm
  useEffect(() => {
    if (bank) return;
    let cancelled = false;

    loadGdhQuizBank()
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

        if (mode === 'exam') {
          const effectiveScope =
            scope === 'wrong-book' && persisted.wrongQuestionIds.length === 0
              ? 'final-focus'
              : scope;
          const nextExam = sampleMockExamQuestions(
            loadedBank.questions,
            {
              scope: effectiveScope,
              hideFlagged,
              shuffleQuestions: true,
              shuffleOptions: shuffleEnabled,
            },
            persisted.wrongQuestionIds,
            MOCK_EXAM_DEFAULT_QUESTION_COUNT,
            rng,
          );
          setExamDeck(nextExam);
          setExamIndex(0);
          setExamSessionNonce((n) => n + 1);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setLoadError(
            'Không thể tải ngân hàng câu hỏi Giáo dục học (EDUC2802). Vui lòng kiểm tra kết nối và thử lại.',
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
    return countQuestionsByScope(bank.questions, hideFlagged, persisted.wrongQuestionIds);
  }, [bank, hideFlagged, persisted.wrongQuestionIds]);

  const rebuildPracticeDeck = useCallback(
    (
      targetBank: GdhQuizBank,
      nextScope: QuizScopeFilter,
      nextHideFlagged: boolean,
      nextShuffle: boolean,
      wrongIds: readonly string[],
    ) => {
      const nextDeck = preparePracticeDeck(
        targetBank.questions,
        {
          scope: nextScope,
          hideFlagged: nextHideFlagged,
          shuffleQuestions: nextShuffle,
          shuffleOptions: nextShuffle,
        },
        wrongIds,
        rng,
      );
      setPracticeDeck(nextDeck);
      setPracticeIndex(0);
      setGraduatedNoticeIds({});
    },
    [rng],
  );

  const startFreshMockExam = useCallback(
    (
      targetBank: GdhQuizBank,
      targetScope: QuizScopeFilter,
      targetHideFlagged: boolean,
      targetShuffle: boolean,
      wrongIds: readonly string[],
    ) => {
      const effectiveScope =
        targetScope === 'wrong-book' && wrongIds.length === 0 ? 'final-focus' : targetScope;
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
        },
        wrongIds,
        MOCK_EXAM_DEFAULT_QUESTION_COUNT,
        rng,
      );

      setExamDeck(nextExamDeck);
      setExamIndex(0);
      setExamAnswers({});
      setExamReviewFlags({});
      setExamReport(null);
      setConfirmEarlySubmit(false);
      setPendingExamRedealtNotice(false);
      setPostExamFilter('all');
      setExamSessionNonce((n) => n + 1);
    },
    [rng],
  );

  const handleSwitchMode = (nextMode: QuizMode) => {
    if (nextMode === mode) return;
    setMode(nextMode);
    setConfirmEarlySubmit(false);
    setPersisted((prev) => updateQuizPreferences(prev, { lastMode: nextMode }));

    if (nextMode === 'exam' && bank && examDeck.length === 0) {
      startFreshMockExam(bank, scope, hideFlagged, shuffleEnabled, persisted.wrongQuestionIds);
    }
  };

  const handleSelectScope = (nextScope: QuizScopeFilter) => {
    setScope(nextScope);
    setPersisted((prev) => updateQuizPreferences(prev, { scope: nextScope }));
    if (!bank) return;

    rebuildPracticeDeck(bank, nextScope, hideFlagged, shuffleEnabled, persisted.wrongQuestionIds);

    if (mode === 'exam') {
      const answeredSoFar = Object.keys(examAnswers).length;
      if (examReport !== null || answeredSoFar === 0) {
        startFreshMockExam(
          bank,
          nextScope,
          hideFlagged,
          shuffleEnabled,
          persisted.wrongQuestionIds,
        );
      } else {
        setPendingExamRedealtNotice(true);
      }
    }
  };

  const handleToggleHideFlagged = () => {
    const nextHide = !hideFlagged;
    setHideFlagged(nextHide);
    setPersisted((prev) => updateQuizPreferences(prev, { hideFlagged: nextHide }));
    if (!bank) return;

    rebuildPracticeDeck(bank, scope, nextHide, shuffleEnabled, persisted.wrongQuestionIds);
    if (mode === 'exam') {
      const answeredSoFar = Object.keys(examAnswers).length;
      if (examReport !== null || answeredSoFar === 0) {
        startFreshMockExam(bank, scope, nextHide, shuffleEnabled, persisted.wrongQuestionIds);
      } else {
        setPendingExamRedealtNotice(true);
      }
    }
  };

  const handleToggleShuffle = () => {
    const nextShuffle = !shuffleEnabled;
    setShuffleEnabled(nextShuffle);
    setPersisted((prev) => updateQuizPreferences(prev, { shuffleEnabled: nextShuffle }));
    if (!bank) return;

    rebuildPracticeDeck(bank, scope, hideFlagged, nextShuffle, persisted.wrongQuestionIds);
    if (mode === 'exam') {
      const answeredSoFar = Object.keys(examAnswers).length;
      if (examReport !== null || answeredSoFar === 0) {
        startFreshMockExam(bank, scope, hideFlagged, nextShuffle, persisted.wrongQuestionIds);
      } else {
        setPendingExamRedealtNotice(true);
      }
    }
  };

  // =========================================================================
  // CÂU HỎI ĐANG HIỂN THỊ & HÀNH ĐỘNG CHỌN ĐÁP ÁN
  // =========================================================================
  const postExamFilteredIndices = useMemo<readonly number[]>(() => {
    if (!examReport) {
      return examDeck.map((_, idx) => idx);
    }
    const indices: number[] = [];
    examReport.items.forEach((item, idx) => {
      if (postExamFilter === 'all') {
        indices.push(idx);
      } else if (postExamFilter === 'wrong' && item.isAnswered && !item.isCorrect) {
        indices.push(idx);
      } else if (postExamFilter === 'unanswered' && !item.isAnswered) {
        indices.push(idx);
      } else if (postExamFilter === 'flagged' && examReviewFlags[item.question.id]) {
        indices.push(idx);
      }
    });
    return indices;
  }, [examDeck, examReport, examReviewFlags, postExamFilter]);

  const safePracticeIndex =
    practiceDeck.length > 0 ? Math.min(practiceIndex, practiceDeck.length - 1) : 0;
  const currentPracticeQuestion = practiceDeck[safePracticeIndex] ?? null;

  const safeExamIndex = examDeck.length > 0 ? Math.min(examIndex, examDeck.length - 1) : 0;
  const currentExamQuestion = examDeck[safeExamIndex] ?? null;

  const activeQuestion = mode === 'practice' ? currentPracticeQuestion : currentExamQuestion;

  const practicePersistedAnswer = currentPracticeQuestion
    ? (persisted.practiceAnswers[currentPracticeQuestion.id] ?? null)
    : null;

  const [sessionShuffledPracticeAnswers, setSessionShuffledPracticeAnswers] = useState<
    Readonly<Record<string, GdhOptionIndex>>
  >({});

  const activePracticeSelectedOption: GdhOptionIndex | null = useMemo(() => {
    if (!currentPracticeQuestion) return null;
    const sessionOpt = sessionShuffledPracticeAnswers[currentPracticeQuestion.id];
    if (sessionOpt !== undefined) return sessionOpt;
    if (!practicePersistedAnswer) return null;
    if (!currentPracticeQuestion.isOptionsShuffled) {
      return practicePersistedAnswer.selectedOption;
    }
    const mapped = currentPracticeQuestion.optionOrder.indexOf(
      practicePersistedAnswer.selectedOption,
    );
    return mapped >= 0 ? (mapped as GdhOptionIndex) : null;
  }, [currentPracticeQuestion, practicePersistedAnswer, sessionShuffledPracticeAnswers]);

  const handleSelectOption = useCallback(
    (optionIndex: GdhOptionIndex) => {
      if (mode === 'practice') {
        if (!currentPracticeQuestion) return;
        if (activePracticeSelectedOption !== null) return;

        const isCorrect = optionIndex === currentPracticeQuestion.answerIndex;
        const originalOptionIndex = currentPracticeQuestion.optionOrder[optionIndex]!;

        setSessionShuffledPracticeAnswers((prev) => ({
          ...prev,
          [currentPracticeQuestion.id]: optionIndex,
        }));

        const outcome = recordPracticeAttempt(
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

      if (!currentExamQuestion || examReport !== null) return;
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
    ],
  );

  const handleGoPrev = useCallback(() => {
    if (mode === 'practice') {
      setPracticeIndex((idx) => Math.max(0, idx - 1));
      return;
    }
    if (examReport && postExamFilteredIndices.length > 0) {
      const pos = postExamFilteredIndices.indexOf(safeExamIndex);
      if (pos > 0) {
        setExamIndex(postExamFilteredIndices[pos - 1]!);
      } else if (pos === -1) {
        setExamIndex(postExamFilteredIndices[0]!);
      }
      return;
    }
    setExamIndex((idx) => Math.max(0, idx - 1));
  }, [examReport, mode, postExamFilteredIndices, safeExamIndex]);

  const handleGoNext = useCallback(() => {
    if (mode === 'practice') {
      setPracticeIndex((idx) => Math.min(Math.max(0, practiceDeck.length - 1), idx + 1));
      return;
    }
    if (examReport && postExamFilteredIndices.length > 0) {
      const pos = postExamFilteredIndices.indexOf(safeExamIndex);
      if (pos >= 0 && pos < postExamFilteredIndices.length - 1) {
        setExamIndex(postExamFilteredIndices[pos + 1]!);
      } else if (pos === -1) {
        setExamIndex(postExamFilteredIndices[0]!);
      }
      return;
    }
    setExamIndex((idx) => Math.min(Math.max(0, examDeck.length - 1), idx + 1));
  }, [
    examDeck.length,
    examReport,
    mode,
    postExamFilteredIndices,
    practiceDeck.length,
    safeExamIndex,
  ]);

  const handleToggleCurrentExamReviewFlag = useCallback(() => {
    if (mode !== 'exam' || !currentExamQuestion || examReport !== null) return;
    setExamReviewFlags((prev) => ({
      ...prev,
      [currentExamQuestion.id]: !prev[currentExamQuestion.id],
    }));
  }, [currentExamQuestion, examReport, mode]);

  // =========================================================================
  // PHÍM TẮT BÀN PHÍM (1–4 / A–D chọn đáp án, ← / → chuyển câu, F cắm cờ xem lại)
  // =========================================================================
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
    setSessionShuffledPracticeAnswers((prev) => {
      const next = { ...prev };
      delete next[qid];
      return next;
    });
    setGraduatedNoticeIds((prev) => {
      const next = { ...prev };
      delete next[qid];
      return next;
    });
    setPersisted((prev) => resetPracticeProgress(prev, [qid]));
  };

  const handleResetActiveScopePractice = () => {
    const ids = practiceDeck.map((q) => q.id);
    setSessionShuffledPracticeAnswers({});
    setGraduatedNoticeIds({});
    setPracticeIndex(0);
    setPersisted((prev) => resetPracticeProgress(prev, ids));
  };

  const handleRemoveFromWrongBook = (questionId: string) => {
    setPersisted((prev) => removeWrongQuestion(prev, questionId));
  };

  const examAnsweredCount = useMemo(
    () => examDeck.filter((q) => examAnswers[q.id] !== undefined).length,
    [examAnswers, examDeck],
  );
  const examUnansweredCount = Math.max(0, examDeck.length - examAnsweredCount);
  const examReviewFlagCount = useMemo(
    () => examDeck.filter((q) => Boolean(examReviewFlags[q.id])).length,
    [examDeck, examReviewFlags],
  );

  const practiceMasteredStats = useMemo(() => {
    const entries = Object.values(persisted.practiceAnswers);
    const totalDone = entries.length;
    const totalRight = entries.filter((item) => item.isCorrect).length;
    const accuracy = totalDone > 0 ? Math.round((totalRight / totalDone) * 100) : 0;
    return { totalDone, totalRight, accuracy };
  }, [persisted.practiceAnswers]);

  const bestExamScore = useMemo(() => {
    if (persisted.mockExamHistory.length === 0) return null;
    return Math.max(...persisted.mockExamHistory.map((h) => h.scoreOn10));
  }, [persisted.mockExamHistory]);

  const practiceDeckDoneCount = useMemo(
    () =>
      practiceDeck.filter(
        (q) =>
          sessionShuffledPracticeAnswers[q.id] !== undefined ||
          persisted.practiceAnswers[q.id] !== undefined,
      ).length,
    [persisted.practiceAnswers, practiceDeck, sessionShuffledPracticeAnswers],
  );

  // =========================================================================
  // SKELETON LOADING & ERROR STATE (CHỐNG CLS)
  // =========================================================================
  if (loadError) {
    return (
      <div
        role="alert"
        className="mx-auto max-w-2xl rounded-2xl border border-[#8F3D35]/40 bg-[var(--bg-workspace)] p-8 text-center shadow-xs"
      >
        <AlertCircle
          className="mx-auto h-10 w-10 text-[#8F3D35] dark:text-[#DF7B70]"
          aria-hidden="true"
        />
        <h2 className="mt-3 font-serif text-xl font-bold text-[var(--text-main)]">
          Tải ngân hàng câu hỏi thất bại
        </h2>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">{loadError}</p>
        <button
          type="button"
          onClick={() => {
            setLoadError(null);
            setBank(null);
          }}
          className="mt-5 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl bg-[#8F3D35] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#753029]"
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
        aria-busy="true"
        aria-label="Đang tải ngân hàng 300 câu ôn tập Giáo dục học"
        className="space-y-6"
      >
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-workspace)] p-6">
          <Skeleton className="h-5 w-48" />
          <Skeleton className="mt-3 h-9 w-96 max-w-full" />
          <div className="mt-5 grid grid-cols-3 gap-3">
            <Skeleton className="h-16 rounded-xl" />
            <Skeleton className="h-16 rounded-xl" />
            <Skeleton className="h-16 rounded-xl" />
          </div>
        </div>
        <div className="space-y-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-workspace)] p-6">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-7 w-full" />
          <Skeleton className="h-13 w-full rounded-xl" />
          <Skeleton className="h-13 w-full rounded-xl" />
          <Skeleton className="h-13 w-full rounded-xl" />
          <Skeleton className="h-13 w-full rounded-xl" />
        </div>
      </div>
    );
  }

  // Cửa sổ nhảy nhanh 11 câu lân cận gọn gàng nằm ngay trong chân phiếu Luyện tập
  const practiceWindowSize = 11;
  const practiceWindowStart = Math.max(
    0,
    Math.min(
      safePracticeIndex - Math.floor(practiceWindowSize / 2),
      practiceDeck.length - practiceWindowSize,
    ),
  );
  const practiceWindowEnd = Math.min(practiceDeck.length, practiceWindowStart + practiceWindowSize);
  const practiceWindowIndices: number[] = [];
  for (let i = practiceWindowStart; i < practiceWindowEnd; i += 1) {
    practiceWindowIndices.push(i);
  }

  const practiceProgressPercent =
    practiceDeck.length > 0 ? Math.round((practiceDeckDoneCount / practiceDeck.length) * 100) : 0;
  const examProgressPercent =
    examDeck.length > 0 ? Math.round((examAnsweredCount / examDeck.length) * 100) : 0;

  return (
    <div data-testid="gdh-quiz-workspace" className="space-y-6">
      {/* =====================================================================
          1. MASTHEAD HỌC THUẬT SWISS NEO-EDITORIAL + 3 Ô TELEMETRY BENTO
          ===================================================================== */}
      {!embedded ? (
        <section
          aria-label="Tổng quan Không gian Ôn tập Giáo dục học"
          className="grid grid-cols-1 items-end gap-6 lg:grid-cols-12"
        >
          <div className="space-y-3 lg:col-span-7">
            <div className="flex flex-wrap items-center gap-2">
              <Link
                to={ROUTES.subjectOverview('giao-duc-hoc')}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-workspace)]/90 px-3 py-1 text-xs font-semibold text-[var(--text-secondary)] shadow-2xs transition-all hover:-translate-y-0.5 hover:border-[#8F3D35]/40 hover:text-[#8F3D35] dark:hover:border-[#DF7B70]/45 dark:hover:text-[#F29B91]"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Giáo dục học</span>
              </Link>

              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E4CCC9] bg-[#FBF4F3] px-3 py-1 font-mono text-[11px] font-bold tracking-wider text-[#8F3D35] uppercase dark:border-[#3F2624] dark:bg-[#211514] dark:text-[#F29B91]">
                <GraduationCap className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {bank.meta.courseCode} · {bank.meta.institution}
                </span>
              </span>
            </div>

            <div>
              <h1 className="font-serif text-3xl leading-[1.15] font-semibold tracking-tight text-[var(--text-main)] sm:text-4xl">
                Ôn tập &amp; Thi thử {bank.meta.courseName}
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--text-secondary)]">
                Ngân hàng {bank.meta.totalQuestions} câu hỏi trắc nghiệm chuẩn đầu ra CLO1–CLO9,
                tích hợp Sổ tay câu hay sai thông minh và phòng thi mô phỏng cấu trúc đề kết thúc
                học phần A2.4.
              </p>
            </div>
          </div>

          {/* 3 Ô chỉ số Almanac Bento cân xứng bên phải */}
          <div className="grid grid-cols-3 gap-2.5 sm:gap-3 lg:col-span-5">
            <div className="flex flex-col justify-between rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-workspace)]/92 p-3.5 shadow-2xs backdrop-blur-xs">
              <span className="font-mono text-[10px] font-bold tracking-wider text-[var(--text-muted)] uppercase">
                Đã ôn luyện
              </span>
              <div className="mt-1.5 flex items-baseline gap-1 font-mono tabular-nums">
                <strong className="font-serif text-xl font-bold text-[var(--text-main)] sm:text-2xl">
                  {practiceMasteredStats.totalDone}
                </strong>
                <span className="text-xs text-[var(--text-muted)]">
                  /{bank.meta.totalQuestions}
                </span>
              </div>
              <span className="mt-1 font-mono text-[11px] text-[#1B5E4A] dark:text-[#6EE7B7]">
                {practiceMasteredStats.totalDone > 0
                  ? `${practiceMasteredStats.accuracy}% chính xác`
                  : 'Sẵn sàng luyện'}
              </span>
            </div>

            <button
              type="button"
              onClick={() => {
                handleSwitchMode('practice');
                handleSelectScope('wrong-book');
              }}
              title="Mở ngay Sổ tay câu hay sai"
              className="group flex cursor-pointer flex-col justify-between rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-workspace)]/92 p-3.5 text-left shadow-2xs backdrop-blur-xs transition-all hover:-translate-y-0.5 hover:border-[#8F3D35]/50 dark:hover:border-[#DF7B70]/50"
            >
              <span className="font-mono text-[10px] font-bold tracking-wider text-[var(--text-muted)] uppercase group-hover:text-[#8F3D35] dark:group-hover:text-[#F29B91]">
                Sổ tay câu sai
              </span>
              <div className="mt-1.5 flex items-baseline gap-1 font-mono tabular-nums">
                <strong
                  data-testid="wrong-book-count"
                  className="font-serif text-xl font-bold text-[#8F3D35] sm:text-2xl dark:text-[#F29B91]"
                >
                  {persisted.wrongQuestionIds.length}
                </strong>
                <span className="text-xs text-[var(--text-muted)]">câu</span>
              </div>
              <span className="mt-1 font-mono text-[11px] text-[var(--text-secondary)]">
                Đúng 2 lần tự gỡ
              </span>
            </button>

            <div className="flex flex-col justify-between rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-workspace)]/92 p-3.5 shadow-2xs backdrop-blur-xs">
              <span className="font-mono text-[10px] font-bold tracking-wider text-[var(--text-muted)] uppercase">
                Điểm thi thử
              </span>
              <div className="mt-1.5 flex items-baseline gap-1 font-mono tabular-nums">
                <strong className="font-serif text-xl font-bold text-[var(--text-main)] sm:text-2xl">
                  {bestExamScore !== null ? bestExamScore.toFixed(1) : '—'}
                </strong>
                <span className="text-xs text-[var(--text-muted)]">/10</span>
              </div>
              <span className="mt-1 font-mono text-[11px] text-[var(--text-secondary)]">
                {persisted.mockExamHistory.length} lượt đã nộp
              </span>
            </div>
          </div>
        </section>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
          <span>
            Đã luyện{' '}
            <strong className="font-mono text-[var(--text-main)]">
              {practiceMasteredStats.totalDone}/{bank.meta.totalQuestions}
            </strong>{' '}
            câu · Sổ tay câu sai:{' '}
            <strong
              data-testid="wrong-book-count"
              className="font-mono text-[#8F3D35] dark:text-[#F29B91]"
            >
              {persisted.wrongQuestionIds.length}
            </strong>{' '}
            câu
          </span>
        </div>
      )}

      {/* =====================================================================
          2. BẢNG ĐIỀU KHIỂN BLUEPRINT (SLIDING MODE TABS + BỘ LỌC PHÂN TẦNG)
          ===================================================================== */}
      <BlueprintSectionFrame
        crosshairColor="#8F3D35"
        className="rounded-2xl border-[#D8E0DD] bg-[var(--bg-workspace)]/95 shadow-xs dark:border-[#242E2B]"
        innerClassName="overflow-hidden rounded-2xl"
      >
        <TelemetrySpecBar
          sectionCode="ASSESSMENT.STUDIO // EDUC2802"
          subtitle="Chuẩn đánh giá HCMUE"
          accentHex="#8F3D35"
          showLiveCoordinates={false}
          items={[
            { label: 'NGÂN HÀNG', value: `${bank.meta.totalQuestions} CÂU` },
            { label: 'TRỌNG TÂM A2.4', value: `${bank.meta.finalFocusCount} CÂU` },
            { label: 'HIỆU ĐÍNH', value: `${bank.meta.correctedFromSourceCount} CÂU` },
          ]}
        />

        <div className="space-y-4 p-4 sm:p-5">
          {/* Hàng 1: SlidingTabBar chuyển chế độ + 2 công tắc cấu hình đề */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <SlidingTabBar
              ariaLabel="Chế độ ôn tập Giáo dục học"
              activeId={mode}
              accentHex="#8F3D35"
              darkAccentHex="#A8443A"
              onChange={(id) => handleSwitchMode(id as QuizMode)}
              tabs={[
                {
                  id: 'practice',
                  testId: 'mode-tab-practice',
                  label: 'Luyện tập chuyên đề',
                  badge: scopeCounts ? `${scopeCounts[scope]} câu` : undefined,
                  icon: <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
                },
                {
                  id: 'exam',
                  testId: 'mode-tab-exam',
                  label: 'Thi thử chuẩn A2.4',
                  badge: "50 câu · 45'",
                  icon: <FileCheck2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
                },
              ]}
            />

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                data-testid="toggle-hide-flagged"
                aria-pressed={hideFlagged}
                onClick={handleToggleHideFlagged}
                className={cn(
                  'inline-flex min-h-9 cursor-pointer items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all duration-150 focus-visible:ring-2 focus-visible:ring-[#8F3D35] focus-visible:outline-none active:scale-[0.98]',
                  hideFlagged
                    ? 'border-amber-600/50 bg-amber-500/14 text-amber-900 dark:border-amber-400/50 dark:bg-amber-400/18 dark:text-amber-200'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-main)]',
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    'h-2 w-2 rounded-full transition-colors',
                    hideFlagged ? 'bg-amber-600 dark:bg-amber-400' : 'bg-[var(--border-strong)]',
                  )}
                />
                <EyeOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Ẩn {bank.meta.flaggedCount} câu cắm cờ</span>
              </button>

              <button
                type="button"
                data-testid="toggle-shuffle-all"
                aria-pressed={shuffleEnabled}
                onClick={handleToggleShuffle}
                className={cn(
                  'inline-flex min-h-9 cursor-pointer items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all duration-150 focus-visible:ring-2 focus-visible:ring-[#8F3D35] focus-visible:outline-none active:scale-[0.98]',
                  shuffleEnabled
                    ? 'border-[#E4CCC9] bg-[#FBF4F3] text-[#8F3D35] dark:border-[#3F2624] dark:bg-[#211514] dark:text-[#F29B91]'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-main)]',
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    'h-2 w-2 rounded-full transition-colors',
                    shuffleEnabled ? 'bg-[#8F3D35] dark:bg-[#DF7B70]' : 'bg-[var(--border-strong)]',
                  )}
                />
                <Shuffle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Xáo trộn câu &amp; đáp án</span>
              </button>
            </div>
          </div>

          {/* Hàng 2: Bộ lọc 2 phân nhóm rõ ràng (Nhóm Phạm vi tổng hợp | Nhóm Nội dung ND1–ND5) */}
          <div
            role="group"
            aria-label="Bộ lọc phạm vi câu hỏi"
            className="flex flex-wrap items-center gap-2 border-t border-[var(--border-hairline)] pt-3.5"
          >
            {/* Phân nhóm A: Phạm vi tổng hợp */}
            <div className="flex flex-wrap items-center gap-1.5">
              {PRIMARY_SCOPE_OPTIONS.map((opt) => {
                const count = scopeCounts ? scopeCounts[opt.id] : 0;
                const isSelected = scope === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    title={opt.tooltip}
                    data-testid={`scope-filter-${opt.id}`}
                    aria-pressed={isSelected}
                    onClick={() => handleSelectScope(opt.id)}
                    className={cn(
                      'inline-flex min-h-8.5 cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all duration-150 focus-visible:ring-2 focus-visible:ring-[#8F3D35] focus-visible:outline-none active:scale-[0.98]',
                      isSelected
                        ? 'border-[#8F3D35] bg-[#8F3D35] text-white shadow-2xs dark:border-[#DF7B70] dark:bg-[#DF7B70] dark:text-[#121716]'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[#8F3D35]/40 hover:bg-[var(--bg-workspace)] hover:text-[var(--text-main)]',
                    )}
                  >
                    <span>{opt.shortLabel}</span>
                    <span
                      className={cn(
                        'rounded px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums',
                        isSelected
                          ? 'bg-white/20 text-white dark:bg-black/15 dark:text-[#121716]'
                          : 'bg-[var(--bg-workspace)] text-[var(--text-muted)]',
                      )}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            <span
              aria-hidden="true"
              className="mx-1 hidden h-5 w-px bg-[var(--border-hairline)] lg:inline-block"
            />

            {/* Phân nhóm B: Dải chuyên đề ND1 → ND5 đóng khung liền lạc */}
            <div className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1">
              <span className="px-2 font-mono text-[10px] font-bold tracking-wider text-[var(--text-muted)] uppercase">
                Chuyên đề:
              </span>
              {PART_SCOPE_OPTIONS.map((opt) => {
                const count = scopeCounts ? scopeCounts[opt.id] : 0;
                const isSelected = scope === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    title={opt.tooltip}
                    data-testid={`scope-filter-${opt.id}`}
                    aria-pressed={isSelected}
                    onClick={() => handleSelectScope(opt.id)}
                    className={cn(
                      'inline-flex min-h-7 cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition-all duration-150 focus-visible:ring-2 focus-visible:ring-[#8F3D35] focus-visible:outline-none',
                      isSelected
                        ? 'bg-[#8F3D35] text-white shadow-2xs dark:bg-[#DF7B70] dark:text-[#121716]'
                        : 'text-[var(--text-secondary)] hover:bg-[var(--bg-workspace)] hover:text-[var(--text-main)]',
                    )}
                  >
                    <span>{opt.shortLabel}</span>
                    <span
                      className={cn(
                        'font-mono text-[10px] tabular-nums',
                        isSelected
                          ? 'text-white/85 dark:text-[#121716]/80'
                          : 'text-[var(--text-muted)]',
                      )}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {mode === 'exam' && pendingExamRedealtNotice && examReport === null && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/40 bg-amber-500/12 px-3.5 py-2.5 text-xs text-amber-950 dark:text-amber-100">
              <span>
                Bạn vừa đổi bộ lọc trong khi đang làm dở đề thi ({examAnsweredCount}/
                {examDeck.length} câu). Phát đề 50 câu mới theo bộ lọc vừa chọn?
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
                  className="cursor-pointer rounded-lg bg-[#8F3D35] px-3 py-1 font-bold text-white transition-colors hover:bg-[#753029]"
                >
                  Phát đề mới
                </button>
                <button
                  type="button"
                  onClick={() => setPendingExamRedealtNotice(false)}
                  className="cursor-pointer rounded-lg border border-amber-600/40 px-2.5 py-1 font-semibold hover:bg-amber-500/15"
                >
                  Giữ đề hiện tại
                </button>
              </div>
            </div>
          )}
        </div>
      </BlueprintSectionFrame>

      {/* =====================================================================
          3. KHÔNG GIAN LÀM BÀI CHẾ ĐỘ LUYỆN TẬP (PHIẾU CÂU HỎI HỢP NHẤT)
          ===================================================================== */}
      {mode === 'practice' && (
        <>
          {practiceDeck.length === 0 || !currentPracticeQuestion ? (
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
              <p className="mx-auto mt-1.5 max-w-lg text-sm leading-relaxed text-[var(--text-secondary)]">
                {scope === 'wrong-book'
                  ? 'Các câu trả lời sai trong lúc ôn luyện hoặc thi thử sẽ tự động lưu vào đây và tự gỡ khi bạn trả lời đúng 2 lần liên tiếp.'
                  : 'Hãy thử đổi phạm vi chuyên đề hoặc tắt tùy chọn ẩn câu cắm cờ.'}
              </p>
              <button
                type="button"
                onClick={() => handleSelectScope('final-focus')}
                className="mt-5 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl bg-[#8F3D35] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#753029] dark:bg-[#DF7B70] dark:text-[#121716]"
              >
                <span>Ôn Trọng tâm cuối kỳ A2.4 ({bank.meta.finalFocusCount} câu)</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <QuizQuestionCard
              question={currentPracticeQuestion}
              questionNumber={safePracticeIndex + 1}
              totalQuestions={practiceDeck.length}
              selectedOption={activePracticeSelectedOption}
              revealAnswer={activePracticeSelectedOption !== null}
              canSelect={activePracticeSelectedOption === null}
              onSelectOption={handleSelectOption}
              deckProgressPercent={practiceProgressPercent}
              headerRightAddon={
                <div className="flex items-center gap-2">
                  <span className="hidden rounded-md border border-[var(--border-hairline)] bg-[var(--bg-workspace)] px-2 py-0.5 font-mono text-[11px] font-semibold text-[var(--text-secondary)] tabular-nums sm:inline-block">
                    Đã làm {practiceDeckDoneCount}/{practiceDeck.length}
                  </span>

                  {shuffleEnabled && (
                    <button
                      type="button"
                      onClick={() =>
                        rebuildPracticeDeck(
                          bank,
                          scope,
                          hideFlagged,
                          true,
                          persisted.wrongQuestionIds,
                        )
                      }
                      className="inline-flex min-h-7 cursor-pointer items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-workspace)] px-2 py-0.5 text-[11px] font-semibold text-[var(--text-secondary)] transition-colors hover:border-[#8F3D35] hover:text-[#8F3D35]"
                    >
                      <Shuffle className="h-3 w-3" aria-hidden="true" />
                      <span>Xáo lại</span>
                    </button>
                  )}

                  {practiceDeckDoneCount > 0 && (
                    <button
                      type="button"
                      data-testid="reset-scope-practice-btn"
                      onClick={handleResetActiveScopePractice}
                      title="Xóa lựa chọn của bộ lọc hiện tại để luyện lại từ đầu"
                      className="inline-flex min-h-7 cursor-pointer items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-workspace)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--text-secondary)] transition-colors hover:border-[#8F3D35] hover:text-[#8F3D35] dark:hover:border-[#DF7B70] dark:hover:text-[#F29B91]"
                    >
                      <RotateCcw className="h-3 w-3" aria-hidden="true" />
                      <span>Làm lại bộ này</span>
                    </button>
                  )}
                </div>
              }
              onRetryQuestion={
                activePracticeSelectedOption !== null
                  ? handleRetryCurrentPracticeQuestion
                  : undefined
              }
              isInWrongBook={persisted.wrongQuestionIds.includes(currentPracticeQuestion.id)}
              wrongRecoveryStreak={persisted.wrongRecoveryStreaks[currentPracticeQuestion.id] ?? 0}
              justGraduatedFromWrongBook={Boolean(graduatedNoticeIds[currentPracticeQuestion.id])}
              onRemoveFromWrongBook={() => handleRemoveFromWrongBook(currentPracticeQuestion.id)}
              footerSlot={
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    data-testid="prev-question-btn"
                    disabled={safePracticeIndex === 0}
                    onClick={handleGoPrev}
                    className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-workspace)] px-4 py-2 text-xs font-bold text-[var(--text-main)] transition-all duration-150 hover:border-[var(--border-strong)] focus-visible:ring-2 focus-visible:ring-[#8F3D35] focus-visible:outline-none active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 sm:text-sm"
                  >
                    <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Câu trước</span>
                  </button>

                  <div className="flex flex-col items-center gap-1.5">
                    <div
                      aria-label="Nhảy nhanh tới câu lân cận"
                      className="flex flex-wrap items-center justify-center gap-1"
                    >
                      {practiceWindowIndices.map((idx) => {
                        const q = practiceDeck[idx]!;
                        const persistedAns = persisted.practiceAnswers[q.id];
                        const hasSessionAns = sessionShuffledPracticeAnswers[q.id] !== undefined;
                        const isCurrent = idx === safePracticeIndex;

                        let dotClass =
                          'border-[var(--border-hairline)] bg-[var(--bg-workspace)] text-[var(--text-secondary)] hover:border-[#8F3D35]/50';
                        if (persistedAns) {
                          dotClass = persistedAns.isCorrect
                            ? 'border-[#1B5E4A]/45 bg-[#1B5E4A]/14 text-[#1B5E4A] dark:border-[#52B394]/45 dark:bg-[#52B394]/20 dark:text-[#6EE7B7]'
                            : 'border-[#8F3D35]/45 bg-[#8F3D35]/14 text-[#8F3D35] dark:border-[#DF7B70]/45 dark:bg-[#DF7B70]/20 dark:text-[#FCA5A5]';
                        } else if (hasSessionAns) {
                          dotClass =
                            'border-[#8F3D35] bg-[#FBF4F3] text-[#8F3D35] dark:border-[#DF7B70] dark:bg-[#211514] dark:text-[#F29B91]';
                        }

                        return (
                          <button
                            key={q.id}
                            type="button"
                            onClick={() => setPracticeIndex(idx)}
                            aria-label={`Đến câu ${idx + 1}`}
                            aria-current={isCurrent ? 'step' : undefined}
                            className={cn(
                              'inline-flex h-8 min-w-8 cursor-pointer items-center justify-center rounded-lg border px-1.5 font-mono text-xs font-bold tabular-nums transition-all',
                              dotClass,
                              isCurrent && 'ring-2 ring-[#8F3D35] dark:ring-[#DF7B70]',
                            )}
                          >
                            {idx + 1}
                          </button>
                        );
                      })}
                    </div>

                    <div className="hidden items-center gap-1.5 text-[11px] text-[var(--text-muted)] md:flex">
                      <Keyboard className="h-3 w-3 shrink-0" aria-hidden="true" />
                      <span>Phím tắt:</span>
                      <Kbd className="px-1 py-0 text-[10px]">1–4</Kbd>
                      <span>/</span>
                      <Kbd className="px-1 py-0 text-[10px]">A–D</Kbd>
                      <span>chọn ·</span>
                      <Kbd className="px-1 py-0 text-[10px]">←</Kbd>
                      <Kbd className="px-1 py-0 text-[10px]">→</Kbd>
                      <span>chuyển câu</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    data-testid="next-question-btn"
                    disabled={safePracticeIndex >= practiceDeck.length - 1}
                    onClick={handleGoNext}
                    className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-xl bg-[#8F3D35] px-4 py-2 text-xs font-bold text-white shadow-2xs transition-all duration-150 hover:bg-[#753029] focus-visible:ring-2 focus-visible:ring-[#8F3D35] focus-visible:outline-none active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 sm:text-sm dark:bg-[#DF7B70] dark:text-[#121716] dark:hover:bg-[#E99288]"
                  >
                    <span>Câu tiếp</span>
                    <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                  </button>
                </div>
              }
            />
          )}
        </>
      )}

      {/* =====================================================================
          4. KHÔNG GIAN PHÒNG THI THỬ CHUẨN A2.4 (2 CỘT CÂN XỨNG — LƯỚI 5×10 VỪA KHÍT)
          ===================================================================== */}
      {mode === 'exam' && (
        <div className="space-y-6">
          {examReport && (
            <MockExamReportPanel
              report={examReport}
              history={persisted.mockExamHistory}
              onStartNewExam={() =>
                startFreshMockExam(
                  bank,
                  scope,
                  hideFlagged,
                  shuffleEnabled,
                  persisted.wrongQuestionIds,
                )
              }
              onClearHistory={() => setPersisted((prev) => clearMockExamHistory(prev))}
            />
          )}

          {examDeck.length === 0 || !currentExamQuestion ? (
            <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-workspace)] p-8 text-center">
              <p className="text-sm text-[var(--text-secondary)]">
                Không đủ câu hỏi trong bộ lọc hiện tại để tạo đề thi thử.
              </p>
              <button
                type="button"
                onClick={() =>
                  startFreshMockExam(
                    bank,
                    'final-focus',
                    hideFlagged,
                    shuffleEnabled,
                    persisted.wrongQuestionIds,
                  )
                }
                className="mt-4 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl bg-[#8F3D35] px-5 py-2.5 text-sm font-semibold text-white"
              >
                <span>Phát đề chuẩn A2.4 (50 câu)</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
              {/* Cột chính (8 cột): Phiếu câu hỏi hợp nhất */}
              <div className="space-y-4 lg:col-span-8">
                {examReport && (
                  <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-workspace)] p-3 text-xs shadow-2xs">
                    <span className="font-bold text-[var(--text-secondary)]">Lọc bài làm:</span>
                    {(
                      [
                        { id: 'all', label: `Tất cả (${examReport.totalQuestions})` },
                        { id: 'wrong', label: `Câu sai (${examReport.wrongCount})` },
                        { id: 'unanswered', label: `Bỏ trống (${examReport.unansweredCount})` },
                        { id: 'flagged', label: `Cắm cờ (${examReviewFlagCount})` },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => {
                          setPostExamFilter(tab.id);
                          const matchingIdx = examReport.items.findIndex((it) => {
                            if (tab.id === 'all') return true;
                            if (tab.id === 'wrong') return it.isAnswered && !it.isCorrect;
                            if (tab.id === 'unanswered') return !it.isAnswered;
                            return Boolean(examReviewFlags[it.question.id]);
                          });
                          if (matchingIdx >= 0) {
                            setExamIndex(matchingIdx);
                          }
                        }}
                        className={cn(
                          'min-h-8 cursor-pointer rounded-lg border px-3 py-1 font-semibold transition-colors',
                          postExamFilter === tab.id
                            ? 'border-[#8F3D35] bg-[#8F3D35] text-white dark:border-[#DF7B70] dark:bg-[#DF7B70] dark:text-[#121716]'
                            : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-main)]',
                        )}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                )}

                <QuizQuestionCard
                  question={currentExamQuestion}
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
                    examReport !== null &&
                    persisted.wrongQuestionIds.includes(currentExamQuestion.id)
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
                        disabled={
                          examReport
                            ? postExamFilteredIndices.indexOf(safeExamIndex) <= 0
                            : safeExamIndex === 0
                        }
                        onClick={handleGoPrev}
                        className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-workspace)] px-4 py-2 text-xs font-bold text-[var(--text-main)] transition-all hover:border-[var(--border-strong)] focus-visible:ring-2 focus-visible:ring-[#8F3D35] focus-visible:outline-none active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 sm:text-sm"
                      >
                        <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>Câu trước</span>
                      </button>

                      <div className="flex flex-col items-center gap-0.5 text-center">
                        <span className="font-mono text-xs font-bold text-[var(--text-main)] tabular-nums">
                          Câu {safeExamIndex + 1} / {examDeck.length}
                        </span>
                        <span className="hidden text-[10.5px] text-[var(--text-muted)] sm:inline">
                          Phím 1–4 / A–D chọn · ← → chuyển · F cắm cờ
                        </span>
                      </div>

                      <button
                        type="button"
                        data-testid="next-question-btn"
                        disabled={
                          examReport
                            ? postExamFilteredIndices.indexOf(safeExamIndex) >=
                              postExamFilteredIndices.length - 1
                            : safeExamIndex >= examDeck.length - 1
                        }
                        onClick={handleGoNext}
                        className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-xl bg-[#8F3D35] px-4 py-2 text-xs font-bold text-white shadow-2xs transition-all hover:bg-[#753029] focus-visible:ring-2 focus-visible:ring-[#8F3D35] focus-visible:outline-none active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 sm:text-sm dark:bg-[#DF7B70] dark:text-[#121716] dark:hover:bg-[#E99288]"
                      >
                        <span>Câu tiếp</span>
                        <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                      </button>
                    </div>
                  }
                />
              </div>

              {/* Cột phải (4 cột): Bảng điều khiển phòng thi A2.4 hợp nhất (Đồng hồ + Lưới 5×10 + Nộp bài) */}
              <aside
                data-testid="mock-exam-question-grid"
                aria-label="Bảng điều khiển và lưới 50 câu hỏi"
                className="overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-workspace)] shadow-[var(--shadow-card-mineral)] lg:sticky lg:top-16 lg:col-span-4"
              >
                {/* Khối Đồng hồ đếm ngược 45:00 & Tiến độ bài thi (khi đang làm bài) */}
                {examReport === null && (
                  <div className="border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]/85 p-4">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <span className="block font-mono text-[10px] font-bold tracking-wider text-[var(--text-muted)] uppercase">
                          Thời gian còn lại
                        </span>
                        <div
                          data-testid="mock-exam-timer"
                          className={cn(
                            'mt-0.5 inline-flex items-center gap-2 font-mono text-2xl font-bold tabular-nums',
                            remainingSeconds <= 60
                              ? 'text-[#8F3D35] dark:text-[#FCA5A5]'
                              : remainingSeconds <= 300
                                ? 'text-amber-700 dark:text-amber-300'
                                : 'text-[var(--text-main)]',
                          )}
                        >
                          <Clock
                            className="h-5 w-5 shrink-0 text-[#8F3D35] dark:text-[#DF7B70]"
                            aria-hidden="true"
                          />
                          <span>{formatExamClock(remainingSeconds)}</span>
                        </div>
                      </div>

                      <div className="text-right">
                        <span className="block font-mono text-[10px] font-bold tracking-wider text-[var(--text-muted)] uppercase">
                          Tiến độ phiếu
                        </span>
                        <strong className="mt-0.5 block font-mono text-lg font-bold text-[var(--text-main)] tabular-nums">
                          {examAnsweredCount}/{examDeck.length}
                        </strong>
                      </div>
                    </div>

                    <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[var(--border-hairline)]">
                      <div
                        className="h-full rounded-full bg-[#8F3D35] transition-all duration-300 dark:bg-[#DF7B70]"
                        style={{ width: `${examProgressPercent}%` }}
                      />
                    </div>
                  </div>
                )}

                {/* Phiếu trả lời trắc nghiệm chuẩn 10 cột × 5 hàng (vừa trọn khung nhìn Laptop) */}
                <div className="space-y-3.5 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-mono text-xs font-bold tracking-wider text-[var(--text-secondary)] uppercase">
                      Phiếu trả lời (1–{examDeck.length})
                    </h3>
                    {examReport === null && examUnansweredCount > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          const firstEmpty = examDeck.findIndex(
                            (q) => examAnswers[q.id] === undefined,
                          );
                          if (firstEmpty >= 0) setExamIndex(firstEmpty);
                        }}
                        className="cursor-pointer font-mono text-[11px] font-semibold text-[#8F3D35] hover:underline dark:text-[#F29B91]"
                      >
                        Câu chưa làm &rarr;
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-10 lg:grid-cols-10">
                    {examDeck.map((q, idx) => {
                      const isCurrent = idx === safeExamIndex;
                      const selected = examAnswers[q.id];
                      const isAnswered = selected !== undefined;
                      const isFlaggedForReview = Boolean(examReviewFlags[q.id]);

                      let cellClass =
                        'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[#8F3D35]/50 hover:text-[var(--text-main)]';

                      if (examReport) {
                        if (isAnswered && selected === q.answerIndex) {
                          cellClass =
                            'border-[#1B5E4A] bg-[#1B5E4A]/15 text-[#1B5E4A] dark:border-[#52B394] dark:bg-[#52B394]/22 dark:text-[#6EE7B7]';
                        } else if (isAnswered) {
                          cellClass =
                            'border-[#8F3D35] bg-[#8F3D35]/15 text-[#8F3D35] dark:border-[#DF7B70] dark:bg-[#DF7B70]/22 dark:text-[#FCA5A5]';
                        } else {
                          cellClass =
                            'border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-muted)]';
                        }
                      } else if (isAnswered) {
                        cellClass =
                          'border-[#8F3D35] bg-[#8F3D35] text-white dark:border-[#DF7B70] dark:bg-[#DF7B70] dark:text-[#121716]';
                      }

                      return (
                        <button
                          key={q.id}
                          type="button"
                          data-testid={`exam-grid-cell-${idx + 1}`}
                          onClick={() => setExamIndex(idx)}
                          aria-label={`Câu ${idx + 1}${isAnswered ? ' (đã chọn đáp án)' : ' (chưa làm)'}${isFlaggedForReview ? ' (đã cắm cờ xem lại)' : ''}`}
                          aria-current={isCurrent ? 'step' : undefined}
                          className={cn(
                            'relative inline-flex h-8.5 min-w-7 cursor-pointer items-center justify-center rounded-md border font-mono text-[11px] font-bold tabular-nums transition-all duration-150 focus-visible:ring-2 focus-visible:ring-[#8F3D35] focus-visible:outline-none active:scale-95',
                            cellClass,
                            isCurrent &&
                              'ring-2 ring-[#8F3D35] ring-offset-1 ring-offset-[var(--bg-workspace)] dark:ring-[#F29B91]',
                          )}
                        >
                          <span>{idx + 1}</span>
                          {isFlaggedForReview && (
                            <span
                              aria-hidden="true"
                              className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full border border-[var(--bg-workspace)] bg-amber-500"
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Chú giải trạng thái gọn gàng */}
                  <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5 border-t border-[var(--border-hairline)] pt-3 text-[11px] text-[var(--text-secondary)]">
                    {examReport === null ? (
                      <>
                        <span className="inline-flex items-center gap-1.5">
                          <span
                            className="h-2.5 w-2.5 rounded-xs bg-[#8F3D35] dark:bg-[#DF7B70]"
                            aria-hidden="true"
                          />
                          <span>Đã làm ({examAnsweredCount})</span>
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <span
                            className="h-2.5 w-2.5 rounded-xs border border-[var(--border-strong)] bg-[var(--bg-surface)]"
                            aria-hidden="true"
                          />
                          <span>Trống ({examUnansweredCount})</span>
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <span
                            className="h-2.5 w-2.5 rounded-full bg-amber-500"
                            aria-hidden="true"
                          />
                          <span>Cắm cờ ({examReviewFlagCount})</span>
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="inline-flex items-center gap-1">
                          <CheckCircle2
                            className="h-3.5 w-3.5 text-[#1B5E4A] dark:text-[#6EE7B7]"
                            aria-hidden="true"
                          />
                          <span>Đúng ({examReport.correctCount})</span>
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <span className="h-2.5 w-2.5 rounded-full bg-[#8F3D35] dark:bg-[#DF7B70]" />
                          <span>Sai ({examReport.wrongCount})</span>
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <span className="h-2.5 w-2.5 rounded-full border border-dashed border-[var(--border-strong)]" />
                          <span>Trống ({examReport.unansweredCount})</span>
                        </span>
                      </>
                    )}
                  </div>
                </div>

                {/* Cụm nút Nộp bài chấm điểm & Đổi đề mới hợp nhất ở đáy Console (không dùng modal che câu hỏi) */}
                {examReport === null && (
                  <div className="border-t border-[var(--border-hairline)] bg-[var(--bg-surface)]/80 p-4">
                    {confirmEarlySubmit ? (
                      <div
                        data-testid="inline-submit-confirm"
                        className="space-y-2.5 rounded-xl border border-amber-600/45 bg-amber-500/12 p-3 text-xs"
                      >
                        <p className="font-semibold text-amber-950 dark:text-amber-100">
                          Còn {examUnansweredCount} câu chưa chọn đáp án. Bạn chắc chắn muốn nộp
                          bài?
                        </p>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            data-testid="confirm-submit-exam-btn"
                            onClick={() => submitCurrentExam(elapsedSeconds)}
                            className="min-h-9 flex-1 cursor-pointer rounded-lg bg-[#8F3D35] px-3 py-1.5 font-bold text-white transition-colors hover:bg-[#753029]"
                          >
                            Xác nhận nộp
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmEarlySubmit(false)}
                            className="min-h-9 cursor-pointer rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-workspace)] px-3 py-1.5 font-semibold text-[var(--text-main)]"
                          >
                            Làm tiếp
                          </button>
                        </div>
                      </div>
                    ) : (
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
                          title="Phát một đề ngẫu nhiên 50 câu mới"
                          className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-workspace)] px-3 py-2 text-xs font-semibold text-[var(--text-secondary)] transition-colors hover:border-[#8F3D35]/50 hover:text-[var(--text-main)]"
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
                          className="inline-flex min-h-10 flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#8F3D35] px-4 py-2 text-xs font-bold text-white shadow-xs transition-all duration-150 hover:bg-[#753029] focus-visible:ring-2 focus-visible:ring-[#8F3D35] focus-visible:outline-none active:scale-[0.98] sm:text-sm dark:bg-[#DF7B70] dark:text-[#121716] dark:hover:bg-[#E99288]"
                        >
                          <Send className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>Nộp bài chấm điểm</span>
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </aside>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
