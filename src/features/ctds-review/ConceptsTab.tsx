import {
  AlertOctagon,
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Eye,
  EyeOff,
  FlaskConical,
  ListTodo,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { type FC, useCallback, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { stripStudyGuideMarkup } from '@/features/gdh-quiz/studyGuideParser';
import { cn } from '@/shared/lib/cn';
import { matchesVietnameseQuery } from '@/shared/lib/vietnamese';
import { Badge, Card } from '@/shared/ui';
import { collectReviewClozeKeys } from './reviewCloze';
import { buildReviewLessonHref } from './reviewLinks';
import { ReviewMathText } from './ReviewMathText';
import type { ReviewCluster, ReviewConcept, ReviewModuleId, ReviewModuleMeta } from './types';

export interface ConceptsTabProps {
  readonly subjectSlug: string;
  readonly modules: readonly ReviewModuleMeta[];
  readonly concepts: readonly ReviewConcept[];
  readonly externalModuleFilter?: 'all' | ReviewModuleId;
  readonly onExternalModuleFilterChange?: (value: 'all' | ReviewModuleId) => void;
  readonly onPracticeModule?: (moduleId: ReviewModuleId) => void;
}

type ClusterFilter = 'all' | ReviewCluster;

export const ConceptsTab: FC<ConceptsTabProps> = ({
  subjectSlug,
  modules,
  concepts,
  externalModuleFilter,
  onExternalModuleFilterChange,
  onPracticeModule,
}) => {
  const [clusterFilter, setClusterFilter] = useState<ClusterFilter>('all');
  const [internalModuleFilter, setInternalModuleFilter] = useState<'all' | ReviewModuleId>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeRecall, setActiveRecall] = useState(false);
  const [revealedKeys, setRevealedKeys] = useState<ReadonlySet<string>>(() => new Set());
  const [openWorkedIds, setOpenWorkedIds] = useState<ReadonlySet<string>>(() => new Set());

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

  const visibleModules = useMemo(() => {
    if (clusterFilter === 'all') return modules;
    return modules.filter((mod) => mod.cluster === clusterFilter);
  }, [modules, clusterFilter]);

  const filteredConcepts = useMemo(() => {
    const trimmed = searchQuery.trim();
    return concepts.filter((concept) => {
      const mod = moduleMap.get(concept.moduleId);
      if (clusterFilter !== 'all' && mod?.cluster !== clusterFilter) {
        return false;
      }
      if (moduleFilter !== 'all' && concept.moduleId !== moduleFilter) {
        return false;
      }
      if (trimmed.length > 0) {
        const searchable = [
          concept.title,
          concept.badge,
          concept.sourceRef,
          stripStudyGuideMarkup(concept.definition),
          ...concept.keyPoints.map(stripStudyGuideMarkup),
          ...concept.examples.map(stripStudyGuideMarkup),
          ...concept.counterExamples.map(stripStudyGuideMarkup),
          concept.workedExample?.title ?? '',
          concept.workedExample?.problem ?? '',
        ].join(' ');
        if (!matchesVietnameseQuery(searchable, trimmed)) {
          return false;
        }
      }
      return true;
    });
  }, [concepts, moduleMap, clusterFilter, moduleFilter, searchQuery]);

  const allClozeKeys = useMemo(() => {
    const keys: string[] = [];
    for (const concept of concepts) {
      keys.push(...collectReviewClozeKeys(concept.definition, `${concept.id}:def`));
      concept.keyPoints.forEach((kp, idx) => {
        keys.push(...collectReviewClozeKeys(kp, `${concept.id}:kp${idx}`));
      });
      concept.examples.forEach((ex, idx) => {
        keys.push(...collectReviewClozeKeys(ex, `${concept.id}:ex${idx}`));
      });
      concept.counterExamples.forEach((cex, idx) => {
        keys.push(...collectReviewClozeKeys(cex, `${concept.id}:cex${idx}`));
      });
    }
    return keys;
  }, [concepts]);

  const conceptsWithWorked = useMemo(
    () => filteredConcepts.filter((c) => Boolean(c.workedExample)),
    [filteredConcepts],
  );
  const allWorkedOpen =
    conceptsWithWorked.length > 0 && conceptsWithWorked.every((c) => openWorkedIds.has(c.id));

  const handleToggleWorked = (conceptId: string) => {
    setOpenWorkedIds((prev) => {
      const next = new Set(prev);
      if (next.has(conceptId)) {
        next.delete(conceptId);
      } else {
        next.add(conceptId);
      }
      return next;
    });
  };

  const handleToggleAllWorked = () => {
    if (allWorkedOpen) {
      setOpenWorkedIds(new Set());
    } else {
      setOpenWorkedIds(new Set(conceptsWithWorked.map((c) => c.id)));
    }
  };

  const handleToggleKey = useCallback((key: string) => {
    setRevealedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  }, []);

  const handleToggleRecallMode = () => {
    setActiveRecall((prev) => {
      const next = !prev;
      if (next) {
        setRevealedKeys(new Set());
      }
      return next;
    });
  };

  const handleHideAll = () => {
    setActiveRecall(true);
    setRevealedKeys(new Set());
  };

  const handleRevealAll = () => {
    setRevealedKeys(new Set(allClozeKeys));
  };

  const handleSelectCluster = (cluster: ClusterFilter) => {
    setClusterFilter(cluster);
    if (cluster !== 'all' && moduleFilter !== 'all') {
      const mod = moduleMap.get(moduleFilter);
      if (mod?.cluster !== cluster) {
        setModuleFilter('all');
      }
    }
  };

  return (
    <div className="space-y-5">
      {/* Thanh lọc, tìm kiếm & công tắc Active Recall */}
      <Card className="space-y-4 border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 shadow-2xs sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* Lọc cụm Nhóm / Vành */}
          <div
            className="flex flex-wrap items-center gap-2"
            role="group"
            aria-label="Lọc theo cụm kiến thức"
          >
            {(
              [
                { id: 'all', label: `Tất cả (${concepts.length})` },
                { id: 'group', label: 'Nhóm (G1–G3)' },
                { id: 'ring', label: 'Vành (R1–R3)' },
              ] as const
            ).map((item) => {
              const isSelected = clusterFilter === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectCluster(item.id)}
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

          {/* Công tắc Active Recall & Mở tất cả ví dụ mẫu */}
          <div className="flex flex-wrap items-center gap-2">
            {conceptsWithWorked.length > 0 && (
              <button
                type="button"
                onClick={handleToggleAllWorked}
                className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-workspace)] px-3 py-2 text-xs font-semibold text-[var(--text-secondary)] transition-colors hover:border-[var(--subject-accent)]/50 hover:text-[var(--text-main)] active:scale-[0.98]"
              >
                <FlaskConical
                  className="h-3.5 w-3.5 text-[var(--subject-accent)]"
                  aria-hidden="true"
                />
                <span>{allWorkedOpen ? 'Thu gọn lời giải mẫu' : 'Mở tất cả lời giải mẫu'}</span>
              </button>
            )}

            <button
              type="button"
              aria-pressed={activeRecall}
              onClick={handleToggleRecallMode}
              className={cn(
                'inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--subject-accent)] active:scale-[0.98] sm:text-sm',
                activeRecall
                  ? 'border-[var(--subject-accent-solid)] bg-[var(--subject-accent-solid)] text-white shadow-xs'
                  : 'border-[var(--subject-border)] bg-[var(--subject-tint)] text-[var(--subject-accent-ink)] hover:-translate-y-[1px] hover:border-[var(--subject-accent)]',
              )}
            >
              {activeRecall ? (
                <EyeOff className="h-4 w-4 shrink-0" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4 shrink-0" aria-hidden="true" />
              )}
              <span>Che từ khóa (Active Recall)</span>
            </button>

            {activeRecall && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleHideAll}
                  className="min-h-[40px] cursor-pointer rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-workspace)] px-3 py-2 text-xs font-semibold text-[var(--text-secondary)] transition-colors hover:border-[var(--subject-accent)]/50 hover:text-[var(--text-main)] active:scale-[0.98]"
                >
                  Ẩn tất cả
                </button>
                <button
                  type="button"
                  onClick={handleRevealAll}
                  className="min-h-[40px] cursor-pointer rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-workspace)] px-3 py-2 text-xs font-semibold text-[var(--subject-accent-ink)] transition-colors hover:border-[var(--subject-accent)]/50 active:scale-[0.98]"
                >
                  Hiện tất cả
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Lọc theo từng module G1..R3 */}
        <div
          className="flex flex-wrap items-center gap-1.5"
          role="group"
          aria-label="Lọc theo module"
        >
          <button
            type="button"
            onClick={() => setModuleFilter('all')}
            className={cn(
              'min-h-[36px] cursor-pointer rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-all duration-150 active:scale-[0.98]',
              moduleFilter === 'all'
                ? 'border-[var(--subject-accent)] bg-[var(--subject-tint)] text-[var(--subject-accent-ink)]'
                : 'border-[var(--border-hairline)] bg-[var(--bg-workspace)] text-[var(--text-muted)] hover:text-[var(--text-main)]',
            )}
          >
            Tất cả chuyên đề
          </button>
          {visibleModules.map((mod) => {
            const isSelected = moduleFilter === mod.id;
            return (
              <button
                key={mod.id}
                type="button"
                onClick={() => setModuleFilter(mod.id)}
                className={cn(
                  'min-h-[36px] cursor-pointer rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-all duration-150 active:scale-[0.98]',
                  isSelected
                    ? 'border-[var(--subject-accent)] bg-[var(--subject-tint)] text-[var(--subject-accent-ink)]'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-workspace)] text-[var(--text-secondary)] hover:border-[var(--subject-accent)]/40 hover:text-[var(--text-main)]',
                )}
              >
                <span className="font-mono">{mod.code}</span>
                <span className="ml-1.5 hidden sm:inline">· {mod.shortTitle}</span>
              </button>
            );
          })}
        </div>

        {/* Ô tìm kiếm nhanh */}
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm nhanh theo tên khái niệm, định nghĩa, ví dụ, định lý hoặc giáo trình..."
            aria-label="Tìm kiếm khái niệm ôn tập"
            className="min-h-[44px] w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-workspace)] py-2.5 pr-10 pl-10 text-sm text-[var(--text-main)] placeholder:text-[var(--text-muted)] focus-visible:border-[var(--subject-accent)] focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-[var(--subject-accent)]"
          />
          {searchQuery.length > 0 && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Xóa từ khóa tìm kiếm"
              className="absolute top-1/2 right-2.5 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-main)]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </Card>

      {/* Kết quả */}
      {filteredConcepts.length === 0 ? (
        <Card className="border-[var(--border-hairline)] bg-[var(--bg-surface)] p-8 text-center">
          <p className="text-base font-semibold text-[var(--text-main)]">
            Không tìm thấy khái niệm phù hợp bộ lọc hiện tại.
          </p>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Thử đổi cụm kiến thức hoặc xóa từ khóa tìm kiếm để xem toàn bộ khái niệm.
          </p>
        </Card>
      ) : (
        <div className="space-y-4">
          {filteredConcepts.map((concept) => {
            const mod = moduleMap.get(concept.moduleId);
            const lessonHref = buildReviewLessonHref(subjectSlug, concept);
            const isWorkedOpen = openWorkedIds.has(concept.id);

            return (
              <article
                key={concept.id}
                data-testid={`review-concept-${concept.id}`}
                className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 shadow-2xs transition-all duration-200 hover:border-[var(--subject-border)] sm:p-6"
              >
                {/* Tiêu đề & nguồn */}
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border-hairline)] pb-3.5">
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center rounded-md border border-[var(--subject-border)] bg-[var(--subject-tint)] px-2 py-0.5 font-mono text-xs font-bold text-[var(--subject-accent-ink)]">
                        {mod?.code ?? concept.moduleId}
                      </span>
                      <Badge variant="neutral" className="text-xs">
                        {concept.badge}
                      </Badge>
                      <span className="text-xs text-[var(--text-muted)]">{concept.sourceRef}</span>
                    </div>
                    <h3 className="font-serif text-lg font-bold text-[var(--text-main)] sm:text-xl">
                      <ReviewMathText inline text={concept.title} />
                    </h3>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    {onPracticeModule && (
                      <button
                        type="button"
                        onClick={() => onPracticeModule(concept.moduleId)}
                        className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-workspace)] px-3 py-1.5 text-xs font-semibold text-[var(--text-secondary)] transition-all duration-150 hover:-translate-y-[1px] hover:border-[var(--subject-accent)] hover:text-[var(--text-main)]"
                      >
                        <ListTodo className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Bài tập {mod?.code ?? concept.moduleId}</span>
                      </button>
                    )}

                    <Link
                      to={lessonHref}
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[var(--subject-border)] bg-[var(--subject-tint)]/75 px-3 py-1.5 text-xs font-semibold text-[var(--subject-accent-ink)] transition-all duration-150 hover:-translate-y-[1px] hover:border-[var(--subject-accent)] hover:bg-[var(--subject-tint)]"
                    >
                      <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{concept.lessonSlug ? 'Mở bài giảng gốc' : 'Mở chương bài giảng'}</span>
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>

                {/* Định nghĩa & Ý cốt lõi (Hỗ trợ Active Recall) */}
                <div className="mt-4 rounded-xl border border-[var(--subject-border)] bg-[var(--subject-tint)]/70 p-4">
                  <div className="mb-2 flex items-center gap-1.5 text-xs font-bold tracking-wider text-[var(--subject-accent-ink)] uppercase">
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Định nghĩa &amp; Ý cốt lõi</span>
                  </div>
                  <div className="text-sm leading-relaxed text-[var(--text-main)] sm:text-[15.5px]">
                    <ReviewMathText
                      text={concept.definition}
                      enableCloze={activeRecall}
                      hideKeywords={activeRecall}
                      revealedKeys={revealedKeys}
                      onToggleKey={handleToggleKey}
                      keyPrefix={`${concept.id}:def`}
                    />
                  </div>

                  {concept.keyPoints.length > 0 && (
                    <ul className="mt-3 space-y-2 border-t border-[var(--subject-border)]/70 pt-3">
                      {concept.keyPoints.map((point, idx) => (
                        <li
                          key={`${concept.id}-kp-${idx}`}
                          className="flex items-start gap-2 text-sm leading-relaxed text-[var(--text-main)]"
                        >
                          <span
                            className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--subject-accent)]"
                            aria-hidden="true"
                          />
                          <div className="min-w-0 flex-1">
                            <ReviewMathText
                              text={point}
                              enableCloze={activeRecall}
                              hideKeywords={activeRecall}
                              revealedKeys={revealedKeys}
                              onToggleKey={handleToggleKey}
                              keyPrefix={`${concept.id}:kp${idx}`}
                            />
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Lưới 2 cột: Ví dụ chuẩn vs Phản ví dụ / Trường hợp biên */}
                <div className="mt-4 grid grid-cols-1 gap-3.5 md:grid-cols-2">
                  <div className="rounded-xl border border-emerald-600/25 bg-emerald-500/[0.06] p-4 dark:border-emerald-400/25 dark:bg-emerald-400/[0.06]">
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 text-xs font-bold tracking-wider text-emerald-800 uppercase dark:text-emerald-300">
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>Ví dụ chuẩn ({concept.examples.length})</span>
                      </span>
                    </div>
                    <ul className="space-y-2.5 text-sm leading-relaxed text-[var(--text-main)]">
                      {concept.examples.map((ex, idx) => (
                        <li key={`${concept.id}-ex-${idx}`} className="flex items-start gap-2">
                          <span className="mt-0.5 font-mono text-xs font-bold text-emerald-700 dark:text-emerald-400">
                            {idx + 1}.
                          </span>
                          <div className="min-w-0 flex-1">
                            <ReviewMathText
                              text={ex}
                              enableCloze={activeRecall}
                              hideKeywords={activeRecall}
                              revealedKeys={revealedKeys}
                              onToggleKey={handleToggleKey}
                              keyPrefix={`${concept.id}:ex${idx}`}
                            />
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-xl border border-rose-600/25 bg-rose-500/[0.06] p-4 dark:border-rose-400/25 dark:bg-rose-400/[0.06]">
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 text-xs font-bold tracking-wider text-rose-800 uppercase dark:text-rose-300">
                        <AlertOctagon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>Phản ví dụ / Trường hợp biên ({concept.counterExamples.length})</span>
                      </span>
                    </div>
                    <ul className="space-y-2.5 text-sm leading-relaxed text-[var(--text-main)]">
                      {concept.counterExamples.map((cex, idx) => (
                        <li key={`${concept.id}-cex-${idx}`} className="flex items-start gap-2">
                          <span className="mt-0.5 font-mono text-xs font-bold text-rose-700 dark:text-rose-400">
                            ×
                          </span>
                          <div className="min-w-0 flex-1">
                            <ReviewMathText
                              text={cex}
                              enableCloze={activeRecall}
                              hideKeywords={activeRecall}
                              revealedKeys={revealedKeys}
                              onToggleKey={handleToggleKey}
                              keyPrefix={`${concept.id}:cex${idx}`}
                            />
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Ví dụ minh họa có lời giải mẫu cho từng bài */}
                {concept.workedExample && (
                  <div className="mt-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-workspace)] p-4">
                    <div className="flex flex-col gap-2.5 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-1.5 text-xs font-bold tracking-wider text-[var(--subject-accent-ink)] uppercase">
                          <FlaskConical className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>Ví dụ minh họa: </span>
                          <span className="normal-case">
                            <ReviewMathText inline text={concept.workedExample.title} />
                          </span>
                        </div>
                        <div className="text-sm leading-relaxed text-[var(--text-main)]">
                          <ReviewMathText text={concept.workedExample.problem} />
                        </div>
                      </div>

                      <button
                        type="button"
                        aria-expanded={isWorkedOpen}
                        onClick={() => handleToggleWorked(concept.id)}
                        className="inline-flex min-h-[36px] shrink-0 cursor-pointer items-center gap-1.5 self-start rounded-lg border border-[var(--subject-border)] bg-[var(--subject-tint)] px-3 py-1.5 text-xs font-semibold text-[var(--subject-accent-ink)] transition-all hover:border-[var(--subject-accent)] active:scale-[0.98]"
                      >
                        <span>{isWorkedOpen ? 'Thu gọn lời giải' : 'Xem lời giải mẫu'}</span>
                        <ChevronDown
                          className={cn(
                            'h-3.5 w-3.5 transition-transform duration-200',
                            isWorkedOpen && 'rotate-180',
                          )}
                          aria-hidden="true"
                        />
                      </button>
                    </div>

                    {isWorkedOpen && (
                      <div className="mt-3.5 border-t border-[var(--border-hairline)] pt-3.5 text-sm leading-relaxed text-[var(--text-main)]">
                        <ReviewMathText text={concept.workedExample.solution} />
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
