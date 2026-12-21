import { Award, BookmarkPlus, Clock, History, RotateCcw, Trash2 } from 'lucide-react';
import { type FC, useMemo } from 'react';
import { cn } from '@/shared/lib/cn';
import {
  filterReviewItems,
  findWeakestKey,
  getScopeLabel,
  MOCK_EXAM_DURATION_SECONDS,
} from './quizEngine';
import type {
  ExamReviewFilter,
  GdhQuizPartMeta,
  MockExamGradeReport,
  MockExamHistoryEntry,
} from './types';
import { formatExamClock } from './useExamCountdown';

export interface MockExamReportPanelProps {
  readonly report: MockExamGradeReport;
  readonly history: readonly MockExamHistoryEntry[];
  /** Các câu đã cắm cờ xem lại trong lúc thi. */
  readonly flaggedIds: ReadonlySet<string>;
  readonly reviewFilter: ExamReviewFilter;
  readonly onReviewFilterChange: (filter: ExamReviewFilter) => void;
  /** Số câu chưa đúng (sai + bỏ trống) chưa nằm trong Sổ tay. */
  readonly addableWrongCount: number;
  readonly onAddWrongToBook: () => void;
  readonly onStartNewExam: () => void;
  readonly onClearHistory: () => void;
  /** Thời lượng đề thi (giây); mặc định theo chuẩn A2.4 (45 phút). */
  readonly durationSeconds?: number;
  /** Số câu của một đề mới; mặc định 50 câu. */
  readonly examQuestionCount?: number;
  /** Danh mục nội dung/chương của học phần để hiển thị nhãn chính xác. */
  readonly parts?: readonly GdhQuizPartMeta[];
}

function classifyScore(scoreOn10: number): {
  readonly label: string;
  readonly badgeClass: string;
} {
  if (scoreOn10 >= 8.5) {
    return {
      label: 'Xuất sắc · Chuẩn A',
      badgeClass:
        'border-[#1B5E4A]/40 bg-[#1B5E4A]/14 text-[#14503F] dark:border-[#52B394]/40 dark:bg-[#52B394]/18 dark:text-[#6EE7B7]',
    };
  }
  if (scoreOn10 >= 7.0) {
    return {
      label: 'Khá – Tốt · Chuẩn B',
      badgeClass:
        'border-[#1D4F6E]/40 bg-[#1D4F6E]/12 text-[#1D4F6E] dark:border-[#64A8D1]/40 dark:bg-[#64A8D1]/18 dark:text-[#93C5FD]',
    };
  }
  if (scoreOn10 >= 5.0) {
    return {
      label: 'Đạt yêu cầu · Chuẩn C/D',
      badgeClass:
        'border-amber-600/40 bg-amber-500/14 text-amber-900 dark:border-amber-400/40 dark:bg-amber-400/18 dark:text-amber-200',
    };
  }
  return {
    label: 'Cần củng cố thêm',
    badgeClass:
      'border-[#8F3D35]/40 bg-[#8F3D35]/14 text-[#7A2F28] dark:border-[#DF7B70]/40 dark:bg-[#DF7B70]/18 dark:text-[#FCA5A5]',
  };
}

interface BreakdownBarProps {
  readonly testId: string;
  readonly label: string;
  readonly sublabel?: string;
  readonly correct: number;
  readonly total: number;
  readonly percent: number;
  readonly isWeakest: boolean;
}

const BreakdownBar: FC<BreakdownBarProps> = ({
  testId,
  label,
  sublabel,
  correct,
  total,
  percent,
  isWeakest,
}) => (
  <div
    data-testid={testId}
    data-weakest={isWeakest ? 'true' : undefined}
    className={cn(
      'rounded-lg border p-3',
      isWeakest
        ? 'border-[#8F3D35]/55 bg-[#FBF4F3] dark:border-[#DF7B70]/55 dark:bg-[#211514]'
        : 'border-[var(--border-hairline)] bg-[var(--bg-surface)]',
    )}
  >
    <div className="flex flex-wrap items-center justify-between gap-2 text-[15px]">
      <div className="flex min-w-0 items-center gap-2">
        <span className="rounded border border-[#E4CCC9] bg-[#FBF4F3] px-1.5 py-0.5 font-mono font-bold text-[#8F3D35] dark:border-[#3F2624] dark:bg-[#211514] dark:text-[#F29B91]">
          {label}
        </span>
        {sublabel && (
          <span className="truncate font-semibold text-[var(--text-main)]">{sublabel}</span>
        )}
        {isWeakest && (
          <span className="shrink-0 rounded-full bg-[#8F3D35] px-2 py-0.5 text-[13.5px] font-bold text-white dark:bg-[#DF7B70] dark:text-[#121716]">
            Yếu nhất
          </span>
        )}
      </div>
      <span className="shrink-0 font-mono font-bold text-[var(--text-main)] tabular-nums">
        {correct}/{total} ({percent}%)
      </span>
    </div>
    <div
      role="progressbar"
      aria-label={`Tỉ lệ đúng ${label}`}
      aria-valuenow={percent}
      aria-valuemin={0}
      aria-valuemax={100}
      className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[var(--border-hairline)]"
    >
      <div
        className={cn(
          'h-full rounded-full transition-[width] duration-300',
          percent >= 70
            ? 'bg-[#1B5E4A] dark:bg-[#52B394]'
            : percent >= 50
              ? 'bg-amber-600 dark:bg-amber-400'
              : 'bg-[#8F3D35] dark:bg-[#DF7B70]',
        )}
        style={{ width: `${Math.min(100, percent)}%` }}
      />
    </div>
  </div>
);

