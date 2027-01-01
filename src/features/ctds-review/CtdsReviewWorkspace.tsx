import {
  ArrowLeft,
  BookMarked,
  CheckSquare,
  ChevronDown,
  Compass,
  FileCheck2,
  GitCompareArrows,
  GraduationCap,
  Scale,
  ScrollText,
} from 'lucide-react';
import { type FC, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import { ROUTES } from '@/shared/config/routes';
import { cn } from '@/shared/lib/cn';
import { SubjectThemeProvider } from '@/shared/theme/SubjectThemeProvider';
import { Badge, Button, Card, Skeleton } from '@/shared/ui';
import { ComparisonTrapsTab } from './ComparisonTrapsTab';
import { ConceptsTab } from './ConceptsTab';
import {
  ExercisesTab,
  type ExerciseModuleFilter,
  type ExerciseStatusFilter,
  type ExerciseVerdictFilter,
} from './ExercisesTab';
import { ProofsTab } from './ProofsTab';
import type { ReviewCourseConfig } from './reviewCourses';
import {
  loadReviewProgress,
  saveReviewProgress,
  toggleExerciseChecklistItem,
  toggleExerciseCompleted,
  toggleExerciseFlagged,
  toggleProofMastered,
} from './reviewStorage';
import { ReviewMathText } from './ReviewMathText';
import type {
  CourseReviewGuideData,
  ReviewModuleId,
  ReviewProgressState,
  ReviewWorkspaceTab,
} from './types';

export interface CtdsReviewWorkspaceProps {
  readonly course: ReviewCourseConfig;
  /** Dữ liệu truyền trực tiếp (ưu tiên dùng trong unit test hoặc khi đã preload). */
  readonly initialData?: CourseReviewGuideData | null;
}

const HIGHLIGHT_DURATION_MS = 2000;

export const CtdsReviewWorkspace: FC<CtdsReviewWorkspaceProps> = ({ course, initialData }) => {
  const [prevCourseKey, setPrevCourseKey] = useState(course.storageKey);
  const [loadedData, setLoadedData] = useState<CourseReviewGuideData | null>(() =>
    course.getCachedGuide(),
  );
  const [loadError, setLoadError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<ReviewWorkspaceTab>('concepts');
  const [conventionsOpen, setConventionsOpen] = useState(false);
  const [moduleMapOpen, setModuleMapOpen] = useState(false);

  // Tiến độ học tập cục bộ (safeStorage)
  const [progress, setProgress] = useState<ReviewProgressState>(() =>
    loadReviewProgress(course.storageKey),
  );

  // Đồng bộ state khi đổi môn học (render-phase sync, tránh setState đồng bộ trong useEffect)
  if (prevCourseKey !== course.storageKey) {
    setPrevCourseKey(course.storageKey);
    setProgress(loadReviewProgress(course.storageKey));
    setLoadedData(course.getCachedGuide());
    setLoadError(null);
  }

  const data = initialData ?? loadedData;

  // Bộ lọc nâng lên cấp workspace để nhảy xuyên Tab mượt mà
  const [conceptModuleFilter, setConceptModuleFilter] = useState<'all' | ReviewModuleId>('all');
  const [proofModuleFilter, setProofModuleFilter] = useState<'all' | ReviewModuleId>('all');
  const [exerciseModuleFilter, setExerciseModuleFilter] = useState<ExerciseModuleFilter>('all');
  const [exerciseVerdictFilter, setExerciseVerdictFilter] = useState<ExerciseVerdictFilter>('all');
  const [exerciseStatusFilter, setExerciseStatusFilter] = useState<ExerciseStatusFilter>('all');

  // Hiệu ứng cuộn & highlight bài đích khi bấm chip từ Tab 4
  const pendingScrollRef = useRef<string | null>(null);
  const [highlightedExerciseId, setHighlightedExerciseId] = useState<string | null>(null);
  const highlightTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tabPanelRef = useRef<HTMLDivElement | null>(null);

  // Nạp lazy JSON khi chưa có dữ liệu sẵn
  useEffect(() => {
    if (data) {
      return;
    }

    let cancelled = false;

    void course
      .loadGuide()
      .then((loaded) => {
        if (!cancelled) {
          setLoadedData(loaded);
          setLoadError(null);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setLoadError('Không thể tải dữ liệu hướng dẫn ôn tập. Vui lòng tải lại trang.');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [course, data]);

  // Dọn timer highlight khi unmount
  useEffect(() => {
    return () => {
      if (highlightTimerRef.current !== null) {
        clearTimeout(highlightTimerRef.current);
      }
    };
  }, []);

  // Cuộn mượt tới bài tập đích sau khi Tab 3 đã render
  useEffect(() => {
    if (activeTab !== 'exercises' || !pendingScrollRef.current) return;
    const targetId = pendingScrollRef.current;
    pendingScrollRef.current = null;

    const scrollNow = () => {
      const el = document.querySelector(`[data-exercise-id="${targetId}"]`);
      if (el && typeof el.scrollIntoView === 'function') {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    };

    if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
      const rafId = window.requestAnimationFrame(scrollNow);
      return () => window.cancelAnimationFrame(rafId);
    }

    scrollNow();
    return undefined;
  }, [activeTab, highlightedExerciseId]);

  const updateProgress = useCallback(
    (updater: (prev: ReviewProgressState) => ReviewProgressState) => {
      setProgress((prev) => {
        const next = updater(prev);
        saveReviewProgress(course.storageKey, next);
        return next;
      });
    },
    [course.storageKey],
  );

  const handleToggleMastered = useCallback(
    (proofId: string) => {
      updateProgress((prev) => toggleProofMastered(prev, proofId));
    },
    [updateProgress],
  );

  const handleToggleCompleted = useCallback(
    (exerciseId: string) => {
      updateProgress((prev) => toggleExerciseCompleted(prev, exerciseId));
    },
    [updateProgress],
  );

  const handleToggleFlagged = useCallback(
    (exerciseId: string) => {
      updateProgress((prev) => toggleExerciseFlagged(prev, exerciseId));
    },
    [updateProgress],
  );

  const handleToggleChecklistItem = useCallback(
    (exerciseId: string, itemIndex: number) => {
      updateProgress((prev) => toggleExerciseChecklistItem(prev, exerciseId, itemIndex));
    },
    [updateProgress],
  );

  const handlePracticeModule = useCallback((moduleId: ReviewModuleId) => {
    setExerciseModuleFilter(moduleId);
    setExerciseVerdictFilter('all');
    setExerciseStatusFilter('all');
    setActiveTab('exercises');
    if (tabPanelRef.current && typeof tabPanelRef.current.scrollIntoView === 'function') {
      tabPanelRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const handleOpenModuleTab = useCallback(
    (targetTab: 'concepts' | 'proofs' | 'exercises', moduleId: ReviewModuleId) => {
      if (targetTab === 'concepts') {
        setConceptModuleFilter(moduleId);
      } else if (targetTab === 'proofs') {
        setProofModuleFilter(moduleId);
      } else {
        setExerciseModuleFilter(moduleId);
        setExerciseVerdictFilter('all');
        setExerciseStatusFilter('all');
      }
      setActiveTab(targetTab);
      if (tabPanelRef.current && typeof tabPanelRef.current.scrollIntoView === 'function') {
        tabPanelRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    },
    [],
  );

  const handleJumpToExercise = useCallback(
    (exerciseId: string) => {
      const target = data?.exercises.find((ex) => ex.id === exerciseId);
      if (target) {
        const hiddenByModule =
          exerciseModuleFilter !== 'all' && target.moduleId !== exerciseModuleFilter;
        const hiddenByVerdict =
          exerciseVerdictFilter !== 'all' && target.verdict !== exerciseVerdictFilter;
        const hiddenByStatus =
          (exerciseStatusFilter === 'todo' && progress.completedExerciseIds.includes(target.id)) ||
          (exerciseStatusFilter === 'flagged' && !progress.flaggedExerciseIds.includes(target.id));

        if (hiddenByModule || hiddenByVerdict || hiddenByStatus) {
          setExerciseModuleFilter('all');
          setExerciseVerdictFilter('all');
          setExerciseStatusFilter('all');
        }
      } else {
        setExerciseModuleFilter('all');
        setExerciseVerdictFilter('all');
        setExerciseStatusFilter('all');
      }

      pendingScrollRef.current = exerciseId;
      setActiveTab('exercises');
      setHighlightedExerciseId(exerciseId);

      if (highlightTimerRef.current !== null) {
        clearTimeout(highlightTimerRef.current);
      }
      highlightTimerRef.current = setTimeout(() => {
        setHighlightedExerciseId(null);
        highlightTimerRef.current = null;
      }, HIGHLIGHT_DURATION_MS);
    },
    [
      data?.exercises,
      exerciseModuleFilter,
      exerciseVerdictFilter,
      exerciseStatusFilter,
      progress.completedExerciseIds,
      progress.flaggedExerciseIds,
    ],
  );

  const stats = useMemo(() => {
    const totalProofs = data?.proofs.length ?? 0;
    const totalExercises = data?.exercises.length ?? 0;
    const proofIdSet = new Set(data?.proofs.map((p) => p.id) ?? []);
    const exerciseIdSet = new Set(data?.exercises.map((e) => e.id) ?? []);

    const masteredCount = progress.masteredProofIds.filter((id) => proofIdSet.has(id)).length;
    const completedCount = progress.completedExerciseIds.filter((id) =>
      exerciseIdSet.has(id),
    ).length;

    const totalItems = totalProofs + totalExercises;
    const doneItems = masteredCount + completedCount;
    const percent = totalItems > 0 ? Math.round((doneItems / totalItems) * 100) : 0;

    return {
      totalProofs,
      totalExercises,
      masteredCount,
      completedCount,
      percent,
    };
  }, [data, progress.masteredProofIds, progress.completedExerciseIds]);

  const tabItems = useMemo(
    () => [
      {
        id: 'concepts' as const,
        label: 'Khái niệm & Ví dụ',
        badge: data ? String(data.concepts.length) : '…',
        icon: BookMarked,
      },
      {
        id: 'proofs' as const,
        label: 'Khung Chứng minh',
        badge: data ? `${stats.masteredCount}/${stats.totalProofs}` : '…',
        icon: ScrollText,
      },
      {
        id: 'exercises' as const,
        label: 'Xưởng Kiểm tra & Bác bỏ',
        badge: data ? `${stats.completedCount}/${stats.totalExercises}` : '…',
        icon: CheckSquare,
      },
      {
        id: 'comparison' as const,
        label: 'Đối chiếu & Bẫy thi',
        badge: data ? String(data.traps.length) : '…',
        icon: GitCompareArrows,
      },
    ],
    [data, stats],
  );

  return (
    <SubjectThemeProvider
      subject={course.themeSlug}
      className="mx-auto w-full max-w-6xl space-y-6 pb-16"
    >
      {/* Thanh điều hướng trên cùng */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <Button asChild variant="ghost" size="sm" className="min-h-[40px] gap-1.5 text-xs">
          <Link to={ROUTES.subjectOverview(course.subjectSlug)}>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Quay lại môn {course.title}</span>
          </Link>
        </Button>

        <Button
          asChild
          variant="outline"
          size="sm"
          className="min-h-[40px] gap-1.5 border-[var(--subject-border)] bg-[var(--subject-tint)] text-xs font-semibold text-[var(--subject-accent-ink)] hover:border-[var(--subject-accent)]"
        >
          <Link to={ROUTES.subjectExams(course.subjectSlug)}>
            <FileCheck2 className="h-4 w-4" aria-hidden="true" />
            <span>Sang Đề thi &amp; Đề mẫu</span>
          </Link>
        </Button>
      </div>

      {/* Trạng thái lỗi */}
      {loadError ? (
        <Card className="space-y-3 border-rose-600/35 bg-[var(--bg-surface)] p-8 text-center">
          <p className="text-base font-bold text-[var(--text-main)]">{loadError}</p>
          <div className="flex justify-center">
            <Button
              type="button"
              variant="subject"
              size="sm"
              onClick={() => window.location.reload()}
            >
              Tải lại trang
            </Button>
          </div>
        </Card>
      ) : !data ? (
        /* Skeleton chống CLS khi tải JSON lazy */
        <div className="space-y-5" aria-busy="true" aria-label="Đang tải không gian ôn tập">
          <Card className="space-y-4 border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-8 w-3/4" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-3 w-full rounded-full" />
          </Card>
          <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
            <Skeleton className="h-12 rounded-xl" />
            <Skeleton className="h-12 rounded-xl" />
            <Skeleton className="h-12 rounded-xl" />
            <Skeleton className="h-12 rounded-xl" />
          </div>
          <Skeleton className="h-52 w-full rounded-2xl" />
        </div>
      ) : (
        <>
          {/* Header học phần + Tiến độ tổng */}
          <header className="relative overflow-hidden rounded-3xl border border-[var(--subject-border)] bg-gradient-to-br from-[var(--subject-hero-from)] via-[var(--subject-hero-via)] to-[var(--bg-surface)] p-5 shadow-xs sm:p-7">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--subject-accent-solid)] px-3 py-1 text-xs font-bold text-white">
                  <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Ôn tập cuối kỳ</span>
                </span>
                <Badge variant="neutral" className="font-mono text-xs">
                  {data.meta.courseCode}
                </Badge>
                <Badge variant="neutral" className="text-xs">
                  {data.meta.modules.length} chuyên đề · {data.concepts.length} mục lý thuyết ·{' '}
                  {data.proofs.length} chứng minh · {data.exercises.length} bài tập
                </Badge>
              </div>

              <div className="space-y-1.5">
                <h1 className="font-serif text-2xl font-bold tracking-tight text-[var(--text-main)] sm:text-3xl">
                  {data.meta.title}
                </h1>
                <p className="max-w-3xl text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
                  {data.meta.subtitle}
                </p>
                {data.meta.scopeNote && (
                  <p className="max-w-3xl text-xs leading-relaxed text-[var(--text-muted)] sm:text-sm">
                    <ReviewMathText inline text={data.meta.scopeNote} />
                  </p>
                )}
              </div>

              {/* Thanh tiến độ tổng */}
              <div className="rounded-2xl border border-[var(--subject-border)] bg-[var(--bg-surface)]/90 p-4 backdrop-blur-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold sm:text-sm">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[var(--text-main)]">
                    <span data-testid="review-progress-proofs">
                      Đã thuộc{' '}
                      <strong className="font-mono text-[var(--subject-accent-ink)]">
                        {stats.masteredCount}/{stats.totalProofs}
                      </strong>{' '}
                      chứng minh
                    </span>
                    <span aria-hidden="true" className="text-[var(--text-muted)]">
                      ·
                    </span>
                    <span data-testid="review-progress-exercises">
                      Hoàn thành{' '}
                      <strong className="font-mono text-[var(--subject-accent-ink)]">
                        {stats.completedCount}/{stats.totalExercises}
                      </strong>{' '}
                      bài kiểm tra
                    </span>
                  </div>
                  <span className="font-mono text-xs font-bold text-[var(--subject-accent-ink)]">
                    {stats.percent}%
                  </span>
                </div>
                <div
                  className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[var(--border-hairline)]"
                  role="progressbar"
                  aria-valuenow={stats.percent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label="Tiến độ ôn tập tổng"
                >
                  <div
                    className="h-full rounded-full bg-[var(--subject-accent-solid)] transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
                    style={{ width: `${stats.percent}%` }}
                  />
                </div>
              </div>
            </div>
          </header>

          {/* Hàng 2 Accordion định hướng nhanh: 5 Quy ước giáo trình & Bản đồ 6 chuyên đề thi */}
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {data.meta.conventions.length > 0 && (
              <section
                aria-label="Quy ước giáo trình"
                className="self-start rounded-2xl border border-[var(--subject-border)] bg-[var(--bg-surface)] shadow-2xs"
              >
                <button
                  type="button"
                  aria-expanded={conventionsOpen}
                  onClick={() => setConventionsOpen((prev) => !prev)}
                  className="flex min-h-[48px] w-full cursor-pointer items-center justify-between gap-3 rounded-2xl px-4 py-3.5 text-left transition-colors hover:bg-[var(--subject-tint)]/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--subject-accent)] sm:px-5"
                >
                  <span className="flex items-center gap-2.5 text-sm font-bold text-[var(--subject-accent-ink)] sm:text-[15px]">
                    <Scale className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>5 quy ước bắt buộc của Giáo trình thầy Huỳnh Việt Khánh</span>
                  </span>
                  <ChevronDown
                    className={cn(
                      'h-4 w-4 shrink-0 text-[var(--subject-accent-ink)] transition-transform duration-200',
                      conventionsOpen && 'rotate-180',
                    )}
                    aria-hidden="true"
                  />
                </button>

                {conventionsOpen && (
                  <div className="border-t border-[var(--subject-border)] px-4 py-4 sm:px-5">
                    <ol className="space-y-3">
                      {data.meta.conventions.map((conv, idx) => (
                        <li
                          key={conv.id}
                          className="flex items-start gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-workspace)] p-3.5 text-sm"
                        >
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[var(--subject-accent-solid)] font-mono text-xs font-bold text-white">
                            {idx + 1}
                          </span>
                          <div className="min-w-0 flex-1 space-y-1">
                            <p className="font-bold text-[var(--text-main)]">
                              <ReviewMathText inline text={conv.label} />
                            </p>
                            <div className="leading-relaxed text-[var(--text-secondary)]">
                              <ReviewMathText text={conv.detail} />
                            </div>
                          </div>
                        </li>
                      ))}
                    </ol>
                  </div>
                )}
              </section>
            )}

            {data.meta.modules.length > 0 && (
              <section
                aria-label="Bản đồ 6 chuyên đề giới hạn thi"
                className="self-start rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-2xs"
              >
                <button
                  type="button"
                  aria-expanded={moduleMapOpen}
                  onClick={() => setModuleMapOpen((prev) => !prev)}
                  className="flex min-h-[48px] w-full cursor-pointer items-center justify-between gap-3 rounded-2xl px-4 py-3.5 text-left transition-colors hover:bg-[var(--subject-tint)]/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--subject-accent)] sm:px-5"
                >
                  <span className="flex items-center gap-2.5 text-sm font-bold text-[var(--text-main)] sm:text-[15px]">
                    <Compass
                      className="h-4 w-4 shrink-0 text-[var(--subject-accent)]"
                      aria-hidden="true"
                    />
                    <span>Bản đồ 6 chuyên đề trọng tâm (G1–G3 · R1–R3)</span>
                  </span>
                  <ChevronDown
                    className={cn(
                      'h-4 w-4 shrink-0 text-[var(--text-muted)] transition-transform duration-200',
                      moduleMapOpen && 'rotate-180',
                    )}
                    aria-hidden="true"
                  />
                </button>

                {moduleMapOpen && (
                  <div className="space-y-2.5 border-t border-[var(--border-hairline)] px-4 py-4 sm:px-5">
                    {data.meta.modules.map((mod) => {
                      const cCount = data.concepts.filter((c) => c.moduleId === mod.id).length;
                      const pCount = data.proofs.filter((p) => p.moduleId === mod.id).length;
                      const eCount = data.exercises.filter((e) => e.moduleId === mod.id).length;
                      return (
                        <div
                          key={mod.id}
                          className="space-y-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-workspace)] p-3.5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="inline-flex items-center rounded-md bg-[var(--subject-accent-solid)] px-2 py-0.5 font-mono text-xs font-bold text-white">
                                {mod.code}
                              </span>
                              <span className="text-sm font-bold text-[var(--text-main)]">
                                <ReviewMathText inline text={mod.title} />
                              </span>
                            </div>
                          </div>
                          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                            <ReviewMathText inline text={mod.examScope} />
                          </p>
                          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                            <button
                              type="button"
                              onClick={() => handleOpenModuleTab('concepts', mod.id)}
                              className="cursor-pointer rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-semibold text-[var(--text-secondary)] hover:border-[var(--subject-accent)] hover:text-[var(--subject-accent-ink)]"
                            >
                              {cCount} khái niệm
                            </button>
                            <button
                              type="button"
                              onClick={() => handleOpenModuleTab('proofs', mod.id)}
                              className="cursor-pointer rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-semibold text-[var(--text-secondary)] hover:border-[var(--subject-accent)] hover:text-[var(--subject-accent-ink)]"
                            >
                              {pCount} chứng minh
                            </button>
                            <button
                              type="button"
                              onClick={() => handleOpenModuleTab('exercises', mod.id)}
                              className="cursor-pointer rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-semibold text-[var(--text-secondary)] hover:border-[var(--subject-accent)] hover:text-[var(--subject-accent-ink)]"
                            >
                              {eCount} bài tập
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            )}
          </div>

          {/* Thanh 4 Tab chính */}
          <div
            ref={tabPanelRef}
            role="tablist"
            aria-label="Các phân khu ôn tập cuối kỳ"
            className="grid scroll-mt-20 grid-cols-1 gap-2 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1.5 sm:grid-cols-2 lg:grid-cols-4"
          >
            {tabItems.map((tab) => {
              const isSelected = activeTab === tab.id;
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    'flex min-h-[44px] cursor-pointer items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-xs font-semibold transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--subject-accent)] active:scale-[0.98] sm:text-sm',
                    isSelected
                      ? 'bg-[var(--subject-accent-solid)] text-white shadow-xs'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--subject-tint)]/70 hover:text-[var(--text-main)]',
                  )}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">{tab.label}</span>
                  </span>
                  <span
                    className={cn(
                      'shrink-0 rounded-md px-1.5 py-0.5 font-mono text-[11px] font-bold',
                      isSelected
                        ? 'bg-white/20 text-white'
                        : 'bg-[var(--bg-workspace)] text-[var(--text-muted)]',
                    )}
                  >
                    {tab.badge}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Nội dung Tab đang chọn */}
          <div role="tabpanel">
            {activeTab === 'concepts' && (
              <ConceptsTab
                subjectSlug={course.subjectSlug}
                modules={data.meta.modules}
                concepts={data.concepts}
                externalModuleFilter={conceptModuleFilter}
                onExternalModuleFilterChange={setConceptModuleFilter}
                onPracticeModule={handlePracticeModule}
              />
            )}

            {activeTab === 'proofs' && (
              <ProofsTab
                subjectSlug={course.subjectSlug}
                modules={data.meta.modules}
                proofs={data.proofs}
                masteredProofIds={progress.masteredProofIds}
                onToggleMastered={handleToggleMastered}
                externalModuleFilter={proofModuleFilter}
                onExternalModuleFilterChange={setProofModuleFilter}
                onPracticeModule={handlePracticeModule}
              />
            )}

            {activeTab === 'exercises' && (
              <ExercisesTab
                modules={data.meta.modules}
                exercises={data.exercises}
                moduleFilter={exerciseModuleFilter}
                verdictFilter={exerciseVerdictFilter}
                statusFilter={exerciseStatusFilter}
                onModuleFilterChange={setExerciseModuleFilter}
                onVerdictFilterChange={setExerciseVerdictFilter}
                onStatusFilterChange={setExerciseStatusFilter}
                completedExerciseIds={progress.completedExerciseIds}
                flaggedExerciseIds={progress.flaggedExerciseIds}
                checkedChecklistByExercise={progress.checkedChecklistByExercise}
                onToggleCompleted={handleToggleCompleted}
                onToggleFlagged={handleToggleFlagged}
                onToggleChecklistItem={handleToggleChecklistItem}
                highlightedExerciseId={highlightedExerciseId}
              />
            )}

            {activeTab === 'comparison' && (
              <ComparisonTrapsTab
                modules={data.meta.modules}
                comparisonRows={data.comparisonRows}
                traps={data.traps}
                onJumpToExercise={handleJumpToExercise}
              />
            )}
          </div>
        </>
      )}
    </SubjectThemeProvider>
  );
};
