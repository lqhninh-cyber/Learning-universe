import {
  ArrowLeft,
  ArrowRight,
  Copy,
  GripVertical,
  LayoutGrid,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { type DragEvent, type FC, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import type { InkPage, PaperConfig } from '@/features/math-ink';
import { cn } from '@/shared/lib/cn';
import { InkPageThumbnailCanvas } from './InkPageThumbnailCanvas';

export interface InkPageOverviewModalProps {
  readonly open: boolean;
  readonly pages: readonly InkPage[];
  readonly activePageIndex: number;
  readonly paper: PaperConfig;
  readonly smartDarkBoard?: boolean;
  readonly onSelectPage: (index: number) => void;
  readonly onInsertPageAfter: (afterIndex: number) => void;
  readonly onDuplicatePageAt: (index: number) => void;
  readonly onReorderPage: (fromIndex: number, toIndex: number) => void;
  readonly onDeletePage: (index: number) => void;
  readonly onClose: () => void;
}

function countPageElements(pg: InkPage): number {
  return (
    pg.strokes.length +
    pg.shapes.length +
    pg.solids3d.length +
    pg.graphs.length +
    (pg.variationTables?.length ?? 0) +
    (pg.integralVisuals?.length ?? 0) +
    (pg.geoObjects?.length ?? 0) +
    pg.texts.length +
    pg.images.length
  );
}

/**
 * Modal Lưới quản lý toàn bộ trang (3–4 cột) kiểu GoodNotes:
 * - Kéo thả đổi thứ tự trang (Drag & Drop + nút trái/phải cho cảm ứng/bàn phím).
 * - Chèn trang trống ngay sau trang bất kỳ, nhân bản, nhảy nhanh hoặc xóa trang.
 */
export const InkPageOverviewModal: FC<InkPageOverviewModalProps> = ({
  open,
  pages,
  activePageIndex,
  paper,
  smartDarkBoard = false,
  onSelectPage,
  onInsertPageAfter,
  onDuplicatePageAt,
  onReorderPage,
  onDeletePage,
  onClose,
}) => {
  const [draggingIdx, setDraggingIdx] = useState<number | null>(null);
  const [dragOverIdx, setDragOverIdx] = useState<number | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') return null;

  const handleDragStart = (e: DragEvent<HTMLDivElement>, idx: number) => {
    setDraggingIdx(idx);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', String(idx));
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>, idx: number) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverIdx !== idx) setDragOverIdx(idx);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>, targetIdx: number) => {
    e.preventDefault();
    const raw = e.dataTransfer.getData('text/plain');
    const sourceIdx = draggingIdx ?? (raw ? Number.parseInt(raw, 10) : Number.NaN);
    if (Number.isInteger(sourceIdx) && sourceIdx !== targetIdx) {
      onReorderPage(sourceIdx, targetIdx);
    }
    setDraggingIdx(null);
    setDragOverIdx(null);
  };

  const modalNode = (
    <div
      data-testid="ink-page-overview-modal"
      data-ink-toolbar-popover="true"
      role="dialog"
      aria-modal="true"
      aria-label="Lưới quản lý toàn bộ trang"
      onClick={onClose}
      style={{ position: 'fixed', inset: 0, zIndex: 9995 }}
      className="flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs print:hidden"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={cn(
          'flex max-h-[86dvh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border shadow-2xl',
          smartDarkBoard
            ? 'border-slate-700/90 bg-[#161D29] text-slate-100'
            : 'border-[var(--border-hairline)] bg-[var(--bg-workspace)] text-[var(--text-main)]',
        )}
      >
        {/* Header */}
        <div
          className={cn(
            'flex shrink-0 items-center justify-between gap-3 border-b px-4 py-3',
            smartDarkBoard ? 'border-slate-700/80' : 'border-[var(--border-hairline)]',
          )}
        >
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--accent-os)]/14 text-[var(--accent-os)]">
              <LayoutGrid className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-sm font-bold">Lưới quản lý toàn trang ({pages.length} trang)</h2>
              <p
                className={cn(
                  'text-[11px]',
                  smartDarkBoard ? 'text-slate-400' : 'text-[var(--text-muted)]',
                )}
              >
                Kéo thả thẻ trang để đổi thứ tự · Bấm + để chèn trang trống vào bất kỳ vị trí nào
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              data-testid="overview-add-page-end-btn"
              onClick={() => onInsertPageAfter(pages.length - 1)}
              className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg bg-[var(--accent-os)] px-3 text-xs font-semibold text-white transition-opacity hover:opacity-95 active:scale-97"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Thêm trang cuối</span>
            </button>
            <button
              type="button"
              data-testid="overview-close-btn"
              onClick={onClose}
              aria-label="Đóng lưới quản lý trang"
              className={cn(
                'inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg transition-colors',
                smartDarkBoard
                  ? 'text-slate-300 hover:bg-slate-700 hover:text-white'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-main)]',
              )}
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Lưới thẻ trang 2 / 3 / 4 cột */}
        <div className="os-thin-scrollbar flex-1 overflow-y-auto p-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {pages.map((pg, idx) => {
              const isActive = idx === activePageIndex;
              const isDropTarget =
                dragOverIdx === idx && draggingIdx !== null && draggingIdx !== idx;
              const count = countPageElements(pg);
              return (
                <div
                  key={pg.id}
                  data-testid={`overview-page-card-${idx}`}
                  draggable
                  onDragStart={(e) => handleDragStart(e, idx)}
                  onDragOver={(e) => handleDragOver(e, idx)}
                  onDragLeave={() => {
                    if (dragOverIdx === idx) setDragOverIdx(null);
                  }}
                  onDrop={(e) => handleDrop(e, idx)}
                  onDragEnd={() => {
                    setDraggingIdx(null);
                    setDragOverIdx(null);
                  }}
                  className={cn(
                    'group relative flex flex-col rounded-xl border p-2.5 transition-all duration-150',
                    isActive
                      ? 'border-[var(--accent-os)] bg-[var(--accent-os)]/8 ring-1 ring-[var(--accent-os)]/50'
                      : smartDarkBoard
                        ? 'border-slate-700/80 bg-[#1D2535] hover:border-slate-500'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-surface)]/80 hover:border-[var(--accent-os)]/50',
                    isDropTarget && 'scale-[1.02] ring-2 ring-emerald-500',
                    draggingIdx === idx && 'opacity-50',
                  )}
                >
                  {/* Đầu thẻ: số trang + tay nắm kéo */}
                  <div className="mb-2 flex items-center justify-between gap-1">
                    <span className="inline-flex items-center gap-1 font-mono text-[11px] font-bold">
                      <GripVertical
                        className="h-3.5 w-3.5 cursor-grab opacity-55 group-hover:opacity-100"
                        aria-hidden="true"
                      />
                      <span>Trang {idx + 1}</span>
                    </span>
                    <span
                      className={cn(
                        'rounded-full px-1.5 py-0.5 font-mono text-[9.5px]',
                        isActive
                          ? 'bg-[var(--accent-os)] text-white'
                          : smartDarkBoard
                            ? 'bg-slate-800 text-slate-300'
                            : 'bg-[var(--bg-workspace)] text-[var(--text-muted)]',
                      )}
                    >
                      {count > 0 ? `${count} mục` : 'Trống'}
                    </span>
                  </div>

                  {/* Khung xem trước trang bấm vào mở ngay */}
                  <button
                    type="button"
                    data-testid={`overview-open-page-${idx}`}
                    onClick={() => {
                      onSelectPage(idx);
                      onClose();
                    }}
                    className="mb-2 flex h-32 w-full cursor-pointer items-center justify-center overflow-hidden rounded-lg border border-[var(--border-hairline)] bg-black/5 p-2 transition-transform hover:scale-[1.02]"
                  >
                    <div className="scale-[1.7] transform">
                      <InkPageThumbnailCanvas
                        page={pg}
                        paper={paper}
                        smartDarkBoard={smartDarkBoard}
                      />
                    </div>
                  </button>

                  {/* Thanh thao tác nhanh cho từng trang */}
                  <div className="flex items-center justify-between gap-1 pt-1">
                    <div className="flex items-center gap-0.5">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => onReorderPage(idx, idx - 1)}
                        aria-label={`Chuyển Trang ${idx + 1} sang trái`}
                        title="Đưa lên trước"
                        className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--bg-workspace)] hover:text-[var(--text-main)] disabled:opacity-30"
                      >
                        <ArrowLeft className="h-3 w-3" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === pages.length - 1}
                        onClick={() => onReorderPage(idx, idx + 1)}
                        aria-label={`Chuyển Trang ${idx + 1} sang phải`}
                        title="Đưa ra sau"
                        className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--bg-workspace)] hover:text-[var(--text-main)] disabled:opacity-30"
                      >
                        <ArrowRight className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </div>

                    <div className="flex items-center gap-0.5">
                      <button
                        type="button"
                        data-testid={`overview-insert-after-${idx}`}
                        onClick={() => onInsertPageAfter(idx)}
                        aria-label={`Chèn trang trống sau Trang ${idx + 1}`}
                        title="Chèn trang trống ngay sau trang này"
                        className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-[var(--accent-os)] hover:bg-[var(--accent-os)]/12"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        data-testid={`overview-duplicate-${idx}`}
                        onClick={() => onDuplicatePageAt(idx)}
                        aria-label={`Nhân bản Trang ${idx + 1}`}
                        title="Nhân bản trang"
                        className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-workspace)] hover:text-[var(--text-main)]"
                      >
                        <Copy className="h-3 w-3" aria-hidden="true" />
                      </button>
                      {pages.length > 1 && (
                        <button
                          type="button"
                          data-testid={`overview-delete-${idx}`}
                          onClick={() => onDeletePage(idx)}
                          aria-label={`Xóa Trang ${idx + 1}`}
                          title="Xóa trang"
                          className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-[#DC2626] hover:bg-rose-500/15"
                        >
                          <Trash2 className="h-3 w-3" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(modalNode, document.body);
};

export default InkPageOverviewModal;
