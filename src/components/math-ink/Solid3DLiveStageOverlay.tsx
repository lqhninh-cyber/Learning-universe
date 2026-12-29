import { Check, Eye, EyeOff, Pause, Play, RotateCcw } from 'lucide-react';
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
  mapColorForSmartDarkBoard,
  renderSolid3DOnCanvas,
  type Ink3DSolidItem,
} from '@/features/math-ink';
import { cn } from '@/shared/lib/cn';

export interface Solid3DLiveStageOverlayProps {
  readonly item: Ink3DSolidItem;
  readonly pageWidth: number;
  readonly pageHeight: number;
  readonly zoom: number;
  readonly smartDarkBoard: boolean;
  /** Chốt góc xoay & trạng thái hiển thị vào store (1 mốc Undo duy nhất) và đóng chế độ Live */
  readonly onCommitAndClose: (itemId: string, patch: Partial<Ink3DSolidItem>) => void;
}

/**
 * Sân khấu xoay 3D 60fps cục bộ phủ đúng bounding-box của duy nhất 1 khối `Ink3DSolidItem`.
 * - Kéo trực tiếp trên thẻ để xoay `(yaw, pitch)`, bật tự xoay 360°, bật/tắt nhanh tên đỉnh – nét khuất – đường phụ.
 * - Dùng `<canvas>` riêng + `rAF`, KHÔNG vẽ lại trang tĩnh khi đang xoay.
 */
