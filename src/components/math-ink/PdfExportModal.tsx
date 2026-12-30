import { FileDown, Moon, Sun, X } from 'lucide-react';
import { type FC, useEffect, useMemo, useState } from 'react';
import { parsePageRangeInput } from '@/features/math-ink';
import { cn } from '@/shared/lib/cn';

export interface PdfExportExecutionConfig {
  readonly pageIndices?: readonly number[];
  readonly smartDarkBoard: boolean;
  readonly includeFooterPageNumbers: boolean;
  readonly scale: 1.5 | 2;
}

export interface PdfExportModalProps {
  readonly open: boolean;
  readonly notebookTitle: string;
  readonly totalPages: number;
  readonly activePageIndex: number;
  readonly currentSmartDarkBoard: boolean;
  readonly isExporting: boolean;
  readonly progress: { readonly current: number; readonly total: number } | null;
  readonly onConfirmExport: (config: PdfExportExecutionConfig) => void;
  readonly onClose: () => void;
}

type PageRangeMode = 'all' | 'current' | 'custom';

export const PdfExportModal: FC<PdfExportModalProps> = ({
  open,
  notebookTitle,
  totalPages,
  activePageIndex,
  currentSmartDarkBoard,
  isExporting,
  progress,
  onConfirmExport,
  onClose,
}) => {
  const [rangeMode, setRangeMode] = useState<PageRangeMode>('all');
  const [customRange, setCustomRange] = useState<string>(() =>
    totalPages > 1 ? `1-${totalPages}` : '1',
  );
  const [useDarkTheme, setUseDarkTheme] = useState<boolean>(false);
  const [includeFooter, setIncludeFooter] = useState<boolean>(true);
  const [dpiScale, setDpiScale] = useState<1.5 | 2>(1.5);

  useEffect(() => {
    if (!open || isExporting) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isExporting, onClose, open]);

  const parsedCustomIndices = useMemo(
    () => parsePageRangeInput(customRange, totalPages),
    [customRange, totalPages],
  );

  if (!open) return null;

  const canSubmit =
    !isExporting && totalPages > 0 && (rangeMode !== 'custom' || parsedCustomIndices.length > 0);

  const handleExport = () => {
    if (!canSubmit) return;
    const pageIndices =
      rangeMode === 'all'
        ? undefined
        : rangeMode === 'current'
          ? [Math.max(0, Math.min(totalPages - 1, activePageIndex))]
          : parsedCustomIndices;
    onConfirmExport({
      pageIndices,
      smartDarkBoard: useDarkTheme,
      includeFooterPageNumbers: includeFooter,
      scale: dpiScale,
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Tùy chọn xuất tệp PDF"
      data-testid="pdf-export-modal"
      onClick={() => {
        if (!isExporting) onClose();
      }}
      className="fixed inset-0 z-55 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs print:hidden"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={cn(
          'w-full max-w-md space-y-4 rounded-2xl border p-5 shadow-2xl',
          currentSmartDarkBoard
            ? 'border-slate-700 bg-[#1B222D] text-slate-100'
            : 'border-[var(--border-hairline)] bg-[var(--bg-workspace)] text-[var(--text-main)]',
        )}
      >
        <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
          <div>
            <h2 className="text-sm font-bold">Xuất bài giảng ra PDF</h2>
            <p className="truncate font-mono text-[11px] opacity-70">
              {notebookTitle} · {totalPages} trang
            </p>
          </div>
          <button
            type="button"
            disabled={isExporting}
            onClick={onClose}
            aria-label="Đóng hộp thoại xuất PDF"
            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg opacity-75 hover:bg-[var(--bg-surface)] hover:opacity-100 disabled:opacity-35"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* 1. Phạm vi trang xuất */}
        <div className="space-y-2 text-xs">
          <p className="font-mono text-[10.5px] font-semibold tracking-wider uppercase opacity-75">
            Phạm vi trang
          </p>
          <div className="grid grid-cols-3 gap-1.5">
            {(
              [
                { id: 'all', label: `Toàn bộ (${totalPages})` },
                { id: 'current', label: `Trang ${activePageIndex + 1}` },
                { id: 'custom', label: 'Khoảng trang' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                data-testid={`pdf-range-${opt.id}`}
                aria-pressed={rangeMode === opt.id}
                disabled={isExporting}
                onClick={() => setRangeMode(opt.id)}
                className={cn(
                  'cursor-pointer rounded-xl border py-2 text-xs font-semibold transition-colors',
                  rangeMode === opt.id
                    ? 'border-[var(--accent-os)] bg-[var(--accent-os)] text-white'
                    : currentSmartDarkBoard
                      ? 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-main)]',
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {rangeMode === 'custom' && (
            <div className="space-y-1">
              <input
                type="text"
                data-testid="pdf-range-input"
                value={customRange}
                onChange={(e) => setCustomRange(e.target.value)}
                placeholder="VD: 1-3, 5"
                aria-label="Nhập khoảng trang xuất PDF"
                className={cn(
                  'w-full rounded-xl border px-3 py-1.5 font-mono text-xs focus:border-[var(--accent-os)] focus:outline-none',
                  currentSmartDarkBoard
                    ? 'border-slate-700 bg-slate-800 text-slate-100'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-main)]',
                )}
              />
              <p className="font-mono text-[10.5px] opacity-75">
                {parsedCustomIndices.length > 0
                  ? `Sẽ xuất ${parsedCustomIndices.length} trang: ${parsedCustomIndices.map((i) => i + 1).join(', ')}`
                  : 'Nhập số trang hợp lệ từ 1 đến ' + totalPages}
              </p>
            </div>
          )}
        </div>

        {/* 2. Giao diện nền & Độ phân giải */}
        <div className="grid grid-cols-2 gap-3 text-xs">
          <div className="space-y-1.5">
            <p className="font-mono text-[10.5px] font-semibold tracking-wider uppercase opacity-75">
              Nền trang PDF
            </p>
            <div className="grid grid-cols-2 gap-1">
              <button
                type="button"
                data-testid="pdf-theme-light"
                aria-pressed={!useDarkTheme}
                disabled={isExporting}
                onClick={() => setUseDarkTheme(false)}
                className={cn(
                  'inline-flex cursor-pointer items-center justify-center gap-1 rounded-lg border py-1.5 text-[11px] font-semibold',
                  !useDarkTheme
                    ? 'border-[var(--accent-os)] bg-[var(--accent-os)] text-white'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] opacity-80',
                )}
              >
                <Sun className="h-3 w-3" aria-hidden="true" />
                <span>Giấy sáng</span>
              </button>
              <button
                type="button"
                data-testid="pdf-theme-dark"
                aria-pressed={useDarkTheme}
                disabled={isExporting}
                onClick={() => setUseDarkTheme(true)}
                className={cn(
                  'inline-flex cursor-pointer items-center justify-center gap-1 rounded-lg border py-1.5 text-[11px] font-semibold',
                  useDarkTheme
                    ? 'border-sky-400 bg-slate-900 text-sky-300'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] opacity-80',
                )}
              >
                <Moon className="h-3 w-3" aria-hidden="true" />
                <span>Bảng tối</span>
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <p className="font-mono text-[10.5px] font-semibold tracking-wider uppercase opacity-75">
              Độ nét (DPI)
            </p>
            <div className="grid grid-cols-2 gap-1">
              {(
                [
                  { val: 1.5, label: 'Chuẩn 1.5×' },
                  { val: 2, label: 'Sắc nét 2×' },
                ] as const
              ).map((q) => (
                <button
                  key={q.val}
                  type="button"
                  data-testid={`pdf-scale-${q.val}`}
                  aria-pressed={dpiScale === q.val}
                  disabled={isExporting}
                  onClick={() => setDpiScale(q.val)}
                  className={cn(
                    'cursor-pointer rounded-lg border py-1.5 text-[11px] font-semibold',
                    dpiScale === q.val
                      ? 'border-[var(--accent-os)] bg-[var(--accent-os)] text-white'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] opacity-80',
                  )}
                >
                  {q.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 3. Đánh số trang chân giấy */}
        <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]/60 px-3 py-2 text-xs font-medium select-none">
          <input
            type="checkbox"
            data-testid="pdf-footer-checkbox"
            checked={includeFooter}
            disabled={isExporting}
            onChange={(e) => setIncludeFooter(e.target.checked)}
            className="accent-[var(--accent-os)]"
          />
          <span>In tiêu đề vở & đánh số trang (Trang k / N) ở chân trang</span>
        </label>

        {/* Thanh tiến trình trực tiếp */}
        {isExporting && progress && (
          <div data-testid="pdf-export-progress" className="space-y-1.5">
            <div className="flex items-center justify-between font-mono text-[11px] font-semibold text-[var(--accent-os)]">
              <span>
                Đang kết xuất trang {progress.current} / {progress.total}...
              </span>
              <span>{Math.round((progress.current / Math.max(1, progress.total)) * 100)}%</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-surface)]">
              <div
                style={{
                  width: `${Math.min(100, Math.round((progress.current / Math.max(1, progress.total)) * 100))}%`,
                }}
                className="h-full rounded-full bg-[var(--accent-os)] transition-all duration-150"
              />
            </div>
          </div>
        )}

        <div className="flex items-center justify-end gap-2 border-t border-[var(--border-hairline)] pt-3">
          <button
            type="button"
            disabled={isExporting}
            onClick={onClose}
            className="h-9 cursor-pointer rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 text-xs font-semibold opacity-85 hover:opacity-100 disabled:opacity-40"
          >
            Hủy
          </button>
          <button
            type="button"
            data-testid="pdf-confirm-export-btn"
            disabled={!canSubmit}
            onClick={handleExport}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl bg-[var(--accent-os)] px-4 text-xs font-semibold text-white shadow-sm transition-opacity hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <FileDown className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isExporting ? 'Đang xuất PDF...' : 'Tải tệp PDF'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default PdfExportModal;
