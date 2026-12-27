import { type FC, useEffect, useRef } from 'react';
import { cn } from '@/shared/lib/cn';

export type MapCellStatus = 'unanswered' | 'answered' | 'correct' | 'wrong';
export type MapFilter = 'all' | 'unanswered' | 'wrong';

export interface QuestionMapCell {
  readonly index: number;
  readonly id: string;
  readonly status: MapCellStatus;
}

export interface QuestionMapPanelProps {
  readonly cells: readonly QuestionMapCell[];
  readonly currentIndex: number;
  readonly filter: MapFilter;
  readonly onFilterChange: (filter: MapFilter) => void;
  readonly onSelect: (index: number) => void;
  /** Hiện tab "Sai" (Luyện tập hoặc xem lại sau khi nộp thi thử). */
  readonly showWrongTab: boolean;
  /** Nhãn tiền tố cho aria-label ô số câu. */
  readonly testIdPrefix?: string;
  readonly title: string;
}

/** Chuẩn hóa giá trị bộ lọc bản đồ; tự động fallback giá trị cũ như `'flagged'` về `'all'`. */
export function normalizeMapFilter(value: unknown): MapFilter {
  if (value === 'unanswered' || value === 'wrong') {
    return value;
  }
  return 'all';
}

export function matchesMapFilter(cell: QuestionMapCell, filter: MapFilter): boolean {
  switch (normalizeMapFilter(filter)) {
    case 'all':
      return true;
    case 'unanswered':
      return cell.status === 'unanswered';
    case 'wrong':
      return cell.status === 'wrong';
  }
}

const STATUS_CLASS: Readonly<Record<MapCellStatus, string>> = {
  unanswered:
    'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--subject-accent)]/60 hover:text-[var(--text-main)]',
  answered:
    'border-[#44403C] bg-[#44403C] text-white dark:border-[#D6D3D1] dark:bg-[#D6D3D1] dark:text-[#1C1917]',
  correct:
    'border-[#1B5E4A] bg-[#1B5E4A]/15 text-[#14503F] dark:border-[#52B394] dark:bg-[#52B394]/22 dark:text-[#6EE7B7]',
  wrong:
    'border-red-700/75 bg-red-600/12 text-red-800 dark:border-red-400/75 dark:bg-red-500/20 dark:text-red-200',
};

export const QuestionMapPanel: FC<QuestionMapPanelProps> = ({
  cells,
  currentIndex,
  filter,
  onFilterChange,
  onSelect,
  showWrongTab,
  testIdPrefix = 'map-cell',
  title,
}) => {
  const activeFilter = normalizeMapFilter(filter);
  const activeCellRef = useRef<HTMLButtonElement | null>(null);
  const prevIndexRef = useRef<number>(currentIndex);

  useEffect(() => {
    if (prevIndexRef.current === currentIndex) return;
    prevIndexRef.current = currentIndex;
    const el = activeCellRef.current;
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ block: 'nearest' });
    }
  }, [currentIndex]);

  const counts = {
    all: cells.length,
    unanswered: cells.filter((c) => c.status === 'unanswered').length,
    wrong: cells.filter((c) => c.status === 'wrong').length,
  };

  const tabs: ReadonlyArray<{ readonly id: MapFilter; readonly label: string }> = [
    { id: 'all', label: 'Tất cả' },
    { id: 'unanswered', label: 'Chưa làm' },
    ...(showWrongTab ? ([{ id: 'wrong', label: 'Sai' }] as const) : []),
  ];

  const visibleCells = cells.filter((cell) => matchesMapFilter(cell, activeFilter));
  const legend: ReadonlyArray<{ readonly label: string; readonly className: string }> = [
    { label: 'Chưa làm', className: STATUS_CLASS.unanswered },
    { label: 'Đã làm', className: STATUS_CLASS.answered },
    { label: 'Đúng', className: STATUS_CLASS.correct },
    { label: 'Sai', className: STATUS_CLASS.wrong },
  ];

  return (
    <div className="flex min-h-0 flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-[15px] font-bold text-[var(--text-main)]">{title}</h3>
        <span className="font-mono text-[15px] text-[var(--text-secondary)] tabular-nums">
          {visibleCells.length}/{cells.length}
        </span>
      </div>

      <div role="tablist" aria-label="Lọc bản đồ câu hỏi" className="flex flex-wrap gap-1">
        {tabs.map((tab) => {
          const isActive = activeFilter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              data-testid={`map-filter-${tab.id}`}
              onClick={() => onFilterChange(tab.id)}
              className={cn(
                'inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-md border px-2 text-[15px] font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-[var(--subject-accent)] focus-visible:outline-none',
                isActive
                  ? 'border-[var(--subject-accent-solid)] bg-[var(--subject-accent-solid)] text-white'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-main)]',
              )}
            >
              <span>{tab.label}</span>
              <span className="font-mono text-[13.5px] tabular-nums">{counts[tab.id]}</span>
            </button>
          );
        })}
      </div>

      <div className="max-h-[calc(100vh-17rem)] min-h-24 overflow-y-auto pr-1">
        {visibleCells.length === 0 ? (
          <p className="py-6 text-center text-[15px] text-[var(--text-secondary)]">
            Không có câu nào trong nhóm này.
          </p>
        ) : (
          <div className="grid grid-cols-8 gap-1">
            {visibleCells.map((cell) => {
              const isCurrent = cell.index === currentIndex;
              return (
                <button
                  key={cell.id}
                  ref={isCurrent ? activeCellRef : undefined}
                  type="button"
                  data-testid={`${testIdPrefix}-${cell.index + 1}`}
                  onClick={() => onSelect(cell.index)}
                  aria-label={`Câu ${cell.index + 1}: ${
                    {
                      unanswered: 'chưa làm',
                      answered: 'đã làm',
                      correct: 'đúng',
                      wrong: 'sai',
                    }[cell.status]
                  }`}
                  aria-current={isCurrent ? 'step' : undefined}
                  className={cn(
                    'relative inline-flex h-7 w-full cursor-pointer items-center justify-center rounded-md border font-mono text-[13.5px] font-bold tabular-nums transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-[var(--subject-accent)] focus-visible:outline-none active:scale-95',
                    STATUS_CLASS[cell.status],
                    isCurrent &&
                      'ring-2 ring-[var(--subject-accent)] ring-offset-1 ring-offset-[var(--bg-workspace)]',
                  )}
                >
                  <span>{cell.index + 1}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <ul className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-[var(--border-hairline)] pt-2.5 text-[13.5px] text-[var(--text-secondary)]">
        {legend.map((item) => (
          <li key={item.label} className="inline-flex items-center gap-1.5">
            <span aria-hidden="true" className={cn('h-3 w-3 rounded-sm border', item.className)} />
            <span>{item.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
};
