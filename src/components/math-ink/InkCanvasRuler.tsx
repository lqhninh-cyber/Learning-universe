import { X } from 'lucide-react';
import {
  type FC,
  type PointerEvent as ReactPointerEvent,
  type WheelEvent as ReactWheelEvent,
  useMemo,
  useState,
} from 'react';
import {
  formatRulerLengthCm,
  normalizeRulerAngle,
  RULER_PX_PER_CM,
  RULER_SNAP_STEP_DEG,
  snapRulerAngleDeg,
  type RulerState,
} from '@/features/math-ink';
import { cn } from '@/shared/lib/cn';

export interface InkCanvasRulerProps {
  readonly ruler: RulerState;
  readonly pageWidth: number;
  readonly pageHeight: number;
  readonly zoom: number;
  readonly smartDarkBoard?: boolean;
  /** Chiều dài (px) đoạn thẳng người dùng đang kẻ sát mép thước; null nếu không đang kẻ */
  readonly activeMeasuredPx?: number | null;
  readonly onChange: (updater: (prev: RulerState) => RulerState) => void;
  readonly onClose: () => void;
}

/**
 * Thước kẻ tương tác Toán học nâng cấp:
 * - Vạch chia mm/cm thật theo tỉ lệ giấy A4 (960px = 21 cm).
 * - 2 tay nắm xoay mượt ở 2 đầu + lăn chuột trên thước để chỉnh góc 1° / 5°.
 * - Tự hít từ tính (±2.5°) vào các góc chuẩn 0°, 15°, 30°, 45°, 60°, 75°, 90° (giữ Alt để xoay tự do).
 * - Hiển thị trực tiếp chiều dài đoạn đang kẻ sát mép thước (VD: 6.4 cm).
 */