export const MockExamReportPanel: FC<MockExamReportPanelProps> = ({
  report,
  history,
  flaggedIds,
  reviewFilter,
  onReviewFilterChange,
  addableWrongCount,
  onAddWrongToBook,
  onStartNewExam,
  onClearHistory,
  durationSeconds = MOCK_EXAM_DURATION_SECONDS,
  examQuestionCount = 50,
  parts,
}) => {
  const gradeMeta = classifyScore(report.scoreOn10);
  const activeParts = report.partBreakdown.filter((item) => item.total > 0);
  const weakestPart = findWeakestKey(activeParts, (item) => item.code);
  const weakestClo = findWeakestKey(report.cloBreakdown, (item) => item.clo);

  const reviewCounts = useMemo(
    () => ({
      all: report.items.length,
      wrong: filterReviewItems(report.items, flaggedIds, 'wrong').length,
      unanswered: filterReviewItems(report.items, flaggedIds, 'unanswered').length,
      flagged: filterReviewItems(report.items, flaggedIds, 'flagged').length,
      'correct-flagged': filterReviewItems(report.items, flaggedIds, 'correct-flagged').length,
    }),
    [flaggedIds, report.items],
  );

  const reviewTabs: ReadonlyArray<{ readonly id: ExamReviewFilter; readonly label: string }> = [
    { id: 'all', label: 'Tất cả' },
    { id: 'wrong', label: 'Câu sai' },
    { id: 'unanswered', label: 'Bỏ trống' },
    { id: 'flagged', label: 'Có cờ' },
    { id: 'correct-flagged', label: 'Đúng nhưng có cờ' },
  ];

  return (
    <section
      data-testid="mock-exam-report-panel"
      aria-label="Kết quả thi thử"
      className="overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-workspace)] shadow-[var(--shadow-card-mineral)]"
    >
      <div className="space-y-5 p-4 sm:p-6">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex min-w-[128px] flex-col items-center justify-center rounded-xl border border-[#E4CCC9] bg-[#FBF4F3] px-5 py-3 text-center dark:border-[#3F2624] dark:bg-[#211514]">
              <span className="text-[13.5px] font-semibold text-[var(--text-secondary)]">
                Điểm thang 10
              </span>
              <strong
                data-testid="mock-exam-score-10"
                className="mt-0.5 font-serif text-4xl font-bold text-[#8F3D35] tabular-nums dark:text-[#F29B91]"
              >
                {report.scoreOn10.toFixed(2)}
              </strong>
            </div>

            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[15px] font-bold',
                    gradeMeta.badgeClass,
                  )}
                >
                  <Award className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{gradeMeta.label}</span>
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1 font-mono text-[15px] font-semibold text-[var(--text-secondary)] tabular-nums">
                  <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    {formatExamClock(report.durationSecondsUsed)} /{' '}
                    {formatExamClock(durationSeconds)}
                  </span>
                </span>
              </div>

              <h2 className="font-serif text-xl font-bold text-[var(--text-main)] sm:text-2xl">
                Đúng {report.correctCount}/{report.totalQuestions} câu ({report.accuracyPercent}%)
              </h2>

              <p className="text-[15px] text-[var(--text-secondary)]">
                Sai{' '}
                <strong className="font-mono text-[#8F3D35] dark:text-[#FCA5A5]">
                  {report.wrongCount}
                </strong>{' '}
                · Bỏ trống{' '}
                <strong className="font-mono text-[var(--text-main)]">
                  {report.unansweredCount}
                </strong>
              </p>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <button
              type="button"
              data-testid="add-wrong-to-book-btn"
              disabled={addableWrongCount === 0}
              onClick={onAddWrongToBook}
              className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-xl border border-[#8F3D35]/50 bg-[var(--bg-workspace)] px-4 py-2 text-[15px] font-semibold text-[#8F3D35] transition-colors hover:bg-[#FBF4F3] focus-visible:ring-2 focus-visible:ring-[#8F3D35] focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60 dark:border-[#DF7B70]/50 dark:text-[#F29B91] dark:hover:bg-[#211514]"
            >
              <BookmarkPlus className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                {addableWrongCount > 0
                  ? `Thêm tất cả câu sai vào Sổ tay (${addableWrongCount})`
                  : 'Câu sai đã có trong Sổ tay'}
              </span>
            </button>

            <button
              type="button"
              data-testid="new-mock-exam-btn"
              onClick={onStartNewExam}
              className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-xl bg-[#8F3D35] px-4 py-2 text-[15px] font-semibold text-white transition-colors duration-150 hover:bg-[#753029] focus-visible:ring-2 focus-visible:ring-[#8F3D35] focus-visible:outline-none active:scale-[0.98] dark:bg-[#DF7B70] dark:text-[#121716] dark:hover:bg-[#E99288]"
            >
              <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Phát đề mới {examQuestionCount} câu</span>
            </button>
          </div>
        </div>

        <div className="grid gap-5 lg:grid-cols-2">
          <div className="space-y-2.5">
            <h3 className="text-[15px] font-bold text-[var(--text-main)]">
              {parts && parts.length > 1
                ? `Tỉ lệ đúng theo ${parts[0]!.code.startsWith('ND') ? 'nội dung' : 'chương'} (${parts[0]!.code}–${parts[parts.length - 1]!.code})`
                : 'Tỉ lệ đúng theo nội dung (ND1–ND5)'}
            </h3>
            <div className="space-y-2">
              {(activeParts.length > 0 ? activeParts : report.partBreakdown).map((part) => (
                <BreakdownBar
                  key={part.code}
                  testId={`part-breakdown-${part.code}`}
                  label={part.code}
                  sublabel={part.title}
                  correct={part.correct}
                  total={part.total}
                  percent={part.accuracyPercent}
                  isWeakest={weakestPart === part.code}
                />
              ))}
            </div>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-[15px] font-bold text-[var(--text-main)]">
              Tỉ lệ đúng theo chuẩn đầu ra (CLO)
            </h3>
            <div className="grid gap-2 sm:grid-cols-2">
              {report.cloBreakdown.map((cloItem) => (
                <BreakdownBar
                  key={cloItem.clo}
                  testId={`clo-breakdown-${cloItem.clo}`}
                  label={cloItem.clo}
                  correct={cloItem.correct}
                  total={cloItem.total}
                  percent={cloItem.accuracyPercent}
                  isWeakest={weakestClo === cloItem.clo}
                />
              ))}
            </div>
          </div>
        </div>

        <div
          role="group"
          aria-label="Lọc xem lại bài làm"
          className="flex flex-wrap items-center gap-2 border-t border-[var(--border-hairline)] pt-4"
        >
          <span className="text-[15px] font-semibold text-[var(--text-secondary)]">
            Xem lại chi tiết:
          </span>
          {reviewTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              data-testid={`review-filter-${tab.id}`}
              aria-pressed={reviewFilter === tab.id}
              onClick={() => onReviewFilterChange(tab.id)}
              className={cn(
                'inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-lg border px-3 text-[15px] font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-[#8F3D35] focus-visible:outline-none',
                reviewFilter === tab.id
                  ? 'border-[#8F3D35] bg-[#8F3D35] text-white dark:border-[#DF7B70] dark:bg-[#DF7B70] dark:text-[#121716]'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-main)]',
              )}
            >
              <span>{tab.label}</span>
              <span className="font-mono text-[13.5px] tabular-nums">{reviewCounts[tab.id]}</span>
            </button>
          ))}
        </div>

        {history.length > 0 && (
          <div className="space-y-2.5 border-t border-[var(--border-hairline)] pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[15px] font-bold text-[var(--text-secondary)]">
                <History className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Lịch sử thi thử ({history.length} lượt)</span>
              </span>

              <button
                type="button"
                onClick={onClearHistory}
                className="inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-[15px] font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-surface)] hover:text-[#8F3D35] dark:hover:text-[#FCA5A5]"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Xóa lịch sử</span>
              </button>
            </div>

            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {history.slice(0, 6).map((entry) => (
                <div
                  key={entry.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-[15px]"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-[var(--text-main)]">
                      {getScopeLabel(entry.scope, parts)}
                    </p>
                    <p className="font-mono text-[13.5px] text-[var(--text-secondary)] tabular-nums">
                      {entry.correctCount}/{entry.totalQuestions} câu ·{' '}
                      {formatExamClock(entry.durationSecondsUsed)}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-md border border-[#E4CCC9] bg-[#FBF4F3] px-2 py-0.5 font-mono text-[15px] font-bold text-[#8F3D35] tabular-nums dark:border-[#3F2624] dark:bg-[#211514] dark:text-[#F29B91]">
                    {entry.scoreOn10.toFixed(2)}đ
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