export const Solid3DLiveStageOverlay: FC<Solid3DLiveStageOverlayProps> = ({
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

  const liveItemRef = useRef<Ink3DSolidItem>({ ...item });
  const isPlayingRef = useRef<boolean>(false);
  const hasCommittedRef = useRef<boolean>(false);
  const dragRef = useRef<{ active: boolean; lastX: number; lastY: number }>({
    active: false,
    lastX: 0,
    lastY: 0,
  });

  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [showLabels, setShowLabels] = useState<boolean>(item.showLabels);
  const [dashedHidden, setDashedHidden] = useState<boolean>(item.dashedHidden);
  const [showAuxLines, setShowAuxLines] = useState<boolean>(item.showAuxLines);
  const [frustumRatio, setFrustumRatio] = useState<number>(item.frustumRatio ?? 0.55);
  const [angleReadout, setAngleReadout] = useState<{
    readonly yaw: number;
    readonly pitch: number;
  }>({ yaw: Math.round(item.yaw), pitch: Math.round(item.pitch) });

  const [barPos, setBarPos] = useState<{
    readonly top: number;
    readonly left: number;
    readonly ready: boolean;
  }>({ top: 0, left: 0, ready: false });

  const isFrustum =
    item.preset === 'frustum-tri' ||
    item.preset === 'frustum-quad' ||
    item.preset === 'frustum-cone';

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

    const renderItem: Ink3DSolidItem = smartDarkBoard
      ? {
          ...current,
          x: 0,
          y: 0,
          color: mapColorForSmartDarkBoard(current.color, true),
        }
      : { ...current, x: 0, y: 0 };

    renderSolid3DOnCanvas(ctx, renderItem);
  }, [smartDarkBoard, zoom]);

  const commitFinalFrame = useCallback(() => {
    if (hasCommittedRef.current) return;
    hasCommittedRef.current = true;
    const final = liveItemRef.current;
    onCommitAndClose(final.id, {
      yaw: Math.round(final.yaw),
      pitch: Math.round(final.pitch),
      showLabels: final.showLabels,
      dashedHidden: final.dashedHidden,
      showAuxLines: final.showAuxLines,
      ...(isFrustum ? { frustumRatio: Number((final.frustumRatio ?? 0.55).toFixed(2)) } : {}),
    });
  }, [isFrustum, onCommitAndClose]);

  useEffect(() => {
    let rafId = 0;
    let lastTs = 0;
    let lastUiSyncTs = 0;

    drawCurrentFrame();

    const tick = (ts: number) => {
      if (lastTs === 0) lastTs = ts;
      const dtSec = Math.max(0, Math.min(0.1, (ts - lastTs) / 1000));
      lastTs = ts;

      if (isPlayingRef.current && !dragRef.current.active) {
        const cur = liveItemRef.current;
        const nextYaw = (cur.yaw + 42 * dtSec) % 360;
        liveItemRef.current = { ...cur, yaw: nextYaw };
        drawCurrentFrame();
        if (ts - lastUiSyncTs >= 80) {
          lastUiSyncTs = ts;
          setAngleReadout({ yaw: Math.round(nextYaw), pitch: Math.round(cur.pitch) });
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [drawCurrentFrame]);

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

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    dragRef.current = { active: true, lastX: e.clientX, lastY: e.clientY };
    setIsDragging(true);
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.lastX;
    const dy = e.clientY - dragRef.current.lastY;
    dragRef.current.lastX = e.clientX;
    dragRef.current.lastY = e.clientY;

    const cur = liveItemRef.current;
    const nextYaw = (cur.yaw + dx * 0.75 + 360) % 360;
    const nextPitch = Math.max(-60, Math.min(70, cur.pitch + dy * 0.55));
    liveItemRef.current = { ...cur, yaw: nextYaw, pitch: nextPitch };
    drawCurrentFrame();
  };

  const handlePointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (!dragRef.current.active) return;
    dragRef.current.active = false;
    setIsDragging(false);
    setAngleReadout({
      yaw: Math.round(liveItemRef.current.yaw),
      pitch: Math.round(liveItemRef.current.pitch),
    });
  };

  const pillClass = (active: boolean) =>
    cn(
      'inline-flex h-6 cursor-pointer items-center gap-1 rounded-md px-1.5 text-[10.5px] font-semibold whitespace-nowrap transition-colors',
      active
        ? 'bg-[var(--accent-os)] text-white'
        : smartDarkBoard
          ? 'text-slate-300 hover:bg-slate-700/80 hover:text-white'
          : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-main)]',
    );

  const controlBarNode = (
    <div
      ref={controlBarRef}
      data-testid="solid3d-live-control-bar"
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
        data-testid="live-solid-play-toggle"
        onClick={() => {
          const next = !isPlaying;
          isPlayingRef.current = next;
          setIsPlaying(next);
        }}
        title={isPlaying ? 'Dừng xoay tự động (Space)' : 'Tự xoay 360° (Space)'}
        aria-label={isPlaying ? 'Dừng xoay 3D' : 'Tự xoay 3D'}
        className="inline-flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[var(--accent-os)] text-white transition-transform hover:scale-105 active:scale-95"
      >
        {isPlaying ? (
          <Pause className="h-3 w-3" aria-hidden="true" />
        ) : (
          <Play className="h-3 w-3 translate-x-[0.5px]" aria-hidden="true" />
        )}
      </button>

      <button
        type="button"
        data-testid="live-solid-labels-toggle"
        onClick={() => {
          const next = !showLabels;
          setShowLabels(next);
          liveItemRef.current = { ...liveItemRef.current, showLabels: next };
          drawCurrentFrame();
        }}
        className={pillClass(showLabels)}
      >
        {showLabels ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
        <span>Đỉnh</span>
      </button>

      <button
        type="button"
        data-testid="live-solid-dashed-toggle"
        onClick={() => {
          const next = !dashedHidden;
          setDashedHidden(next);
          liveItemRef.current = { ...liveItemRef.current, dashedHidden: next };
          drawCurrentFrame();
        }}
        className={pillClass(dashedHidden)}
      >
        <span>Nét khuất</span>
      </button>

      <button
        type="button"
        data-testid="live-solid-aux-toggle"
        onClick={() => {
          const next = !showAuxLines;
          setShowAuxLines(next);
          liveItemRef.current = { ...liveItemRef.current, showAuxLines: next };
          drawCurrentFrame();
        }}
        className={pillClass(showAuxLines)}
      >
        <span>Đường phụ</span>
      </button>

      {isFrustum ? (
        <div className="flex items-center gap-1 px-0.5">
          <input
            type="range"
            data-testid="live-solid-frustum-slider"
            aria-label="Tỉ lệ đáy khối cụt"
            min={0.3}
            max={0.8}
            step={0.05}
            value={frustumRatio}
            onChange={(e) => {
              const v = Number(e.target.value);
              setFrustumRatio(v);
              liveItemRef.current = { ...liveItemRef.current, frustumRatio: v };
              drawCurrentFrame();
            }}
            className="w-16 cursor-pointer accent-[var(--accent-os)]"
          />
          <span className="font-mono text-[10px] font-semibold tabular-nums opacity-80">
            {Math.round(frustumRatio * 100)}%
          </span>
        </div>
      ) : (
        <span className="px-1 font-mono text-[10px] tabular-nums opacity-75">
          {angleReadout.yaw}°/{angleReadout.pitch}°
        </span>
      )}

      <button
        type="button"
        title="Đặt lại góc nhìn ban đầu"
        aria-label="Đặt lại góc nhìn"
        onClick={() => {
          liveItemRef.current = { ...liveItemRef.current, yaw: item.yaw, pitch: item.pitch };
          setAngleReadout({ yaw: Math.round(item.yaw), pitch: Math.round(item.pitch) });
          drawCurrentFrame();
        }}
        className={pillClass(false)}
      >
        <RotateCcw className="h-3 w-3" aria-hidden="true" />
      </button>

      <button
        type="button"
        data-testid="live-solid-commit-btn"
        onClick={commitFinalFrame}
        title="Lưu góc xoay hiện tại và kết thúc (Esc)"
        className="inline-flex h-6 shrink-0 cursor-pointer items-center gap-1 rounded-full bg-emerald-600 px-2.5 text-[10.5px] font-semibold whitespace-nowrap text-white transition-opacity hover:opacity-95 active:scale-95"
      >
        <Check className="h-3 w-3" aria-hidden="true" />
        <span>Chốt góc nhìn</span>
      </button>
    </div>
  );

  return (
    <>
      <div
        ref={cardRef}
        data-testid="solid3d-live-stage-overlay"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onDoubleClick={(e) => e.stopPropagation()}
        style={{
          left: `${(item.x / pageWidth) * 100}%`,
          top: `${(item.y / pageHeight) * 100}%`,
          width: `${(item.width / pageWidth) * 100}%`,
          height: `${(item.height / pageHeight) * 100}%`,
        }}
        className={cn(
          'pointer-events-auto absolute z-20 touch-none overflow-hidden rounded-[10px] shadow-xl ring-2 ring-[var(--accent-os)] ring-offset-1 select-none',
          isDragging ? 'cursor-grabbing' : 'cursor-grab',
        )}
      >
        <canvas
          ref={canvasRef}
          data-testid="solid3d-live-stage-canvas"
          className="block h-full w-full"
        />
        <span className="pointer-events-none absolute top-1 left-1/2 -translate-x-1/2 rounded-full bg-[var(--accent-os)] px-2 py-0.5 font-mono text-[9.5px] font-semibold tracking-wide text-white shadow-xs">
          3D LIVE · Kéo để xoay tự do
        </span>
      </div>
      {typeof document !== 'undefined' ? createPortal(controlBarNode, document.body) : null}
    </>
  );
};

export default Solid3DLiveStageOverlay;
