import {
  AlertTriangle,
  Bookmark,
  CheckCircle2,
  Circle,
  Eye,
  EyeOff,
  Lightbulb,
  ListChecks,
  Shuffle,
} from 'lucide-react';
import { type FC, useMemo, useState } from 'react';
import { cn } from '@/shared/lib/cn';
import { Badge, Card } from '@/shared/ui';
import { ReviewMathText } from './ReviewMathText';
import type {
  ReviewExercise,
  ReviewExerciseVerdict,
  ReviewModuleId,
  ReviewModuleMeta,
} from './types';

export type ExerciseModuleFilter = 'all' | ReviewModuleId;
export type ExerciseVerdictFilter = 'all' | ReviewExerciseVerdict;
export type ExerciseStatusFilter = 'all' | 'todo' | 'flagged';

export interface ExercisesTabProps {
  readonly modules: readonly ReviewModuleMeta[];
  readonly exercises: readonly ReviewExercise[];
  readonly moduleFilter: ExerciseModuleFilter;
  readonly verdictFilter: ExerciseVerdictFilter;
  readonly statusFilter: ExerciseStatusFilter;
  readonly onModuleFilterChange: (value: ExerciseModuleFilter) => void;
  readonly onVerdictFilterChange: (value: ExerciseVerdictFilter) => void;
  readonly onStatusFilterChange: (value: ExerciseStatusFilter) => void;
  readonly completedExerciseIds: readonly string[];
  readonly flaggedExerciseIds: readonly string[];
  readonly checkedChecklistByExercise: Readonly<Record<string, readonly number[]>>;
  readonly onToggleCompleted: (exerciseId: string) => void;
  readonly onToggleFlagged: (exerciseId: string) => void;
  readonly onToggleChecklistItem: (exerciseId: string, itemIndex: number) => void;
  readonly highlightedExerciseId: string | null;
}

const VERDICT_META: Readonly<
  Record<ReviewExerciseVerdict, { readonly label: string; readonly badgeClass: string }>
> = {
  'verify-true': {
    label: 'Chứng minh ĐÚNG',
    badgeClass:
      'border-emerald-600/35 bg-emerald-500/10 text-emerald-800 dark:border-emerald-400/35 dark:text-emerald-300',
  },
  'disprove-false': {
    label: 'Bác bỏ (Phản ví dụ)',
    badgeClass:
      'border-rose-600/35 bg-rose-500/10 text-rose-800 dark:border-rose-400/35 dark:text-rose-300',
  },
  construct: {
    label: 'Xây dựng & Tính toán',
    badgeClass:
      'border-[var(--subject-border)] bg-[var(--subject-tint)] text-[var(--subject-accent-ink)]',
  },
};

function shuffleIds(ids: readonly string[]): readonly string[] {
  const arr = [...ids];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j]!;
    arr[j] = tmp!;
  }
  return arr;
}

