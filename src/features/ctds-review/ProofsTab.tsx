import {
  AlertTriangle,
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Circle,
  Eye,
  EyeOff,
  FlaskConical,
  ListChecks,
  ListTodo,
  ScrollText,
} from 'lucide-react';
import { type FC, useCallback, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { cn } from '@/shared/lib/cn';
import { Badge, Card } from '@/shared/ui';
import { buildReviewLessonHref } from './reviewLinks';
import { ReviewMathText } from './ReviewMathText';
import type { ReviewCluster, ReviewModuleId, ReviewModuleMeta, ReviewProof } from './types';

export interface ProofsTabProps {
  readonly subjectSlug: string;
  readonly modules: readonly ReviewModuleMeta[];
  readonly proofs: readonly ReviewProof[];
  readonly masteredProofIds: readonly string[];
  readonly onToggleMastered: (proofId: string) => void;
  readonly externalModuleFilter?: 'all' | ReviewModuleId;
  readonly onExternalModuleFilterChange?: (value: 'all' | ReviewModuleId) => void;
  readonly onPracticeModule?: (moduleId: ReviewModuleId) => void;
}

type ProofFilter = 'all' | ReviewCluster | 'unmastered';

export const ProofsTab: FC<ProofsTabProps> = ({
  subjectSlug,
  modules,
  proofs,
  masteredProofIds,
  onToggleMastered,
  externalModuleFilter,
  onExternalModuleFilterChange,
  onPracticeModule,
}) => {
  const [filter, setFilter] = useState<ProofFilter>('all');
  const [internalModuleFilter, setInternalModuleFilter] = useState<'all' | ReviewModuleId>('all');
  const [revealedStepsByProof, setRevealedStepsByProof] = useState<
    Readonly<Record<string, readonly number[]>>
  >({});
  const [openFullProofIds, setOpenFullProofIds] = useState<ReadonlySet<string>>(() => new Set());
  const [openExampleIds, setOpenExampleIds] = useState<ReadonlySet<string>>(() => new Set());

  const moduleFilter = externalModuleFilter ?? internalModuleFilter;
  const setModuleFilter = useCallback(
    (next: 'all' | ReviewModuleId) => {
      if (onExternalModuleFilterChange) {
        onExternalModuleFilterChange(next);
      } else {
        setInternalModuleFilter(next);
      }
    },
    [onExternalModuleFilterChange],
  );

  const moduleMap = useMemo(() => {
    const map = new Map<ReviewModuleId, ReviewModuleMeta>();
    for (const mod of modules) {
      map.set(mod.id, mod);
    }
    return map;
  }, [modules]);

  const masteredSet = useMemo(() => new Set(masteredProofIds), [masteredProofIds]);

  const filteredProofs = useMemo(() => {
    return proofs.filter((proof) => {
      if (moduleFilter !== 'all' && proof.moduleId !== moduleFilter) return false;
      if (filter === 'all') return true;
      if (filter === 'unmastered') return !masteredSet.has(proof.id);
      return moduleMap.get(proof.moduleId)?.cluster === filter;
    });
  }, [proofs, filter, moduleFilter, masteredSet, moduleMap]);

  const proofsWithExample = useMemo(
    () => filteredProofs.filter((p) => Boolean(p.applicationExample)),
    [filteredProofs],
  );
  const allExamplesOpen =
    proofsWithExample.length > 0 && proofsWithExample.every((p) => openExampleIds.has(p.id));

  const toggleStep = (proofId: string, stepNumber: number) => {
    setRevealedStepsByProof((prev) => {
      const current = prev[proofId] ?? [];
      const next = current.includes(stepNumber)
        ? current.filter((n) => n !== stepNumber)
        : [...current, stepNumber];
      return { ...prev, [proofId]: next };
    });
  };

  const revealNextStep = (proof: ReviewProof) => {
    setRevealedStepsByProof((prev) => {
      const current = prev[proof.id] ?? [];
      const nextStep = proof.steps.find((s) => !current.includes(s.stepNumber));
      if (!nextStep) return prev;
      return { ...prev, [proof.id]: [...current, nextStep.stepNumber] };
    });
  };

  const revealAllSteps = (proof: ReviewProof) => {
    setRevealedStepsByProof((prev) => ({
      ...prev,
      [proof.id]: proof.steps.map((s) => s.stepNumber),
    }));
  };

  const collapseAllSteps = (proofId: string) => {
    setRevealedStepsByProof((prev) => ({
      ...prev,
      [proofId]: [],
    }));
  };

  const toggleFullProof = (proofId: string) => {
    setOpenFullProofIds((prev) => {
      const next = new Set(prev);
      if (next.has(proofId)) {
        next.delete(proofId);
      } else {
        next.add(proofId);
      }
      return next;
    });
  };

  const toggleExample = (proofId: string) => {
    setOpenExampleIds((prev) => {
      const next = new Set(prev);
      if (next.has(proofId)) {
        next.delete(proofId);
      } else {
        next.add(proofId);
      }
      return next;
    });
  };

  const handleToggleAllExamples = () => {
    if (allExamplesOpen) {
      setOpenExampleIds(new Set());
    } else {
      setOpenExampleIds(new Set(proofsWithExample.map((p) => p.id)));
    }
  };

  const unmasteredCount =
    proofs.length - masteredProofIds.filter((id) => proofs.some((p) => p.id === id)).length;

  return (
    <div className="space-y-5">
      {/* Thanh lọc định lý */}
      <Card className="space-y-3.5 border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 shadow-2xs sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            className="flex flex-wrap items-center gap-2"
            role="group"
            aria-label="Lọc chứng minh trọng tâm"
          >
            {(
              [
                { id: 'all', label: `Tất cả (${proofs.length})` },
                { id: 'group', label: 'Nhóm (G1–G3)' },
                { id: 'ring', label: 'Vành (R1–R3)' },
                { id: 'unmastered', label: `Chưa thuộc (${Math.max(0, unmasteredCount)})` },
              ] as const
            ).map((item) => {
              const isSelected = filter === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setFilter(item.id)}
                  className={cn(
                    'min-h-[40px] cursor-pointer rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--subject-accent)] active:scale-[0.98] sm:text-sm',
                    isSelected
                      ? 'border-[var(--subject-accent-solid)] bg-[var(--subject-accent-solid)] text-white shadow-xs'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-workspace)] text-[var(--text-secondary)] hover:-translate-y-[1px] hover:border-[var(--subject-accent)]/50 hover:text-[var(--text-main)]',
                  )}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          {proofsWithExample.length > 0 && (
            <button
              type="button"
              onClick={handleToggleAllExamples}
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-workspace)] px-3 py-2 text-xs font-semibold text-[var(--text-secondary)] transition-colors hover:border-[var(--subject-accent)]/50 hover:text-[var(--text-main)] active:scale-[0.98]"
            >
              <FlaskConical
                className="h-3.5 w-3.5 text-[var(--subject-accent)]"
                aria-hidden="true"
              />
              <span>{allExamplesOpen ? 'Thu gọn ví dụ áp dụng' : 'Mở tất cả ví dụ áp dụng'}</span>
            </button>
          )}
        </div>

        {/* Lọc theo chuyên đề G1..R3 */}
        <div
          className="flex flex-wrap items-center gap-1.5 border-t border-[var(--border-hairline)] pt-3"
          role="group"
          aria-label="Lọc chứng minh theo chuyên đề"
        >
          <button
            type="button"
            onClick={() => setModuleFilter('all')}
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
            const count = proofs.filter((p) => p.moduleId === mod.id).length;
            const isSelected = moduleFilter === mod.id;
            return (
              <button
                key={mod.id}
                type="button"
                onClick={() => setModuleFilter(mod.id)}
                className={cn(
                  'min-h-[36px] cursor-pointer rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors',
                  isSelected
                    ? 'border-[var(--subject-accent)] bg-[var(--subject-tint)] text-[var(--subject-accent-ink)]'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-workspace)] text-[var(--text-secondary)] hover:border-[var(--subject-accent)]/40 hover:text-[var(--text-main)]',
                )}
              >
                <span className="font-mono">{mod.code}</span>
                <span className="ml-1 text-[11px] opacity-75">({count})</span>
              </button>
            );
          })}
        </div>
      </Card>

      {filteredProofs.length === 0 ? (
        <Card className="border-[var(--border-hairline)] bg-[var(--bg-surface)] p-8 text-center">
          <p className="text-base font-semibold text-[var(--text-main)]">
            {filter === 'unmastered'
              ? 'Tuyệt vời! Bạn đã đánh dấu thuộc toàn bộ chứng minh trọng tâm trong phạm vi đang chọn.'
              : 'Không có định lý nào khớp bộ lọc hiện tại.'}
          </p>
        </Card>
      ) : (
        <div className="space-y-5">
          {filteredProofs.map((proof) => {
            const mod = moduleMap.get(proof.moduleId);
            const isMastered = masteredSet.has(proof.id);
            const revealedSteps = revealedStepsByProof[proof.id] ?? [];
            const allRevealed =
              proof.steps.length > 0 && revealedSteps.length >= proof.steps.length;
            const isFullOpen = openFullProofIds.has(proof.id);
            const isExampleOpen = openExampleIds.has(proof.id);
            const lessonHref = buildReviewLessonHref(subjectSlug, proof);

            return (
              <article
                key={proof.id}
                data-testid={`review-proof-${proof.id}`}
                className={cn(
                  'rounded-2xl border bg-[var(--bg-surface)] p-5 shadow-2xs transition-all duration-200 sm:p-6',
                  isMastered
                    ? 'border-emerald-600/40 dark:border-emerald-400/35'
                    : 'border-[var(--border-hairline)] hover:border-[var(--subject-border)]',
                )}
              >
                {/* Header định lý */}
                <div className="flex flex-col gap-3 border-b border-[var(--border-hairline)] pb-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center rounded-md border border-[var(--subject-border)] bg-[var(--subject-tint)] px-2 py-0.5 font-mono text-xs font-bold text-[var(--subject-accent-ink)]">
                        {mod?.code ?? proof.moduleId}
                      </span>
                      <Badge variant="neutral" className="text-xs">
                        {proof.theoremRef}
                      </Badge>
                    </div>
                    <h3 className="font-serif text-lg font-bold text-[var(--text-main)] sm:text-xl">
                      <ReviewMathText inline text={proof.title} />
                    </h3>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <button
                      type="button"
                      data-testid={`proof-master-toggle-${proof.id}`}
                      aria-pressed={isMastered}
                      onClick={() => onToggleMastered(proof.id)}
                      className={cn(
                        'inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--subject-accent)] active:scale-[0.98]',
                        isMastered
                          ? 'border-emerald-600 bg-emerald-600 text-white shadow-xs hover:bg-emerald-700'
                          : 'border-[var(--border-hairline)] bg-[var(--bg-workspace)] text-[var(--text-secondary)] hover:border-[var(--subject-accent)] hover:text-[var(--text-main)]',
                      )}
                    >
                      {isMastered ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                      ) : (
                        <Circle className="h-4 w-4 shrink-0" aria-hidden="true" />
                      )}
                      <span>Đã thuộc chứng minh</span>
                    </button>

                    {onPracticeModule && (
                      <button
                        type="button"
                        onClick={() => onPracticeModule(proof.moduleId)}
                        className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-workspace)] px-3 py-2 text-xs font-semibold text-[var(--text-secondary)] transition-colors hover:border-[var(--subject-accent)] hover:text-[var(--text-main)]"
                      >
                        <ListTodo className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Bài tập {mod?.code ?? proof.moduleId}</span>
                      </button>
                    )}

                    <Link
                      to={lessonHref}
                      className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-[var(--subject-border)] bg-[var(--subject-tint)]/75 px-3 py-2 text-xs font-semibold text-[var(--subject-accent-ink)] transition-colors hover:border-[var(--subject-accent)] hover:bg-[var(--subject-tint)]"
                    >
                      <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Bài giảng</span>
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>

                {/* Phát biểu định lý */}
                <div className="mt-4 rounded-xl border border-[var(--subject-border)] bg-[var(--subject-tint)]/75 p-4">
                  <p className="mb-1.5 text-xs font-bold tracking-wider text-[var(--subject-accent-ink)] uppercase">
                    Phát biểu định lý
                  </p>
                  <div className="text-sm leading-relaxed text-[var(--text-main)] sm:text-[15.5px]">
                    <ReviewMathText text={proof.statement} />
                  </div>
                </div>

                {/* Khung từng bước (Step Spotlight) */}
                <div className="mt-4 space-y-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-workspace)] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-[var(--text-secondary)] uppercase">
                      <ListChecks
                        className="h-4 w-4 text-[var(--subject-accent)]"
                        aria-hidden="true"
                      />
                      <span>
                        Khung chứng minh từng bước ({revealedSteps.length}/{proof.steps.length})
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        disabled={allRevealed}
                        onClick={() => revealNextStep(proof)}
                        className="min-h-[36px] cursor-pointer rounded-lg border border-[var(--subject-border)] bg-[var(--subject-tint)] px-3 py-1.5 text-xs font-semibold text-[var(--subject-accent-ink)] transition-all hover:border-[var(--subject-accent)] disabled:cursor-not-allowed disabled:opacity-45"
                      >
                        Hiện bước tiếp theo
                      </button>
                      <button
                        type="button"
                        onClick={() => revealAllSteps(proof)}
                        className="inline-flex min-h-[36px] cursor-pointer items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:text-[var(--text-main)]"
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Mở tất cả bước</span>
                      </button>
                      {revealedSteps.length > 0 && (
                        <button
                          type="button"
                          onClick={() => collapseAllSteps(proof.id)}
                          className="inline-flex min-h-[36px] cursor-pointer items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-muted)] transition-colors hover:text-[var(--text-main)]"
                        >
                          <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Thu gọn bước</span>
                        </button>
                      )}
                    </div>
                  </div>

                  <ol className="space-y-2.5">
                    {proof.steps.map((step) => {
                      const isOpen = revealedSteps.includes(step.stepNumber);
                      return (
                        <li
                          key={`${proof.id}-step-${step.stepNumber}`}
                          className={cn(
                            'rounded-xl border transition-all duration-200',
                            isOpen
                              ? 'border-[var(--subject-accent)]/45 bg-[var(--bg-surface)]'
                              : 'border-[var(--border-hairline)] bg-[var(--bg-surface)]/70',
                          )}
                        >
                          <button
                            type="button"
                            aria-expanded={isOpen}
                            onClick={() => toggleStep(proof.id, step.stepNumber)}
                            className="flex min-h-[44px] w-full cursor-pointer items-start justify-between gap-3 rounded-xl p-3.5 text-left transition-colors hover:bg-[var(--subject-tint)]/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--subject-accent)]"
                          >
                            <div className="min-w-0 space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-md bg-[var(--subject-accent-solid)] px-1.5 font-mono text-xs font-bold text-white">
                                  Bước {step.stepNumber}
                                </span>
                                <span className="text-sm font-bold text-[var(--text-main)]">
                                  <ReviewMathText inline text={step.label} />
                                </span>
                              </div>
                              <p className="text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm">
                                <ReviewMathText inline text={step.prompt} />
                              </p>
                            </div>
                            <span className="mt-1 shrink-0 text-[var(--text-muted)]">
                              {isOpen ? (
                                <ChevronDown className="h-4 w-4" aria-hidden="true" />
                              ) : (
                                <ChevronRight className="h-4 w-4" aria-hidden="true" />
                              )}
                            </span>
                          </button>

                          {isOpen && (
                            <div className="border-t border-[var(--border-hairline)] px-4 py-3.5 text-sm leading-relaxed text-[var(--text-main)]">
                              <ReviewMathText text={step.detail} />
                            </div>
                          )}
                        </li>
                      );
                    })}
                  </ol>
                </div>

                {/* Accordion Toàn văn chứng minh chuẩn */}
                <div className="mt-3.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-workspace)]">
                  <button
                    type="button"
                    aria-expanded={isFullOpen}
                    onClick={() => toggleFullProof(proof.id)}
                    className="flex min-h-[44px] w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-4 py-3 text-left text-sm font-semibold text-[var(--text-main)] transition-colors hover:bg-[var(--bg-surface)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--subject-accent)]"
                  >
                    <span className="flex items-center gap-2">
                      <ScrollText
                        className="h-4 w-4 text-[var(--subject-accent)]"
                        aria-hidden="true"
                      />
                      <span>Toàn văn chứng minh chuẩn</span>
                    </span>
                    <ChevronDown
                      className={cn(
                        'h-4 w-4 text-[var(--text-muted)] transition-transform duration-200',
                        isFullOpen && 'rotate-180',
                      )}
                      aria-hidden="true"
                    />
                  </button>
                  {isFullOpen && (
                    <div className="border-t border-[var(--border-hairline)] px-4 py-4 text-sm leading-relaxed text-[var(--text-main)] sm:text-[15px]">
                      <ReviewMathText text={proof.fullProof} showQed />
                    </div>
                  )}
                </div>

                {/* Ví dụ áp dụng trực tiếp định lý */}
                {proof.applicationExample && (
                  <div className="mt-3.5 rounded-xl border border-emerald-600/30 bg-emerald-500/[0.05] p-4 dark:border-emerald-400/30 dark:bg-emerald-400/[0.05]">
                    <div className="flex flex-col gap-2.5 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-1.5 text-xs font-bold tracking-wider text-emerald-800 uppercase dark:text-emerald-300">
                          <FlaskConical className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>Ví dụ áp dụng: </span>
                          <span className="normal-case">
                            <ReviewMathText inline text={proof.applicationExample.title} />
                          </span>
                        </div>
                        <div className="text-sm leading-relaxed text-[var(--text-main)]">
                          <ReviewMathText text={proof.applicationExample.problem} />
                        </div>
                      </div>

                      <button
                        type="button"
                        aria-expanded={isExampleOpen}
                        onClick={() => toggleExample(proof.id)}
                        className="inline-flex min-h-[36px] shrink-0 cursor-pointer items-center gap-1.5 self-start rounded-lg border border-emerald-600/35 bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-emerald-800 transition-colors hover:border-emerald-600 active:scale-[0.98] dark:border-emerald-400/35 dark:text-emerald-300"
                      >
                        <span>
                          {isExampleOpen ? 'Thu gọn lời giải ví dụ' : 'Xem lời giải ví dụ'}
                        </span>
                        <ChevronDown
                          className={cn(
                            'h-3.5 w-3.5 transition-transform duration-200',
                            isExampleOpen && 'rotate-180',
                          )}
                          aria-hidden="true"
                        />
                      </button>
                    </div>

                    {isExampleOpen && (
                      <div className="mt-3.5 border-t border-emerald-600/20 pt-3.5 text-sm leading-relaxed text-[var(--text-main)] dark:border-emerald-400/20">
                        <ReviewMathText text={proof.applicationExample.solution} />
                      </div>
                    )}
                  </div>
                )}

                {/* Cảnh báo cốt lõi */}
                {proof.keyWarning && (
                  <div className="mt-3.5 flex items-start gap-2.5 rounded-xl border border-amber-600/35 bg-amber-500/[0.08] p-3.5 text-sm text-[var(--text-main)] dark:border-amber-400/30 dark:bg-amber-400/[0.08]">
                    <AlertTriangle
                      className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-300"
                      aria-hidden="true"
                    />
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <p className="text-xs font-bold tracking-wider text-amber-900 uppercase dark:text-amber-300">
                        Lưu ý dễ mất điểm
                      </p>
                      <div className="leading-relaxed">
                        <ReviewMathText text={proof.keyWarning} />
                      </div>
                    </div>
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
