import { Download, EyeOff, Focus, type LucideIcon, Settings2, Shuffle, Upload } from 'lucide-react';
import { type ChangeEvent, type FC, useEffect, useRef, useState } from 'react';
import { cn } from '@/shared/lib/cn';
import { parseProgressBackup } from './quizStorage';
import type { GdhProgressBackup } from './types';

export interface QuizOptionsPopoverProps {
  readonly hideFlagged: boolean;
  readonly flaggedCount: number;
  readonly shuffleEnabled: boolean;
  readonly focusMode: boolean;
  readonly onToggleHideFlagged: () => void;
  readonly onToggleShuffle: () => void;
  readonly onToggleFocusMode: () => void;
  readonly onExport: () => void;
  readonly onApplyBackup: (backup: GdhProgressBackup) => void;
  /** Định danh học phần của tệp sao lưu; mặc định là Giáo dục học. */
  readonly backupAppId?: string;
}

interface ToggleRowProps {
  readonly testId: string;
  readonly icon: LucideIcon;
  readonly label: string;
  readonly pressed: boolean;
  readonly onClick: () => void;
}

const ToggleRow: FC<ToggleRowProps> = ({ testId, icon: Icon, label, pressed, onClick }) => (
  <button
    type="button"
    data-testid={testId}
    aria-pressed={pressed}
    onClick={onClick}
    className="flex min-h-10 w-full cursor-pointer items-center justify-between gap-3 rounded-lg px-2.5 text-left text-[15px] font-medium text-[var(--text-main)] transition-colors hover:bg-[var(--bg-surface)] focus-visible:ring-2 focus-visible:ring-[#8F3D35] focus-visible:outline-none"
  >
    <span className="inline-flex items-center gap-2">
      <Icon className="h-4 w-4 shrink-0 text-[var(--text-secondary)]" aria-hidden="true" />
      <span>{label}</span>
    </span>
    <span
      aria-hidden="true"
      className={cn(
        'relative h-5 w-9 shrink-0 rounded-full border transition-colors duration-150',
        pressed
          ? 'border-[#8F3D35] bg-[#8F3D35] dark:border-[#DF7B70] dark:bg-[#DF7B70]'
          : 'border-[var(--border-strong)] bg-[var(--bg-surface)]',
      )}
    >
      <span
        className={cn(
          'absolute top-0.5 left-0.5 h-3.5 w-3.5 rounded-full shadow-xs transition-transform duration-150',
          pressed ? 'translate-x-4 bg-white dark:bg-[#121716]' : 'bg-[var(--text-secondary)]',
        )}
      />
    </span>
  </button>
);

