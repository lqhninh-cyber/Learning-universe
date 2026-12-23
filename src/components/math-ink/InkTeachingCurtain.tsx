import { ChevronDown, ChevronUp, EyeOff, GripHorizontal, X } from 'lucide-react';
import { type FC, type PointerEvent as ReactPointerEvent } from 'react';
import { cn } from '@/shared/lib/cn';

export interface InkTeachingCurtainProps {
  /** Tung độ Y hiện tại (tọa độ trang) của mép trên rèm che */
  readonly curtainY: number;
  readonly pageHeight: number;
  readonly zoom: number;
  readonly smartDarkBoard?: boolean;
  readonly onChangeY: (nextY: number) => void;
  readonly onClose: () => void;
}

/**
 * Màn che bài giảng từng bước (Teaching Curtain Reveal · Alt+R):
 * Che phần lời giải phía dưới `curtainY` để giảng viên kéo mở dần từng dòng chứng minh.
 */
export const InkTeachingCurtain: FC<InkTeachingCurtainProps> = ({
  curtainY,
  pageHeight,
  zoom,
  smartDarkBoard = false,
  onChangeY,
  onClose,
}) => {
  const clampedY = Math.max(48, Math.min(pageHeight - 36, curtainY));
  const topPercent = (clampedY / Math.max(1, pageHeight)) * 100;

  const handleDragStart = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    e.preventDefault();
    const startClientY = e.clientY;
    const initY = clampedY;

    const onMove = (ev: PointerEvent) => {
      const dy = (ev.clientY - startClientY) / Math.max(0.25, zoom);
      onChangeY(Math.max(48, Math.min(pageHeight - 36, Math.round(initY + dy))));
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  return (
    <div
      data-testid="ink-teaching-curtain"
      style={{ top: `${topPercent}%` }}
      onPointerDown={(e) => e.stopPropagation()}
      className={cn(
        'absolute inset-x-0 bottom-0 z-24 flex flex-col border-t-2 transition-colors select-none print:hidden',
        smartDarkBoard
          ? 'border-sky-400/80 bg-[#0F141C]/96 text-slate-100'
          : 'border-[var(--accent-os)] bg-[#F4F2EC]/96 text-[var(--text-main)] dark:bg-[#151A22]/96',
      )}
    >
      {/* Thanh tay nắm kéo rèm dọc */}
      <div
        data-testid="ink-curtain-drag-bar"
        onPointerDown={handleDragStart}
        className={cn(
          'flex h-9 w-full cursor-row-resize items-center justify-between px-3 text-xs shadow-xs',
          smartDarkBoard ? 'bg-slate-800/90' : 'bg-[var(--bg-workspace)]/90',
        )}
      >
        <span className="flex items-center gap-1.5 font-mono text-[11px] font-semibold">
          <EyeOff className="h-3.5 w-3.5 text-[var(--accent-os)]" aria-hidden="true" />
          <span>Màn che bài giảng (Alt+R)</span>
        </span>

        <span className="hidden items-center gap-1 text-[11px] opacity-70 sm:flex">
          <GripHorizontal className="h-4 w-4" aria-hidden="true" />
          <span>Kéo xuống để mở từng bước chứng minh</span>
        </span>

        <div className="flex items-center gap-1" onPointerDown={(e) => e.stopPropagation()}>
          <button
            type="button"
            title="Che lên thêm 1 dòng (-56px)"
            onClick={() => onChangeY(Math.max(48, clampedY - 56))}
            className={cn(
              'inline-flex h-6 cursor-pointer items-center gap-0.5 rounded-md border px-1.5 font-mono text-[10px] font-medium',
              smartDarkBoard
                ? 'border-slate-600 bg-slate-700 hover:bg-slate-600'
                : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:text-[var(--accent-os)]',
            )}
          >
            <ChevronUp className="h-3 w-3" aria-hidden="true" />
            <span>Che lên</span>
          </button>
          <button
            type="button"
            data-testid="ink-curtain-step-down"
            title="Mở thêm 1 bước lời giải (+64px)"
            onClick={() => onChangeY(Math.min(pageHeight - 36, clampedY + 64))}
            className="inline-flex h-6 cursor-pointer items-center gap-0.5 rounded-md bg-[var(--accent-os)] px-2 font-mono text-[10px] font-semibold text-white hover:opacity-95"
          >
            <ChevronDown className="h-3 w-3" aria-hidden="true" />
            <span>Mở 1 bước</span>
          </button>
          <button
            type="button"
            data-testid="ink-curtain-close"
            onClick={onClose}
            aria-label="Đóng màn che bài giảng"
            title="Tắt màn che bài giảng (Alt+R)"
            className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md opacity-75 hover:bg-black/10 hover:opacity-100 dark:hover:bg-white/10"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Mặt rèm mờ tĩnh lặng */}
      <div className="flex flex-1 items-center justify-center p-4">
        <p className="font-mono text-xs tracking-wide opacity-45">
          Phần lời giải bên dưới đang được ẩn · Kéo thanh trên xuống để mở dần
        </p>
      </div>
    </div>
  );
};
