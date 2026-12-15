import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BookmarkCheck,
  CheckCircle2,
  Clock,
  EyeOff,
  FileCheck2,
  Flag,
  GraduationCap,
  Keyboard,
  RotateCcw,
  Send,
  Shuffle,
  Sparkles,
} from 'lucide-react';
import { type FC, useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { ROUTES } from '@/shared/config/routes';
import { cn } from '@/shared/lib/cn';
import { Kbd, Skeleton } from '@/shared/ui';
import { MockExamReportPanel } from './MockExamReportPanel';
import {
  countQuestionsByScope,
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
  /** Ẩn liên kết quay lại trang môn học khi nhúng trực tiếp bên trong tab môn học. */
  readonly embedded?: boolean;
}

type PostExamReviewFilter = 'all' | 'wrong' | 'unanswered' | 'flagged';

interface ScopeOptionItem {
  readonly id: QuizScopeFilter;
  readonly shortLabel: string;
}

const SCOPE_OPTIONS: readonly ScopeOptionItem[] = [
  { id: 'final-focus', shortLabel: 'Trọng tâm A2.4 (ND2,3,4)' },
  { id: 'all', shortLabel: 'Tất cả ngân hàng' },
  { id: 'tier-1', shortLabel: 'Chuẩn HCMUE Tầng 1' },
  { id: 'part-1', shortLabel: 'ND1' },
  { id: 'part-2', shortLabel: 'ND2' },
  { id: 'part-3', shortLabel: 'ND3' },
  { id: 'part-4', shortLabel: 'ND4' },
  { id: 'part-5', shortLabel: 'ND5' },
  { id: 'wrong-book', shortLabel: 'Sổ tay câu hay sai' },
];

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
    // Chỉ kích hoạt nạp lần đầu khi chưa có `bank`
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
          // Đề thi thử A2.4 mặc định xáo trộn thứ tự câu hỏi để mô phỏng phòng thi thật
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

  // Khi bật xáo trộn đáp án ở chế độ Luyện tập, quy đổi lựa chọn đã lưu (nếu có) hoặc chỉ giữ trong phiên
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

      // Chế độ Thi thử chuẩn A2.4 (chưa nộp bài)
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
    return { totalDone, totalRight };
  }, [persisted.practiceAnswers]);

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
        aria-label="Đang tải ngân hàng 300 câu trắc nghiệm Giáo dục học"
        className="space-y-6"
      >
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-workspace)] p-6">
          <Skeleton className="h-5 w-44" />
          <Skeleton className="mt-3 h-8 w-80 max-w-full" />
          <div className="mt-4 flex flex-wrap gap-2">
            <Skeleton className="h-10 w-44 rounded-xl" />
            <Skeleton className="h-10 w-52 rounded-xl" />
          </div>
        </div>
        <div className="space-y-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-workspace)] p-6">
          <Skeleton className="h-5 w-36" />
          <Skeleton className="h-7 w-full" />
          <Skeleton className="h-12 w-full rounded-xl" />
          <Skeleton className="h-12 w-full rounded-xl" />
          <Skeleton className="h-12 w-full rounded-xl" />
          <Skeleton className="h-12 w-full rounded-xl" />
        </div>
      </div>
    );
  }

  // Cửa sổ hiển thị nhanh 24 câu lân cận trong chế độ Luyện tập để không tạo 300 nút DOM nặng nề
  const practiceWindowStart = Math.max(
    0,
    Math.min(safePracticeIndex - 9, practiceDeck.length - 20),
  );
  const practiceWindowEnd = Math.min(practiceDeck.length, practiceWindowStart + 20);
  const practiceWindowIndices: number[] = [];
  for (let i = practiceWindowStart; i < practiceWindowEnd; i += 1) {
    practiceWindowIndices.push(i);
  }

  return (
    <div data-testid="gdh-quiz-workspace" className="space-y-6">
      {/* =====================================================================
          KHỐI ĐẦU TRANG: NHẬN DIỆN EDUC2802 + CHUYỂN CHẾ ĐỘ LUYỆN TẬP / THI THỬ A2.4
          ===================================================================== */}
      <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-workspace)] p-5 shadow-xs sm:p-7">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              {!embedded && (
                <Link
                  to={ROUTES.subjectOverview('giao-duc-hoc')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-semibold text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-main)]"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Giáo dục học</span>
                </Link>
              )}

              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#8F3D35]/30 bg-[#8F3D35]/10 px-3 py-0.5 font-mono text-xs font-bold text-[#8F3D35] dark:border-[#DF7B70]/35 dark:bg-[#DF7B70]/16 dark:text-[#F29B91]">
                <GraduationCap className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {bank.meta.courseCode} · {bank.meta.institution}
                </span>
              </span>

              <span className="font-mono text-xs text-[var(--text-muted)] tabular-nums">
                {bank.meta.totalQuestions} câu · {bank.meta.finalFocusCount} câu trọng tâm A2.4 ·{' '}
                {bank.meta.correctedFromSourceCount} câu đã hiệu đính
              </span>
            </div>

            <h1 className="font-serif text-2xl font-bold tracking-tight text-[var(--text-main)] sm:text-3xl">
              Luyện tập &amp; Thi thử Trắc nghiệm {bank.meta.courseName}
            </h1>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[var(--text-secondary)]">
              <span>
                Đã luyện:{' '}
                <strong className="font-mono text-[var(--text-main)] tabular-nums">
                  {practiceMasteredStats.totalDone}/{bank.meta.totalQuestions}
                </strong>{' '}
                câu (đúng {practiceMasteredStats.totalRight})
              </span>
              <span aria-hidden="true" className="text-[var(--border-strong)]">
                ·
              </span>
              <span>
                Sổ tay câu hay sai:{' '}
                <strong
                  data-testid="wrong-book-count"
                  className="font-mono text-[#8F3D35] tabular-nums dark:text-[#F29B91]"
                >
                  {persisted.wrongQuestionIds.length}
                </strong>{' '}
                câu
              </span>
              <span aria-hidden="true" className="text-[var(--border-strong)]">
                ·
              </span>
              <span>
                Lịch sử thi thử:{' '}
                <strong className="font-mono text-[var(--text-main)] tabular-nums">
                  {persisted.mockExamHistory.length}
                </strong>{' '}
                lần
              </span>
            </div>
          </div>

          {/* Bộ chuyển đổi 2 chế độ: Luyện tập vs Thi thử chuẩn A2.4 */}
          <div
            role="tablist"
            aria-label="Chế độ ôn luyện trắc nghiệm"
            className="inline-flex shrink-0 flex-wrap gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'practice'}
              data-testid="mode-tab-practice"
              onClick={() => handleSwitchMode('practice')}
              className={cn(
                'inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition-all duration-150 focus-visible:ring-2 focus-visible:ring-[var(--accent-os)] focus-visible:outline-none sm:text-sm',
                mode === 'practice'
                  ? 'bg-[#8F3D35] text-white shadow-xs dark:bg-[#DF7B70] dark:text-[#121716]'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-workspace)] hover:text-[var(--text-main)]',
              )}
            >
              <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Chế độ Luyện tập</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={mode === 'exam'}
              data-testid="mode-tab-exam"
              onClick={() => handleSwitchMode('exam')}
              className={cn(
                'inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition-all duration-150 focus-visible:ring-2 focus-visible:ring-[var(--accent-os)] focus-visible:outline-none sm:text-sm',
                mode === 'exam'
                  ? 'bg-[#8F3D35] text-white shadow-xs dark:bg-[#DF7B70] dark:text-[#121716]'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-workspace)] hover:text-[var(--text-main)]',
              )}
            >
              <FileCheck2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Thi thử chuẩn A2.4 (50 câu · 45&apos;)</span>
            </button>
          </div>
        </div>

        {/* ===================================================================
            BỘ LỌC NGÂN HÀNG CÂU HỎI & TÙY CHỌN CẮM CỜ / XÁO TRỘN
            =================================================================== */}
        <div className="mt-5 space-y-3 border-t border-[var(--border-hairline)] pt-4">
          <div
            className="flex flex-wrap items-center gap-1.5"
            role="group"
            aria-label="Phạm vi câu hỏi"
          >
            {SCOPE_OPTIONS.map((opt) => {
              const count = scopeCounts ? scopeCounts[opt.id] : 0;
              const isSelected = scope === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  data-testid={`scope-filter-${opt.id}`}
                  aria-pressed={isSelected}
                  onClick={() => handleSelectScope(opt.id)}
                  className={cn(
                    'inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all duration-150 focus-visible:ring-2 focus-visible:ring-[var(--accent-os)] focus-visible:outline-none active:scale-[0.98]',
                    isSelected
                      ? 'border-[var(--accent-os)] bg-[var(--accent-os)] text-white shadow-2xs'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-workspace)] hover:text-[var(--text-main)]',
                  )}
                >
                  <span>{opt.shortLabel}</span>
                  <span
                    className={cn(
                      'rounded px-1.5 py-0.5 font-mono text-[10.5px] font-bold tabular-nums',
                      isSelected
                        ? 'bg-white/20 text-white'
                        : 'bg-[var(--bg-workspace)] text-[var(--text-muted)]',
                    )}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                data-testid="toggle-hide-flagged"
                aria-pressed={hideFlagged}
                onClick={handleToggleHideFlagged}
                className={cn(
                  'inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all duration-150 focus-visible:ring-2 focus-visible:ring-[var(--accent-os)] focus-visible:outline-none active:scale-[0.98]',
                  hideFlagged
                    ? 'border-amber-600 bg-amber-500/14 text-amber-900 dark:border-amber-400 dark:bg-amber-400/18 dark:text-amber-200'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-main)]',
                )}
              >
                <EyeOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Ẩn {bank.meta.flaggedCount} câu cắm cờ</span>
              </button>

              <button
                type="button"
                data-testid="toggle-shuffle-all"
                aria-pressed={shuffleEnabled}
                onClick={handleToggleShuffle}
                className={cn(
                  'inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all duration-150 focus-visible:ring-2 focus-visible:ring-[var(--accent-os)] focus-visible:outline-none active:scale-[0.98]',
                  shuffleEnabled
                    ? 'border-[var(--accent-os)] bg-[var(--accent-os)]/12 text-[var(--accent-os)] dark:bg-[var(--accent-os)]/22 dark:text-[#6EE7B7]'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-main)]',
                )}
              >
                <Shuffle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Xáo trộn câu &amp; đáp án A/B/C/D</span>
              </button>
            </div>

            {/* Chú thích phím tắt nhanh gọn trên màn hình lớn */}
            <div className="hidden items-center gap-2 text-xs text-[var(--text-muted)] xl:flex">
              <Keyboard className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Phím tắt:</span>
              <Kbd>1–4</Kbd>
              <span>hoặc</span>
              <Kbd>A–D</Kbd>
              <span>chọn đáp án ·</span>
              <Kbd>←</Kbd>
              <Kbd>→</Kbd>
              <span>chuyển câu</span>
            </div>
          </div>

          {mode === 'exam' && pendingExamRedealtNotice && examReport === null && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/40 bg-amber-500/12 px-3.5 py-2.5 text-xs text-amber-950 dark:text-amber-100">
              <span>
                Bạn vừa đổi bộ lọc trong khi đang làm dở đề thi ({examAnsweredCount}/
                {examDeck.length} câu). Bạn có muốn phát đề 50 câu mới theo bộ lọc này không?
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
                  className="cursor-pointer rounded-lg bg-amber-700 px-3 py-1 font-bold text-white transition-colors hover:bg-amber-800"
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
      </section>

      {/* =====================================================================
          PHẦN 1: GIAO DIỆN CHẾ ĐỘ LUYỆN TẬP (PRACTICE MODE)
          ===================================================================== */}
      {mode === 'practice' && (
        <>
          {practiceDeck.length === 0 || !currentPracticeQuestion ? (
            <div
              data-testid="practice-empty-state"
              className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-workspace)] p-8 text-center shadow-xs"
            >
              <BookmarkCheck
                className="mx-auto h-10 w-10 text-[#1B5E4A] dark:text-[#52B394]"
                aria-hidden="true"
              />
              <h2 className="mt-3 font-serif text-xl font-bold text-[var(--text-main)]">
                {scope === 'wrong-book'
                  ? 'Sổ tay câu hay sai hiện đang trống'
                  : 'Không có câu hỏi khớp bộ lọc hiện tại'}
              </h2>
              <p className="mx-auto mt-1.5 max-w-lg text-sm text-[var(--text-secondary)]">
                {scope === 'wrong-book'
                  ? 'Các câu trả lời sai trong lúc luyện tập hoặc thi thử sẽ tự động lưu vào đây, và tự gỡ khi bạn làm đúng lại 2 lần liên tiếp.'
                  : 'Hãy thử đổi phạm vi nội dung hoặc tắt tùy chọn ẩn câu cắm cờ.'}
              </p>
              <button
                type="button"
                onClick={() => handleSelectScope('final-focus')}
                className="mt-5 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl bg-[#8F3D35] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#753029] dark:bg-[#DF7B70] dark:text-[#121716]"
              >
                <span>Luyện Trọng tâm cuối kỳ A2.4 ({bank.meta.finalFocusCount} câu)</span>
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Thanh tiến độ & điều hướng nhanh của bộ đang lọc */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-workspace)] px-4 py-3 text-xs">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="font-semibold text-[var(--text-main)]">
                    Tiến độ bộ lọc hiện tại:{' '}
                    <strong className="font-mono tabular-nums">
                      {practiceDeckDoneCount}/{practiceDeck.length}
                    </strong>{' '}
                    câu
                  </span>
                  <div className="hidden h-2 w-36 overflow-hidden rounded-full bg-[var(--border-hairline)] sm:block">
                    <div
                      className="h-full rounded-full bg-[#1B5E4A] transition-all duration-300 dark:bg-[#52B394]"
                      style={{
                        width: `${
                          practiceDeck.length > 0
                            ? Math.round((practiceDeckDoneCount / practiceDeck.length) * 100)
                            : 0
                        }%`,
                      }}
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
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
                      className="inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1 font-semibold text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-main)]"
                    >
                      <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Xáo lại</span>
                    </button>
                  )}

                  {practiceDeckDoneCount > 0 && (
                    <button
                      type="button"
                      data-testid="reset-scope-practice-btn"
                      onClick={handleResetActiveScopePractice}
                      className="inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1 font-semibold text-[var(--text-secondary)] transition-colors hover:border-[#8F3D35] hover:text-[#8F3D35] dark:hover:border-[#DF7B70] dark:hover:text-[#F29B91]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Làm lại bộ lọc này</span>
                    </button>
                  )}
                </div>
              </div>

              <QuizQuestionCard
                question={currentPracticeQuestion}
                questionNumber={safePracticeIndex + 1}
                totalQuestions={practiceDeck.length}
                selectedOption={activePracticeSelectedOption}
                revealAnswer={activePracticeSelectedOption !== null}
                canSelect={activePracticeSelectedOption === null}
                onSelectOption={handleSelectOption}
                onRetryQuestion={
                  activePracticeSelectedOption !== null
                    ? handleRetryCurrentPracticeQuestion
                    : undefined
                }
                isInWrongBook={persisted.wrongQuestionIds.includes(currentPracticeQuestion.id)}
                wrongRecoveryStreak={
                  persisted.wrongRecoveryStreaks[currentPracticeQuestion.id] ?? 0
                }
                justGraduatedFromWrongBook={Boolean(graduatedNoticeIds[currentPracticeQuestion.id])}
                onRemoveFromWrongBook={() => handleRemoveFromWrongBook(currentPracticeQuestion.id)}
              />

              {/* Thanh chuyển câu Trước / Tiếp & dải nhảy nhanh lân cận */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-workspace)] p-3.5 shadow-2xs">
                <button
                  type="button"
                  data-testid="prev-question-btn"
                  disabled={safePracticeIndex === 0}
                  onClick={handleGoPrev}
                  className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-bold text-[var(--text-main)] transition-all duration-150 hover:border-[var(--border-strong)] focus-visible:ring-2 focus-visible:ring-[var(--accent-os)] focus-visible:outline-none active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 sm:text-sm"
                >
                  <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Câu trước</span>
                </button>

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
                      'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]';
                    if (persistedAns) {
                      dotClass = persistedAns.isCorrect
                        ? 'border-[#1B5E4A]/40 bg-[#1B5E4A]/14 text-[#1B5E4A] dark:border-[#52B394]/45 dark:bg-[#52B394]/20 dark:text-[#6EE7B7]'
                        : 'border-[#8F3D35]/40 bg-[#8F3D35]/14 text-[#8F3D35] dark:border-[#DF7B70]/45 dark:bg-[#DF7B70]/20 dark:text-[#FCA5A5]';
                    } else if (hasSessionAns) {
                      dotClass =
                        'border-[var(--accent-os)] bg-[var(--accent-os)]/15 text-[var(--text-main)]';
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
                          isCurrent && 'ring-2 ring-[var(--accent-os)]',
                        )}
                      >
                        {idx + 1}
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  data-testid="next-question-btn"
                  disabled={safePracticeIndex >= practiceDeck.length - 1}
                  onClick={handleGoNext}
                  className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl bg-[var(--accent-os)] px-4 py-2 text-xs font-bold text-white transition-all duration-150 hover:bg-[var(--accent-primary-hover)] focus-visible:ring-2 focus-visible:ring-[var(--accent-os)] focus-visible:outline-none active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 sm:text-sm"
                >
                  <span>Câu tiếp</span>
                  <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* =====================================================================
          PHẦN 2: GIAO DIỆN CHẾ ĐỘ THI THỬ CHUẨN A2.4 (50 CÂU / 45:00)
          ===================================================================== */}
      {mode === 'exam' && (
        <div className="space-y-6">
          {/* Báo cáo chấm điểm thang 10 + Phân tích ND1–ND5 & CLO sau khi nộp bài */}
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

          {/* Thanh điều khiển đồng hồ đếm ngược 45:00 & Nộp bài trực tuyến (không dùng modal che câu hỏi) */}
          {examReport === null && examDeck.length > 0 && (
            <div className="sticky top-13 z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-workspace)]/95 px-4 py-3 shadow-xs backdrop-blur-md sm:px-5">
              <div className="flex flex-wrap items-center gap-3">
                <div
                  data-testid="mock-exam-timer"
                  className={cn(
                    'inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 font-mono text-sm font-bold tabular-nums',
                    remainingSeconds <= 60
                      ? 'border-[#8F3D35] bg-[#8F3D35]/15 text-[#8F3D35] dark:border-[#DF7B70] dark:bg-[#DF7B70]/22 dark:text-[#FCA5A5]'
                      : remainingSeconds <= 300
                        ? 'border-amber-600 bg-amber-500/15 text-amber-900 dark:border-amber-400 dark:bg-amber-400/20 dark:text-amber-200'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-main)]',
                  )}
                >
                  <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{formatExamClock(remainingSeconds)}</span>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]">
                  <span>
                    Đã làm:{' '}
                    <strong className="font-mono text-[var(--text-main)] tabular-nums">
                      {examAnsweredCount}/{examDeck.length}
                    </strong>
                  </span>
                  {examReviewFlagCount > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/12 px-2 py-0.5 font-mono font-semibold text-amber-900 dark:text-amber-200">
                      <Flag className="h-3 w-3 fill-current" aria-hidden="true" />
                      <span>{examReviewFlagCount}</span>
                    </span>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {confirmEarlySubmit ? (
                  <div
                    data-testid="inline-submit-confirm"
                    className="flex flex-wrap items-center gap-2 rounded-xl border border-amber-600/45 bg-amber-500/12 px-3 py-1.5 text-xs"
                  >
                    <span className="font-semibold text-amber-950 dark:text-amber-100">
                      Còn {examUnansweredCount} câu chưa làm. Nộp ngay?
                    </span>
                    <button
                      type="button"
                      data-testid="confirm-submit-exam-btn"
                      onClick={() => submitCurrentExam(elapsedSeconds)}
                      className="min-h-8 cursor-pointer rounded-lg bg-[#8F3D35] px-3 py-1 font-bold text-white transition-colors hover:bg-[#753029]"
                    >
                      Xác nhận nộp
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmEarlySubmit(false)}
                      className="min-h-8 cursor-pointer rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-workspace)] px-2.5 py-1 font-semibold text-[var(--text-main)]"
                    >
                      Làm tiếp
                    </button>
                  </div>
                ) : (
                  <>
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
                      className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-main)]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Đổi đề mới</span>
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
                      className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-xl bg-[#8F3D35] px-4 py-2 text-xs font-bold text-white shadow-xs transition-all duration-150 hover:bg-[#753029] focus-visible:ring-2 focus-visible:ring-[var(--accent-os)] focus-visible:outline-none active:scale-[0.98] sm:text-sm dark:bg-[#DF7B70] dark:text-[#121716] dark:hover:bg-[#E99288]"
                    >
                      <Send className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>Nộp bài chấm điểm</span>
                    </button>
                  </>
                )}
              </div>
            </div>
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
              {/* Cột chính (8 cột): Thẻ câu hỏi & Nút chuyển câu */}
              <div className="space-y-4 lg:col-span-8">
                {examReport && (
                  <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-workspace)] p-3 text-xs">
                    <span className="font-bold text-[var(--text-secondary)]">Xem lại bài làm:</span>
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
                            ? 'border-[var(--accent-os)] bg-[var(--accent-os)] text-white'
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
                />

                <div className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-workspace)] p-3.5 shadow-2xs">
                  <button
                    type="button"
                    data-testid="prev-question-btn"
                    disabled={
                      examReport
                        ? postExamFilteredIndices.indexOf(safeExamIndex) <= 0
                        : safeExamIndex === 0
                    }
                    onClick={handleGoPrev}
                    className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-bold text-[var(--text-main)] transition-all hover:border-[var(--border-strong)] focus-visible:ring-2 focus-visible:ring-[var(--accent-os)] focus-visible:outline-none active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 sm:text-sm"
                  >
                    <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Câu trước</span>
                  </button>

                  <span className="font-mono text-xs font-semibold text-[var(--text-muted)] tabular-nums">
                    Câu {safeExamIndex + 1} / {examDeck.length}
                  </span>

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
                    className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl bg-[var(--accent-os)] px-4 py-2 text-xs font-bold text-white transition-all hover:bg-[var(--accent-primary-hover)] focus-visible:ring-2 focus-visible:ring-[var(--accent-os)] focus-visible:outline-none active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 sm:text-sm"
                  >
                    <span>Câu tiếp</span>
                    <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* Cột phải (4 cột): Bảng lưới số câu 1–50 */}
              <aside
                data-testid="mock-exam-question-grid"
                aria-label="Bảng lưới điều hướng 50 câu hỏi"
                className="space-y-4 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-workspace)] p-5 shadow-xs lg:sticky lg:top-32 lg:col-span-4"
              >
                <div className="flex items-center justify-between gap-2 border-b border-[var(--border-hairline)] pb-3">
                  <h3 className="text-sm font-bold text-[var(--text-main)]">
                    Bảng câu hỏi (1–{examDeck.length})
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
                      className="cursor-pointer font-mono text-[11px] font-semibold text-[var(--accent-os)] hover:underline"
                    >
                      Đến câu chưa làm &rarr;
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-5 gap-2 sm:grid-cols-10 lg:grid-cols-5">
                  {examDeck.map((q, idx) => {
                    const isCurrent = idx === safeExamIndex;
                    const selected = examAnswers[q.id];
                    const isAnswered = selected !== undefined;
                    const isFlaggedForReview = Boolean(examReviewFlags[q.id]);

                    let cellClass =
                      'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-main)]';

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
                      cellClass = 'border-[var(--accent-os)] bg-[var(--accent-os)] text-white';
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
                          'relative inline-flex min-h-10 cursor-pointer items-center justify-center rounded-lg border font-mono text-xs font-bold tabular-nums transition-all duration-150 focus-visible:ring-2 focus-visible:ring-[var(--accent-os)] focus-visible:outline-none active:scale-95',
                          cellClass,
                          isCurrent && 'ring-2 ring-[#8F3D35] ring-offset-1 dark:ring-[#DF7B70]',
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

                {/* Chú giải trạng thái bảng lưới */}
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-[var(--border-hairline)] pt-3 text-[11px] text-[var(--text-secondary)]">
                  {examReport === null ? (
                    <>
                      <span className="inline-flex items-center gap-1.5">
                        <span
                          className="h-3 w-3 rounded bg-[var(--accent-os)]"
                          aria-hidden="true"
                        />
                        <span>Đã làm ({examAnsweredCount})</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span
                          className="h-3 w-3 rounded border border-[var(--border-strong)] bg-[var(--bg-surface)]"
                          aria-hidden="true"
                        />
                        <span>Chưa làm ({examUnansweredCount})</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span
                          className="h-2.5 w-2.5 rounded-full bg-amber-500"
                          aria-hidden="true"
                        />
                        <span>Cắm cờ xem lại ({examReviewFlagCount})</span>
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
                        <span>Bỏ trống ({examReport.unansweredCount})</span>
                      </span>
                    </>
                  )}
                </div>
              </aside>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
