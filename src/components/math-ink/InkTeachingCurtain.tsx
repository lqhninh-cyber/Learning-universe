import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Columns2,
  EyeOff,
  Focus,
  GripHorizontal,
  GripVertical,
  Rows2,
  X,
} from 'lucide-react';
import type { FC, PointerEvent as ReactPointerEvent } from 'react';
import type { TeachingCurtainMode, TeachingCurtainState } from '@/features/math-ink';
import { cn } from '@/shared/lib/cn';

export interface InkTeachingCurtainProps {
  readonly curtain: TeachingCurtainState;
  readonly pageWidth: number;
  readonly pageHeight: number;
  readonly zoom: number;
  readonly smartDarkBoard?: boolean;
  readonly onChange: (next: TeachingCurtainState) => void;
  readonly onClose: () => void;
}

const MODE_OPTIONS: readonly {
  readonly id: TeachingCurtainMode;
  readonly label: string;
  readonly icon: typeof Rows2;
}[] = [
  { id: 'vertical', label: 'Rèm dọc', icon: Rows2 },
  { id: 'right-column', label: 'Cột phải', icon: Columns2 },
  { id: 'spotlight', label: 'Spotlight', icon: Focus },
];

/**
 * Màn che bài giảng đa chế độ (Teaching Curtain & Spotlight · Alt+R):
 * 1. `vertical`: Rèm kéo dọc mở từng bước chứng minh từ trên xuống.
 * 2. `right-column`: Che riêng cột lời giải bên phải (lý tưởng cho trang PDF có Lề nháp phải +45%).
 * 3. `spotlight`: Khung Đèn rọi làm tối xung quanh để học sinh tập trung đúng công thức / câu hỏi đang giảng.
 */
