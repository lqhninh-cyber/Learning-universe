import { Check, Pause, Play } from 'lucide-react';
import {
  type FC,
  type PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import {
  advanceIntegralAnimationFrame,
  createInitialIntegralAnimationState,
  renderIntegralVisual,
  type InkIntegralVisualItem,
  type IntegralAnimationState,
  type IntegralAnimSpeed,
  type IntegralCrossAnimKind,
  type IntegralRevolutionAnimKind,
} from '@/features/math-ink';
import { cn } from '@/shared/lib/cn';

export interface IntegralLiveStageOverlayProps {
  readonly item: InkIntegralVisualItem;
  readonly pageWidth: number;
  readonly pageHeight: number;
  readonly zoom: number;
  readonly smartDarkBoard: boolean;
  /** Chốt trạng thái khung hình cuối cùng vào store (1 mốc Undo duy nhất) và đóng chế độ Live */
  readonly onCommitAndClose: (itemId: string, patch: Partial<InkIntegralVisualItem>) => void;
}

const SPEED_CYCLE: readonly IntegralAnimSpeed[] = [0.5, 1, 2];

interface ScrubberSnapshot {
  readonly sweepAngle: number;
  readonly sliceT: number;
  readonly yaw: number;
  readonly riemannCount: number;
  readonly revealRatio: number;
}

/**
 * Lớp trình diễn chuyển động 60fps cục bộ chỉ phủ đúng bounding-box của 1 thẻ `InkIntegralVisualItem`.
 * - Dùng `<canvas>` riêng + `requestAnimationFrame` để KHÔNG bao giờ vẽ lại cả trang giấy tĩnh ở 60fps.
 * - Hỗ trợ kéo xoay 3D trực tiếp (`grab`/`grabbing`), thanh điều khiển nổi qua Portal (`z-index: 9990`, cao `38px`),
 *   phím `Esc` hoặc bấm ra ngoài để chốt khung hình hiện tại vào `ink-store.ts` trong đúng 1 mốc Undo.
 */
export const IntegralLiveStageOverlay: FC<IntegralLiveStageOverlayProps> = ({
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

  // Giữ toàn bộ trạng thái 60fps trong ref để tránh React re-render 60 lần/giây
  const liveItemRef = useRef<InkIntegralVisualItem>({
    ...item,
    ...(item.mode === 'area-2d' ? { riemannEnabled: true } : {}),
  });
  const animStateRef = useRef<IntegralAnimationState>(createInitialIntegralAnimationState());
  const isPlayingRef = useRef<boolean>(true);
  const hasCommittedRef = useRef<boolean>(false);

  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [revKind, setRevKind] = useState<IntegralRevolutionAnimKind>('sweep');
  const [crossKind, setCrossKind] = useState<IntegralCrossAnimKind>('slice');
  const [speed, setSpeed] = useState<IntegralAnimSpeed>(1);
  const [isOrbitDragging, setIsOrbitDragging] = useState<boolean>(false);
  const [scrubber, setScrubber] = useState<ScrubberSnapshot>({
    sweepAngle: item.sweepAngle ?? 300,
    sliceT: item.sliceT ?? 0.55,
    yaw: item.yaw ?? 30,
    riemannCount: item.riemannCount ?? 12,
    revealRatio: 1,
  });

  const [barPos, setBarPos] = useState<{
    readonly top: number;
    readonly left: number;
    readonly ready: boolean;
  }>({ top: 0, left: 0, ready: false });

  const orbitDragRef = useRef<{ active: boolean; lastX: number; lastY: number }>({
    active: false,
    lastX: 0,
    lastY: 0,
  });

  const is3DMode = item.mode !== 'area-2d';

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
    renderIntegralVisual(
      ctx,
      { ...current, x: 0, y: 0 },
      smartDarkBoard,
      current.mode === 'cross-section-3d'
        ? { revealRatio: animStateRef.current.revealRatio }
        : undefined,
    );
  }, [smartDarkBoard, zoom]);

  const commitFinalFrame = useCallback(() => {
    if (hasCommittedRef.current) return;
    hasCommittedRef.current = true;
    const final = liveItemRef.current;
    const patch: Partial<InkIntegralVisualItem> = {
      yaw: Math.round(final.yaw ?? 30),
      pitch: Math.round(final.pitch ?? 22),
      sweepAngle: Math.round(final.sweepAngle ?? 300),
      sliceEnabled: final.sliceEnabled,
      sliceT: Number((final.sliceT ?? 0.55).toFixed(3)),
      riemannEnabled: final.riemannEnabled,
      riemannCount: Math.round(final.riemannCount ?? 12),
    };
    onCommitAndClose(final.id, patch);
  }, [onCommitAndClose]);

  // Vòng lặp 60fps cục bộ rAF (chỉ cập nhật thanh trượt UI ~15fps để mượt tuyệt đối)
  useEffect(() => {
    let rafId = 0;
    let lastTs = 0;
    let lastUiSyncTs = 0;

    drawCurrentFrame();

    const tick = (ts: number) => {
      if (lastTs === 0) lastTs = ts;
      const dtSec = Math.max(0, Math.min(0.1, (ts - lastTs) / 1000));
      lastTs = ts;

      if (isPlayingRef.current && !orbitDragRef.current.active) {
        const { nextItem, nextAnim } = advanceIntegralAnimationFrame(
          liveItemRef.current,
          animStateRef.current,
          dtSec,
        );
        liveItemRef.current = nextItem;
        animStateRef.current = nextAnim;
        drawCurrentFrame();

        if (ts - lastUiSyncTs >= 65) {
          lastUiSyncTs = ts;
          setScrubber({
            sweepAngle: nextItem.sweepAngle ?? 300,
            sliceT: nextItem.sliceT ?? 0.55,
            yaw: nextItem.yaw ?? 30,
            riemannCount: nextItem.riemannCount ?? 12,
            revealRatio: nextAnim.revealRatio,
          });
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [drawCurrentFrame]);

  // Cập nhật tọa độ thanh điều khiển Portal (neo sát cạnh dưới thẻ, tự lật lên trên nếu chạm đáy viewport)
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

  // Đóng & chốt khung hình khi nhấn Escape hoặc click ra ngoài cả thẻ lẫn thanh điều khiển Portal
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

  // Kéo xoay 3D trực tiếp bên trong thẻ (chặn lan xuống canvas vẽ nét bên dưới)
  const handleCardPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (!is3DMode) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    orbitDragRef.current = { active: true, lastX: e.clientX, lastY: e.clientY };
    setIsOrbitDragging(true);
  };

  const handleCardPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (!is3DMode || !orbitDragRef.current.active) return;
    const dx = e.clientX - orbitDragRef.current.lastX;
    const dy = e.clientY - orbitDragRef.current.lastY;
    orbitDragRef.current.lastX = e.clientX;
    orbitDragRef.current.lastY = e.clientY;

    const cur = liveItemRef.current;
    const nextYaw = ((cur.yaw ?? 30) + dx * 0.75 + 360) % 360;
    const nextPitch = Math.max(-55, Math.min(72, (cur.pitch ?? 22) + dy * 0.55));
    liveItemRef.current = {
      ...cur,
      yaw: Number(nextYaw.toFixed(1)),
      pitch: Number(nextPitch.toFixed(1)),
    };
    drawCurrentFrame();
  };

  const handleCardPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (!orbitDragRef.current.active) return;
    orbitDragRef.current.active = false;
    setIsOrbitDragging(false);
    setScrubber((prev) => ({ ...prev, yaw: liveItemRef.current.yaw ?? prev.yaw }));
  };

  const handleTogglePlay = () => {
    const next = !isPlaying;
    isPlayingRef.current = next;
    setIsPlaying(next);
  };

  const handleCycleSpeed = () => {
    const idx = SPEED_CYCLE.indexOf(speed);
    const next = SPEED_CYCLE[(idx + 1) % SPEED_CYCLE.length]!;
    setSpeed(next);
    animStateRef.current = { ...animStateRef.current, speed: next };
  };

  const handleSwitchRevKind = (nextKind: IntegralRevolutionAnimKind) => {
    setRevKind(nextKind);
    animStateRef.current = { ...animStateRef.current, revKind: nextKind, holdSec: 0 };
    if (nextKind === 'slice') {
      liveItemRef.current = { ...liveItemRef.current, sliceEnabled: true };
    }
    drawCurrentFrame();
  };

  const handleSwitchCrossKind = (nextKind: IntegralCrossAnimKind) => {
    setCrossKind(nextKind);
    const nextReveal = nextKind === 'build' ? 0.15 : 1;
    animStateRef.current = {
      ...animStateRef.current,
      crossKind: nextKind,
      holdSec: 0,
      revealRatio: nextReveal,
    };
    liveItemRef.current = { ...liveItemRef.current, sliceEnabled: true };
    setScrubber((prev) => ({ ...prev, revealRatio: nextReveal }));
    drawCurrentFrame();
  };

  const handleScrubChange = (rawVal: number) => {
    isPlayingRef.current = false;
    setIsPlaying(false);
    const cur = liveItemRef.current;

    if (cur.mode === 'revolution-3d') {
      if (revKind === 'sweep') {
        liveItemRef.current = { ...cur, sweepAngle: rawVal };
        setScrubber((prev) => ({ ...prev, sweepAngle: rawVal }));
      } else if (revKind === 'slice') {
        liveItemRef.current = { ...cur, sliceEnabled: true, sliceT: rawVal };
        setScrubber((prev) => ({ ...prev, sliceT: rawVal }));
      } else {
        liveItemRef.current = { ...cur, yaw: rawVal };
        setScrubber((prev) => ({ ...prev, yaw: rawVal }));
      }
    } else if (cur.mode === 'area-2d') {
      const n = Math.max(4, Math.min(40, Math.round(rawVal)));
      liveItemRef.current = { ...cur, riemannEnabled: true, riemannCount: n };
      setScrubber((prev) => ({ ...prev, riemannCount: n }));
    } else if (crossKind === 'build') {
      animStateRef.current = { ...animStateRef.current, revealRatio: rawVal };
      liveItemRef.current = {
        ...cur,
        sliceEnabled: true,
        sliceT: Math.max(0.05, Math.min(0.95, rawVal)),
      };
      setScrubber((prev) => ({ ...prev, revealRatio: rawVal }));
    } else {
      liveItemRef.current = { ...cur, sliceEnabled: true, sliceT: rawVal };
      setScrubber((prev) => ({ ...prev, sliceT: rawVal }));
    }
    drawCurrentFrame();
  };

  const scrubberSpec = (() => {
    if (item.mode === 'revolution-3d') {
      if (revKind === 'sweep') {
        return {
          min: 0,
          max: 360,
          step: 1,
          value: scrubber.sweepAngle,
          label: `${Math.round(scrubber.sweepAngle)}°`,
        };
      }
      if (revKind === 'slice') {
        return {
          min: 0.04,
          max: 0.96,
          step: 0.01,
          value: scrubber.sliceT,
          label: `${Math.round(scrubber.sliceT * 100)}%`,
        };
      }
      return {
        min: 0,
        max: 359,
        step: 1,
        value: scrubber.yaw,
        label: `${Math.round(scrubber.yaw)}°`,
      };
    }
    if (item.mode === 'area-2d') {
      return {
        min: 4,
        max: 40,
        step: 1,
        value: scrubber.riemannCount,
        label: `n=${Math.round(scrubber.riemannCount)}`,
      };
    }
    if (crossKind === 'build') {
      return {
        min: 0.06,
        max: 1,
        step: 0.02,
        value: scrubber.revealRatio,
        label: `${Math.round(scrubber.revealRatio * 100)}%`,
      };
    }
    return {
      min: 0.05,
      max: 0.95,
      step: 0.01,
      value: scrubber.sliceT,
      label: `${Math.round(scrubber.sliceT * 100)}%`,
    };
  })();

  const pillBtnClass = (active: boolean) =>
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
      data-testid="integral-live-control-bar"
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
      {/* Nút Phát / Tạm dừng */}
      <button
        type="button"
        data-testid="live-integral-play-toggle"
        onClick={handleTogglePlay}
        title={isPlaying ? 'Tạm dừng (Space)' : 'Tiếp tục trình diễn (Space)'}
        aria-label={isPlaying ? 'Tạm dừng trình diễn' : 'Tiếp tục trình diễn'}
        className="inline-flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[var(--accent-os)] text-white transition-transform hover:scale-105 active:scale-95"
      >
        {isPlaying ? (
          <Pause className="h-3 w-3" aria-hidden="true" />
        ) : (
          <Play className="h-3 w-3 translate-x-[0.5px]" aria-hidden="true" />
        )}
      </button>

      {/* Chọn kịch bản chạy theo chế độ */}
      {item.mode === 'revolution-3d' && (
        <div className="flex shrink-0 items-center gap-0.5 rounded-lg border border-[var(--border-hairline)] p-0.5">
          <button
            type="button"
            data-testid="live-rev-sweep-btn"
            onClick={() => handleSwitchRevKind('sweep')}
            className={pillBtnClass(revKind === 'sweep')}
          >
            Quét 360°
          </button>
          <button
            type="button"
            data-testid="live-rev-slice-btn"
            onClick={() => handleSwitchRevKind('slice')}
            className={pillBtnClass(revKind === 'slice')}
          >
            Lát cắt
          </button>
          <button
            type="button"
            data-testid="live-rev-orbit-btn"
            onClick={() => handleSwitchRevKind('orbit')}
            className={pillBtnClass(revKind === 'orbit')}
          >
            Xoay 3D
          </button>
        </div>
      )}

      {item.mode === 'cross-section-3d' && (
        <div className="flex shrink-0 items-center gap-0.5 rounded-lg border border-[var(--border-hairline)] p-0.5">
          <button
            type="button"
            data-testid="live-cross-slice-btn"
            onClick={() => handleSwitchCrossKind('slice')}
            className={pillBtnClass(crossKind === 'slice')}
          >
            Trượt S(x)
          </button>
          <button
            type="button"
            data-testid="live-cross-build-btn"
            onClick={() => handleSwitchCrossKind('build')}
            className={pillBtnClass(crossKind === 'build')}
          >
            Dựng dần
          </button>
        </div>
      )}

      {item.mode === 'area-2d' && (
        <span className="shrink-0 rounded-md bg-[var(--accent-os)]/12 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--accent-os)]">
          Riemann
        </span>
      )}

      {/* Thanh trượt tua tay (Scrubber) */}
      <div className="flex items-center gap-1.5 px-0.5">
        <input
          type="range"
          data-testid="live-integral-scrubber"
          aria-label="Thanh tua mô phỏng tích phân"
          min={scrubberSpec.min}
          max={scrubberSpec.max}
          step={scrubberSpec.step}
          value={scrubberSpec.value}
          onChange={(e) => handleScrubChange(Number(e.target.value))}
          className="w-24 cursor-pointer accent-[var(--accent-os)] sm:w-28"
        />
        <span className="w-10 shrink-0 text-right font-mono text-[10px] font-semibold tabular-nums opacity-85">
          {scrubberSpec.label}
        </span>
      </div>

      {/* Tốc độ 0.5x / 1x / 2x */}
      <button
        type="button"
        data-testid="live-integral-speed-btn"
        onClick={handleCycleSpeed}
        title="Đổi tốc độ chạy (0.5× / 1× / 2×)"
        className={cn(
          'inline-flex h-6 shrink-0 cursor-pointer items-center justify-center rounded-md border px-1.5 font-mono text-[10px] font-semibold tabular-nums transition-colors',
          smartDarkBoard
            ? 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700'
            : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-main)]',
        )}
      >
        {speed}×
      </button>

      {/* Nút Chốt khung hình (1 mốc Undo) */}
      <button
        type="button"
        data-testid="live-integral-commit-btn"
        onClick={commitFinalFrame}
        title="Lưu khung hình hiện tại và kết thúc trình diễn (Esc)"
        className="inline-flex h-6 shrink-0 cursor-pointer items-center gap-1 rounded-full bg-emerald-600 px-2.5 text-[10.5px] font-semibold whitespace-nowrap text-white transition-opacity hover:opacity-95 active:scale-95"
      >
        <Check className="h-3 w-3" aria-hidden="true" />
        <span>Chốt khung hình</span>
      </button>
    </div>
  );

  return (
    <>
      <div
        ref={cardRef}
        data-testid="integral-live-stage-overlay"
        onPointerDown={handleCardPointerDown}
        onPointerMove={handleCardPointerMove}
        onPointerUp={handleCardPointerUp}
        onPointerCancel={handleCardPointerUp}
        onDoubleClick={(e) => e.stopPropagation()}
        style={{
          left: `${(item.x / pageWidth) * 100}%`,
          top: `${(item.y / pageHeight) * 100}%`,
          width: `${(item.width / pageWidth) * 100}%`,
          height: `${(item.height / pageHeight) * 100}%`,
        }}
        className={cn(
          'pointer-events-auto absolute z-20 touch-none overflow-hidden rounded-[10px] shadow-xl ring-2 ring-[var(--accent-os)] ring-offset-1 select-none',
          is3DMode ? (isOrbitDragging ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-default',
        )}
      >
        <canvas
          ref={canvasRef}
          data-testid="integral-live-stage-canvas"
          className="block h-full w-full"
        />
        <span
          className={cn(
            'pointer-events-none absolute top-1 left-1/2 -translate-x-1/2 rounded-full px-2 py-0.5 font-mono text-[9.5px] font-semibold tracking-wide shadow-xs',
            smartDarkBoard
              ? 'bg-[var(--accent-os)]/90 text-white'
              : 'bg-[var(--accent-os)] text-white',
          )}
        >
          {is3DMode ? 'LIVE · Kéo để xoay 3D' : 'LIVE · Đang mô phỏng'}
        </span>
      </div>
      {typeof document !== 'undefined' ? createPortal(controlBarNode, document.body) : null}
    </>
  );
};

export default IntegralLiveStageOverlay;
