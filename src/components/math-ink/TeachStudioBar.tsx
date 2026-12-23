import {
  Box,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Circle,
  Compass,
  Eraser,
  EyeOff,
  GitBranch,
  Highlighter,
  Lasso,
  Maximize2,
  Menu,
  Mic,
  MicOff,
  Minimize2,
  Pause,
  PenTool,
  Play,
  Plus,
  Pointer,
  Presentation,
  Redo2,
  RotateCcw,
  Ruler,
  Shapes,
  Sigma,
  Square,
  Table2,
  Timer,
  TrendingUp,
  Undo2,
  X,
} from 'lucide-react';
import {
  type FC,
  type ReactNode,
  type RefObject,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  DEFAULT_PEN_PRESETS,
  drawFormattedMathTextOnCanvas,
  mapColorForSmartDarkBoard,
  type EraserMode,
  type InkActiveTool,
  type InkPage,
  type PenPreset,
  type SelectionMode,
} from '@/features/math-ink';
import { cn } from '@/shared/lib/cn';
import { EraserModePopover, ExpandedColorPopover, PenSettingsPopover } from './InkToolbarPopovers';
import { ToolbarPopoverAnchor } from './ToolbarPopoverAnchor';

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function pickSupportedRecorderMimeType(): string {
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
    return 'video/webm';
  }
  const candidates = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
  for (const mime of candidates) {
    if (MediaRecorder.isTypeSupported(mime)) {
      return mime;
    }
  }
  return '';
}

export interface InkFloatingToolbarProps {
  readonly isDrawerOpen: boolean;
  readonly onToggleDrawer: () => void;
  readonly canUndo: boolean;
  readonly canRedo: boolean;
  readonly onUndo: () => void;
  readonly onRedo: () => void;
  readonly penPresets: readonly PenPreset[];
  readonly activePenPreset: PenPreset;
  readonly onSelectPenPreset: (presetId: string) => void;
  readonly onUpdateActivePenPreset: (patch: Partial<Omit<PenPreset, 'id'>>) => void;
  readonly activeTool: InkActiveTool;
  readonly selectionMode: SelectionMode;
  readonly eraserMode: EraserMode;
  readonly eraserSize: number;
  readonly onSelectTool: (tool: InkActiveTool) => void;
  readonly onSelectLassoTool: () => void;
  readonly onSelectEraserMode: (mode: EraserMode) => void;
  readonly onChangeEraserSize: (size: number) => void;
  readonly onClearActivePage: () => void;
  readonly onOpenMathTool: (
    kind:
      | 'geo'
      | 'formula'
      | 'graph'
      | 'solid3d'
      | 'variation'
      | 'algebra'
      | 'shapes'
      | 'ruler'
      | 'curtain',
  ) => void;
  readonly activeMathPopover?:
    'formula' | 'graph' | 'solid3d' | 'variation' | 'algebra' | 'shapes' | null;
  readonly rulerVisible: boolean;
  readonly curtainActive?: boolean;
  readonly isZenMode: boolean;
  readonly onToggleZenMode: () => void;
  /** Slot dành sẵn cho công cụ Chèn khoảng trống ở Đợt 3 (ẩn hoàn toàn khi chưa truyền) */
  readonly spaceInsertSlot?: ReactNode;
  readonly smartDarkBoard?: boolean;
}

const QUICK_PEN_COLORS: readonly { readonly hex: string; readonly label: string }[] = [
  { hex: '#0F172A', label: 'Đen' },
  { hex: '#2563EB', label: 'Xanh dương' },
  { hex: '#DC2626', label: 'Đỏ' },
  { hex: '#16A34A', label: 'Xanh lá' },
  { hex: '#7C3AED', label: 'Tím' },
  { hex: '#EA580C', label: 'Cam' },
];

const DashedPenIcon: FC<{ readonly className?: string }> = ({ className }) => (
  <svg
    viewBox="0 0 18 18"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    className={className}
    aria-hidden="true"
  >
    <path d="M2.5 14L5.2 11.3" />
    <path d="M7.8 8.7L10.5 6" />
    <path d="M13 3.5L15.3 1.3" />
    <path d="M2.5 15.8H15.5" strokeWidth="1.4" strokeDasharray="2.5 2.5" opacity="0.7" />
  </svg>
);

function formatNibPx(width: number): string {
  return Number.isInteger(width) ? `${width}` : width.toFixed(1);
}

/**
 * Thanh công cụ nổi 1 tầng cao 44px (`h-11`, bo góc 12px, `shadow-md`),
 * căn giữa sát mép trên `top-2`, hỗ trợ cuộn ngang mượt trên màn hình nhỏ.
 */