export const InkTeachingCurtain: FC<InkTeachingCurtainProps> = ({
  curtain,
  pageWidth,
  pageHeight,
  zoom,
  smartDarkBoard = false,
  onChange,
  onClose,
}) => {
  const safeW = Math.max(1, pageWidth);
  const safeH = Math.max(1, pageHeight);

  const renderModeSwitcher = () => (
    <div
      className="inline-flex items-center gap-0.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-0.5"
      onPointerDown={(e) => e.stopPropagation()}
    >
      {MODE_OPTIONS.map((opt) => {
        const Icon = opt.icon;
        const active = curtain.mode === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            data-testid={`curtain-mode-${opt.id}`}
            aria-pressed={active}
            onClick={() => onChange({ ...curtain, mode: opt.id })}
            className={cn(
              'inline-flex h-6 cursor-pointer items-center gap-1 rounded-md px-1.5 font-mono text-[10px] font-semibold transition-colors',
              active
                ? 'bg-[var(--accent-os)] text-white'
                : smartDarkBoard
                  ? 'text-slate-300 hover:bg-slate-700'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-main)]',
            )}
          >
            <Icon className="h-3 w-3" aria-hidden="true" />
            <span>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );

  // 1. CHẾ ĐỘ CHE CỘT PHẢI (CHO BẢNG 2 CỘT / LỀ NHÁP PHẢI +45%)
  if (curtain.mode === 'right-column') {
    const clampedX = Math.max(80, Math.min(safeW - 48, curtain.x));
    const leftPct = (clampedX / safeW) * 100;

    const handleDragColumn = (e: ReactPointerEvent<HTMLDivElement>) => {
      e.stopPropagation();
      e.preventDefault();
      const startX = e.clientX;
      const initX = clampedX;
      const onMove = (ev: PointerEvent) => {
        const dx = (ev.clientX - startX) / Math.max(0.25, zoom);
        onChange({
          ...curtain,
          x: Math.max(80, Math.min(safeW - 48, Math.round(initX + dx))),
        });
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
        data-curtain-mode="right-column"
        style={{ left: `${leftPct}%` }}
        onPointerDown={(e) => e.stopPropagation()}
        className={cn(
          'absolute inset-y-0 right-0 z-24 flex border-l-2 transition-colors select-none print:hidden',
          smartDarkBoard
            ? 'border-sky-400/80 bg-[#0F141C]/96 text-slate-100'
            : 'border-[var(--accent-os)] bg-[#F4F2EC]/96 text-[var(--text-main)] dark:bg-[#151A22]/96',
        )}
      >
        {/* Thanh kéo dọc biên trái cột che */}
        <div
          data-testid="curtain-column-drag-handle"
          onPointerDown={handleDragColumn}
          title="Kéo sang phải để mở dần cột lời giải"
          className={cn(
            'flex w-6 shrink-0 cursor-col-resize flex-col items-center justify-center border-r',
            smartDarkBoard
              ? 'border-slate-700 bg-slate-800/90'
              : 'border-[var(--border-hairline)] bg-[var(--bg-workspace)]/90',
          )}
        >
          <GripVertical className="h-4 w-4 opacity-70" aria-hidden="true" />
        </div>

        <div className="flex min-w-0 flex-1 flex-col">
          <div
            className={cn(
              'flex flex-wrap items-center justify-between gap-1.5 border-b px-2.5 py-1.5 text-xs',
              smartDarkBoard
                ? 'border-slate-700 bg-slate-800/85'
                : 'border-[var(--border-hairline)] bg-[var(--bg-workspace)]/90',
            )}
          >
            {renderModeSwitcher()}
            <div className="flex items-center gap-1">
              <button
                type="button"
                title="Che rộng thêm sang trái (-72px)"
                onClick={() => onChange({ ...curtain, x: Math.max(80, clampedX - 72) })}
                className="inline-flex h-6 cursor-pointer items-center rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-1.5 font-mono text-[10px]"
              >
                <ChevronLeft className="h-3 w-3" aria-hidden="true" />
              </button>
              <button
                type="button"
                data-testid="curtain-column-step-right"
                title="Mở thêm cột phải (+72px)"
                onClick={() => onChange({ ...curtain, x: Math.min(safeW - 48, clampedX + 72) })}
                className="inline-flex h-6 cursor-pointer items-center gap-0.5 rounded-md bg-[var(--accent-os)] px-2 font-mono text-[10px] font-semibold text-white"
              >
                <span>Mở cột</span>
                <ChevronRight className="h-3 w-3" aria-hidden="true" />
              </button>
              <button
                type="button"
                data-testid="ink-curtain-close"
                onClick={onClose}
                aria-label="Đóng màn che bài giảng"
                className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md opacity-75 hover:bg-black/10 hover:opacity-100"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
          <div className="flex flex-1 items-center justify-center p-4 text-center">
            <p className="font-mono text-xs opacity-45">
              Cột lời giải bên phải đang được ẩn · Kéo mép trái sang phải để mở
            </p>
          </div>
        </div>
      </div>
    );
  }

  // 2. CHẾ ĐỘ ĐÈN RỌI SPOTLIGHT (LÀM TỐI XUNG QUANH KHUNG SÁNG KÉO THẢ TỰ DO)
  if (curtain.mode === 'spotlight') {
    const sp = curtain.spotlight;
    const spW = Math.max(140, Math.min(safeW - 24, sp.width));
    const spH = Math.max(84, Math.min(safeH - 24, sp.height));
    const spX = Math.max(12, Math.min(safeW - spW - 12, sp.x));
    const spY = Math.max(12, Math.min(safeH - spH - 12, sp.y));

    const startSpotlightMove = (e: ReactPointerEvent<HTMLDivElement>) => {
      e.stopPropagation();
      e.preventDefault();
      const startClientX = e.clientX;
      const startClientY = e.clientY;
      const onMove = (ev: PointerEvent) => {
        const dx = (ev.clientX - startClientX) / Math.max(0.25, zoom);
        const dy = (ev.clientY - startClientY) / Math.max(0.25, zoom);
        onChange({
          ...curtain,
          spotlight: {
            x: Math.max(12, Math.min(safeW - spW - 12, Math.round(spX + dx))),
            y: Math.max(12, Math.min(safeH - spH - 12, Math.round(spY + dy))),
            width: spW,
            height: spH,
          },
        });
      };
      const onUp = () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
      };
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    };

    const startSpotlightResize = (e: ReactPointerEvent<HTMLButtonElement>) => {
      e.stopPropagation();
      e.preventDefault();
      const startClientX = e.clientX;
      const startClientY = e.clientY;
      const onMove = (ev: PointerEvent) => {
        const dx = (ev.clientX - startClientX) / Math.max(0.25, zoom);
        const dy = (ev.clientY - startClientY) / Math.max(0.25, zoom);
        onChange({
          ...curtain,
          spotlight: {
            x: spX,
            y: spY,
            width: Math.max(140, Math.min(safeW - spX - 12, Math.round(spW + dx))),
            height: Math.max(84, Math.min(safeH - spY - 12, Math.round(spH + dy))),
          },
        });
      };
      const onUp = () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
      };
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    };

    const maskClass = smartDarkBoard
      ? 'pointer-events-auto absolute bg-[#090D14]/82 backdrop-blur-[1.5px]'
      : 'pointer-events-auto absolute bg-slate-900/62 backdrop-blur-[1.5px]';

    return (
      <div
        data-testid="ink-teaching-curtain"
        data-curtain-mode="spotlight"
        className="pointer-events-none absolute inset-0 z-24 select-none print:hidden"
      >
        {/* 4 tấm rèm tối bao quanh để vùng giữa cho phép viết tay xuyên qua trực tiếp */}
        <div
          onPointerDown={(e) => e.stopPropagation()}
          style={{ height: `${(spY / safeH) * 100}%` }}
          className={cn(maskClass, 'inset-x-0 top-0')}
        />
        <div
          onPointerDown={(e) => e.stopPropagation()}
          style={{ top: `${((spY + spH) / safeH) * 100}%` }}
          className={cn(maskClass, 'inset-x-0 bottom-0')}
        />
        <div
          onPointerDown={(e) => e.stopPropagation()}
          style={{
            top: `${(spY / safeH) * 100}%`,
            height: `${(spH / safeH) * 100}%`,
            width: `${(spX / safeW) * 100}%`,
          }}
          className={cn(maskClass, 'left-0')}
        />
        <div
          onPointerDown={(e) => e.stopPropagation()}
          style={{
            top: `${(spY / safeH) * 100}%`,
            height: `${(spH / safeH) * 100}%`,
            left: `${((spX + spW) / safeW) * 100}%`,
          }}
          className={cn(maskClass, 'right-0')}
        />

        {/* Viền khung Đèn rọi Spotlight (bên trong pointer-events-none để vẫn viết/chỉ Laser trực tiếp!) */}
        <div
          data-testid="curtain-spotlight-window"
          style={{
            left: `${(spX / safeW) * 100}%`,
            top: `${(spY / safeH) * 100}%`,
            width: `${(spW / safeW) * 100}%`,
            height: `${(spH / safeH) * 100}%`,
          }}
          className="pointer-events-none absolute rounded-xl border-2 border-amber-400 shadow-[0_0_0_1px_rgba(0,0,0,0.3)]"
        >
          {/* Thanh điều khiển kéo dời Spotlight */}
          <div
            data-testid="curtain-spotlight-drag-bar"
            onPointerDown={startSpotlightMove}
            className={cn(
              'pointer-events-auto absolute left-1/2 flex -translate-x-1/2 cursor-move items-center gap-1.5 rounded-full border px-2.5 py-1 whitespace-nowrap shadow-xl',
              spY < 52 ? '-bottom-10' : '-top-10',
              smartDarkBoard
                ? 'border-slate-700 bg-[#1B222D]/96 text-slate-100'
                : 'border-[var(--border-hairline)] bg-[var(--bg-workspace)]/96 text-[var(--text-main)]',
            )}
          >
            {renderModeSwitcher()}
            <button
              type="button"
              data-testid="ink-curtain-close"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={onClose}
              aria-label="Đóng màn che bài giảng"
              className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-full opacity-75 hover:bg-black/10 hover:opacity-100"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <button
            type="button"
            data-testid="curtain-spotlight-resize-se"
            aria-label="Kéo đổi kích thước khung Đèn rọi Spotlight"
            onPointerDown={startSpotlightResize}
            className="pointer-events-auto absolute -right-2 -bottom-2 h-4 w-4 cursor-nwse-resize rounded-full border-2 border-white bg-amber-500 shadow-md"
          />
        </div>
      </div>
    );
  }

  // 3. CHẾ ĐỘ RÈM DỌC TRUYỀN THỐNG (MẶC ĐỊNH)
  const clampedY = Math.max(48, Math.min(safeH - 36, curtain.y));
  const topPercent = (clampedY / safeH) * 100;

  const handleDragStart = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    e.preventDefault();
    const startClientY = e.clientY;
    const initY = clampedY;

    const onMove = (ev: PointerEvent) => {
      const dy = (ev.clientY - startClientY) / Math.max(0.25, zoom);
      onChange({
        ...curtain,
        y: Math.max(48, Math.min(safeH - 36, Math.round(initY + dy))),
      });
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
      data-curtain-mode="vertical"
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
          'flex min-h-9 w-full cursor-row-resize flex-wrap items-center justify-between gap-2 px-3 py-1 text-xs shadow-xs',
          smartDarkBoard ? 'bg-slate-800/90' : 'bg-[var(--bg-workspace)]/90',
        )}
      >
        <div className="flex items-center gap-2">
          <span className="flex items-center gap-1.5 font-mono text-[11px] font-semibold">
            <EyeOff className="h-3.5 w-3.5 text-[var(--accent-os)]" aria-hidden="true" />
            <span className="hidden md:inline">Màn che (Alt+R)</span>
          </span>
          {renderModeSwitcher()}
        </div>

        <span className="hidden items-center gap-1 text-[11px] opacity-70 lg:flex">
          <GripHorizontal className="h-4 w-4" aria-hidden="true" />
          <span>Kéo xuống mở từng bước</span>
        </span>

        <div className="flex items-center gap-1" onPointerDown={(e) => e.stopPropagation()}>
          <button
            type="button"
            title="Che lên thêm 1 dòng (-56px)"
            onClick={() => onChange({ ...curtain, y: Math.max(48, clampedY - 56) })}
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
            onClick={() => onChange({ ...curtain, y: Math.min(safeH - 36, clampedY + 64) })}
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