export const ExercisesTab: FC<ExercisesTabProps> = ({
  modules,
  exercises,
  moduleFilter,
  verdictFilter,
  statusFilter,
  onModuleFilterChange,
  onVerdictFilterChange,
  onStatusFilterChange,
  completedExerciseIds,
  flaggedExerciseIds,
  checkedChecklistByExercise,
  onToggleCompleted,
  onToggleFlagged,
  onToggleChecklistItem,
  highlightedExerciseId,
}) => {
  const [blindMode, setBlindMode] = useState(false);
  const [shuffledOrder, setShuffledOrder] = useState<readonly string[] | null>(null);
  const [openHintIds, setOpenHintIds] = useState<ReadonlySet<string>>(() => new Set());
  const [openSolutionIds, setOpenSolutionIds] = useState<ReadonlySet<string>>(() => new Set());

  const completedSet = useMemo(() => new Set(completedExerciseIds), [completedExerciseIds]);
  const flaggedSet = useMemo(() => new Set(flaggedExerciseIds), [flaggedExerciseIds]);

  const moduleMap = useMemo(() => {
    const map = new Map<ReviewModuleId, ReviewModuleMeta>();
    for (const mod of modules) {
      map.set(mod.id, mod);
    }
    return map;
  }, [modules]);

  const orderedExercises = useMemo(() => {
    if (!blindMode || !shuffledOrder) return exercises;
    const rank = new Map<string, number>();
    shuffledOrder.forEach((id, idx) => rank.set(id, idx));
    return [...exercises].sort(
      (a, b) =>
        (rank.get(a.id) ?? Number.MAX_SAFE_INTEGER) - (rank.get(b.id) ?? Number.MAX_SAFE_INTEGER),
    );
  }, [exercises, blindMode, shuffledOrder]);

  const filteredExercises = useMemo(() => {
    return orderedExercises.filter((ex) => {
      if (moduleFilter !== 'all' && ex.moduleId !== moduleFilter) return false;
      if (verdictFilter !== 'all' && ex.verdict !== verdictFilter) return false;
      if (statusFilter === 'todo' && completedSet.has(ex.id)) return false;
      if (statusFilter === 'flagged' && !flaggedSet.has(ex.id)) return false;
      return true;
    });
  }, [orderedExercises, moduleFilter, verdictFilter, statusFilter, completedSet, flaggedSet]);

  const handleToggleBlindMode = () => {
    setBlindMode((prev) => {
      const next = !prev;
      if (next) {
        setShuffledOrder(shuffleIds(exercises.map((e) => e.id)));
      } else {
        setShuffledOrder(null);
      }
      return next;
    });
  };

  const toggleSetEntry = (
    setter: React.Dispatch<React.SetStateAction<ReadonlySet<string>>>,
    id: string,
  ) => {
    setter((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const hasActiveFilters =
    moduleFilter !== 'all' || verdictFilter !== 'all' || statusFilter !== 'all';

  return (
    <div className="space-y-5">
      {/* Bộ lọc kết hợp + Chế độ trộn ẩn nhãn kết luận */}
      <Card className="space-y-4 border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 shadow-2xs sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* Lọc theo dạng kết luận */}
          <div
            className="flex flex-wrap items-center gap-2"
            role="group"
            aria-label="Lọc theo dạng bài"
          >
            {(
              [
                { id: 'all', label: `Tất cả (${exercises.length})` },
                { id: 'verify-true', label: 'Chứng minh ĐÚNG' },
                { id: 'disprove-false', label: 'Bác bỏ (Phản ví dụ)' },
                { id: 'construct', label: 'Xây dựng & Tính toán' },
              ] as const
            ).map((item) => {
              const isSelected = verdictFilter === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onVerdictFilterChange(item.id)}
                  className={cn(
                    'min-h-[40px] cursor-pointer rounded-xl border px-3 py-2 text-xs font-semibold transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--subject-accent)] active:scale-[0.98]',
                    isSelected
                      ? 'border-[var(--subject-accent-solid)] bg-[var(--subject-accent-solid)] text-white shadow-xs'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-workspace)] text-[var(--text-secondary)] hover:border-[var(--subject-accent)]/50 hover:text-[var(--text-main)]',
                  )}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          {/* Nút Trộn ẩn nhãn kết luận (Thi thử) */}
          <button
            type="button"
            aria-pressed={blindMode}
            onClick={handleToggleBlindMode}
            className={cn(
              'inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--subject-accent)] active:scale-[0.98]',
              blindMode
                ? 'border-[var(--subject-accent-solid)] bg-[var(--subject-accent-solid)] text-white shadow-xs'
                : 'border-[var(--subject-border)] bg-[var(--subject-tint)] text-[var(--subject-accent-ink)] hover:-translate-y-[1px] hover:border-[var(--subject-accent)]',
            )}
          >
            <Shuffle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Trộn ẩn nhãn kết luận (Thi thử)</span>
          </button>
        </div>

        {/* Lọc theo Module & Trạng thái */}
        <div className="flex flex-col gap-3 border-t border-[var(--border-hairline)] pt-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <div
            className="flex flex-wrap items-center gap-1.5"
            role="group"
            aria-label="Lọc theo module"
          >
            <button
              type="button"
              onClick={() => onModuleFilterChange('all')}
              className={cn(
                'min-h-[36px] cursor-pointer rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors',
                moduleFilter === 'all'
                  ? 'border-[var(--subject-accent)] bg-[var(--subject-tint)] text-[var(--subject-accent-ink)]'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-workspace)] text-[var(--text-muted)] hover:text-[var(--text-main)]',
              )}
            >
              Mọi chuyên đề
            </button>
            {modules.map((mod) => {
              const isSelected = moduleFilter === mod.id;
              return (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => onModuleFilterChange(mod.id)}
                  className={cn(
                    'min-h-[36px] cursor-pointer rounded-lg border px-2.5 py-1.5 font-mono text-xs font-semibold transition-colors',
                    isSelected
                      ? 'border-[var(--subject-accent)] bg-[var(--subject-tint)] text-[var(--subject-accent-ink)]'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-workspace)] text-[var(--text-secondary)] hover:border-[var(--subject-accent)]/40 hover:text-[var(--text-main)]',
                  )}
                >
                  {mod.code}
                </button>
              );
            })}
          </div>

          <div
            className="flex flex-wrap items-center gap-1.5"
            role="group"
            aria-label="Lọc theo trạng thái"
          >
            {(
              [
                { id: 'all', label: 'Mọi trạng thái' },
                { id: 'todo', label: 'Chưa làm' },
                { id: 'flagged', label: `Cần ôn lại (${flaggedExerciseIds.length})` },
              ] as const
            ).map((st) => {
              const isSelected = statusFilter === st.id;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => onStatusFilterChange(st.id)}
                  className={cn(
                    'min-h-[36px] cursor-pointer rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors',
                    isSelected
                      ? 'border-[var(--subject-accent)] bg-[var(--subject-tint)] text-[var(--subject-accent-ink)]'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-workspace)] text-[var(--text-secondary)] hover:text-[var(--text-main)]',
                  )}
                >
                  {st.label}
                </button>
              );
            })}
          </div>
        </div>
      </Card>

      {/* Danh sách bài tập */}
      {filteredExercises.length === 0 ? (
        <Card className="space-y-3 border-[var(--border-hairline)] bg-[var(--bg-surface)] p-8 text-center">
          <p className="text-base font-semibold text-[var(--text-main)]">
            Không có bài tập nào khớp bộ lọc hiện tại.
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                onModuleFilterChange('all');
                onVerdictFilterChange('all');
                onStatusFilterChange('all');
              }}
              className="min-h-[40px] cursor-pointer rounded-xl border border-[var(--subject-border)] bg-[var(--subject-tint)] px-4 py-2 text-xs font-semibold text-[var(--subject-accent-ink)] hover:border-[var(--subject-accent)]"
            >
              Đặt lại toàn bộ bộ lọc
            </button>
          )}
        </Card>
      ) : (
        <div className="space-y-4">
          {filteredExercises.map((ex) => {
            const mod = moduleMap.get(ex.moduleId);
            const isCompleted = completedSet.has(ex.id);
            const isFlagged = flaggedSet.has(ex.id);
            const isHintOpen = openHintIds.has(ex.id);
            const isSolutionOpen = openSolutionIds.has(ex.id);
            const isHighlighted = highlightedExerciseId === ex.id;
            const checkedIndices = checkedChecklistByExercise[ex.id] ?? [];
            const verdictMeta = VERDICT_META[ex.verdict];
            const showVerdictBadge = !blindMode || isSolutionOpen;

            return (
              <article
                key={ex.id}
                id={`review-exercise-${ex.id}`}
                data-exercise-id={ex.id}
                data-testid={`review-exercise-${ex.id}`}
                data-highlighted={isHighlighted ? 'true' : 'false'}
                className={cn(
                  'scroll-mt-24 rounded-2xl border bg-[var(--bg-surface)] p-5 shadow-2xs transition-all duration-300 sm:p-6',
                  isHighlighted
                    ? 'border-[var(--subject-accent)] ring-2 ring-[var(--subject-accent)] ring-offset-2 ring-offset-[var(--bg-workspace)]'
                    : isCompleted
                      ? 'border-emerald-600/35 dark:border-emerald-400/30'
                      : 'border-[var(--border-hairline)] hover:border-[var(--subject-border)]',
                )}
              >
                {/* Header bài tập */}
                <div className="flex flex-col gap-3 border-b border-[var(--border-hairline)] pb-3.5 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center rounded-md bg-[var(--bg-workspace)] px-2 py-0.5 font-mono text-xs font-bold text-[var(--text-main)] ring-1 ring-[var(--border-hairline)]">
                        {ex.id}
                      </span>
                      <span className="inline-flex items-center rounded-md border border-[var(--subject-border)] bg-[var(--subject-tint)] px-2 py-0.5 font-mono text-xs font-bold text-[var(--subject-accent-ink)]">
                        {mod?.code ?? ex.moduleId}
                      </span>
                      {showVerdictBadge ? (
                        <span
                          className={cn(
                            'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold',
                            verdictMeta.badgeClass,
                          )}
                        >
                          {ex.verdictLabel}
                        </span>
                      ) : (
                        <Badge variant="neutral" className="text-xs">
                          Đã ẩn nhãn · Tự phán đoán
                        </Badge>
                      )}
                      <span className="text-xs text-[var(--text-muted)]">{ex.sourceRef}</span>
                    </div>

                    <h3 className="font-serif text-base font-bold text-[var(--text-main)] sm:text-lg">
                      <ReviewMathText inline text={ex.title} />
                    </h3>
                  </div>

                  {/* Nút Hoàn thành & Cần ôn lại */}
                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <button
                      type="button"
                      data-testid={`exercise-complete-toggle-${ex.id}`}
                      aria-pressed={isCompleted}
                      onClick={() => onToggleCompleted(ex.id)}
                      className={cn(
                        'inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--subject-accent)] active:scale-[0.98]',
                        isCompleted
                          ? 'border-emerald-600 bg-emerald-600 text-white hover:bg-emerald-700'
                          : 'border-[var(--border-hairline)] bg-[var(--bg-workspace)] text-[var(--text-secondary)] hover:border-[var(--subject-accent)] hover:text-[var(--text-main)]',
                      )}
                    >
                      {isCompleted ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                      ) : (
                        <Circle className="h-4 w-4 shrink-0" aria-hidden="true" />
                      )}
                      <span>Đã hoàn thành</span>
                    </button>

                    <button
                      type="button"
                      data-testid={`exercise-flag-toggle-${ex.id}`}
                      aria-pressed={isFlagged}
                      onClick={() => onToggleFlagged(ex.id)}
                      className={cn(
                        'inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--subject-accent)] active:scale-[0.98]',
                        isFlagged
                          ? 'border-amber-600 bg-amber-600 text-white hover:bg-amber-700'
                          : 'border-[var(--border-hairline)] bg-[var(--bg-workspace)] text-[var(--text-secondary)] hover:border-amber-500/60 hover:text-[var(--text-main)]',
                      )}
                    >
                      <Bookmark className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>Cần ôn lại</span>
                    </button>
                  </div>
                </div>

                {/* Đề bài */}
                <div className="mt-4 text-sm leading-relaxed text-[var(--text-main)] sm:text-[15.5px]">
                  <ReviewMathText text={ex.prompt} />
                </div>

                {/* Checklist tiên đề tự tích */}
                {ex.checklist.length > 0 && (
                  <div className="mt-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-workspace)] p-3.5 sm:p-4">
                    <div className="mb-2.5 flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 text-xs font-bold tracking-wider text-[var(--text-secondary)] uppercase">
                        <ListChecks
                          className="h-3.5 w-3.5 text-[var(--subject-accent)]"
                          aria-hidden="true"
                        />
                        <span>Checklist tiên đề tự kiểm tra</span>
                      </span>
                      <span className="font-mono text-xs font-semibold text-[var(--subject-accent-ink)]">
                        {checkedIndices.length}/{ex.checklist.length}
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      {ex.checklist.map((item, idx) => {
                        const checked = checkedIndices.includes(idx);
                        return (
                          <label
                            key={`${ex.id}-chk-${idx}`}
                            className={cn(
                              'flex min-h-[44px] cursor-pointer items-start gap-3 rounded-lg border px-3 py-2 text-sm transition-colors',
                              checked
                                ? 'border-[var(--subject-border)] bg-[var(--subject-tint)]/75 text-[var(--text-main)]'
                                : 'border-transparent hover:bg-[var(--bg-surface)]',
                            )}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => onToggleChecklistItem(ex.id, idx)}
                              className="mt-1 h-4 w-4 shrink-0 cursor-pointer accent-[var(--subject-accent-solid)]"
                            />
                            <span
                              className={cn(
                                'min-w-0 flex-1 leading-relaxed',
                                checked && 'text-[var(--text-secondary)] line-through',
                              )}
                            >
                              <ReviewMathText inline text={item} />
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Thanh mở Gợi ý & Lời giải độc lập */}
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    aria-expanded={isHintOpen}
                    onClick={() => toggleSetEntry(setOpenHintIds, ex.id)}
                    className={cn(
                      'inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--subject-accent)] active:scale-[0.98]',
                      isHintOpen
                        ? 'border-amber-600/50 bg-amber-500/12 text-amber-900 dark:border-amber-400/40 dark:text-amber-200'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-workspace)] text-[var(--text-secondary)] hover:border-amber-500/50 hover:text-[var(--text-main)]',
                    )}
                  >
                    <Lightbulb className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{isHintOpen ? 'Ẩn gợi ý' : 'Xem gợi ý'}</span>
                  </button>

                  <button
                    type="button"
                    aria-expanded={isSolutionOpen}
                    onClick={() => toggleSetEntry(setOpenSolutionIds, ex.id)}
                    className={cn(
                      'inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--subject-accent)] active:scale-[0.98]',
                      isSolutionOpen
                        ? 'border-[var(--subject-accent-solid)] bg-[var(--subject-accent-solid)] text-white shadow-xs'
                        : 'border-[var(--subject-border)] bg-[var(--subject-tint)] text-[var(--subject-accent-ink)] hover:border-[var(--subject-accent)]',
                    )}
                  >
                    {isSolutionOpen ? (
                      <EyeOff className="h-4 w-4 shrink-0" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4 shrink-0" aria-hidden="true" />
                    )}
                    <span>{isSolutionOpen ? 'Thu gọn lời giải' : 'Xem lời giải chi tiết'}</span>
                  </button>
                </div>

                {/* Khối Gợi ý */}
                {isHintOpen && (
                  <div className="mt-3 rounded-xl border border-amber-600/30 bg-amber-500/[0.07] p-4 text-sm leading-relaxed text-[var(--text-main)] dark:border-amber-400/30 dark:bg-amber-400/[0.07]">
                    <p className="mb-1 text-xs font-bold tracking-wider text-amber-900 uppercase dark:text-amber-300">
                      Gợi ý hướng tiếp cận
                    </p>
                    <ReviewMathText text={ex.hint} />
                  </div>
                )}

                {/* Khối Lời giải chi tiết + Lưu ý bẫy */}
                {isSolutionOpen && (
                  <div className="mt-3 space-y-3 rounded-xl border border-[var(--subject-border)] bg-[var(--bg-workspace)] p-4 sm:p-5">
                    <div>
                      <p className="mb-2 text-xs font-bold tracking-wider text-[var(--subject-accent-ink)] uppercase">
                        Lời giải chi tiết
                      </p>
                      <div className="text-sm leading-relaxed text-[var(--text-main)] sm:text-[15px]">
                        <ReviewMathText text={ex.solution} />
                      </div>
                    </div>

                    {ex.trapNote && (
                      <div className="flex items-start gap-2 rounded-lg border border-rose-600/30 bg-rose-500/[0.07] p-3 text-xs leading-relaxed text-[var(--text-main)] sm:text-sm dark:border-rose-400/30 dark:bg-rose-400/[0.07]">
                        <AlertTriangle
                          className="mt-0.5 h-4 w-4 shrink-0 text-rose-700 dark:text-rose-300"
                          aria-hidden="true"
                        />
                        <div className="min-w-0 flex-1">
                          <span className="font-bold text-rose-800 dark:text-rose-300">
                            Cảnh báo bẫy:{' '}
                          </span>
                          <ReviewMathText inline text={ex.trapNote} />
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