export const InkFloatingToolbar: FC<InkFloatingToolbarProps> = ({
  isDrawerOpen,
  onToggleDrawer,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  penPresets,
  activePenPreset,
  onSelectPenPreset,
  onUpdateActivePenPreset,
  activeTool,
  selectionMode,
  eraserMode,
  eraserSize,
  onSelectTool,
  onSelectLassoTool,
  onSelectEraserMode,
  onChangeEraserSize,
  onClearActivePage,
  onOpenMathTool,
  activeMathPopover = null,
  rulerVisible,
  curtainActive = false,
  isZenMode,
  onToggleZenMode,
  spaceInsertSlot,
  smartDarkBoard = false,
}) => {
  const [openMenu, setOpenMenu] = useState<null | 'color' | 'size' | 'eraser' | 'math'>(null);
  const colorAnchorRef = useRef<HTMLDivElement>(null);
  const sizeAnchorRef = useRef<HTMLDivElement>(null);
  const eraserAnchorRef = useRef<HTMLDivElement>(null);
  const mathAnchorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!openMenu) return;
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (
        colorAnchorRef.current?.contains(target) ||
        sizeAnchorRef.current?.contains(target) ||
        eraserAnchorRef.current?.contains(target) ||
        mathAnchorRef.current?.contains(target)
      ) {
        return;
      }
      // Không đóng nếu bấm vào popover fixed (ToolbarPopoverAnchor)
      if ((target as HTMLElement).closest?.('[data-ink-toolbar-popover="true"]')) {
        return;
      }
      setOpenMenu(null);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenu(null);
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [openMenu]);

  // 3 nhóm loại bút độc lập (mỗi loại giữ riêng màu, cỡ ngòi, độ mờ & độ mượt trong store)
  const inkPreset =
    penPresets.find((p) => p.id === 'pen-black') ??
    penPresets.find((p) => p.penKind !== 'highlighter' && p.lineStyle !== 'dashed') ??
    DEFAULT_PEN_PRESETS[0]!;
  const highlighterPreset =
    penPresets.find((p) => p.id === 'hl-amber' || p.penKind === 'highlighter') ??
    DEFAULT_PEN_PRESETS[1]!;
  const dashedPreset =
    penPresets.find((p) => p.id === 'pen-dashed' || p.lineStyle === 'dashed') ??
    DEFAULT_PEN_PRESETS[2]!;

  const activePenType: 'ink' | 'highlighter' | 'dashed' =
    activePenPreset.penKind === 'highlighter'
      ? 'highlighter'
      : activePenPreset.lineStyle === 'dashed'
        ? 'dashed'
        : 'ink';

  const isHighlighterActive = activePenType === 'highlighter';
  const normalizedActiveColor = activePenPreset.color.trim().toLowerCase();
  const isCustomColorActive = !QUICK_PEN_COLORS.some(
    (swatch) => swatch.hex.toLowerCase() === normalizedActiveColor,
  );
  const activeDisplayColor =
    !isHighlighterActive && smartDarkBoard
      ? mapColorForSmartDarkBoard(activePenPreset.color, true)
      : activePenPreset.color;
  const inkDisplayColor = smartDarkBoard
    ? mapColorForSmartDarkBoard(inkPreset.color, true)
    : inkPreset.color;
  const dashedDisplayColor = smartDarkBoard
    ? mapColorForSmartDarkBoard(dashedPreset.color, true)
    : dashedPreset.color;
  const nibDotPx = Math.max(4, Math.min(13, Math.round(activePenPreset.width * 1.45)));

  const isLassoActive = activeTool === 'select' && selectionMode === 'lasso';
  const isMathMenuHighlighted =
    openMenu === 'math' ||
    activeTool === 'geo' ||
    (activeMathPopover !== null && activeMathPopover !== 'formula');

  const dividerClass = cn(
    'mx-0.5 h-5 w-px shrink-0',
    smartDarkBoard ? 'bg-slate-700' : 'bg-[var(--border-hairline)]',
  );

  const iconBtnIdleClass = smartDarkBoard
    ? 'text-slate-200 hover:bg-slate-700/70'
    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-main)]';

  return (
    <div
      data-testid="ink-floating-toolbar"
      className="pointer-events-none fixed top-2 left-1/2 z-35 flex w-fit max-w-[calc(100vw-16px)] -translate-x-1/2 justify-center print:hidden"
    >
      <div
        role="toolbar"
        aria-label="Thanh công cụ Bảng viết"
        className={cn(
          'os-thin-scrollbar pointer-events-auto flex h-11 items-center gap-1 overflow-x-auto rounded-xl border px-1.5 shadow-md backdrop-blur-md transition-colors',
          smartDarkBoard
            ? 'border-slate-700/80 bg-[#1B222D]/95 text-slate-100'
            : 'border-[var(--border-hairline)] bg-[var(--bg-workspace)]/95 text-[var(--text-main)]',
        )}
      >
        {/* 1. Nút ≡ mở InkDrawer */}
        <button
          type="button"
          data-testid="ink-drawer-toggle"
          onClick={() => {
            setOpenMenu(null);
            onToggleDrawer();
          }}
          aria-expanded={isDrawerOpen}
          aria-label="Mở ngăn kéo Thư mục, Giấy và Xuất tệp (Ctrl+B)"
          title="Thư mục, Giấy & Xuất tệp (Ctrl+B)"
          className={cn(
            'inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg transition-colors active:scale-95',
            isDrawerOpen ? 'bg-[var(--accent-os)] text-white' : iconBtnIdleClass,
          )}
        >
          <Menu className="h-4 w-4" aria-hidden="true" />
        </button>

        <span aria-hidden="true" className={dividerClass} />

        {/* 2. Undo / Redo */}
        <button
          type="button"
          data-testid="ink-undo-btn"
          disabled={!canUndo}
          onClick={onUndo}
          aria-label="Hoàn tác (Ctrl+Z)"
          title="Hoàn tác (Ctrl+Z)"
          className={cn(
            'inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg transition-colors active:scale-95 disabled:cursor-not-allowed disabled:opacity-35',
            iconBtnIdleClass,
          )}
        >
          <Undo2 className="h-4 w-4" aria-hidden="true" />
        </button>

        <button
          type="button"
          data-testid="ink-redo-btn"
          disabled={!canRedo}
          onClick={onRedo}
          aria-label="Làm lại (Ctrl+Y)"
          title="Làm lại (Ctrl+Y)"
          className={cn(
            'inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg transition-colors active:scale-95 disabled:cursor-not-allowed disabled:opacity-35',
            iconBtnIdleClass,
          )}
        >
          <Redo2 className="h-4 w-4" aria-hidden="true" />
        </button>

        <span aria-hidden="true" className={dividerClass} />

        {/* 3A. Nhóm Loại bút 1 chạm: Bút mực · Bút dạ quang · Bút nét đứt */}
        <div role="group" aria-label="Loại bút viết" className="flex shrink-0 items-center gap-0.5">
          {/* Bút mực */}
          <button
            type="button"
            data-testid="pen-type-ink"
            aria-pressed={activeTool === 'pen' && activePenType === 'ink'}
            aria-label={`Bút mực (${formatNibPx(inkPreset.width)}px) — nét thanh đậm theo lực nhấn`}
            title={`Bút mực (${formatNibPx(inkPreset.width)}px) · Nét thanh–đậm theo lực nhấn`}
            onClick={() => {
              if (activeTool === 'pen' && activePenType === 'ink') {
                setOpenMenu((prev) => (prev === 'size' ? null : 'size'));
              } else {
                onSelectPenPreset(inkPreset.id);
                onSelectTool('pen');
                setOpenMenu(null);
              }
            }}
            className={cn(
              'relative inline-flex h-8 w-8 shrink-0 cursor-pointer flex-col items-center justify-center rounded-lg transition-all active:scale-95',
              activeTool === 'pen' && activePenType === 'ink'
                ? smartDarkBoard
                  ? 'bg-slate-700 text-white ring-2 ring-sky-400'
                  : 'bg-[var(--bg-surface)] text-[var(--text-main)] ring-2 ring-[var(--accent-os)]'
                : iconBtnIdleClass,
            )}
          >
            <PenTool className="h-3.5 w-3.5" aria-hidden="true" />
            <span
              style={{ backgroundColor: inkDisplayColor }}
              className="mt-0.5 h-0.5 w-4 rounded-full"
            />
          </button>

          {/* Bút dạ quang */}
          <button
            type="button"
            data-testid="pen-type-highlighter"
            aria-pressed={activeTool === 'pen' && activePenType === 'highlighter'}
            aria-label={`Bút dạ quang (${formatNibPx(highlighterPreset.width)}px) — tô sáng dưới mực`}
            title={`Bút dạ quang (${formatNibPx(highlighterPreset.width)}px) · Tô sáng dưới mực (multiply)`}
            onClick={() => {
              if (activeTool === 'pen' && activePenType === 'highlighter') {
                setOpenMenu((prev) => (prev === 'size' ? null : 'size'));
              } else {
                onSelectPenPreset(highlighterPreset.id);
                onSelectTool('pen');
                setOpenMenu(null);
              }
            }}
            className={cn(
              'relative inline-flex h-8 w-8 shrink-0 cursor-pointer flex-col items-center justify-center rounded-lg transition-all active:scale-95',
              activeTool === 'pen' && activePenType === 'highlighter'
                ? smartDarkBoard
                  ? 'bg-amber-500/20 text-amber-300 ring-2 ring-amber-400'
                  : 'bg-amber-100/80 text-amber-800 ring-2 ring-amber-500 dark:bg-amber-500/20 dark:text-amber-300'
                : smartDarkBoard
                  ? 'text-amber-300/90 hover:bg-slate-700/70'
                  : 'text-amber-600 hover:bg-amber-50 dark:text-amber-400 dark:hover:bg-slate-700/60',
            )}
          >
            <Highlighter className="h-3.5 w-3.5" aria-hidden="true" />
            <span
              style={{ backgroundColor: highlighterPreset.color }}
              className="mt-0.5 h-1 w-4 rounded-xs opacity-90"
            />
          </button>

          {/* Bút nét đứt */}
          <button
            type="button"
            data-testid="pen-type-dashed"
            aria-pressed={activeTool === 'pen' && activePenType === 'dashed'}
            aria-label={`Bút nét đứt (${formatNibPx(dashedPreset.width)}px) — đường phụ, đường gióng hình học`}
            title={`Bút nét đứt (${formatNibPx(dashedPreset.width)}px) · Vẽ đường phụ, đường gióng hình học`}
            onClick={() => {
              if (activeTool === 'pen' && activePenType === 'dashed') {
                setOpenMenu((prev) => (prev === 'size' ? null : 'size'));
              } else {
                onSelectPenPreset(dashedPreset.id);
                onSelectTool('pen');
                setOpenMenu(null);
              }
            }}
            className={cn(
              'relative inline-flex h-8 w-8 shrink-0 cursor-pointer flex-col items-center justify-center rounded-lg transition-all active:scale-95',
              activeTool === 'pen' && activePenType === 'dashed'
                ? smartDarkBoard
                  ? 'bg-slate-700 text-white ring-2 ring-sky-400'
                  : 'bg-[var(--bg-surface)] text-[var(--text-main)] ring-2 ring-[var(--accent-os)]'
                : iconBtnIdleClass,
            )}
          >
            <DashedPenIcon className="h-4 w-4" />
            <span
              style={{ borderColor: dashedDisplayColor }}
              className="mt-0.5 w-4 border-t-2 border-dashed"
            />
          </button>
        </div>

        <span aria-hidden="true" className={dividerClass} />

        {/* 3B. Bảng màu nhanh (6 chấm dạy học) + Nút mở rộng bảng màu (+) */}
        <div
          ref={colorAnchorRef}
          role="group"
          aria-label="Màu mực nhanh"
          className="relative flex shrink-0 items-center gap-0.5"
        >
          {QUICK_PEN_COLORS.map((swatch) => {
            const isSelected = normalizedActiveColor === swatch.hex.toLowerCase();
            const dotColor =
              !isHighlighterActive && smartDarkBoard
                ? mapColorForSmartDarkBoard(swatch.hex, true)
                : swatch.hex;
            return (
              <button
                key={swatch.hex}
                type="button"
                data-testid={`quick-color-${swatch.hex.slice(1).toLowerCase()}`}
                aria-pressed={isSelected}
                aria-label={`Chọn màu ${swatch.label}`}
                title={`Màu ${swatch.label}`}
                onClick={() => {
                  onUpdateActivePenPreset({ color: swatch.hex });
                  if (activeTool !== 'pen') onSelectTool('pen');
                  setOpenMenu(null);
                }}
                className={cn(
                  'inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full transition-transform hover:scale-110 active:scale-95',
                  isSelected
                    ? smartDarkBoard
                      ? 'bg-slate-700 ring-2 ring-sky-400'
                      : 'bg-[var(--bg-surface)] ring-2 ring-[var(--accent-os)]'
                    : smartDarkBoard
                      ? 'hover:bg-slate-700/60'
                      : 'hover:bg-[var(--bg-surface)]',
                )}
              >
                <span
                  style={{ backgroundColor: dotColor }}
                  className={cn(
                    'rounded-full border shadow-2xs transition-transform',
                    smartDarkBoard ? 'border-white/30' : 'border-black/20',
                    isSelected ? 'h-4 w-4' : 'h-3.5 w-3.5',
                  )}
                />
              </button>
            );
          })}

          {/* Nút bảng màu mở rộng (+ / color wheel) */}
          <button
            type="button"
            data-testid="ink-color-more-btn"
            aria-expanded={openMenu === 'color'}
            aria-label="Mở bảng màu mở rộng và chọn màu tùy ý"
            title="Bảng màu mở rộng (16 màu + chọn màu tùy ý)"
            onClick={() => setOpenMenu((prev) => (prev === 'color' ? null : 'color'))}
            style={{
              background:
                'conic-gradient(from 0deg, #EF4444, #F59E0B, #22C55E, #3B82F6, #8B5CF6, #EC4899, #EF4444)',
            }}
            className={cn(
              'ml-0.5 inline-flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-full p-[2px] transition-transform hover:scale-110 active:scale-95',
              openMenu === 'color' || isCustomColorActive
                ? smartDarkBoard
                  ? 'ring-2 ring-sky-400 ring-offset-1 ring-offset-[#1B222D]'
                  : 'ring-2 ring-[var(--accent-os)] ring-offset-1 ring-offset-[var(--bg-workspace)]'
                : '',
            )}
          >
            <span
              className={cn(
                'flex h-full w-full items-center justify-center rounded-full',
                smartDarkBoard
                  ? 'bg-[#1B222D] text-slate-100'
                  : 'bg-[var(--bg-workspace)] text-[var(--text-main)]',
              )}
              style={isCustomColorActive ? { backgroundColor: activeDisplayColor } : undefined}
            >
              <Plus
                className={cn(
                  'h-3 w-3 stroke-[2.5]',
                  isCustomColorActive && 'text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.7)]',
                )}
                aria-hidden="true"
              />
            </span>
          </button>

          {openMenu === 'color' && (
            <ToolbarPopoverAnchor anchorRef={colorAnchorRef} preferAlign="left">
              <div data-ink-toolbar-popover="true">
                <ExpandedColorPopover
                  color={activePenPreset.color}
                  isHighlighter={isHighlighterActive}
                  smartDarkBoard={smartDarkBoard}
                  onChange={(hex) => {
                    onUpdateActivePenPreset({ color: hex });
                    if (activeTool !== 'pen') onSelectTool('pen');
                  }}
                />
              </div>
            </ToolbarPopoverAnchor>
          )}
        </div>

        {/* 3C. Nút Cỡ ngòi trực quan (● 1.8px) */}
        <div ref={sizeAnchorRef} className="relative shrink-0">
          <button
            type="button"
            data-testid="ink-pen-size-btn"
            aria-expanded={openMenu === 'size'}
            aria-label={`Chọn cỡ ngòi bút hiện tại ${formatNibPx(activePenPreset.width)} pixel`}
            title={`Cỡ ngòi hiện tại: ${formatNibPx(activePenPreset.width)}px · Bấm để chỉnh preset, thanh trượt 1–24px & độ mượt`}
            onClick={() => setOpenMenu((prev) => (prev === 'size' ? null : 'size'))}
            className={cn(
              'inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border px-2 text-[11px] font-semibold tabular-nums transition-colors active:scale-95',
              openMenu === 'size'
                ? 'border-[var(--accent-os)] bg-[var(--accent-os)] text-white'
                : smartDarkBoard
                  ? 'border-slate-700/80 bg-slate-800/80 text-slate-100 hover:bg-slate-700'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-main)] hover:bg-[var(--bg-surface-hover)]',
            )}
          >
            <span className="flex h-3.5 w-3.5 items-center justify-center">
              <span
                style={{
                  width: nibDotPx,
                  height: nibDotPx,
                  backgroundColor: openMenu === 'size' ? '#FFFFFF' : activeDisplayColor,
                  opacity: isHighlighterActive ? 0.65 : 1,
                }}
                className="rounded-full shadow-2xs"
              />
            </span>
            <span className="font-mono">{formatNibPx(activePenPreset.width)}px</span>
          </button>

          {openMenu === 'size' && (
            <ToolbarPopoverAnchor anchorRef={sizeAnchorRef} preferAlign="left">
              <div data-ink-toolbar-popover="true">
                <PenSettingsPopover
                  preset={activePenPreset}
                  smartDarkBoard={smartDarkBoard}
                  onChange={onUpdateActivePenPreset}
                />
              </div>
            </ToolbarPopoverAnchor>
          )}
        </div>

        <span aria-hidden="true" className={dividerClass} />

        {/* 4. Công cụ Tẩy 2 chế độ (bấm lần 1 chọn tẩy, bấm lần 2 hoặc mũi tên mở popover) */}
        <div ref={eraserAnchorRef} className="relative flex shrink-0 items-center">
          <div
            className={cn(
              'inline-flex h-8 items-center rounded-lg transition-colors',
              activeTool === 'eraser' || openMenu === 'eraser'
                ? 'bg-[var(--accent-os)] text-white'
                : iconBtnIdleClass,
            )}
          >
            <button
              type="button"
              data-testid="ink-eraser-btn"
              aria-pressed={activeTool === 'eraser'}
              aria-label={
                eraserMode === 'stroke'
                  ? `Tẩy nguyên nét (${eraserSize}px) — bấm lần 2 để đổi chế độ tẩy`
                  : `Tẩy từng phần (${eraserSize}px) — bấm lần 2 để đổi chế độ tẩy`
              }
              title={
                eraserMode === 'stroke'
                  ? `Tẩy nguyên nét (${eraserSize}px) · Bấm lần 2 để đổi sang Tẩy từng phần / chỉnh kích thước`
                  : `Tẩy từng phần (${eraserSize}px) · Bấm lần 2 để đổi sang Tẩy nguyên nét / chỉnh kích thước`
              }
              onClick={() => {
                if (activeTool === 'eraser') {
                  setOpenMenu((prev) => (prev === 'eraser' ? null : 'eraser'));
                } else {
                  onSelectTool('eraser');
                  setOpenMenu(null);
                }
              }}
              className="inline-flex h-8 w-7 cursor-pointer items-center justify-center rounded-l-lg active:scale-95"
            >
              <Eraser className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              data-testid="ink-eraser-options-btn"
              aria-expanded={openMenu === 'eraser'}
              aria-label="Mở tùy chọn chế độ Tẩy và kích thước đầu tẩy"
              title="Chế độ Tẩy nguyên nét / Tẩy từng phần, cỡ tẩy & Xóa trang"
              onClick={() => setOpenMenu((prev) => (prev === 'eraser' ? null : 'eraser'))}
              className={cn(
                'inline-flex h-8 w-4 cursor-pointer items-center justify-center rounded-r-lg transition-colors',
                activeTool === 'eraser' || openMenu === 'eraser'
                  ? 'hover:bg-white/15'
                  : smartDarkBoard
                    ? 'hover:bg-slate-600/60'
                    : 'hover:bg-black/5',
              )}
            >
              <ChevronDown className="h-3 w-3 opacity-80" aria-hidden="true" />
            </button>
          </div>

          {openMenu === 'eraser' && (
            <ToolbarPopoverAnchor anchorRef={eraserAnchorRef} preferAlign="left">
              <div data-ink-toolbar-popover="true">
                <EraserModePopover
                  mode={eraserMode}
                  eraserSize={eraserSize}
                  smartDarkBoard={smartDarkBoard}
                  onChangeMode={(m: EraserMode) => {
                    onSelectEraserMode(m);
                    onSelectTool('eraser');
                  }}
                  onChangeSize={(sz: number) => {
                    onChangeEraserSize(sz);
                    onSelectTool('eraser');
                  }}
                  onClearPage={() => {
                    onClearActivePage();
                    setOpenMenu(null);
                  }}
                />
              </div>
            </ToolbarPopoverAnchor>
          )}
        </div>

        <button
          type="button"
          data-testid="ink-lasso-btn"
          aria-pressed={isLassoActive}
          aria-label="Khoanh chọn tự do Lasso (V)"
          title="Khoanh chọn tự do (Lasso Select · phím V)"
          onClick={() => {
            setOpenMenu(null);
            onSelectLassoTool();
          }}
          className={cn(
            'inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg transition-colors active:scale-95',
            isLassoActive ? 'bg-[var(--accent-os)] text-white' : iconBtnIdleClass,
          )}
        >
          <Lasso className="h-4 w-4" aria-hidden="true" />
        </button>

        {/* Slot sạch cho Chèn khoảng trống */}
        {spaceInsertSlot}

        <button
          type="button"
          data-testid="ink-laser-btn"
          aria-pressed={activeTool === 'laser'}
          aria-label="Bút Laser tự tan (Phím tắt L)"
          title="Bút Laser tự tan 1.2s (Phím tắt: L)"
          onClick={() => {
            setOpenMenu(null);
            onSelectTool(activeTool === 'laser' ? 'pen' : 'laser');
          }}
          className={cn(
            'inline-flex h-8 shrink-0 cursor-pointer items-center justify-center gap-1 rounded-lg px-2 text-xs font-semibold transition-colors active:scale-95',
            activeTool === 'laser'
              ? 'bg-[#EF4444] text-white'
              : smartDarkBoard
                ? 'text-slate-200 hover:bg-slate-700/70 hover:text-rose-300'
                : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[#DC2626]',
          )}
        >
          <Pointer className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="hidden xl:inline">Laser</span>
        </button>

        <span aria-hidden="true" className={dividerClass} />

        {/* 5. Lối vào nhanh 1 chạm Công thức Toán f(x) + Ngăn Σ Toán đầy đủ */}
        <button
          type="button"
          data-testid="ink-formula-btn"
          aria-pressed={activeMathPopover === 'formula'}
          aria-label="Chèn Công thức Toán KaTeX (Alt+F)"
          title="Chèn Công thức Toán KaTeX (Alt+F) — 1 chạm"
          onClick={() => {
            setOpenMenu(null);
            onOpenMathTool('formula');
          }}
          className={cn(
            'inline-flex h-8 shrink-0 cursor-pointer items-center gap-1 rounded-lg px-2 text-xs font-semibold transition-colors active:scale-95',
            activeMathPopover === 'formula'
              ? 'bg-[#6D28D9] text-white'
              : smartDarkBoard
                ? 'bg-violet-500/15 text-violet-200 hover:bg-violet-500/30'
                : 'bg-violet-50 text-[#6D28D9] hover:bg-violet-100 dark:bg-violet-500/15 dark:text-violet-300 dark:hover:bg-violet-500/25',
          )}
        >
          <span className="font-serif text-[13px] leading-none font-bold italic">f(x)</span>
          <span className="hidden 2xl:inline">Công thức</span>
        </button>

        <div ref={mathAnchorRef} className="relative shrink-0">
          <button
            type="button"
            data-testid="ink-math-menu-btn"
            aria-expanded={openMenu === 'math'}
            aria-label="Mở bộ công cụ Toán học"
            title="Bộ công cụ Toán học: Công thức KaTeX, Dựng hình, Đồ thị, 3D, Bảng biến thiên"
            onClick={() => setOpenMenu((prev) => (prev === 'math' ? null : 'math'))}
            className={cn(
              'inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg px-2.5 text-xs font-semibold transition-colors active:scale-95',
              isMathMenuHighlighted
                ? 'bg-[var(--accent-os)] text-white'
                : smartDarkBoard
                  ? 'bg-slate-800 text-slate-100 hover:bg-slate-700'
                  : 'bg-[var(--bg-surface)] text-[var(--text-main)] hover:bg-[var(--bg-surface-hover)]',
            )}
          >
            <Sigma className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Toán</span>
            <ChevronDown className="h-3 w-3 opacity-75" aria-hidden="true" />
          </button>

          {openMenu === 'math' && (
            <ToolbarPopoverAnchor anchorRef={mathAnchorRef} preferAlign="right">
              <div
                data-ink-toolbar-popover="true"
                data-testid="ink-math-menu-popover"
                className={cn(
                  'w-72 space-y-1 rounded-2xl border p-2 shadow-2xl',
                  smartDarkBoard
                    ? 'border-slate-700/80 bg-[#1B222D] text-slate-100'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-workspace)] text-[var(--text-main)]',
                )}
              >
                <p
                  className={cn(
                    'px-2.5 pt-1 pb-0.5 font-mono text-[10px] font-semibold tracking-wider uppercase',
                    smartDarkBoard ? 'text-slate-400' : 'text-[var(--text-muted)]',
                  )}
                >
                  Bộ công cụ Toán học
                </p>

                <button
                  type="button"
                  data-testid="ink-formula-menu-btn"
                  onClick={() => {
                    setOpenMenu(null);
                    onOpenMathTool('formula');
                  }}
                  className={cn(
                    'flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-semibold transition-colors',
                    activeMathPopover === 'formula'
                      ? 'bg-[#6D28D9] text-white'
                      : smartDarkBoard
                        ? 'hover:bg-slate-700/70'
                        : 'hover:bg-[var(--bg-surface)]',
                  )}
                >
                  <span className="flex items-center gap-2.5">
                    <Sigma
                      className={cn(
                        'h-4 w-4 shrink-0',
                        activeMathPopover === 'formula'
                          ? 'text-white'
                          : 'text-[#6D28D9] dark:text-violet-400',
                      )}
                      aria-hidden="true"
                    />
                    <span>Công thức Toán (KaTeX)</span>
                  </span>
                  <kbd className="rounded px-1.5 py-0.5 font-mono text-[10px] opacity-65">
                    Alt+F
                  </kbd>
                </button>

                <button
                  type="button"
                  data-testid="ink-geo-btn"
                  onClick={() => {
                    setOpenMenu(null);
                    onOpenMathTool('geo');
                  }}
                  className={cn(
                    'flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-semibold transition-colors',
                    activeTool === 'geo'
                      ? 'bg-[var(--accent-os)] text-white'
                      : smartDarkBoard
                        ? 'hover:bg-slate-700/70'
                        : 'hover:bg-[var(--bg-surface)]',
                  )}
                >
                  <span className="flex items-center gap-2.5">
                    <Compass className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Dựng hình động GeoGebra</span>
                  </span>
                  <kbd className="rounded px-1.5 py-0.5 font-mono text-[10px] opacity-65">
                    Alt+G
                  </kbd>
                </button>

                <button
                  type="button"
                  data-testid="ink-graph-btn"
                  onClick={() => {
                    setOpenMenu(null);
                    onOpenMathTool('graph');
                  }}
                  className={cn(
                    'flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-semibold transition-colors',
                    activeMathPopover === 'graph'
                      ? 'bg-[var(--accent-os)] text-white'
                      : smartDarkBoard
                        ? 'hover:bg-slate-700/70'
                        : 'hover:bg-[var(--bg-surface)]',
                  )}
                >
                  <span className="flex items-center gap-2.5">
                    <TrendingUp
                      className={cn(
                        'h-4 w-4 shrink-0',
                        activeMathPopover === 'graph'
                          ? 'text-white'
                          : 'text-[#1B5E4A] dark:text-emerald-400',
                      )}
                      aria-hidden="true"
                    />
                    <span>Đồ thị hàm số f(x)</span>
                  </span>
                  <kbd className="rounded px-1.5 py-0.5 font-mono text-[10px] opacity-65">
                    Alt+D
                  </kbd>
                </button>

                <button
                  type="button"
                  data-testid="ink-solid3d-btn"
                  onClick={() => {
                    setOpenMenu(null);
                    onOpenMathTool('solid3d');
                  }}
                  className={cn(
                    'flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-semibold transition-colors',
                    activeMathPopover === 'solid3d'
                      ? 'bg-[var(--accent-os)] text-white'
                      : smartDarkBoard
                        ? 'hover:bg-slate-700/70'
                        : 'hover:bg-[var(--bg-surface)]',
                  )}
                >
                  <span className="flex items-center gap-2.5">
                    <Box
                      className={cn(
                        'h-4 w-4 shrink-0',
                        activeMathPopover === 'solid3d'
                          ? 'text-white'
                          : 'text-[#1D4F6E] dark:text-sky-400',
                      )}
                      aria-hidden="true"
                    />
                    <span>Hình không gian 3D</span>
                  </span>
                  <kbd className="rounded px-1.5 py-0.5 font-mono text-[10px] opacity-65">
                    Alt+3
                  </kbd>
                </button>

                <button
                  type="button"
                  data-testid="ink-variation-btn"
                  onClick={() => {
                    setOpenMenu(null);
                    onOpenMathTool('variation');
                  }}
                  className={cn(
                    'flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-semibold transition-colors',
                    activeMathPopover === 'variation'
                      ? 'bg-[var(--accent-os)] text-white'
                      : smartDarkBoard
                        ? 'hover:bg-slate-700/70'
                        : 'hover:bg-[var(--bg-surface)]',
                  )}
                >
                  <span className="flex items-center gap-2.5">
                    <Table2
                      className={cn(
                        'h-4 w-4 shrink-0',
                        activeMathPopover === 'variation'
                          ? 'text-white'
                          : 'text-[#8C5828] dark:text-amber-400',
                      )}
                      aria-hidden="true"
                    />
                    <span>Bảng biến thiên / Xét dấu</span>
                  </span>
                  <kbd className="rounded px-1.5 py-0.5 font-mono text-[10px] opacity-65">
                    Alt+B
                  </kbd>
                </button>

                <button
                  type="button"
                  data-testid="ink-algebra-btn"
                  onClick={() => {
                    setOpenMenu(null);
                    onOpenMathTool('algebra');
                  }}
                  className={cn(
                    'flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-semibold transition-colors',
                    activeMathPopover === 'algebra'
                      ? 'bg-[var(--accent-os)] text-white'
                      : smartDarkBoard
                        ? 'hover:bg-slate-700/70'
                        : 'hover:bg-[var(--bg-surface)]',
                  )}
                >
                  <span className="flex items-center gap-2.5">
                    <GitBranch
                      className={cn(
                        'h-4 w-4 shrink-0',
                        activeMathPopover === 'algebra'
                          ? 'text-white'
                          : 'text-[#0F766E] dark:text-teal-400',
                      )}
                      aria-hidden="true"
                    />
                    <span>Biểu đồ Đại số & Affine</span>
                  </span>
                  <kbd className="rounded px-1.5 py-0.5 font-mono text-[10px] opacity-65">
                    Alt+A
                  </kbd>
                </button>

                <div
                  className={cn(
                    'my-1 border-t',
                    smartDarkBoard ? 'border-slate-700/80' : 'border-[var(--border-hairline)]',
                  )}
                />

                <button
                  type="button"
                  data-testid="ink-shapes-btn"
                  onClick={() => {
                    setOpenMenu(null);
                    onOpenMathTool('shapes');
                  }}
                  className={cn(
                    'flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-medium transition-colors',
                    activeMathPopover === 'shapes'
                      ? 'bg-[var(--accent-os)] text-white'
                      : smartDarkBoard
                        ? 'hover:bg-slate-700/70'
                        : 'hover:bg-[var(--bg-surface)]',
                  )}
                >
                  <span className="flex items-center gap-2.5">
                    <Shapes className="h-4 w-4 shrink-0 opacity-80" aria-hidden="true" />
                    <span>Hình 2D, Nét đứt & Vectơ</span>
                  </span>
                  <kbd className="rounded px-1.5 py-0.5 font-mono text-[10px] opacity-65">
                    Alt+H
                  </kbd>
                </button>

                <button
                  type="button"
                  data-testid="ink-ruler-toggle"
                  onClick={() => {
                    setOpenMenu(null);
                    onOpenMathTool('ruler');
                  }}
                  className={cn(
                    'flex w-full cursor-pointer items-center justify-between rounded-xl px-2.5 py-2 text-left text-xs font-medium transition-colors',
                    smartDarkBoard ? 'hover:bg-slate-700/70' : 'hover:bg-[var(--bg-surface)]',
                  )}
                >
                  <span className="flex items-center gap-2.5">
                    <Ruler className="h-4 w-4 shrink-0 opacity-80" aria-hidden="true" />
                    <span>Thước kẻ thẳng</span>
                  </span>
                  <span
                    className={cn(
                      'rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold',
                      rulerVisible
                        ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-300'
                        : 'opacity-65',
                    )}
                  >
                    {rulerVisible ? 'BẬT' : 'TẮT'}
                  </span>
                </button>

                <button
                  type="button"
                  data-testid="ink-curtain-toggle"
                  onClick={() => {
                    setOpenMenu(null);
                    onOpenMathTool('curtain');
                  }}
                  className={cn(
                    'flex w-full cursor-pointer items-center justify-between rounded-xl px-2.5 py-2 text-left text-xs font-medium transition-colors',
                    smartDarkBoard ? 'hover:bg-slate-700/70' : 'hover:bg-[var(--bg-surface)]',
                  )}
                >
                  <span className="flex items-center gap-2.5">
                    <EyeOff className="h-4 w-4 shrink-0 opacity-80" aria-hidden="true" />
                    <span>Màn che bài giảng</span>
                  </span>
                  <span
                    className={cn(
                      'rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold',
                      curtainActive
                        ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-300'
                        : 'opacity-65',
                    )}
                  >
                    {curtainActive ? 'BẬT' : 'Alt+R'}
                  </span>
                </button>
              </div>
            </ToolbarPopoverAnchor>
          )}
        </div>

        <span aria-hidden="true" className={dividerClass} />

        {/* Toàn màn hình viết (Zen Mode) */}
        <button
          type="button"
          data-testid="ink-zen-btn"
          aria-pressed={isZenMode}
          aria-label={isZenMode ? 'Thoát toàn màn hình viết' : 'Bật toàn màn hình viết (Zen Mode)'}
          title={
            isZenMode
              ? 'Thoát chế độ toàn màn hình viết'
              : 'Toàn màn hình viết (ẩn thanh điều hướng ngoài)'
          }
          onClick={() => {
            setOpenMenu(null);
            onToggleZenMode();
          }}
          className={cn(
            'inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg transition-colors active:scale-95',
            isZenMode ? 'bg-[var(--accent-os)] text-white' : iconBtnIdleClass,
          )}
        >
          {isZenMode ? (
            <Minimize2 className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Maximize2 className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
      </div>
    </div>
  );
};

