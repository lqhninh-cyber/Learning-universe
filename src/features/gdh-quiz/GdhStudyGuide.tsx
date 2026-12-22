import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  BookOpenText,
  ChevronDown,
  Eye,
  EyeOff,
  RotateCcw,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { type FC, Fragment, useCallback, useMemo, useState } from 'react';
import { cn } from '@/shared/lib/cn';
import { matchesVietnameseQuery } from '@/shared/lib/vietnamese';
import {
  type KeyedStudyGuideToken,
  parseStudyGuideData,
  type ParsedStudyGuidePart,
  type ParsedStudyGuideSection,
} from './studyGuideParser';
import type { StudyGuideData } from './types';

export interface GdhStudyGuideProps {
  readonly studyGuide: StudyGuideData;
  readonly onPracticePart: (part: number) => void;
  readonly onJumpToQuestion: (questionId: string) => void;
}

interface TokenRunProps {
  readonly tokens: readonly KeyedStudyGuideToken[];
  readonly recallMode: boolean;
  readonly revealedKeys: ReadonlySet<string>;
  readonly onToggleKeyword: (key: string) => void;
}

const StudyGuideTokenRun: FC<TokenRunProps> = ({
  tokens,
  recallMode,
  revealedKeys,
  onToggleKeyword,
}) => (
  <>
    {tokens.map((token, idx) => {
      if (token.type === 'text') {
        return <Fragment key={`t-${idx}`}>{token.value}</Fragment>;
      }
      if (token.type === 'code') {
        return (
          <code
            key={`c-${idx}`}
            className="mx-0.5 rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-1.5 py-0.5 font-mono text-[14px] font-medium text-[var(--text-main)]"
          >
            {token.value}
          </code>
        );
      }
      if (!recallMode) {
        return (
          <strong
            key={token.key}
            data-testid="study-guide-keyword"
            className="font-semibold text-[#8F3D35] dark:text-[#F29B91]"
          >
            {token.value}
          </strong>
        );
      }

      const isRevealed = revealedKeys.has(token.key);
      return (
        <button
          key={token.key}
          type="button"
          data-testid="recall-keyword-chip"
          data-keyword-key={token.key}
          data-revealed={isRevealed ? 'true' : 'false'}
          aria-pressed={isRevealed}
          aria-label={
            isRevealed
              ? `Đã lật từ khóa: ${token.value}. Nhấn để che lại`
              : 'Từ khóa đang che, nhấn để lật mở'
          }
          onClick={() => onToggleKeyword(token.key)}
          className={cn(
            'mx-0.5 inline cursor-pointer rounded-md border px-1.5 py-0.5 text-left align-baseline transition-all duration-150 focus-visible:ring-2 focus-visible:ring-[#8F3D35] focus-visible:outline-none active:scale-[0.98]',
            isRevealed
              ? 'border-[#8F3D35]/40 bg-[#FBF4F3] font-semibold text-[#8F3D35] dark:border-[#DF7B70]/45 dark:bg-[#2A1816] dark:text-[#F29B91]'
              : 'border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] text-transparent select-none hover:border-[#8F3D35]/60 hover:bg-[#FBF4F3]/60 dark:hover:border-[#DF7B70]/60 dark:hover:bg-[#2A1816]/60',
          )}
        >
          {token.value}
        </button>
      );
    })}
  </>
);

interface SectionCardProps {
  readonly section: ParsedStudyGuideSection;
  readonly isCollapsed: boolean;
  readonly recallMode: boolean;
  readonly revealedKeys: ReadonlySet<string>;
  readonly onToggleCollapse: (sectionId: string) => void;
  readonly onToggleKeyword: (key: string) => void;
  readonly onJumpToQuestion: (questionId: string) => void;
}