export const InkCanvasRuler: FC<InkCanvasRulerProps> = ({
  ruler,
  pageWidth,
  pageHeight,
  zoom,
  smartDarkBoard = false,
  activeMeasuredPx = null,
  onChange,
  onClose,
}) => {
  const [isSnappedVisual, setIsSnappedVisual] = useState<boolean>(
    ruler.angleDeg % RULER_SNAP_STEP_DEG === 0,
  );

  const ticks = useMemo(() => {
    const totalCm = Math.floor(ruler.length / RULER_PX_PER_CM);
    const items: {
      readonly xPx: number;
      readonly kind: 'cm' | 'half' | 'mm';
      readonly label?: string;
    }[] = [];
    const stepPx = RULER_PX_PER_CM / 5; // mỗi vạch 2mm cho sắc nét không bị dày đặc
    const totalSteps = Math.floor((ruler.length - 16) / stepPx);
    for (let i = 0; i <= totalSteps; i += 1) {
      const xPx = 8 + i * stepPx;
      if (i % 5 === 0) {
        const cmIdx = i / 5;
        items.push({
          xPx,
          kind: 'cm',
          label: cmIdx <= totalCm ? String(cmIdx) : undefined,
        });
      } else if (i % 5 === 2 || i % 5 === 3) {
        items.push({ xPx, kind: 'mm' });
      } else {
        items.push({ xPx, kind: 'mm' });
      }
    }
    // Thêm vạch 0.5 cm chuẩn
    for (let cm = 0; cm < totalCm; cm += 1) {
      const halfX = 8 + (cm + 0.5) * RULER_PX_PER_CM;
      if (halfX <= ruler.length - 8) {
        items.push({ xPx: halfX, kind: 'half' });
      }
    }
    return items;
  }, [ruler.length]);

  const handleDragBody = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    const startClientX = e.clientX;
    const startClientY = e.clientY;
    const initX = ruler.x;
    const initY = ruler.y;
    const onMove = (ev: PointerEvent) => {
      const dx = (ev.clientX - startClientX) / Math.max(0.1, zoom);
      const dy = (ev.clientY - startClientY) / Math.max(0.1, zoom);
      onChange((prev) => ({ ...prev, x: initX + dx, y: initY + dy }));
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const handleRotateHandle = (side: 'left' | 'right', e: ReactPointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    const rulerEl = e.currentTarget.closest('[data-testid="ink-canvas-ruler"]');
    const rect = rulerEl?.getBoundingClientRect();
    if (!rect) return;
    const centerClientX = rect.left + rect.width / 2;
    const centerClientY = rect.top + rect.height / 2;

    const onMove = (ev: PointerEvent) => {
      const rawRad = Math.atan2(ev.clientY - centerClientY, ev.clientX - centerClientX);
      const baseDeg = (rawRad * 180) / Math.PI;
      const adjustedDeg = side === 'left' ? baseDeg + 180 : baseDeg;
      const { angleDeg, snapped } = snapRulerAngleDeg(adjustedDeg, ev.altKey);
      setIsSnappedVisual(snapped);
      onChange((prev) => ({ ...prev, angleDeg }));
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const handleWheelRotate = (e: ReactWheelEvent<HTMLDivElement>) => {
    e.stopPropagation();
    const step = e.shiftKey ? 5 : 1;
    const dir = e.deltaY > 0 ? 1 : -1;
    onChange((prev) => {
      const next = normalizeRulerAngle(prev.angleDeg + dir * step);
      setIsSnappedVisual(next % RULER_SNAP_STEP_DEG === 0);
      return { ...prev, angleDeg: Math.round(next) };
    });
  };

  const displayAngle = ruler.angleDeg > 180 ? ruler.angleDeg - 360 : ruler.angleDeg;

  return (
    <div
      data-testid="ink-canvas-ruler"
      onPointerDown={handleDragBody}
      onWheel={handleWheelRotate}
      style={{
        left: `${(ruler.x / pageWidth) * 100}%`,
        top: `${(ruler.y / pageHeight) * 100}%`,
        width: `${(ruler.length / pageWidth) * 100}%`,
        transform: `translate(-50%, -50%) rotate(${ruler.angleDeg}deg)`,
      }}
      className={cn(
        'pointer-events-auto absolute z-20 flex h-14 cursor-grab flex-col justify-between rounded-md border shadow-lg backdrop-blur-xs select-none active:cursor-grabbing print:hidden',
        smartDarkBoard
          ? 'border-sky-400/50 bg-[#1B2433]/88 text-slate-100'
          : 'border-[#17332C]/45 bg-[#FFFDF8]/88 text-[#17332C]',
      )}
    >
      {/* Viên thuốc hiển thị chiều dài đoạn đang kẻ sát mép thước (VD: 6.4 cm) */}
      {activeMeasuredPx !== null && activeMeasuredPx >= 2 && (
        <div
          data-testid="ruler-live-measure-badge"
          className="pointer-events-none absolute -top-7 left-1/2 -translate-x-1/2 rounded-full bg-[var(--accent-os)] px-2.5 py-0.5 font-mono text-[11px] font-bold whitespace-nowrap text-white shadow-md"
        >
          {formatRulerLengthCm(activeMeasuredPx)}
        </div>
      )}

      {/* Dải vạch chia mm / cm dọc mép trên thước */}
      <svg
        viewBox={`0 0 ${ruler.length} 18`}
        preserveAspectRatio="none"
        aria-hidden="true"
        className="pointer-events-none h-[18px] w-full shrink-0"
      >
        {ticks.map((tk, idx) => {
          const h = tk.kind === 'cm' ? 11 : tk.kind === 'half' ? 8 : 4.5;
          return (
            <g key={idx}>
              <line
                x1={tk.xPx}
                y1={0}
                x2={tk.xPx}
                y2={h}
                stroke="currentColor"
                strokeWidth={tk.kind === 'cm' ? 1.2 : 0.75}
                opacity={tk.kind === 'cm' ? 0.85 : 0.5}
              />
              {tk.label && (
                <text
                  x={tk.xPx + 2}
                  y={16}
                  fontSize="8"
                  fontFamily="ui-monospace, monospace"
                  fill="currentColor"
                  opacity="0.72"
                >
                  {tk.label}
                </text>
              )}
            </g>
          );
        })}
      </svg>

      {/* Thanh điều khiển giữa thước */}
      <div className="flex items-center justify-between px-3 pb-1 font-mono text-[10px]">
        <div className="flex items-center gap-1.5">
          <span
            data-testid="ruler-angle-readout"
            className={cn(
              'rounded px-1.5 py-0.5 font-bold tabular-nums transition-colors',
              isSnappedVisual
                ? 'bg-[var(--accent-os)] text-white'
                : smartDarkBoard
                  ? 'bg-slate-800 text-slate-200'
                  : 'bg-[#17332C]/10 text-[#17332C]',
            )}
          >
            {displayAngle}°
          </span>
          <span className="hidden text-[9.5px] opacity-65 sm:inline">
            Kéo 2 đầu hoặc lăn chuột để xoay (Alt tự do)
          </span>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            data-testid="ruler-rot-minus15"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={() => {
              setIsSnappedVisual(true);
              onChange((r) => ({ ...r, angleDeg: normalizeRulerAngle(r.angleDeg - 15) }));
            }}
            className={cn(
              'cursor-pointer rounded border px-1.5 py-0.5 transition-colors',
              smartDarkBoard
                ? 'border-slate-600 bg-slate-800 hover:bg-slate-700'
                : 'border-[#17332C]/25 bg-white/90 hover:bg-white',
            )}
          >
            -15°
          </button>
          <button
            type="button"
            data-testid="ruler-rot-zero"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={() => {
              setIsSnappedVisual(true);
              onChange((r) => ({ ...r, angleDeg: 0 }));
            }}
            className={cn(
              'cursor-pointer rounded border px-1.5 py-0.5 transition-colors',
              smartDarkBoard
                ? 'border-slate-600 bg-slate-800 hover:bg-slate-700'
                : 'border-[#17332C]/25 bg-white/90 hover:bg-white',
            )}
          >
            0°
          </button>
          <button
            type="button"
            data-testid="ruler-rot-plus15"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={() => {
              setIsSnappedVisual(true);
              onChange((r) => ({ ...r, angleDeg: normalizeRulerAngle(r.angleDeg + 15) }));
            }}
            className={cn(
              'cursor-pointer rounded border px-1.5 py-0.5 transition-colors',
              smartDarkBoard
                ? 'border-slate-600 bg-slate-800 hover:bg-slate-700'
                : 'border-[#17332C]/25 bg-white/90 hover:bg-white',
            )}
          >
            +15°
          </button>
          <button
            type="button"
            data-testid="ruler-close-btn"
            aria-label="Ẩn thước kẻ"
            title="Ẩn thước kẻ"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={onClose}
            className={cn(
              'inline-flex h-5 w-5 cursor-pointer items-center justify-center rounded border transition-colors',
              smartDarkBoard
                ? 'border-slate-600 bg-slate-800 hover:bg-rose-500/30'
                : 'border-[#17332C]/25 bg-white/90 hover:bg-rose-50 hover:text-rose-600',
            )}
          >
            <X className="h-3 w-3" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* 2 tay nắm xoay mượt ở 2 đầu trái & phải thước */}
      <button
        type="button"
        data-testid="ruler-rotate-handle-left"
        aria-label="Kéo đầu trái để xoay thước kẻ"
        title="Kéo để xoay thước (tự hít bội 15° · giữ Alt xoay tự do)"
        onPointerDown={(e) => handleRotateHandle('left', e)}
        className="absolute top-1/2 -left-2.5 h-5 w-5 -translate-y-1/2 cursor-grab rounded-full border-2 border-white bg-[var(--accent-os)] shadow-md transition-transform hover:scale-120 active:cursor-grabbing"
      />
      <button
        type="button"
        data-testid="ruler-rotate-handle-right"
        aria-label="Kéo đầu phải để xoay thước kẻ"
        title="Kéo để xoay thước (tự hít bội 15° · giữ Alt xoay tự do)"
        onPointerDown={(e) => handleRotateHandle('right', e)}
        className="absolute top-1/2 -right-2.5 h-5 w-5 -translate-y-1/2 cursor-grab rounded-full border-2 border-white bg-[var(--accent-os)] shadow-md transition-transform hover:scale-120 active:cursor-grabbing"
      />
    </div>
  );
};

export default InkCanvasRuler;