export interface TeachStudioBarProps {
  readonly notebookTitle: string;
  readonly pageIndex: number;
  readonly pageCount: number;
  readonly pageWidth: number;
  readonly pageHeight: number;
  readonly activePage: InkPage;
  readonly mainCanvasRef: RefObject<HTMLCanvasElement | null>;
  readonly laserCanvasRef: RefObject<HTMLCanvasElement | null>;
  readonly penPresets: readonly PenPreset[];
  readonly activePenPresetId: string;
  readonly activeTool: InkActiveTool;
  readonly canUndo: boolean;
  readonly onSelectPen: (presetId: string) => void;
  readonly onSelectTool: (tool: InkActiveTool) => void;
  readonly onOpenFormulaPad: () => void;
  readonly onUndo: () => void;
  readonly onSelectPage: (index: number) => void;
  readonly onAddPage: () => void;
  readonly onExitTeachMode: () => void;
}

export const TeachStudioBar: FC<TeachStudioBarProps> = ({
  notebookTitle,
  pageIndex,
  pageCount,
  pageWidth,
  pageHeight,
  activePage,
  mainCanvasRef,
  laserCanvasRef,
  penPresets,
  activePenPresetId,
  activeTool,
  canUndo,
  onSelectPen,
  onSelectTool,
  onOpenFormulaPad,
  onUndo,
  onSelectPage,
  onAddPage,
  onExitTeachMode,
}) => {
  // Đồng hồ bấm giờ Tập giảng (15 phút vi giảng / 45 phút tiết chuẩn)
  const [targetMinutes, setTargetMinutes] = useState<15 | 45>(15);
  const [timerRunning, setTimerRunning] = useState(true);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  // Trạng thái Ghi hình bài giảng Offline (.webm)
  const [withMic, setWithMic] = useState(true);
  const [recordingState, setRecordingState] = useState<'idle' | 'recording' | 'paused'>('idle');
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const activePageRef = useRef<InkPage>(activePage);
  useEffect(() => {
    activePageRef.current = activePage;
  }, [activePage]);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const composeIntervalRef = useRef<number | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const canvasStreamRef = useRef<MediaStream | null>(null);

  // Nhịp đếm giờ tập giảng 1Hz
  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  // Nhịp đếm thời lượng video đang ghi
  useEffect(() => {
    if (recordingState !== 'recording') return;
    const id = window.setInterval(() => {
      setRecordSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [recordingState]);

  const cleanupRecordingResources = useCallback(() => {
    if (composeIntervalRef.current !== null) {
      window.clearInterval(composeIntervalRef.current);
      composeIntervalRef.current = null;
    }
    if (micStreamRef.current) {
      for (const track of micStreamRef.current.getTracks()) {
        track.stop();
      }
      micStreamRef.current = null;
    }
    if (canvasStreamRef.current) {
      for (const track of canvasStreamRef.current.getTracks()) {
        track.stop();
      }
      canvasStreamRef.current = null;
    }
    recorderRef.current = null;
  }, []);

  useEffect(() => {
    return () => {
      cleanupRecordingResources();
    };
  }, [cleanupRecordingResources]);

  const handleStartRecording = async () => {
    setStatusMessage(null);
    const mainCanvas = mainCanvasRef.current;
    if (!mainCanvas || typeof MediaRecorder === 'undefined') {
      setStatusMessage('Trình duyệt hiện tại chưa hỗ trợ ghi hình bài giảng Offline (.webm).');
      return;
    }

    const composite = document.createElement('canvas');
    composite.width = pageWidth;
    composite.height = pageHeight;
    const compCtx = composite.getContext('2d');

    const compositeWithCapture = composite as HTMLCanvasElement & {
      captureStream?: (frameRate?: number) => MediaStream;
    };

    if (!compCtx || typeof compositeWithCapture.captureStream !== 'function') {
      setStatusMessage('Trình duyệt hiện tại chưa hỗ trợ trích xuất luồng hình từ bảng viết.');
      return;
    }

    const drawCompositeFrame = () => {
      const srcMain = mainCanvasRef.current;
      const srcLaser = laserCanvasRef.current;
      compCtx.fillStyle = '#FCFBF7';
      compCtx.fillRect(0, 0, pageWidth, pageHeight);
      if (srcMain && srcMain.width > 0 && srcMain.height > 0) {
        compCtx.drawImage(srcMain, 0, 0, pageWidth, pageHeight);
      }
      for (const txt of activePageRef.current.texts) {
        drawFormattedMathTextOnCanvas(compCtx, txt);
      }
      if (srcLaser && srcLaser.width > 0 && srcLaser.height > 0) {
        compCtx.drawImage(srcLaser, 0, 0, pageWidth, pageHeight);
      }
    };

    drawCompositeFrame();
    const videoStream = compositeWithCapture.captureStream(30);
    canvasStreamRef.current = videoStream;

    const combinedTracks: MediaStreamTrack[] = [...videoStream.getVideoTracks()];

    if (withMic && typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia) {
      try {
        const audioStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        micStreamRef.current = audioStream;
        combinedTracks.push(...audioStream.getAudioTracks());
      } catch {
        setStatusMessage('Không truy cập được Micro — đang ghi hình bảng viết không âm thanh.');
      }
    }

    const combinedStream = new MediaStream(combinedTracks);
    const mimeType = pickSupportedRecorderMimeType();
    let recorder: MediaRecorder;
    try {
      recorder = mimeType
        ? new MediaRecorder(combinedStream, { mimeType })
        : new MediaRecorder(combinedStream);
    } catch {
      cleanupRecordingResources();
      setStatusMessage('Không khởi tạo được bộ ghi hình bài giảng trên thiết bị này.');
      return;
    }

    chunksRef.current = [];
    recorder.ondataavailable = (ev: BlobEvent) => {
      if (ev.data && ev.data.size > 0) {
        chunksRef.current.push(ev.data);
      }
    };

    recorder.onstop = () => {
      const recordedChunks = chunksRef.current;
      chunksRef.current = [];
      const finalMime = recorder.mimeType || mimeType || 'video/webm';
      if (recordedChunks.length > 0) {
        const blob = new Blob(recordedChunks, { type: finalMime });
        const url = URL.createObjectURL(blob);
        const safeName =
          notebookTitle.toLowerCase().replace(/[^a-z0-9]+/gi, '-') || 'bai-giang-toan';
        const a = document.createElement('a');
        a.href = url;
        a.download = `${safeName}-tap-giang.webm`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 4000);
        setStatusMessage('Đã tải video bài giảng (.webm) về máy tính!');
      }
      cleanupRecordingResources();
      setRecordingState('idle');
    };

    composeIntervalRef.current = window.setInterval(drawCompositeFrame, 33);
    recorderRef.current = recorder;
    setRecordSeconds(0);
    setRecordingState('recording');
    recorder.start(500);
  };

  const handleTogglePauseRecording = () => {
    const rec = recorderRef.current;
    if (!rec) return;
    if (rec.state === 'recording') {
      rec.pause();
      setRecordingState('paused');
    } else if (rec.state === 'paused') {
      rec.resume();
      setRecordingState('recording');
    }
  };

  const handleStopRecording = () => {
    const rec = recorderRef.current;
    if (!rec) {
      cleanupRecordingResources();
      setRecordingState('idle');
      return;
    }
    if (rec.state !== 'inactive') {
      rec.stop();
    } else {
      cleanupRecordingResources();
      setRecordingState('idle');
    }
  };

  const handleExit = () => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    } else {
      cleanupRecordingResources();
    }
    onExitTeachMode();
  };

  const isOverTime = elapsedSeconds >= targetMinutes * 60;
  const quickPens = penPresets.slice(0, 4);

  return (
    <div
      data-testid="ink-teach-studio-bar"
      className="relative z-30 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] bg-[#132923] px-3 py-2 text-white shadow-md print:hidden"
    >
      {/* TRÁI: Huy hiệu Tập giảng + Đồng hồ bấm giờ tiết dạy */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/12 px-2.5 py-1 text-xs font-semibold tracking-wide text-emerald-200">
          <Presentation className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Tập giảng</span>
        </span>

        <div className="flex items-center gap-1 rounded-lg border border-white/15 bg-white/8 px-2 py-1 text-xs">
          <Timer
            className={cn('h-3.5 w-3.5', isOverTime ? 'text-amber-300' : 'text-emerald-300')}
            aria-hidden="true"
          />
          <span
            data-testid="teach-timer-readout"
            className={cn(
              'font-mono text-xs font-bold tabular-nums',
              isOverTime ? 'text-amber-300' : 'text-white',
            )}
          >
            {formatClock(elapsedSeconds)}
          </span>
          <button
            type="button"
            onClick={() => setTargetMinutes((m) => (m === 15 ? 45 : 15))}
            title="Đổi mốc thời lượng tập giảng (15 phút vi giảng / 45 phút tiết chuẩn)"
            className="cursor-pointer rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px] text-white/80 hover:bg-white/20"
          >
            /{targetMinutes}p
          </button>
          <button
            type="button"
            onClick={() => setTimerRunning((r) => !r)}
            aria-label={timerRunning ? 'Tạm dừng đồng hồ giảng' : 'Tiếp tục đồng hồ giảng'}
            className="inline-flex h-5 w-5 cursor-pointer items-center justify-center rounded hover:bg-white/15"
          >
            {timerRunning ? (
              <Pause className="h-3 w-3" aria-hidden="true" />
            ) : (
              <Play className="h-3 w-3" aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setElapsedSeconds(0)}
            aria-label="Đặt lại đồng hồ giảng"
            title="Đặt lại 00:00"
            className="inline-flex h-5 w-5 cursor-pointer items-center justify-center rounded hover:bg-white/15"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* GIỮA: Phấn / Bút nhanh · Laser · Công thức · Dựng hình · Tẩy · Lật trang bảng */}
      <div className="flex flex-wrap items-center gap-1.5">
        <div className="flex items-center gap-1 rounded-full border border-white/15 bg-white/10 px-2 py-0.5">
          {quickPens.map((preset) => {
            const active = activeTool === 'pen' && activePenPresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onSelectPen(preset.id)}
                aria-label={`Bút giảng ${preset.id}`}
                className={cn(
                  'flex h-6 w-6 cursor-pointer items-center justify-center rounded-full transition-transform',
                  active ? 'scale-110 ring-2 ring-emerald-300' : 'opacity-85 hover:scale-105',
                )}
              >
                <span
                  style={{ backgroundColor: preset.color }}
                  className="h-3.5 w-3.5 rounded-full border border-white/60"
                />
              </button>
            );
          })}
        </div>

        <button
          type="button"
          data-testid="teach-laser-btn"
          onClick={() => onSelectTool(activeTool === 'laser' ? 'pen' : 'laser')}
          title="Bút Laser tự tan (Phím tắt: L — tự mờ sau 1.2s)"
          className={cn(
            'inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg border px-2 text-xs font-medium transition-colors',
            activeTool === 'laser'
              ? 'border-red-400 bg-red-600 text-white'
              : 'border-white/15 bg-white/8 text-white/90 hover:bg-white/16',
          )}
        >
          <Pointer className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="hidden lg:inline">Laser</span>
        </button>

        <button
          type="button"
          onClick={onOpenFormulaPad}
          title="Chèn công thức toán KaTeX"
          className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg border border-white/15 bg-white/8 px-2 text-xs font-medium text-white/90 hover:bg-white/16"
        >
          <Sigma className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="hidden xl:inline">Công thức</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectTool(activeTool === 'geo' ? 'pen' : 'geo')}
          title="Bật/tắt thanh Dựng hình động GeoGebra"
          className={cn(
            'inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg border px-2 text-xs font-medium transition-colors',
            activeTool === 'geo'
              ? 'border-blue-300 bg-blue-600 text-white'
              : 'border-white/15 bg-white/8 text-white/90 hover:bg-white/16',
          )}
        >
          <Compass className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="hidden xl:inline">Dựng hình</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectTool('eraser')}
          aria-label="Tẩy bảng"
          className={cn(
            'inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border transition-colors',
            activeTool === 'eraser'
              ? 'border-emerald-300 bg-emerald-600 text-white'
              : 'border-white/15 bg-white/8 text-white/90 hover:bg-white/16',
          )}
        >
          <Eraser className="h-3.5 w-3.5" aria-hidden="true" />
        </button>

        <button
          type="button"
          disabled={!canUndo}
          onClick={onUndo}
          aria-label="Hoàn tác nét vừa viết"
          className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-white/15 bg-white/8 text-white/90 hover:bg-white/16 disabled:opacity-35"
        >
          <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
        </button>

        {/* Bộ lật trang bảng */}
        <div className="flex items-center gap-1 rounded-lg border border-white/15 bg-white/8 px-1.5 py-0.5 text-xs">
          <button
            type="button"
            data-testid="teach-prev-page"
            disabled={pageIndex <= 0}
            onClick={() => onSelectPage(pageIndex - 1)}
            aria-label="Trang trước"
            className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded hover:bg-white/15 disabled:opacity-35"
          >
            <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <span
            data-testid="teach-page-indicator"
            className="px-1 font-mono text-[11px] font-semibold tabular-nums"
          >
            Trang {pageIndex + 1}/{pageCount}
          </span>
          <button
            type="button"
            data-testid="teach-next-page"
            disabled={pageIndex >= pageCount - 1}
            onClick={() => onSelectPage(pageIndex + 1)}
            aria-label="Trang tiếp theo"
            className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded hover:bg-white/15 disabled:opacity-35"
          >
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            data-testid="teach-add-page"
            onClick={onAddPage}
            title="Thêm trang bảng mới"
            aria-label="Thêm trang bảng mới"
            className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded bg-white/12 hover:bg-white/22"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* PHẢI: Ghi hình bài giảng Offline (.webm) + Thoát chế độ Tập giảng */}
      <div className="flex flex-wrap items-center gap-1.5">
        {recordingState === 'idle' ? (
          <>
            <button
              type="button"
              data-testid="teach-mic-toggle"
              onClick={() => setWithMic((m) => !m)}
              aria-pressed={withMic}
              title={
                withMic ? 'Đang bật thu âm Micro giảng bài' : 'Đang tắt Micro (chỉ ghi hình bảng)'
              }
              className={cn(
                'inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg border px-2 text-[11px] font-medium transition-colors',
                withMic
                  ? 'border-emerald-300/40 bg-emerald-500/20 text-emerald-100'
                  : 'border-white/15 bg-white/8 text-white/70',
              )}
            >
              {withMic ? (
                <Mic className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <MicOff className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span className="hidden sm:inline">{withMic ? 'Có Mic' : 'Tắt Mic'}</span>
            </button>

            <button
              type="button"
              data-testid="teach-record-start"
              onClick={() => void handleStartRecording()}
              className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-lg bg-[#DC2626] px-2.5 text-xs font-semibold text-white shadow-xs transition-transform hover:bg-[#EF4444] active:scale-[0.98]"
            >
              <Circle className="h-2.5 w-2.5 fill-current" aria-hidden="true" />
              <span>Ghi bài giảng</span>
            </button>
          </>
        ) : (
          <div className="flex items-center gap-1.5 rounded-lg border border-red-400/50 bg-red-950/60 px-2 py-0.5">
            <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-red-200 tabular-nums">
              <span
                className={cn(
                  'h-2 w-2 rounded-full bg-red-400',
                  recordingState === 'recording' && 'animate-pulse',
                )}
              />
              <span>
                {recordingState === 'paused' ? 'TẠM DỪNG' : 'REC'} {formatClock(recordSeconds)}
              </span>
            </span>

            <button
              type="button"
              data-testid="teach-record-pause"
              onClick={handleTogglePauseRecording}
              className="cursor-pointer rounded bg-white/12 px-2 py-0.5 text-[11px] font-medium hover:bg-white/22"
            >
              {recordingState === 'paused' ? 'Tiếp tục' : 'Tạm dừng'}
            </button>

            <button
              type="button"
              data-testid="teach-record-stop"
              onClick={handleStopRecording}
              className="inline-flex cursor-pointer items-center gap-1 rounded bg-white px-2 py-0.5 text-[11px] font-bold text-[#991B1B] hover:bg-red-50"
            >
              <Square className="h-2.5 w-2.5 fill-current" aria-hidden="true" />
              <span>Lưu .webm</span>
            </button>
          </div>
        )}

        <button
          type="button"
          data-testid="teach-exit-btn"
          onClick={handleExit}
          title="Thoát chế độ Tập giảng về Bảng viết đầy đủ"
          className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg border border-white/20 bg-white/10 px-2.5 text-xs font-medium text-white hover:bg-white/20"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Thoát</span>
        </button>
      </div>

      {statusMessage && (
        <div
          role="status"
          data-testid="teach-status-banner"
          className="flex w-full items-center justify-between rounded-lg bg-white/10 px-2.5 py-1 text-[11px] text-emerald-100"
        >
          <span>{statusMessage}</span>
          <button
            type="button"
            onClick={() => setStatusMessage(null)}
            className="ml-2 cursor-pointer text-white/75 hover:text-white"
          >
            Đóng
          </button>
        </div>
      )}
    </div>
  );
};

export default TeachStudioBar;
