import { Check, Pause, Play, RotateCcw } from 'lucide-react';
import {
  type FC,
  type PointerEvent as ReactPointerEvent,
  type WheelEvent as ReactWheelEvent,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import {
  compileMathExpression,
  renderFunctionGraphOnCanvas,
  type InkGraphItem,
} from '@/features/math-ink';
import { cn } from '@/shared/lib/cn';

export interface GraphLiveStageOverlayProps {
  readonly item: InkGraphItem;
  readonly pageWidth: number;
  readonly pageHeight: number;
  readonly zoom: number;
  readonly smartDarkBoard: boolean;
  /** Chốt trạng thái khung nhìn / tiếp tuyến x0 / tham số m vào store (1 mốc Undo duy nhất) */
  readonly onCommitAndClose: (itemId: string, patch: Partial<InkGraphItem>) => void;
}

type GraphLiveAnimMode = 'tangent' | 'paramM';

/**
 * Sân khấu tương tác 60fps cục bộ trực tiếp trên thẻ `InkGraphItem`:
 * - Kéo chuột trong khung đồ thị để Pan vùng tọa độ `(xMin, xMax, yMin, yMax)` và lăn chuột để Zoom.
 * - Trượt / chạy tự động tiếp tuyến `x₀` dọc đường cong `f(x)` hoặc trượt tham số `m` (biện luận tương giao `y = m`).
 */
export const GraphLiveStageOverlay: FC<GraphLiveStageOverlayProps> = ({
  item,
  pageWidth,
  pageHeight,
  zoom,
  smartDarkBoard,
  onCommitAndClose,
}) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const controlBarRef = useRef<HTMLDivElement>(null);

  const anyUsesParamM = item.functions.some((f) => {
    const c = compileMathExpression(f.expression);
    return c.ok && c.usesParamM;
  });

  const initialMode: GraphLiveAnimMode =
    item.paramM?.enabled || anyUsesParamM ? 'paramM' : 'tangent';

  const liveItemRef = useRef<InkGraphItem>({
    ...item,
    ...(initialMode === 'tangent'
      ? {
          tangent: {
            enabled: true,
            funcIndex: item.tangent?.funcIndex ?? 0,
            x0: item.tangent?.x0 ?? Number(((item.xMin + item.xMax) / 2).toFixed(2)),
          },
        }
      : {
          paramM: {
            enabled: true,
            value: item.paramM?.value ?? 0,
            min: item.paramM?.min ?? -4,
            max: item.paramM?.max ?? 4,
            showHorizontalLine: item.paramM?.showHorizontalLine ?? !anyUsesParamM,
          },
        }),
  });

  const [animMode, setAnimMode] = useState<GraphLiveAnimMode>(initialMode);
  const animModeRef = useRef<GraphLiveAnimMode>(initialMode);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const isPlayingRef = useRef<boolean>(false);
  const dirRef = useRef<1 | -1>(1);
  const hasCommittedRef = useRef<boolean>(false);

  const [isPanning, setIsPanning] = useState<boolean>(false);
  const panRef = useRef<{
    active: boolean;
    startClientX: number;
    startClientY: number;
    origXMin: number;
    origXMax: number;
    origYMin: number;
    origYMax: number;
  }>({
    active: false,
    startClientX: 0,
    startClientY: 0,
    origXMin: item.xMin,
    origXMax: item.xMax,
    origYMin: item.yMin,
    origYMax: item.yMax,
  });

  const [scrubberVal, setScrubberVal] = useState<number>(() =>
    initialMode === 'paramM'
      ? (item.paramM?.value ?? 0)
      : (item.tangent?.x0 ?? Number(((item.xMin + item.xMax) / 2).toFixed(2))),
  );
  const [scrubBounds, setScrubBounds] = useState<{
    readonly xMin: number;
    readonly xMax: number;
    readonly mMin: number;
    readonly mMax: number;
  }>(() => ({
    xMin: item.xMin,
    xMax: item.xMax,
    mMin: item.paramM?.min ?? -4,
    mMax: item.paramM?.max ?? 4,
  }));
  const [barPos, setBarPos] = useState<{
    readonly top: number;
    readonly left: number;
    readonly ready: boolean;
  }>({ top: 0, left: 0, ready: false });

  const drawCurrentFrame = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const current = liveItemRef.current;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const scale = Math.min(2.5, Math.max(1, dpr * Math.max(0.75, zoom)));
    const targetW = Math.max(1, Math.round(current.width * scale));
    const targetH = Math.max(1, Math.round(current.height * scale));
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.clearRect(0, 0, current.width, current.height);
    renderFunctionGraphOnCanvas(ctx, { ...current, x: 0, y: 0 }, smartDarkBoard);
  }, [smartDarkBoard, zoom]);

  const commitFinalFrame = useCallback(() => {
    if (hasCommittedRef.current) return;
    hasCommittedRef.current = true;
    const final = liveItemRef.current;
    onCommitAndClose(final.id, {
      xMin: Number(final.xMin.toFixed(2)),
      xMax: Number(final.xMax.toFixed(2)),
      yMin: Number(final.yMin.toFixed(2)),
      yMax: Number(final.yMax.toFixed(2)),
      tangent: final.tangent,
      paramM: final.paramM,
    });
  }, [onCommitAndClose]);

  useEffect(() => {
    let rafId = 0;
    let lastTs = 0;
    let lastUiSyncTs = 0;

    drawCurrentFrame();

    const tick = (ts: number) => {
      if (lastTs === 0) lastTs = ts;
      const dtSec = Math.max(0, Math.min(0.1, (ts - lastTs) / 1000));
      lastTs = ts;

      if (isPlayingRef.current && !panRef.current.active) {
        const cur = liveItemRef.current;
        if (animModeRef.current === 'tangent') {
          const pad = (cur.xMax - cur.xMin) * 0.08;
          const lo = cur.xMin + pad;
          const hi = cur.xMax - pad;
          const speed = (hi - lo) * 0.28;
          let nextX0 = (cur.tangent?.x0 ?? lo) + dirRef.current * speed * dtSec;
          if (nextX0 >= hi) {
            nextX0 = hi;
            dirRef.current = -1;
          } else if (nextX0 <= lo) {
            nextX0 = lo;
            dirRef.current = 1;
          }
          const rounded = Number(nextX0.toFixed(3));
          liveItemRef.current = {
            ...cur,
            tangent: { enabled: true, funcIndex: cur.tangent?.funcIndex ?? 0, x0: rounded },
          };
          drawCurrentFrame();
          if (ts - lastUiSyncTs >= 65) {
            lastUiSyncTs = ts;
            setScrubberVal(rounded);
          }
        } else {
          const mMin = cur.paramM?.min ?? -4;
          const mMax = cur.paramM?.max ?? 4;
          const speed = (mMax - mMin) * 0.26;
          let nextM = (cur.paramM?.value ?? 0) + dirRef.current * speed * dtSec;
          if (nextM >= mMax) {
            nextM = mMax;
            dirRef.current = -1;
          } else if (nextM <= mMin) {
            nextM = mMin;
            dirRef.current = 1;
          }
          const rounded = Number(nextM.toFixed(3));
          liveItemRef.current = {
            ...cur,
            paramM: {
              enabled: true,
              value: rounded,
              min: mMin,
              max: mMax,
              showHorizontalLine: cur.paramM?.showHorizontalLine ?? !anyUsesParamM,
            },
          };
          drawCurrentFrame();
          if (ts - lastUiSyncTs >= 65) {
            lastUiSyncTs = ts;
            setScrubberVal(rounded);
          }
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [anyUsesParamM, drawCurrentFrame]);

  const updateBarPosition = useCallback(() => {
    const card = cardRef.current;
    if (!card) return;
    const rect = card.getBoundingClientRect();
    const barW = controlBarRef.current?.offsetWidth ?? 430;
    const barH = 38;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const gap = 8;

    let top = rect.bottom + gap;
    if (top + barH > vh - 12 && rect.top - barH - gap >= 12) {
      top = rect.top - barH - gap;
    } else {
      top = Math.max(12, Math.min(vh - barH - 12, top));
    }

    const centeredLeft = rect.left + rect.width / 2 - barW / 2;
    const left = Math.max(12, Math.min(vw - barW - 12, centeredLeft));
    setBarPos({ top: Math.round(top), left: Math.round(left), ready: true });
  }, []);

  useLayoutEffect(() => {
    updateBarPosition();
    const onRelayout = () => updateBarPosition();
    window.addEventListener('scroll', onRelayout, true);
    window.addEventListener('resize', onRelayout);
    return () => {
      window.removeEventListener('scroll', onRelayout, true);
      window.removeEventListener('resize', onRelayout);
    };
  }, [updateBarPosition, zoom, item.x, item.y, item.width, item.height]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        commitFinalFrame();
      } else if (e.key === ' ') {
        e.preventDefault();
        e.stopPropagation();
        const next = !isPlayingRef.current;
        isPlayingRef.current = next;
        setIsPlaying(next);
      }
    };
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (cardRef.current?.contains(target) || controlBarRef.current?.contains(target)) {
        return;
      }
      commitFinalFrame();
    };
    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('pointerdown', onPointerDown, true);
    return () => {
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('pointerdown', onPointerDown, true);
    };
  }, [commitFinalFrame]);

  const handleCardPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const cur = liveItemRef.current;
    panRef.current = {
      active: true,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origXMin: cur.xMin,
      origXMax: cur.xMax,
      origYMin: cur.yMin,
      origYMax: cur.yMax,
    };
    setIsPanning(true);
  };

  const handleCardPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (!panRef.current.active) return;
    const rect = cardRef.current?.getBoundingClientRect();
    const plotW = Math.max(40, (rect?.width ?? item.width) - 56 * zoom);
    const plotH = Math.max(40, (rect?.height ?? item.height) - 56 * zoom);
    const dxPx = e.clientX - panRef.current.startClientX;
    const dyPx = e.clientY - panRef.current.startClientY;
    const spanX = panRef.current.origXMax - panRef.current.origXMin;
    const spanY = panRef.current.origYMax - panRef.current.origYMin;
    const shiftX = -(dxPx / plotW) * spanX;
    const shiftY = (dyPx / plotH) * spanY;

    liveItemRef.current = {
      ...liveItemRef.current,
      xMin: panRef.current.origXMin + shiftX,
      xMax: panRef.current.origXMax + shiftX,
      yMin: panRef.current.origYMin + shiftY,
      yMax: panRef.current.origYMax + shiftY,
    };
    drawCurrentFrame();
  };

  const handleCardPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (!panRef.current.active) return;
    panRef.current.active = false;
    setIsPanning(false);
    const cur = liveItemRef.current;
    setScrubBounds((prev) => ({
      ...prev,
      xMin: cur.xMin,
      xMax: cur.xMax,
    }));
  };

  const handleCardWheel = (e: ReactWheelEvent<HTMLDivElement>) => {
    e.stopPropagation();
    const factor = e.deltaY > 0 ? 1.12 : 0.89;
    const cur = liveItemRef.current;
    const cx = (cur.xMin + cur.xMax) / 2;
    const cy = (cur.yMin + cur.yMax) / 2;
    const halfX = Math.max(0.5, Math.min(40, ((cur.xMax - cur.xMin) / 2) * factor));
    const halfY = Math.max(0.5, Math.min(40, ((cur.yMax - cur.yMin) / 2) * factor));
    const nextXMin = cx - halfX;
    const nextXMax = cx + halfX;
    liveItemRef.current = {
      ...cur,
      xMin: nextXMin,
      xMax: nextXMax,
      yMin: cy - halfY,
      yMax: cy + halfY,
    };
    setScrubBounds((prev) => ({ ...prev, xMin: nextXMin, xMax: nextXMax }));
    drawCurrentFrame();
  };

  const handleSwitchMode = (nextMode: GraphLiveAnimMode) => {
    setAnimMode(nextMode);
    animModeRef.current = nextMode;
    const cur = liveItemRef.current;
    if (nextMode === 'tangent') {
      const nextX0 = cur.tangent?.x0 ?? Number(((cur.xMin + cur.xMax) / 2).toFixed(2));
      liveItemRef.current = {
        ...cur,
        tangent: { enabled: true, funcIndex: cur.tangent?.funcIndex ?? 0, x0: nextX0 },
      };
      setScrubberVal(nextX0);
    } else {
      const nextM = cur.paramM?.value ?? 0;
      liveItemRef.current = {
        ...cur,
        paramM: {
          enabled: true,
          value: nextM,
          min: cur.paramM?.min ?? -4,
          max: cur.paramM?.max ?? 4,
          showHorizontalLine: cur.paramM?.showHorizontalLine ?? !anyUsesParamM,
        },
      };
      setScrubberVal(nextM);
    }
    drawCurrentFrame();
  };

  const handleScrub = (val: number) => {
    isPlayingRef.current = false;
    setIsPlaying(false);
    setScrubberVal(val);
    const cur = liveItemRef.current;
    if (animMode === 'tangent') {
      liveItemRef.current = {
        ...cur,
        tangent: { enabled: true, funcIndex: cur.tangent?.funcIndex ?? 0, x0: val },
      };
    } else {
      liveItemRef.current = {
        ...cur,
        paramM: {
          enabled: true,
          value: val,
          min: cur.paramM?.min ?? -4,
          max: cur.paramM?.max ?? 4,
          showHorizontalLine: cur.paramM?.showHorizontalLine ?? !anyUsesParamM,
        },
      };
    }
    drawCurrentFrame();
  };

  const scrubMin = animMode === 'tangent' ? Number(scrubBounds.xMin.toFixed(1)) : scrubBounds.mMin;
  const scrubMax = animMode === 'tangent' ? Number(scrubBounds.xMax.toFixed(1)) : scrubBounds.mMax;

  const pillClass = (active: boolean) =>
    cn(
      'cursor-pointer rounded-md px-1.5 py-0.5 text-[10.5px] font-semibold whitespace-nowrap transition-colors',
      active
        ? 'bg-[var(--accent-os)] text-white'
        : smartDarkBoard
          ? 'text-slate-300 hover:bg-slate-700/80 hover:text-white'
          : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-main)]',
    );

  const controlBarNode = (
    <div
      ref={controlBarRef}
      data-testid="graph-live-control-bar"
      data-ink-toolbar-popover="true"
      onPointerDown={(e) => e.stopPropagation()}
      style={{
        position: 'fixed',
        top: barPos.top,
        left: barPos.left,
        zIndex: 9990,
        visibility: barPos.ready ? 'visible' : 'hidden',
      }}
      className={cn(
        'flex h-[38px] max-w-[calc(100vw-24px)] items-center gap-1.5 rounded-full border px-2 shadow-xl backdrop-blur-md print:hidden',
        smartDarkBoard
          ? 'border-slate-700/90 bg-[#161D29]/95 text-slate-100'
          : 'border-[var(--border-hairline)] bg-[var(--bg-workspace)]/96 text-[var(--text-main)]',
      )}
    >
      <button
        type="button"
        data-testid="live-graph-play-toggle"
        onClick={() => {
          const next = !isPlaying;
          isPlayingRef.current = next;
          setIsPlaying(next);
        }}
        title={isPlaying ? 'Tạm dừng (Space)' : 'Chạy tự động (Space)'}
        aria-label={isPlaying ? 'Tạm dừng mô phỏng đồ thị' : 'Chạy mô phỏng đồ thị'}
        className="inline-flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[var(--accent-os)] text-white transition-transform hover:scale-105 active:scale-95"
      >
        {isPlaying ? (
          <Pause className="h-3 w-3" aria-hidden="true" />
        ) : (
          <Play className="h-3 w-3 translate-x-[0.5px]" aria-hidden="true" />
        )}
      </button>

      <div className="flex shrink-0 items-center gap-0.5 rounded-lg border border-[var(--border-hairline)] p-0.5">
        <button
          type="button"
          data-testid="live-graph-mode-tangent"
          onClick={() => handleSwitchMode('tangent')}
          className={pillClass(animMode === 'tangent')}
        >
          Tiếp tuyến x₀
        </button>
        <button
          type="button"
          data-testid="live-graph-mode-param-m"
          onClick={() => handleSwitchMode('paramM')}
          className={pillClass(animMode === 'paramM')}
        >
          Tham số m
        </button>
      </div>

      <div className="flex items-center gap-1.5 px-0.5">
        <input
          type="range"
          data-testid="live-graph-scrubber"
          aria-label={animMode === 'tangent' ? 'Trượt tiếp điểm x0' : 'Trượt tham số m'}
          min={scrubMin}
          max={scrubMax}
          step={0.05}
          value={Math.max(scrubMin, Math.min(scrubMax, scrubberVal))}
          onChange={(e) => handleScrub(Number(e.target.value))}
          className="w-24 cursor-pointer accent-[var(--accent-os)] sm:w-28"
        />
        <span className="w-12 shrink-0 text-right font-mono text-[10px] font-semibold tabular-nums opacity-85">
          {animMode === 'tangent' ? `x₀=${scrubberVal.toFixed(1)}` : `m=${scrubberVal.toFixed(1)}`}
        </span>
      </div>

      <button
        type="button"
        title="Đặt lại vùng tọa độ ban đầu"
        aria-label="Đặt lại vùng tọa độ"
        onClick={() => {
          liveItemRef.current = {
            ...liveItemRef.current,
            xMin: item.xMin,
            xMax: item.xMax,
            yMin: item.yMin,
            yMax: item.yMax,
          };
          setScrubBounds((prev) => ({ ...prev, xMin: item.xMin, xMax: item.xMax }));
          drawCurrentFrame();
        }}
        className={pillClass(false)}
      >
        <RotateCcw className="h-3 w-3" aria-hidden="true" />
      </button>

      <button
        type="button"
        data-testid="live-graph-commit-btn"
        onClick={commitFinalFrame}
        title="Lưu khung hình hiện tại và kết thúc (Esc)"
        className="inline-flex h-6 shrink-0 cursor-pointer items-center gap-1 rounded-full bg-emerald-600 px-2.5 text-[10.5px] font-semibold whitespace-nowrap text-white transition-opacity hover:opacity-95 active:scale-95"
      >
        <Check className="h-3 w-3" aria-hidden="true" />
        <span>Chốt đồ thị</span>
      </button>
    </div>
  );

  return (
    <>
      <div
        ref={cardRef}
        data-testid="graph-live-stage-overlay"
        onPointerDown={handleCardPointerDown}
        onPointerMove={handleCardPointerMove}
        onPointerUp={handleCardPointerUp}
        onPointerCancel={handleCardPointerUp}
        onWheel={handleCardWheel}
        onDoubleClick={(e) => e.stopPropagation()}
        style={{
          left: `${(item.x / pageWidth) * 100}%`,
          top: `${(item.y / pageHeight) * 100}%`,
          width: `${(item.width / pageWidth) * 100}%`,
          height: `${(item.height / pageHeight) * 100}%`,
        }}
        className={cn(
          'pointer-events-auto absolute z-20 touch-none overflow-hidden rounded-[10px] shadow-xl ring-2 ring-[var(--accent-os)] ring-offset-1 select-none',
          isPanning ? 'cursor-grabbing' : 'cursor-grab',
        )}
      >
        <canvas
          ref={canvasRef}
          data-testid="graph-live-stage-canvas"
          className="block h-full w-full"
        />
        <span className="pointer-events-none absolute top-1 left-1/2 -translate-x-1/2 rounded-full bg-[var(--accent-os)] px-2 py-0.5 font-mono text-[9.5px] font-semibold tracking-wide text-white shadow-xs">
          LIVE · Kéo dịch trục · Lăn để Zoom
        </span>
      </div>
      {typeof document !== 'undefined' ? createPortal(controlBarNode, document.body) : null}
    </>
  );
};

export default GraphLiveStageOverlay;