export const QuizOptionsPopover: FC<QuizOptionsPopoverProps> = ({
  hideFlagged,
  flaggedCount,
  shuffleEnabled,
  focusMode,
  onToggleHideFlagged,
  onToggleShuffle,
  onToggleFocusMode,
  onExport,
  onApplyBackup,
  backupAppId,
}) => {
  const [open, setOpen] = useState(false);
  const [pendingBackup, setPendingBackup] = useState<GdhProgressBackup | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [importDone, setImportDone] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    setPendingBackup(null);
    setImportDone(false);
    if (!file) return;

    try {
      const text = await file.text();
      const result = parseProgressBackup(text, backupAppId);
      if (result.ok) {
        setImportError(null);
        setPendingBackup(result.backup);
      } else {
        setImportError(result.error);
      }
    } catch {
      setImportError('Không đọc được tệp đã chọn.');
    }
  };

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        data-testid="quiz-options-btn"
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          'inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg border px-3 text-[15px] font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-[#8F3D35] focus-visible:outline-none',
          open
            ? 'border-[#8F3D35] bg-[#FBF4F3] text-[#8F3D35] dark:border-[#DF7B70] dark:bg-[#211514] dark:text-[#F29B91]'
            : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-main)] hover:border-[var(--border-strong)]',
        )}
      >
        <Settings2 className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>Tùy chọn</span>
      </button>

      {open && (
        <div
          data-testid="quiz-options-popover"
          className="absolute top-full right-0 z-30 mt-2 w-72 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-workspace)] p-2 shadow-lg"
        >
          <ToggleRow
            testId="toggle-hide-flagged"
            icon={EyeOff}
            label={`Ẩn ${flaggedCount} câu cắm cờ`}
            pressed={hideFlagged}
            onClick={onToggleHideFlagged}
          />
          <ToggleRow
            testId="toggle-shuffle-all"
            icon={Shuffle}
            label="Xáo trộn câu và đáp án"
            pressed={shuffleEnabled}
            onClick={onToggleShuffle}
          />
          <ToggleRow
            testId="toggle-focus-mode"
            icon={Focus}
            label="Chế độ tập trung"
            pressed={focusMode}
            onClick={onToggleFocusMode}
          />

          <div className="mt-1.5 space-y-1.5 border-t border-[var(--border-hairline)] px-1 pt-2.5">
            <p className="px-1.5 text-[13.5px] font-semibold text-[var(--text-secondary)]">
              Sao lưu tiến độ (JSON)
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                data-testid="export-progress-btn"
                onClick={onExport}
                className="inline-flex min-h-9 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 text-[15px] font-semibold text-[var(--text-main)] transition-colors hover:border-[var(--border-strong)] focus-visible:ring-2 focus-visible:ring-[#8F3D35] focus-visible:outline-none"
              >
                <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Xuất tệp</span>
              </button>
              <button
                type="button"
                data-testid="import-progress-btn"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex min-h-9 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 text-[15px] font-semibold text-[var(--text-main)] transition-colors hover:border-[var(--border-strong)] focus-visible:ring-2 focus-visible:ring-[#8F3D35] focus-visible:outline-none"
              >
                <Upload className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Khôi phục</span>
              </button>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              data-testid="import-progress-input"
              className="hidden"
              onChange={(event) => void handleFileChange(event)}
            />

            {importError && (
              <p
                role="alert"
                data-testid="import-progress-error"
                className="rounded-lg border border-[#8F3D35]/40 bg-[#FBF4F3] px-2.5 py-1.5 text-[15px] text-[#7A2F28] dark:bg-[#231514] dark:text-[#FCA5A5]"
              >
                {importError}
              </p>
            )}

            {importDone && (
              <p
                data-testid="import-progress-done"
                className="rounded-lg border border-[#1B5E4A]/40 bg-[#F2F9F6] px-2.5 py-1.5 text-[15px] text-[#14503F] dark:bg-[#11221C] dark:text-[#6EE7B7]"
              >
                Đã khôi phục tiến độ từ tệp sao lưu.
              </p>
            )}

            {pendingBackup && (
              <div
                data-testid="import-progress-confirm"
                className="space-y-2 rounded-lg border border-amber-600/45 bg-amber-500/12 p-2.5 text-[15px] text-amber-950 dark:text-amber-100"
              >
                <p>
                  Tệp hợp lệ: {pendingBackup.wrongQuestionIds.length} câu trong Sổ tay,{' '}
                  {Object.keys(pendingBackup.practiceAnswers).length} câu đã luyện,{' '}
                  {pendingBackup.mockExamHistory.length} lượt thi thử. Ghi đè tiến độ hiện tại?
                </p>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    data-testid="confirm-import-btn"
                    onClick={() => {
                      onApplyBackup(pendingBackup);
                      setPendingBackup(null);
                      setImportDone(true);
                    }}
                    className="min-h-8 flex-1 cursor-pointer rounded-md bg-[#8F3D35] px-2 font-bold text-white hover:bg-[#753029]"
                  >
                    Ghi đè
                  </button>
                  <button
                    type="button"
                    onClick={() => setPendingBackup(null)}
                    className="min-h-8 cursor-pointer rounded-md border border-[var(--border-hairline)] bg-[var(--bg-workspace)] px-2 font-semibold text-[var(--text-main)]"
                  >
                    Hủy
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
