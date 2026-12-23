import { Columns2, FileText, FileUp, Loader2, Square, X } from 'lucide-react';
import { type ChangeEvent, type FC, useEffect, useRef, useState } from 'react';
import {
  importPdfFile,
  inspectPdfPageCount,
  type ImportedPdfPageDescriptor,
  type PdfLayoutMode,
} from '@/features/math-ink';
import { cn } from '@/shared/lib/cn';

export interface PdfImportModalProps {
  readonly open: boolean;
  readonly initialFile: File | null;
  readonly basePageWidth: number;
  readonly onImported: (pages: readonly ImportedPdfPageDescriptor[]) => void;
  readonly onClose: () => void;
}

const PdfImportModalContent: FC<Omit<PdfImportModalProps, 'open'>> = ({
  initialFile,
  basePageWidth,
  onImported,
  onClose,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(initialFile);
  const [totalPages, setTotalPages] = useState<number | null>(null);
  const [fromPage, setFromPage] = useState<number>(1);
  const [toPage, setToPage] = useState<number>(1);
  const [layoutMode, setLayoutMode] = useState<PdfLayoutMode>('fit');
  const [isImporting, setIsImporting] = useState(false);
  const [progress, setProgress] = useState<{
    readonly current: number;
    readonly total: number;
  } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!initialFile) return;
    let cancelled = false;
    void inspectPdfPageCount(initialFile)
      .then((count) => {
        if (cancelled) return;
        setTotalPages(count);
        setFromPage(1);
        setToPage(count);
      })
      .catch(() => {
        if (!cancelled) {
          setErrorMsg('Không đọc được số trang PDF. Vui lòng kiểm tra tệp .pdf hợp lệ.');
        }
      });
    return () => {
      cancelled = true;
    };
  }, [initialFile]);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    e.target.value = '';
    if (!file) return;
    setSelectedFile(file);
    setErrorMsg(null);
    void inspectPdfPageCount(file)
      .then((count) => {
        setTotalPages(count);
        setFromPage(1);
        setToPage(count);
      })
      .catch(() => {
        setErrorMsg('Tệp PDF không hợp lệ hoặc bị khóa mật khẩu.');
      });
  };

  const handleStartImport = async () => {
    if (!selectedFile || isImporting) return;
    setIsImporting(true);
    setErrorMsg(null);
    try {
      const result = await importPdfFile(selectedFile, {
        layoutMode,
        basePageWidth,
        fromPage,
        toPage: totalPages ? Math.min(totalPages, toPage) : undefined,
        onProgress: (current, total) => setProgress({ current, total }),
      });
      onImported(result.pages);
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Nhập PDF thất bại. Vui lòng thử lại với tệp khác.',
      );
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Nhập tệp PDF vào Bảng viết"
      data-testid="pdf-import-modal"
      className="fixed inset-0 z-55 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs print:hidden"
      onClick={() => {
        if (!isImporting) onClose();
      }}
    >
      <div
        className="w-full max-w-md space-y-4 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-workspace)] p-5 text-[var(--text-main)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <FileUp className="h-4.5 w-4.5 text-[var(--accent-os)]" aria-hidden="true" />
            <h2 className="text-sm font-bold">Nhập tệp PDF đề thi / bài tập</h2>
          </div>
          <button
            type="button"
            disabled={isImporting}
            onClick={onClose}
            aria-label="Đóng hộp thoại nhập PDF"
            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-surface)] disabled:opacity-40"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="application/pdf,.pdf"
          onChange={handleFileChange}
          className="hidden"
          aria-label="Chọn tệp PDF từ máy tính"
        />

        {/* Chọn tệp */}
        <button
          type="button"
          data-testid="pdf-pick-file-btn"
          disabled={isImporting}
          onClick={() => fileInputRef.current?.click()}
          className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-3 text-left transition-colors hover:border-[var(--accent-os)] disabled:opacity-50"
        >
          <span className="flex min-w-0 items-center gap-2.5">
            <FileText className="h-5 w-5 shrink-0 text-[var(--accent-os)]" aria-hidden="true" />
            <span className="min-w-0">
              <span className="block truncate text-xs font-semibold">
                {selectedFile ? selectedFile.name : 'Chọn tệp .pdf từ máy tính...'}
              </span>
              <span className="block text-[11px] text-[var(--text-muted)]">
                {totalPages
                  ? `${totalPages} trang · Lưu nhị phân an toàn trong IndexedDB`
                  : 'Xử lý hoàn toàn trên trình duyệt (không tải lên máy chủ)'}
              </span>
            </span>
          </span>
          <span className="shrink-0 rounded-md bg-[var(--bg-workspace)] px-2 py-1 text-[11px] font-semibold text-[var(--accent-os)]">
            Chọn tệp
          </span>
        </button>

        {/* Khoảng trang */}
        {totalPages !== null && totalPages > 1 && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]/70 px-3 py-2 text-xs">
            <span className="font-medium text-[var(--text-secondary)]">Khoảng trang:</span>
            <div className="flex items-center gap-1.5">
              <input
                type="number"
                min={1}
                max={totalPages}
                value={fromPage}
                disabled={isImporting}
                onChange={(e) => {
                  const v = Math.max(1, Math.min(totalPages, Number(e.target.value) || 1));
                  setFromPage(v);
                  if (v > toPage) setToPage(v);
                }}
                aria-label="Trang bắt đầu"
                className="h-7 w-14 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-workspace)] px-2 text-center font-mono text-xs"
              />
              <span className="text-[var(--text-muted)]">→</span>
              <input
                type="number"
                min={fromPage}
                max={totalPages}
                value={toPage}
                disabled={isImporting}
                onChange={(e) => {
                  const v = Math.max(
                    fromPage,
                    Math.min(totalPages, Number(e.target.value) || totalPages),
                  );
                  setToPage(v);
                }}
                aria-label="Trang kết thúc"
                className="h-7 w-14 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-workspace)] px-2 text-center font-mono text-xs"
              />
              <span className="font-mono text-[11px] text-[var(--text-muted)]">/ {totalPages}</span>
            </div>
          </div>
        )}

        {/* 2 chế độ bố cục */}
        <div className="space-y-1.5">
          <p className="font-mono text-[10.5px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
            Chế độ bố cục trang
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              data-testid="pdf-layout-fit"
              disabled={isImporting}
              onClick={() => setLayoutMode('fit')}
              className={cn(
                'flex cursor-pointer flex-col items-start gap-1 rounded-xl border p-2.5 text-left transition-colors',
                layoutMode === 'fit'
                  ? 'border-[var(--accent-os)] bg-[var(--accent-os)]/10 text-[var(--text-main)]'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-main)]',
              )}
            >
              <span className="flex items-center gap-1.5 text-xs font-semibold">
                <Square className="h-3.5 w-3.5 text-[var(--accent-os)]" aria-hidden="true" />
                <span>Vừa khít trang</span>
              </span>
              <span className="text-[11px] leading-snug text-[var(--text-muted)]">
                Hợp đề tự luận · dùng công cụ Cắt lát để mở khe giải ngay dưới mỗi câu
              </span>
            </button>

            <button
              type="button"
              data-testid="pdf-layout-margin-right"
              disabled={isImporting}
              onClick={() => setLayoutMode('margin-right')}
              className={cn(
                'flex cursor-pointer flex-col items-start gap-1 rounded-xl border p-2.5 text-left transition-colors',
                layoutMode === 'margin-right'
                  ? 'border-[var(--accent-os)] bg-[var(--accent-os)]/10 text-[var(--text-main)]'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-main)]',
              )}
            >
              <span className="flex items-center gap-1.5 text-xs font-semibold">
                <Columns2 className="h-3.5 w-3.5 text-[var(--accent-os)]" aria-hidden="true" />
                <span>Lề nháp phải +45%</span>
              </span>
              <span className="text-[11px] leading-snug text-[var(--text-muted)]">
                Hợp trắc nghiệm · trải sẵn cột giấy ô li trắng bên phải đề để tính nhanh
              </span>
            </button>
          </div>
        </div>

        {/* Thanh tiến trình nạp trang */}
        {isImporting && progress && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between font-mono text-[11px] text-[var(--text-secondary)]">
              <span className="flex items-center gap-1.5">
                <Loader2
                  className="h-3.5 w-3.5 animate-spin text-[var(--accent-os)]"
                  aria-hidden="true"
                />
                <span>Đang kết xuất trang PDF...</span>
              </span>
              <span>
                {progress.current}/{progress.total}
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-surface)]">
              <div
                style={{
                  width: `${Math.round((progress.current / Math.max(1, progress.total)) * 100)}%`,
                }}
                className="h-full rounded-full bg-[var(--accent-os)] transition-all duration-150"
              />
            </div>
          </div>
        )}

        {errorMsg && (
          <p
            role="alert"
            className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:bg-rose-950/50 dark:text-rose-300"
          >
            {errorMsg}
          </p>
        )}

        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            disabled={isImporting}
            onClick={onClose}
            className="h-9 cursor-pointer rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-main)] disabled:opacity-40"
          >
            Hủy
          </button>
          <button
            type="button"
            data-testid="pdf-import-confirm-btn"
            disabled={!selectedFile || isImporting}
            onClick={() => void handleStartImport()}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl bg-[var(--accent-os)] px-4 text-xs font-semibold text-white hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-45"
          >
            {isImporting && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
            <span>{isImporting ? 'Đang nhập...' : 'Nhập vào vở'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export const PdfImportModal: FC<PdfImportModalProps> = ({ open, initialFile, ...rest }) => {
  if (!open) return null;
  const resetKey = initialFile
    ? `${initialFile.name}-${initialFile.size}-${initialFile.lastModified}`
    : 'empty';
  return <PdfImportModalContent key={resetKey} initialFile={initialFile} {...rest} />;
};

export default PdfImportModal;
