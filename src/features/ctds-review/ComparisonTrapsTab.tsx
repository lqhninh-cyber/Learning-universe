import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  GitCompareArrows,
  ShieldAlert,
} from 'lucide-react';
import { type FC, useMemo, useState } from 'react';
import { cn } from '@/shared/lib/cn';
import { Card } from '@/shared/ui';
import { ReviewMathText } from './ReviewMathText';
import type { ReviewComparisonRow, ReviewModuleId, ReviewModuleMeta, ReviewTrap } from './types';

export interface ComparisonTrapsTabProps {
  readonly modules: readonly ReviewModuleMeta[];
  readonly comparisonRows: readonly ReviewComparisonRow[];
  readonly traps: readonly ReviewTrap[];
  readonly onJumpToExercise: (exerciseId: string) => void;
}

export const ComparisonTrapsTab: FC<ComparisonTrapsTabProps> = ({
  modules,
  comparisonRows,
  traps,
  onJumpToExercise,
}) => {
  const [trapModuleFilter, setTrapModuleFilter] = useState<'all' | ReviewModuleId>('all');

  const moduleMap = useMemo(() => {
    const map = new Map<ReviewModuleId, ReviewModuleMeta>();
    for (const mod of modules) {
      map.set(mod.id, mod);
    }
    return map;
  }, [modules]);

  const filteredTraps = useMemo(() => {
    if (trapModuleFilter === 'all') return traps;
    return traps.filter((trap) => trap.moduleId === trapModuleFilter);
  }, [traps, trapModuleFilter]);

  return (
    <div className="space-y-7">
      {/* Phần 1: Bảng đối chiếu song song Nhóm ↔ Vành */}
      <section aria-labelledby="comparison-heading" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2
            id="comparison-heading"
            className="flex items-center gap-2 font-serif text-lg font-bold text-[var(--text-main)] sm:text-xl"
          >
            <GitCompareArrows className="h-5 w-5 text-[var(--subject-accent)]" aria-hidden="true" />
            <span>Bảng đối chiếu song song Nhóm ↔ Vành</span>
          </h2>
          <span className="text-xs text-[var(--text-muted)]">
            Vuốt ngang trên màn hình nhỏ để xem đủ 4 cột
          </span>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-2xs">
          <table className="w-full min-w-[700px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--border-hairline)] bg-[var(--subject-tint)] text-xs font-bold tracking-wider text-[var(--subject-accent-ink)] uppercase">
                <th scope="col" className="w-[18%] px-4 py-3.5">
                  Khía cạnh
                </th>
                <th scope="col" className="w-[27%] px-4 py-3.5">
                  Nhóm
                </th>
                <th scope="col" className="w-[27%] px-4 py-3.5">
                  Vành
                </th>
                <th scope="col" className="w-[28%] px-4 py-3.5">
                  Khác biệt dễ mất điểm
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]">
              {comparisonRows.map((row) => (
                <tr key={row.id} className="transition-colors hover:bg-[var(--subject-tint)]/35">
                  <th
                    scope="row"
                    className="px-4 py-3.5 align-top font-semibold text-[var(--text-main)]"
                  >
                    <ReviewMathText inline text={row.aspect} />
                  </th>
                  <td className="px-4 py-3.5 align-top text-[var(--text-main)]">
                    <ReviewMathText text={row.groupSide} />
                  </td>
                  <td className="px-4 py-3.5 align-top text-[var(--text-main)]">
                    <ReviewMathText text={row.ringSide} />
                  </td>
                  <td className="bg-amber-500/[0.04] px-4 py-3.5 align-top text-[var(--text-main)] dark:bg-amber-400/[0.05]">
                    <ReviewMathText text={row.examDiff} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Phần 2: Danh sách Bẫy thi thường gặp */}
      <section aria-labelledby="traps-heading" className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2
            id="traps-heading"
            className="flex items-center gap-2 font-serif text-lg font-bold text-[var(--text-main)] sm:text-xl"
          >
            <ShieldAlert
              className="h-5 w-5 text-amber-700 dark:text-amber-300"
              aria-hidden="true"
            />
            <span>Bẫy thi &amp; Ngộ nhận kinh điển ({filteredTraps.length})</span>
          </h2>

          <div
            className="flex flex-wrap items-center gap-1.5"
            role="group"
            aria-label="Lọc bẫy thi theo module"
          >
            <button
              type="button"
              onClick={() => setTrapModuleFilter('all')}
              className={cn(
                'min-h-[36px] cursor-pointer rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors',
                trapModuleFilter === 'all'
                  ? 'border-[var(--subject-accent)] bg-[var(--subject-tint)] text-[var(--subject-accent-ink)]'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:text-[var(--text-main)]',
              )}
            >
              Tất cả ({traps.length})
            </button>
            {modules.map((mod) => {
              const isSelected = trapModuleFilter === mod.id;
              return (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => setTrapModuleFilter(mod.id)}
                  className={cn(
                    'min-h-[36px] cursor-pointer rounded-lg border px-2.5 py-1.5 font-mono text-xs font-semibold transition-colors',
                    isSelected
                      ? 'border-[var(--subject-accent)] bg-[var(--subject-tint)] text-[var(--subject-accent-ink)]'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--subject-accent)]/40 hover:text-[var(--text-main)]',
                  )}
                >
                  {mod.code}
                </button>
              );
            })}
          </div>
        </div>

        {filteredTraps.length === 0 ? (
          <Card className="border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 text-center text-sm text-[var(--text-secondary)]">
            Không có bẫy thi nào thuộc chuyên đề đang chọn.
          </Card>
        ) : (
          <div className="space-y-4">
            {filteredTraps.map((trap) => {
              const mod = moduleMap.get(trap.moduleId);
              return (
                <article
                  key={trap.id}
                  data-testid={`review-trap-${trap.id}`}
                  className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 shadow-2xs transition-colors hover:border-[var(--subject-border)] sm:p-6"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center rounded-md border border-[var(--subject-border)] bg-[var(--subject-tint)] px-2 py-0.5 font-mono text-xs font-bold text-[var(--subject-accent-ink)]">
                      {mod?.code ?? trap.moduleId}
                    </span>
                    <h3 className="font-serif text-base font-bold text-[var(--text-main)] sm:text-lg">
                      <ReviewMathText inline text={trap.title} />
                    </h3>
                  </div>

                  <div className="mt-3.5 grid grid-cols-1 gap-3 md:grid-cols-2">
                    <div className="rounded-xl border border-rose-600/25 bg-rose-500/[0.06] p-3.5 dark:border-rose-400/25 dark:bg-rose-400/[0.06]">
                      <div className="mb-1.5 flex items-center gap-1.5 text-xs font-bold tracking-wider text-rose-800 uppercase dark:text-rose-300">
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>Ngộ nhận thường gặp</span>
                      </div>
                      <div className="text-sm leading-relaxed text-[var(--text-main)]">
                        <ReviewMathText text={trap.misconception} />
                      </div>
                    </div>

                    <div className="rounded-xl border border-emerald-600/25 bg-emerald-500/[0.06] p-3.5 dark:border-emerald-400/25 dark:bg-emerald-400/[0.06]">
                      <div className="mb-1.5 flex items-center gap-1.5 text-xs font-bold tracking-wider text-emerald-800 uppercase dark:text-emerald-300">
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>Chỉnh chuẩn &amp; Cách tránh</span>
                      </div>
                      <div className="text-sm leading-relaxed text-[var(--text-main)]">
                        <ReviewMathText text={trap.correction} />
                      </div>
                    </div>
                  </div>

                  {trap.relatedExerciseIds.length > 0 && (
                    <div className="mt-3.5 flex flex-wrap items-center gap-2 border-t border-[var(--border-hairline)] pt-3">
                      <span className="text-xs font-semibold text-[var(--text-secondary)]">
                        Bài tập liên quan:
                      </span>
                      {trap.relatedExerciseIds.map((exId) => (
                        <button
                          key={`${trap.id}-${exId}`}
                          type="button"
                          data-testid={`trap-exercise-chip-${exId}`}
                          onClick={() => onJumpToExercise(exId)}
                          className="inline-flex min-h-[36px] cursor-pointer items-center gap-1 rounded-lg border border-[var(--subject-border)] bg-[var(--subject-tint)] px-3 py-1 font-mono text-xs font-bold text-[var(--subject-accent-ink)] transition-all duration-150 hover:-translate-y-[1px] hover:border-[var(--subject-accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--subject-accent)] active:scale-[0.98]"
                        >
                          <span>{exId}</span>
                          <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        </button>
                      ))}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
