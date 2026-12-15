import {
  Award,
  Clock,
  History,
  Layers,
  RotateCcw,
  ShieldCheck,
  Target,
  Trash2,
} from 'lucide-react';
import { type FC } from 'react';
import { BlueprintSectionFrame, TelemetrySpecBar } from '@/components/fx';
import { cn } from '@/shared/lib/cn';
import { getScopeLabel } from './quizEngine';
import type { MockExamGradeReport, MockExamHistoryEntry } from './types';
import { formatExamClock } from './useExamCountdown';

export interface MockExamReportPanelProps {
  readonly report: MockExamGradeReport;
  readonly history: readonly MockExamHistoryEntry[];
  readonly onStartNewExam: () => void;
  readonly onClearHistory: () => void;
}

function classifyScore(scoreOn10: number): {
  readonly label: string;
  readonly badgeClass: string;
} {
  if (scoreOn10 >= 8.5) {
    return {
      label: 'Xuất sắc · Chuẩn A',
      badgeClass:
        'border-[#1B5E4A]/40 bg-[#1B5E4A]/14 text-[#1B5E4A] dark:border-[#52B394]/40 dark:bg-[#52B394]/18 dark:text-[#6EE7B7]',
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
      'border-[#8F3D35]/40 bg-[#8F3D35]/14 text-[#8F3D35] dark:border-[#DF7B70]/40 dark:bg-[#DF7B70]/18 dark:text-[#FCA5A5]',
  };
}

export const MockExamReportPanel: FC<MockExamReportPanelProps> = ({
  report,
  history,
  onStartNewExam,
  onClearHistory,
}) => {
  const gradeMeta = classifyScore(report.scoreOn10);
  const activeParts = report.partBreakdown.filter((item) => item.total > 0);

  return (
    <BlueprintSectionFrame
      data-testid="mock-exam-report-panel"
      crosshairColor="#8F3D35"
      className="rounded-2xl border-[var(--border-hairline)] bg-[var(--bg-workspace)] shadow-[var(--shadow-card-mineral)]"
      innerClassName="overflow-hidden rounded-2xl"
    >
      <TelemetrySpecBar
        sectionCode="RESULT.A2.4 // EDUC2802"
        subtitle="Phiếu điểm & Phân tích Chuẩn đầu ra"
        accentHex="#8F3D35"
        showLiveCoordinates={false}
        items={[
          { label: 'ĐÚNG', value: `${report.correctCount}/${report.totalQuestions}` },
          { label: 'TỈ LỆ', value: `${report.accuracyPercent}%` },
          { label: 'THỜI GIAN', value: formatExamClock(report.durationSecondsUsed) },
        ]}
      />

      <div className="space-y-6 p-5 sm:p-7">
        {/* Hàng tổng kết điểm thang 10 */}
        <div className="flex flex-col justify-between gap-5 border-b border-[var(--border-hairline)] pb-6 lg:flex-row lg:items-center">
          <div className="flex flex-wrap items-center gap-5">
            <div className="flex min-w-[136px] flex-col items-center justify-center rounded-2xl border border-[#E4CCC9] bg-[#FBF4F3] px-6 py-4 text-center dark:border-[#3F2624] dark:bg-[#211514]">
              <span className="font-mono text-[10.5px] font-bold tracking-wider text-[var(--text-secondary)] uppercase">
                Điểm thang 10
              </span>
              <strong
                data-testid="mock-exam-score-10"
                className="mt-1 font-serif text-4xl font-bold text-[#8F3D35] tabular-nums dark:text-[#F29B91]"
              >
                {report.scoreOn10.toFixed(2)}
              </strong>
              <span className="mt-0.5 font-mono text-[11px] text-[var(--text-muted)]">
                / 10.00 điểm
              </span>
            </div>

            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold',
                    gradeMeta.badgeClass,
                  )}
                >
                  <Award className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{gradeMeta.label}</span>
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1 font-mono text-xs font-semibold text-[var(--text-secondary)] tabular-nums">
                  <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{formatExamClock(report.durationSecondsUsed)} / 45:00</span>
                </span>
              </div>

              <h2 className="font-serif text-xl font-bold text-[var(--text-main)] sm:text-2xl">
                Hoàn thành {report.correctCount}/{report.totalQuestions} câu chính xác (
                {report.accuracyPercent}%)
              </h2>

              <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--text-secondary)] sm:text-sm">
                <span>
                  Đúng:{' '}
                  <strong className="font-mono text-[#1B5E4A] dark:text-[#6EE7B7]">
                    {report.correctCount}
                  </strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  Sai:{' '}
                  <strong className="font-mono text-[#8F3D35] dark:text-[#FCA5A5]">
                    {report.wrongCount}
                  </strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  Bỏ trống:{' '}
                  <strong className="font-mono text-[var(--text-main)]">
                    {report.unansweredCount}
                  </strong>
                </span>
              </div>
            </div>
          </div>

          <div className="shrink-0">
            <button
              type="button"
              data-testid="new-mock-exam-btn"
              onClick={onStartNewExam}
              className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl bg-[#8F3D35] px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-all duration-150 hover:bg-[#753029] focus-visible:ring-2 focus-visible:ring-[#8F3D35] focus-visible:outline-none active:scale-[0.98] dark:bg-[#DF7B70] dark:text-[#121716] dark:hover:bg-[#E99288]"
            >
              <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Phát đề thi thử 50 câu mới</span>
            </button>
          </div>
        </div>

        {/* Lưới 2 cột: Phân tích theo Nội dung ND1–ND5 & Phân tích theo Chuẩn đầu ra CLO */}
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-7">
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-[#8F3D35] dark:text-[#DF7B70]" aria-hidden="true" />
              <h3 className="text-sm font-bold text-[var(--text-main)]">
                Tỉ lệ đạt theo mạch Nội dung (ND1 – ND5)
              </h3>
            </div>

            <div className="space-y-2.5">
              {(activeParts.length > 0 ? activeParts : report.partBreakdown).map((part) => (
                <div
                  key={part.code}
                  data-testid={`part-breakdown-${part.code}`}
                  className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="rounded border border-[#E4CCC9] bg-[#FBF4F3] px-2 py-0.5 font-mono font-bold text-[#8F3D35] dark:border-[#3F2624] dark:bg-[#211514] dark:text-[#F29B91]">
                        {part.code}
                      </span>
                      <span className="truncate font-semibold text-[var(--text-main)]">
                        {part.title}
                      </span>
                      {part.isFinalFocus && (
                        <span className="hidden rounded border border-amber-500/35 bg-amber-500/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-amber-900 sm:inline dark:text-amber-200">
                          A2.4
                        </span>
                      )}
                    </div>

                    <span className="shrink-0 font-mono font-bold text-[var(--text-main)] tabular-nums">
                      {part.correct}/{part.total} ({part.accuracyPercent}%)
                    </span>
                  </div>

                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--border-hairline)]">
                    <div
                      className={cn(
                        'h-full rounded-full transition-all duration-300',
                        part.accuracyPercent >= 70
                          ? 'bg-[#1B5E4A] dark:bg-[#52B394]'
                          : part.accuracyPercent >= 50
                            ? 'bg-amber-600 dark:bg-amber-400'
                            : 'bg-[#8F3D35] dark:bg-[#DF7B70]',
                      )}
                      style={{ width: `${Math.min(100, part.accuracyPercent)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-3 lg:col-span-5">
            <div className="flex items-center gap-2">
              <Target className="h-4 w-4 text-[#8F3D35] dark:text-[#DF7B70]" aria-hidden="true" />
              <h3 className="text-sm font-bold text-[var(--text-main)]">
                Tỉ lệ đạt theo Chuẩn đầu ra (CLO)
              </h3>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1">
              {report.cloBreakdown.map((cloItem) => (
                <div
                  key={cloItem.clo}
                  data-testid={`clo-breakdown-${cloItem.clo}`}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2.5"
                >
                  <div className="flex items-center gap-2">
                    <ShieldCheck
                      className="h-4 w-4 shrink-0 text-[#8F3D35] dark:text-[#DF7B70]"
                      aria-hidden="true"
                    />
                    <span className="font-mono text-xs font-bold text-[var(--text-main)]">
                      {cloItem.clo}
                    </span>
                  </div>

                  <div className="flex flex-1 items-center gap-2.5">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--border-hairline)]">
                      <div
                        className={cn(
                          'h-full rounded-full transition-all duration-300',
                          cloItem.accuracyPercent >= 70
                            ? 'bg-[#1B5E4A] dark:bg-[#52B394]'
                            : 'bg-[#8F3D35] dark:bg-[#DF7B70]',
                        )}
                        style={{ width: `${Math.min(100, cloItem.accuracyPercent)}%` }}
                      />
                    </div>
                    <span className="w-22 shrink-0 text-right font-mono text-xs font-semibold text-[var(--text-main)] tabular-nums">
                      {cloItem.correct}/{cloItem.total} ({cloItem.accuracyPercent}%)
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Lịch sử các lượt thi thử gần nhất */}
        {history.length > 0 && (
          <div className="space-y-2.5 border-t border-[var(--border-hairline)] pt-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold tracking-wider text-[var(--text-secondary)] uppercase">
                <History className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Lịch sử thi thử ({history.length} lượt)</span>
              </span>

              <button
                type="button"
                onClick={onClearHistory}
                className="inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-surface)] hover:text-[#8F3D35] dark:hover:text-[#FCA5A5]"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Xóa lịch sử</span>
              </button>
            </div>

            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {history.slice(0, 6).map((entry) => (
                <div
                  key={entry.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-[var(--text-main)]">
                      {getScopeLabel(entry.scope)}
                    </p>
                    <p className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                      {entry.correctCount}/{entry.totalQuestions} câu ·{' '}
                      {formatExamClock(entry.durationSecondsUsed)}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-lg border border-[#E4CCC9] bg-[#FBF4F3] px-2.5 py-1 font-mono text-xs font-bold text-[#8F3D35] tabular-nums dark:border-[#3F2624] dark:bg-[#211514] dark:text-[#F29B91]">
                    {entry.scoreOn10.toFixed(2)}đ
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </BlueprintSectionFrame>
  );
};