const StudyGuideSectionCard: FC<SectionCardProps> = ({
  section,
  isCollapsed,
  recallMode,
  revealedKeys,
  onToggleCollapse,
  onToggleKeyword,
  onJumpToQuestion,
}) => (
  <section
    data-testid={`study-guide-section-${section.id}`}
    aria-labelledby={`study-guide-heading-${section.id}`}
    className="overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-workspace)] shadow-[var(--shadow-card-mineral)] transition-colors duration-150"
  >
    <button
      type="button"
      data-testid={`study-guide-section-toggle-${section.id}`}
      aria-expanded={!isCollapsed}
      onClick={() => onToggleCollapse(section.id)}
      className="flex w-full cursor-pointer items-start justify-between gap-3 bg-[var(--bg-surface)]/75 px-4 py-3.5 text-left transition-colors duration-150 hover:bg-[var(--bg-surface)] focus-visible:ring-2 focus-visible:ring-[#8F3D35] focus-visible:outline-none focus-visible:ring-inset sm:px-5"
    >
      <div className="min-w-0 space-y-1">
        <h3
          id={`study-guide-heading-${section.id}`}
          className="font-serif text-lg leading-snug font-bold text-[var(--text-main)] sm:text-xl"
        >
          {section.title}
        </h3>
        <p className="text-[14px] leading-normal text-[var(--text-secondary)] sm:text-[14.5px]">
          {section.sourceRef}
        </p>
      </div>
      <ChevronDown
        className={cn(
          'mt-1 h-5 w-5 shrink-0 text-[var(--text-secondary)] transition-transform duration-150',
          !isCollapsed && 'rotate-180',
        )}
        aria-hidden="true"
      />
    </button>

    {!isCollapsed && (
      <div className="space-y-5 border-t border-[var(--border-hairline)] px-5 py-5 sm:px-6 sm:py-6">
        {/* Danh sách ý chính */}
        <ul className="space-y-3 text-base leading-[1.75] text-[var(--text-main)] sm:text-[16.5px]">
          {section.bullets.map((bulletTokens, bulletIdx) => (
            <li key={`${section.id}-b-${bulletIdx}`} className="flex items-start gap-3">
              <span
                aria-hidden="true"
                className="mt-2.5 h-2 w-2 shrink-0 rounded-full bg-[#8F3D35] dark:bg-[#DF7B70]"
              />
              <span className="min-w-0 flex-1">
                <StudyGuideTokenRun
                  tokens={bulletTokens}
                  recallMode={recallMode}
                  revealedKeys={revealedKeys}
                  onToggleKeyword={onToggleKeyword}
                />
              </span>
            </li>
          ))}
        </ul>

        {/* Bảng so sánh (nếu có) */}
        {section.table && (
          <div className="overflow-x-auto rounded-xl border border-[var(--border-hairline)]">
            <table className="w-full min-w-[560px] border-collapse text-left text-[15.5px] leading-relaxed sm:text-base">
              <thead>
                <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]">
                  {section.table.headers.map((header, hIdx) => (
                    <th
                      key={`${section.id}-h-${hIdx}`}
                      scope="col"
                      className="px-4 py-3 font-semibold text-[var(--text-main)]"
                    >
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {section.table.rows.map((row, rowIdx) => (
                  <tr
                    key={`${section.id}-r-${rowIdx}`}
                    className="transition-colors hover:bg-[var(--bg-surface)]/45"
                  >
                    {row.map((cellTokens, cellIdx) => (
                      <td
                        key={`${section.id}-c-${rowIdx}-${cellIdx}`}
                        className="px-4 py-3 align-top text-[var(--text-main)]"
                      >
                        <StudyGuideTokenRun
                          tokens={cellTokens}
                          recallMode={recallMode}
                          revealedKeys={revealedKeys}
                          onToggleKeyword={onToggleKeyword}
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Khối Cảnh báo bẫy thi */}
        {section.traps.length > 0 && (
          <div
            data-testid={`study-guide-traps-${section.id}`}
            className="space-y-3.5 rounded-xl border border-amber-600/35 bg-amber-500/[0.08] p-4 sm:p-5 dark:border-amber-400/30 dark:bg-amber-400/[0.08]"
          >
            <div className="flex items-center gap-2 text-[14.5px] font-bold tracking-wide text-amber-900 uppercase dark:text-amber-300">
              <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Cảnh báo bẫy thi</span>
            </div>

            <div className="space-y-3.5">
              {section.traps.map((trap, trapIdx) => (
                <div
                  key={`${section.id}-trap-${trapIdx}`}
                  className={cn(
                    'space-y-2',
                    trapIdx > 0 && 'border-t border-amber-600/20 pt-3.5 dark:border-amber-400/20',
                  )}
                >
                  <p className="text-base font-bold text-[var(--text-main)] sm:text-[16.5px]">
                    {trap.title}
                  </p>
                  <p className="text-[15.5px] leading-relaxed text-[var(--text-main)] sm:text-base">
                    <StudyGuideTokenRun
                      tokens={trap.detailTokens}
                      recallMode={recallMode}
                      revealedKeys={revealedKeys}
                      onToggleKeyword={onToggleKeyword}
                    />
                  </p>

                  {trap.relatedIds.length > 0 && (
                    <div
                      data-testid={`study-guide-trap-links-${section.id}-${trapIdx}`}
                      className="flex flex-wrap items-center gap-2 pt-0.5"
                    >
                      <span className="text-[14px] font-medium text-[var(--text-secondary)]">
                        Câu liên quan:
                      </span>
                      {trap.relatedIds.map((questionId) => (
                        <button
                          key={questionId}
                          type="button"
                          data-testid={`study-guide-question-chip-${questionId}`}
                          onClick={() => onJumpToQuestion(questionId)}
                          className="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-md border border-[#8F3D35]/35 bg-[var(--bg-workspace)] px-2.5 py-0.5 font-mono text-[13.5px] font-semibold text-[#8F3D35] transition-all duration-150 hover:-translate-y-[1px] hover:border-[#8F3D35] hover:bg-[#FBF4F3] focus-visible:ring-2 focus-visible:ring-[#8F3D35] focus-visible:outline-none active:scale-[0.98] dark:border-[#DF7B70]/40 dark:text-[#F29B91] dark:hover:border-[#DF7B70] dark:hover:bg-[#2A1816]"
                        >
                          <span>{questionId}</span>
                          <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    )}
  </section>
);

export const GdhStudyGuide: FC<GdhStudyGuideProps> = ({
  studyGuide,
  onPracticePart,
  onJumpToQuestion,
}) => {
  const parsedParts = useMemo<readonly ParsedStudyGuidePart[]>(
    () => parseStudyGuideData(studyGuide),
    [studyGuide],
  );

  const [activePartNum, setActivePartNum] = useState<number>(() => studyGuide.parts[0]?.part ?? 2);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [recallMode, setRecallMode] = useState<boolean>(false);
  const [revealedKeys, setRevealedKeys] = useState<ReadonlySet<string>>(() => new Set<string>());
  const [collapsedSections, setCollapsedSections] = useState<ReadonlySet<string>>(
    () => new Set<string>(),
  );

  const activePart = useMemo<ParsedStudyGuidePart | null>(
    () => parsedParts.find((p) => p.part === activePartNum) ?? parsedParts[0] ?? null,
    [activePartNum, parsedParts],
  );

  const visibleSections = useMemo<readonly ParsedStudyGuideSection[]>(() => {
    if (!activePart) return [];
    const trimmed = searchQuery.trim();
    if (!trimmed) return activePart.sections;
    return activePart.sections.filter((section) =>
      matchesVietnameseQuery(section.searchText, trimmed),
    );
  }, [activePart, searchQuery]);

  const activeKeywordKeys = useMemo<readonly string[]>(
    () => visibleSections.flatMap((section) => section.keywordKeys),
    [visibleSections],
  );

  const revealedCount = useMemo<number>(() => {
    let count = 0;
    for (const key of activeKeywordKeys) {
      if (revealedKeys.has(key)) count += 1;
    }
    return count;
  }, [activeKeywordKeys, revealedKeys]);

  const handleSelectPart = useCallback((partNumber: number) => {
    setActivePartNum(partNumber);
    setRevealedKeys(new Set<string>());
  }, []);

  const handleToggleRecallMode = useCallback(() => {
    setRecallMode((prev) => {
      const next = !prev;
      if (!next) {
        setRevealedKeys(new Set<string>());
      }
      return next;
    });
  }, []);

  const handleRevealAll = useCallback(() => {
    setRevealedKeys(new Set<string>(activeKeywordKeys));
  }, [activeKeywordKeys]);

  const handleHideAll = useCallback(() => {
    setRevealedKeys(new Set<string>());
  }, []);

  const handleToggleKeyword = useCallback((key: string) => {
    setRevealedKeys((prev) => {
      const next = new Set<string>(prev);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  }, []);

  const handleToggleCollapse = useCallback((sectionId: string) => {
    setCollapsedSections((prev) => {
      const next = new Set<string>(prev);
      if (next.has(sectionId)) {
        next.delete(sectionId);
      } else {
        next.add(sectionId);
      }
      return next;
    });
  }, []);

  if (!activePart) {
    return null;
  }

  const trimmedQuery = searchQuery.trim();

  return (
    <div data-testid="gdh-study-guide" className="w-full space-y-4">
      {/* =====================================================================
          1. THANH ĐIỀU KHIỂN STICKY GỌN (ND2/ND3/ND4 · TÌM KIẾM · ACTIVE RECALL)
          ===================================================================== */}
      <div
        data-testid="study-guide-toolbar"
        className="sticky top-2 z-20 space-y-2.5 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-workspace)]/95 p-3.5 shadow-[var(--shadow-card-mineral)] backdrop-blur-md"
      >
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          {/* Chọn phần động từ studyGuide.parts */}
          <div
            role="group"
            aria-label="Chọn phần kiến thức A2.4"
            className="flex flex-wrap items-center gap-1.5"
          >
            {parsedParts.map((part) => {
              const isSelected = part.part === activePart.part;
              const cloLabel = part.clo.join(', ');
              return (
                <button
                  key={part.part}
                  type="button"
                  data-testid={`study-guide-part-tab-${part.part}`}
                  aria-pressed={isSelected}
                  onClick={() => handleSelectPart(part.part)}
                  className={cn(
                    'inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-1.5 text-[14.5px] font-semibold transition-all duration-150 focus-visible:ring-2 focus-visible:ring-[#8F3D35] focus-visible:outline-none active:scale-[0.98]',
                    isSelected
                      ? 'border-[#8F3D35] bg-[#8F3D35] text-white shadow-xs dark:border-[#DF7B70] dark:bg-[#DF7B70] dark:text-[#121716]'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-main)] hover:border-[#8F3D35]/45 hover:bg-[#FBF4F3]/70 dark:hover:border-[#DF7B70]/50 dark:hover:bg-[#241614]',
                  )}
                >
                  <span className="font-mono font-bold">{part.code}</span>
                  {cloLabel && (
                    <>
                      <span aria-hidden="true" className="opacity-60">
                        ·
                      </span>
                      <span
                        className={cn(
                          'rounded px-1.5 py-0.5 font-mono text-[12px] font-bold',
                          isSelected
                            ? 'bg-white/20 text-white dark:bg-[#121716]/18 dark:text-[#121716]'
                            : 'bg-[var(--bg-workspace)] text-[#8F3D35] dark:text-[#F29B91]',
                        )}
                      >
                        {cloLabel}
                      </span>
                    </>
                  )}
                  <span
                    className={cn(
                      'font-mono text-[13px] tabular-nums',
                      isSelected
                        ? 'text-white/90 dark:text-[#121716]/85'
                        : 'text-[var(--text-secondary)]',
                    )}
                  >
                    ({part.questionCount} câu)
                  </span>
                </button>
              );
            })}
          </div>

          {/* Công tắc Che từ khóa (Active Recall) & điều khiển phụ */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              role="switch"
              aria-checked={recallMode}
              data-testid="study-guide-recall-toggle"
              onClick={handleToggleRecallMode}
              className={cn(
                'inline-flex min-h-9 cursor-pointer items-center gap-2 rounded-xl border px-3 py-1.5 text-[14.5px] font-semibold transition-all duration-150 focus-visible:ring-2 focus-visible:ring-[#8F3D35] focus-visible:outline-none active:scale-[0.98]',
                recallMode
                  ? 'border-[#8F3D35] bg-[#FBF4F3] text-[#8F3D35] dark:border-[#DF7B70] dark:bg-[#2A1816] dark:text-[#F29B91]'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[#8F3D35]/45 hover:text-[var(--text-main)]',
              )}
            >
              {recallMode ? (
                <EyeOff className="h-4 w-4 shrink-0" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4 shrink-0" aria-hidden="true" />
              )}
              <span>Che từ khóa</span>
              <span
                aria-hidden="true"
                className={cn(
                  'relative inline-flex h-5 w-8 shrink-0 items-center rounded-full p-0.5 transition-colors duration-150',
                  recallMode
                    ? 'bg-[#8F3D35] dark:bg-[#DF7B70]'
                    : 'bg-[var(--border-strong)]',
                )}
              >
                <span
                  className={cn(
                    'h-4 w-4 rounded-full bg-white shadow-xs transition-transform duration-150 dark:bg-[#121716]',
                    recallMode ? 'translate-x-3' : 'translate-x-0',
                  )}
                />
              </span>
            </button>

            {recallMode && (
              <>
                <button
                  type="button"
                  data-testid="study-guide-reveal-all"
                  onClick={handleRevealAll}
                  disabled={activeKeywordKeys.length === 0 || revealedCount === activeKeywordKeys.length}
                  className="inline-flex min-h-9 cursor-pointer items-center gap-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-workspace)] px-2.5 py-1 text-[13.5px] font-semibold text-[var(--text-main)] transition-colors hover:border-[#8F3D35] hover:text-[#8F3D35] focus-visible:ring-2 focus-visible:ring-[#8F3D35] focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-45 dark:hover:border-[#DF7B70] dark:hover:text-[#F29B91]"
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Hiện tất cả</span>
                </button>
                <button
                  type="button"
                  data-testid="study-guide-hide-all"
                  onClick={handleHideAll}
                  disabled={revealedCount === 0}
                  className="inline-flex min-h-9 cursor-pointer items-center gap-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-workspace)] px-2.5 py-1 text-[13.5px] font-semibold text-[var(--text-main)] transition-colors hover:border-[#8F3D35] hover:text-[#8F3D35] focus-visible:ring-2 focus-visible:ring-[#8F3D35] focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-45 dark:hover:border-[#DF7B70] dark:hover:text-[#F29B91]"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Che lại</span>
                </button>
                <span
                  data-testid="study-guide-recall-progress"
                  className="inline-flex min-h-9 items-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 font-mono text-[13px] font-semibold text-[var(--text-secondary)] tabular-nums"
                >
                  Đã lật {revealedCount}/{activeKeywordKeys.length}
                </span>
              </>
            )}
          </div>
        </div>

        {/* Ô tìm kiếm nhanh trong phần đang chọn */}
        <div className="relative flex items-center">
          <Search
            className="pointer-events-none absolute left-3 h-4 w-4 text-[var(--text-secondary)]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            data-testid="study-guide-search-input"
            aria-label={`Tìm nhanh kiến thức trong ${activePart.code}`}
            placeholder={`Tìm nhanh trong ${activePart.code} (từ khóa, bẫy thi, mã câu gdh-...)`}
            className="min-h-11 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] py-2 pr-10 pl-9 text-[15.5px] text-[var(--text-main)] placeholder:text-[var(--text-secondary)]/75 focus:border-[#8F3D35] focus:bg-[var(--bg-workspace)] focus:ring-2 focus:ring-[#8F3D35]/20 focus:outline-none dark:focus:border-[#DF7B70] dark:focus:ring-[#DF7B70]/25"
          />
          {searchQuery.length > 0 && (
            <button
              type="button"
              data-testid="study-guide-search-clear"
              aria-label="Xóa từ khóa tìm kiếm"
              onClick={() => setSearchQuery('')}
              className="absolute right-2 inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-workspace)] hover:text-[var(--text-main)] focus-visible:ring-2 focus-visible:ring-[#8F3D35] focus-visible:outline-none"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* =====================================================================
          2. HEADER PHẦN (ND2 / ND3 / ND4) + CTA LUYỆN NGAY PHẦN NÀY
          ===================================================================== */}
      <header
        data-testid={`study-guide-part-header-${activePart.part}`}
        className="flex flex-col justify-between gap-4 rounded-2xl border border-[var(--border-hairline)] bg-gradient-to-br from-[#FBF4F3] via-[var(--bg-workspace)] to-[var(--bg-workspace)] p-5 shadow-[var(--shadow-card-mineral)] sm:flex-row sm:items-start dark:from-[#261614] dark:via-[var(--bg-workspace)] dark:to-[var(--bg-workspace)]"
      >
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2 text-[13.5px]">
            <span className="inline-flex items-center gap-1 rounded-md border border-[#E4CCC9] bg-[#FBF4F3] px-2 py-0.5 font-mono font-bold text-[#8F3D35] dark:border-[#3F2624] dark:bg-[#211514] dark:text-[#F29B91]">
              <BookOpenText className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{activePart.code}</span>
            </span>
            {activePart.clo.map((cloCode) => (
              <span
                key={cloCode}
                className="inline-flex items-center rounded-md border border-[var(--border-hairline)] bg-[var(--bg-workspace)] px-2 py-0.5 font-mono font-semibold text-[var(--text-main)]"
              >
                {cloCode}
              </span>
            ))}
            <span className="font-mono text-[var(--text-secondary)] tabular-nums">
              {activePart.questionCount} câu · {activePart.sections.length} mục trọng tâm
            </span>
          </div>

          <h2 className="font-serif text-2xl font-bold text-[var(--text-main)] sm:text-[26px]">
            {activePart.title}
          </h2>
          <p className="text-base leading-relaxed text-[var(--text-secondary)] sm:text-[16.5px]">
            {activePart.summary}
          </p>
        </div>

        <div className="shrink-0">
          <button
            type="button"
            data-testid={`study-guide-practice-part-${activePart.part}`}
            onClick={() => onPracticePart(activePart.part)}
            className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl bg-[#8F3D35] px-4 py-2.5 text-[15px] font-bold text-white transition-all duration-150 hover:-translate-y-[1px] hover:bg-[#753029] focus-visible:ring-2 focus-visible:ring-[#8F3D35] focus-visible:ring-offset-2 focus-visible:outline-none active:scale-[0.98] dark:bg-[#DF7B70] dark:text-[#121716] dark:hover:bg-[#E99288]"
          >
            <span>Luyện ngay phần này</span>
            <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* =====================================================================
          3. DANH SÁCH MỤC KIẾN THỨC (HOẶC TRẠNG THÁI RỖNG KHI TÌM KHÔNG THẤY)
          ===================================================================== */}
      {visibleSections.length === 0 ? (
        <div
          data-testid="study-guide-empty-search"
          className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-workspace)] p-8 text-center shadow-[var(--shadow-card-mineral)]"
        >
          <p className="text-[15px] font-semibold text-[var(--text-main)]">
            Không tìm thấy mục nào khớp với &ldquo;{trimmedQuery}&rdquo; trong {activePart.code}.
          </p>
          <p className="mt-1 text-[14px] text-[var(--text-secondary)]">
            Thử từ khóa ngắn hơn hoặc xóa bộ lọc để xem lại toàn bộ {activePart.sections.length} mục
            của phần này.
          </p>
          <button
            type="button"
            data-testid="study-guide-clear-filter-btn"
            onClick={() => setSearchQuery('')}
            className="mt-4 inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-[#8F3D35]/40 bg-[#FBF4F3] px-4 py-2 text-[14.5px] font-semibold text-[#8F3D35] transition-colors hover:bg-[#8F3D35] hover:text-white focus-visible:ring-2 focus-visible:ring-[#8F3D35] focus-visible:outline-none dark:border-[#DF7B70]/45 dark:bg-[#2A1816] dark:text-[#F29B91] dark:hover:bg-[#DF7B70] dark:hover:text-[#121716]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
            <span>Xóa bộ lọc</span>
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {visibleSections.map((section) => (
            <StudyGuideSectionCard
              key={section.id}
              section={section}
              isCollapsed={collapsedSections.has(section.id)}
              recallMode={recallMode}
              revealedKeys={revealedKeys}
              onToggleCollapse={handleToggleCollapse}
              onToggleKeyword={handleToggleKeyword}
              onJumpToQuestion={onJumpToQuestion}
            />
          ))}
        </div>
      )}
    </div>
  );
};
