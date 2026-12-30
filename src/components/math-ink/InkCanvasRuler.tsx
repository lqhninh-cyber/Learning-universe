import { Compass, Ruler, X } from 'lucide-react';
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
  /** Chiều dài (px) đoạn thẳng đang kẻ sát mép thước thẳng */
  readonly activeMeasuredPx?: number | null;
  /** Số đo góc quét cung (độ) khi dùng bút tô dọc vành Thước đo độ 180° */
  readonly activeArcSweepDeg?: number | null;
  readonly onChange: (updater: (prev: RulerState) => RulerState) => void;
  readonly onClose: () => void;
}

/**
 * Dụng cụ Hình học 2-trong-1 trên mặt giấy:
 * - Chế độ `ruler`: Thước thẳng chia vạch mm/cm chuẩn A4 (960px = 21 cm), 2 tay nắm xoay bắt góc bội 15°.
 * - Chế độ `protractor`: Thước đo độ bán nguyệt 180° có kim ngắm đo góc, núm chỉnh bán kính R,
 *   và hút nét bút vẽ cung tròn chuẩn kèm huy hiệu góc quét Δθ°.
 */
export const InkCanvasRuler: FC<InkCanvasRulerProps> = ({
  ruler,
  pageWidth,
  pageHeight,
  zoom,
  smartDarkBoard = false,
  activeMeasuredPx = null,
  activeArcSweepDeg = null,
  onChange,
  onClose,
}) => {
  const mode = ruler.mode ?? 'ruler';
  const protractorR = Math.max(100, Math.min(280, ruler.protractorRadius ?? 170));
  const armAngle = Math.max(0, Math.min(180, ruler.armAngleDeg ?? 60));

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
    const stepPx = RULER_PX_PER_CM / 5;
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
      } else {
        items.push({ xPx, kind: 'mm' });
      }
    }
    for (let cm = 0; cm < totalCm; cm += 1) {
      const halfX = 8 + (cm + 0.5) * RULER_PX_PER_CM;
      if (halfX <= ruler.length - 8) {
        items.push({ xPx: halfX, kind: 'half' });
      }
    }
    return items;
  }, [ruler.length]);

  const handleDragBody = (e: ReactPointerEvent<HTMLElement>) => {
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
    const centerClientY =
      mode === 'protractor'
        ? rect.top + rect.height * (protractorR / (protractorR + 28))
        : rect.top + rect.height / 2;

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

  const handleDragProtractorArm = (e: ReactPointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    e.preventDefault();
    const rulerEl = e.currentTarget.closest('[data-testid="ink-canvas-ruler"]');
    const rect = rulerEl?.getBoundingClientRect();
    if (!rect) return;
    const originClientX = rect.left + rect.width / 2;
    const originClientY = rect.top + rect.height * (protractorR / (protractorR + 28));
    const baseRotRad = (ruler.angleDeg * Math.PI) / 180;
    const cos = Math.cos(baseRotRad);
    const sin = Math.sin(baseRotRad);

    const onMove = (ev: PointerEvent) => {
      const dx = ev.clientX - originClientX;
      const dy = ev.clientY - originClientY;
      const lx = dx * cos + dy * sin;
      const ly = -dx * sin + dy * cos;
      let deg = (Math.atan2(Math.max(0, -ly), lx) * 180) / Math.PI;
      deg = Math.max(0, Math.min(180, deg));
      if (!ev.altKey) {
        const nearest15 = Math.round(deg / 15) * 15;
        if (Math.abs(deg - nearest15) <= 2.5) deg = nearest15;
      }
      onChange((prev) => ({ ...prev, armAngleDeg: Math.round(deg) }));
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const handleDragProtractorRadius = (e: ReactPointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    e.preventDefault();
    const startY = e.clientY;
    const initR = protractorR;
    const onMove = (ev: PointerEvent) => {
      const delta = (startY - ev.clientY) / Math.max(0.2, zoom);
      const nextR = Math.round(Math.max(105, Math.min(280, initR + delta)));
      onChange((prev) => ({ ...prev, protractorRadius: nextR }));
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

  if (mode === 'protractor') {
    const boxW = protractorR * 2;
    const boxH = protractorR + 28;
    const originRatioY = (protractorR / boxH) * 100;
    const armRad = (armAngle * Math.PI) / 180;
    const armEndX = protractorR + Math.cos(armRad) * (protractorR - 8);
    const armEndY = protractorR - Math.sin(armRad) * (protractorR - 8);

    return (
      <div
        data-testid="ink-canvas-ruler"
        data-mode="protractor"
        onPointerDown={handleDragBody}
        onWheel={handleWheelRotate}
        style={{
          left: `${(ruler.x / pageWidth) * 100}%`,
          top: `${(ruler.y / pageHeight) * 100}%`,
          width: `${(boxW / pageWidth) * 100}%`,
          height: `${(boxH / pageHeight) * 100}%`,
          transform: `translate(-50%, -${originRatioY.toFixed(3)}%) rotate(${ruler.angleDeg}deg)`,
          transformOrigin: `50% ${originRatioY.toFixed(3)}%`,
        }}
        className={cn(
          'pointer-events-auto absolute z-20 cursor-grab select-none active:cursor-grabbing print:hidden',
          smartDarkBoard ? 'text-slate-100' : 'text-[#17332C]',
        )}
      >
        {/* Huy hiệu góc quét cung trực tiếp khi bút tô dọc vành thước đo độ */}
        {activeArcSweepDeg !== null && activeArcSweepDeg >= 1 && (
          <div
            data-testid="protractor-arc-sweep-badge"
            className="pointer-events-none absolute -top-7 left-1/2 -translate-x-1/2 rounded-full bg-[var(--accent-os)] px-2.5 py-0.5 font-mono text-[11px] font-bold whitespace-nowrap text-white shadow-md"
          >
            Cung Δθ = {activeArcSweepDeg}° · R = {(protractorR / RULER_PX_PER_CM).toFixed(1)} cm
          </div>
        )}

        <svg
          viewBox={`0 0 ${boxW} ${boxH}`}
          className="h-full w-full overflow-visible drop-shadow-md"
          aria-hidden="true"
        >
          {/* Thân bán nguyệt trong suốt */}
          <path
            d={`M 0 ${protractorR} A ${protractorR} ${protractorR} 0 0 1 ${boxW} ${protractorR} L ${boxW} ${boxH - 4} L 0 ${boxH - 4} Z`}
            fill={smartDarkBoard ? 'rgba(27, 36, 51, 0.86)' : 'rgba(255, 253, 248, 0.86)'}
            stroke={smartDarkBoard ? 'rgba(56, 189, 248, 0.6)' : 'rgba(23, 51, 44, 0.5)'}
            strokeWidth="1.5"
          />
          {/* Cửa sổ khoét rỗng bán nguyệt trong */}
          <path
            d={`M ${protractorR * 0.44} ${protractorR - 14} A ${protractorR * 0.56} ${protractorR * 0.56} 0 0 1 ${boxW - protractorR * 0.44} ${protractorR - 14} Z`}
            fill={smartDarkBoard ? 'rgba(15, 23, 42, 0.35)' : 'rgba(255, 255, 255, 0.42)'}
            stroke="currentColor"
            strokeOpacity="0.22"
            strokeWidth="1"
          />

          {/* Vạch chia góc 0°..180° */}
          {Array.from({ length: 91 }).map((_, idx) => {
            const deg = idx * 2;
            const rad = (deg * Math.PI) / 180;
            const isMajor10 = deg % 10 === 0;
            const isMajor30 = deg % 30 === 0 || deg === 45 || deg === 135;
            const tickLen = isMajor10 ? 12 : 6;
            const xOuter = protractorR + Math.cos(rad) * protractorR;
            const yOuter = protractorR - Math.sin(rad) * protractorR;
            const xInner = protractorR + Math.cos(rad) * (protractorR - tickLen);
            const yInner = protractorR - Math.sin(rad) * (protractorR - tickLen);
            const lblX = protractorR + Math.cos(rad) * (protractorR - 22);
            const lblY = protractorR - Math.sin(rad) * (protractorR - 22);
            return (
              <g key={deg}>
                <line
                  x1={xOuter}
                  y1={yOuter}
                  x2={xInner}
                  y2={yInner}
                  stroke="currentColor"
                  strokeWidth={isMajor10 ? 1.15 : 0.7}
                  opacity={isMajor10 ? 0.85 : 0.45}
                />
                {isMajor30 && (
                  <text
                    x={lblX}
                    y={lblY + 3}
                    textAnchor="middle"
                    fontSize="9"
                    fontFamily="ui-monospace, monospace"
                    fontWeight="700"
                    fill="currentColor"
                    opacity="0.82"
                  >
                    {deg}°
                  </text>
                )}
              </g>
            );
          })}

          {/* Đường kính chuẩn & Tâm ngắm chữ thập O */}
          <line
            x1={6}
            y1={protractorR}
            x2={boxW - 6}
            y2={protractorR}
            stroke="currentColor"
            strokeOpacity="0.55"
            strokeWidth="1.1"
          />
          <line
            x1={protractorR}
            y1={protractorR - 10}
            x2={protractorR}
            y2={protractorR + 10}
            stroke="currentColor"
            strokeWidth="1.3"
          />
          <circle cx={protractorR} cy={protractorR} r="3" fill="currentColor" />

          {/* Tia kim ngắm đo góc trực quan */}
          <line
            x1={protractorR}
            y1={protractorR}
            x2={armEndX}
            y2={armEndY}
            stroke="#DC2626"
            strokeWidth="1.8"
            strokeDasharray="4 2"
          />
        </svg>

        {/* Chốt kéo kim ngắm đo góc */}
        <button
          type="button"
          data-testid="protractor-angle-arm"
          aria-label="Kéo kim ngắm đo góc trên thước đo độ"
          title={`Kim đo góc: ${armAngle}° (kéo để đo · giữ Alt tự do 1°)`}
          onPointerDown={handleDragProtractorArm}
          style={{
            left: `${(armEndX / boxW) * 100}%`,
            top: `${(armEndY / boxH) * 100}%`,
          }}
          className="absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 cursor-grab rounded-full border-2 border-white bg-[#DC2626] shadow-md transition-transform hover:scale-125 active:cursor-grabbing"
        />

        {/* Núm kéo chỉnh bán kính R ở đỉnh 90° */}
        <button
          type="button"
          data-testid="protractor-radius-handle"
          aria-label="Kéo đổi bán kính thước đo độ"
          title="Kéo lên/xuống để phóng to hoặc thu nhỏ bán kính cung tròn R"
          onPointerDown={handleDragProtractorRadius}
          className="absolute -top-2 left-1/2 h-3.5 w-6 -translate-x-1/2 cursor-ns-resize rounded-full border border-white bg-[var(--accent-os)] shadow-sm"
        />

        {/* Thanh điều khiển chân thước đo độ */}
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="absolute inset-x-3 bottom-1 flex items-center justify-between gap-1 font-mono text-[9.5px]"
        >
          <div className="flex items-center gap-1">
            <button
              type="button"
              data-testid="ruler-mode-toggle-btn"
              onClick={() => onChange((r) => ({ ...r, mode: 'ruler' }))}
              title="Chuyển về Thước kẻ thẳng (cm)"
              className={cn(
                'inline-flex cursor-pointer items-center gap-1 rounded border px-1.5 py-0.5 font-semibold transition-colors',
                smartDarkBoard
                  ? 'border-sky-400/50 bg-slate-800 text-sky-300 hover:bg-slate-700'
                  : 'border-[var(--accent-os)]/40 bg-white/95 text-[var(--accent-os)] hover:bg-white',
              )}
            >
              <Ruler className="h-2.5 w-2.5" aria-hidden="true" />
              <span>Thước cm</span>
            </button>
            <span
              data-testid="protractor-arm-readout"
              className="rounded bg-[#DC2626] px-1.5 py-0.5 font-bold text-white"
            >
              ∠{armAngle}°
            </span>
            <span data-testid="ruler-angle-readout" className="opacity-75">
              ({displayAngle}°)
            </span>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              data-testid="ruler-rot-zero"
              onClick={() => onChange((r) => ({ ...r, angleDeg: 0 }))}
              className={cn(
                'cursor-pointer rounded border px-1.5 py-0.5',
                smartDarkBoard
                  ? 'border-slate-600 bg-slate-800'
                  : 'border-[#17332C]/25 bg-white/90',
              )}
            >
              0°
            </button>
            <button
              type="button"
              data-testid="ruler-rot-plus15"
              onClick={() =>
                onChange((r) => ({ ...r, angleDeg: normalizeRulerAngle(r.angleDeg + 15) }))
              }
              className={cn(
                'cursor-pointer rounded border px-1.5 py-0.5',
                smartDarkBoard
                  ? 'border-slate-600 bg-slate-800'
                  : 'border-[#17332C]/25 bg-white/90',
              )}
            >
              +15°
            </button>
            <button
              type="button"
              data-testid="ruler-close-btn"
              aria-label="Ẩn thước đo độ"
              onClick={onClose}
              className={cn(
                'inline-flex h-5 w-5 cursor-pointer items-center justify-center rounded border',
                smartDarkBoard
                  ? 'border-slate-600 bg-slate-800 hover:bg-rose-500/30'
                  : 'border-[#17332C]/25 bg-white/90 hover:bg-rose-50 hover:text-rose-600',
              )}
            >
              <X className="h-3 w-3" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* 2 tay nắm xoay thước đo độ */}
        <button
          type="button"
          data-testid="ruler-rotate-handle-left"
          aria-label="Kéo đầu trái xoay thước đo độ"
          onPointerDown={(e) => handleRotateHandle('left', e)}
          style={{ top: `${originRatioY}%` }}
          className="absolute -left-2.5 h-5 w-5 -translate-y-1/2 cursor-grab rounded-full border-2 border-white bg-[var(--accent-os)] shadow-md"
        />
        <button
          type="button"
          data-testid="ruler-rotate-handle-right"
          aria-label="Kéo đầu phải xoay thước đo độ"
          onPointerDown={(e) => handleRotateHandle('right', e)}
          style={{ top: `${originRatioY}%` }}
          className="absolute -right-2.5 h-5 w-5 -translate-y-1/2 cursor-grab rounded-full border-2 border-white bg-[var(--accent-os)] shadow-md"
        />
      </div>
    );
  }

  return (
    <div
      data-testid="ink-canvas-ruler"
      data-mode="ruler"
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
          <button
            type="button"
            data-testid="ruler-mode-toggle-btn"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={() => onChange((r) => ({ ...r, mode: 'protractor' }))}
            title="Chuyển sang Thước đo độ 180° & vẽ cung tròn"
            className={cn(
              'inline-flex cursor-pointer items-center gap-1 rounded border px-1.5 py-0.5 font-semibold transition-colors',
              smartDarkBoard
                ? 'border-sky-400/50 bg-slate-800 text-sky-300 hover:bg-slate-700'
                : 'border-[var(--accent-os)]/40 bg-white/95 text-[var(--accent-os)] hover:bg-white',
            )}
          >
            <Compass className="h-2.5 w-2.5" aria-hidden="true" />
            <span>Đo độ 180°</span>
          </button>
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
