import {
  Box,
  ChevronDown,
  Compass,
  Eraser,
  EyeOff,
  GitBranch,
  Hand,
  Highlighter,
  Keyboard,
  Lasso,
  Maximize2,
  Menu,
  Minimize2,
  Moon,
  MousePointer2,
  PenTool,
  Plus,
  Pointer,
  Redo2,
  Ruler,
  Shapes,
  Sigma,
  SquareDashed,
  Sun,
  Table2,
  TrendingUp,
  Undo2,
} from 'lucide-react';
import { type FC, type ReactNode, useEffect, useRef, useState } from 'react';
import {
  DEFAULT_PEN_PRESETS,
  mapColorForSmartDarkBoard,
  type EraserMode,
  type InkActiveTool,
  type InkRecognitionMode,
  type PenPreset,
  type SelectionMode,
} from '@/features/math-ink';
import { cn } from '@/shared/lib/cn';
import {
  EraserModePopover,
  ExpandedColorPopover,
  PenSettingsPopover,
  SelectionModePopover,
} from './InkToolbarPopovers';
import { ToolbarPopoverAnchor } from './ToolbarPopoverAnchor';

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
  readonly inkMode?: InkRecognitionMode;
  readonly onChangeInkMode?: (mode: InkRecognitionMode) => void;
  readonly activeTool: InkActiveTool;
  readonly selectionMode: SelectionMode;
  readonly eraserMode: EraserMode;
  readonly eraserSize: number;
  readonly onSelectTool: (tool: InkActiveTool) => void;
  readonly onSelectLassoTool: () => void;
  readonly onSelectSelectionMode?: (mode: SelectionMode) => void;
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
  readonly onToggleSmartDarkBoard?: () => void;
  readonly onOpenShortcutGuide?: () => void;
  /** Slot dành cho công cụ Chèn / thu khoảng trống (PdfSlice) */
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

const QUICK_HIGHLIGHTER_COLORS: readonly { readonly hex: string; readonly label: string }[] = [
  { hex: '#FACC15', label: 'Vàng chanh' },
  { hex: '#4ADE80', label: 'Xanh lá neon' },
  { hex: '#F472B6', label: 'Hồng phấn' },
  { hex: '#38BDF8', label: 'Xanh ngọc' },
  { hex: '#FB923C', label: 'Cam sáng' },
  { hex: '#C084FC', label: 'Tím pastel' },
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
 * Thanh công cụ nổi 1 tầng (`min-h-11`, bo góc 12px, `shadow-md`),
 * căn giữa sát mép trên `top-2`, ẩn thanh cuộn hệ thống để không cắt viền chọn nút.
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
  inkMode = 'ink',
  onChangeInkMode,
  activeTool,
  selectionMode,
  eraserMode,
  eraserSize,
  onSelectTool,
  onSelectLassoTool,
  onSelectSelectionMode,
  onSelectEraserMode,
  onChangeEraserSize,
  onClearActivePage,
  onOpenMathTool,
  activeMathPopover = null,
  rulerVisible,
  curtainActive = false,
  isZenMode,
  onToggleZenMode,
  onToggleSmartDarkBoard,
  onOpenShortcutGuide,
  spaceInsertSlot,
  smartDarkBoard = false,
}) => {
  const [openMenu, setOpenMenu] = useState<null | 'color' | 'size' | 'eraser' | 'select' | 'math'>(
    null,
  );
  const [recentColors, setRecentColors] = useState<readonly string[]>([]);
  const colorAnchorRef = useRef<HTMLDivElement>(null);
  const sizeAnchorRef = useRef<HTMLDivElement>(null);
  const eraserAnchorRef = useRef<HTMLDivElement>(null);
  const selectAnchorRef = useRef<HTMLDivElement>(null);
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
        selectAnchorRef.current?.contains(target) ||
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
  const activeQuickColors = isHighlighterActive ? QUICK_HIGHLIGHTER_COLORS : QUICK_PEN_COLORS;
  const normalizedActiveColor = activePenPreset.color.trim().toLowerCase();
  const isCustomColorActive = !activeQuickColors.some(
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

  const isSelectionActive = activeTool === 'select';
  const isRectSelection = selectionMode === 'rect';
  const isMathMenuHighlighted =
    openMenu === 'math' ||
    activeTool === 'geo' ||
    curtainActive ||
    (activeMathPopover !== null && activeMathPopover !== 'formula');

  const handlePickExtendedColor = (hex: string) => {
    const normalized = hex.trim().toUpperCase();
    onUpdateActivePenPreset({ color: hex });
    if (activeTool !== 'pen') onSelectTool('pen');
    setRecentColors((prev) =>
      [normalized, ...prev.filter((c) => c.toLowerCase() !== normalized.toLowerCase())].slice(0, 6),
    );
  };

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
          'os-scrollbar-none pointer-events-auto flex min-h-11 items-center gap-1 overflow-x-auto overflow-y-hidden rounded-xl border px-2 py-1 shadow-md backdrop-blur-md transition-colors',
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

        {/* 3A. Nhóm Loại bút 1 chạm: Bút mực (1/P) · Bút dạ quang (2) · Bút nét đứt (3) */}
        <div role="group" aria-label="Loại bút viết" className="flex shrink-0 items-center gap-0.5">
          {/* Bút mực */}
          <button
            type="button"
            data-testid="pen-type-ink"
            aria-pressed={activeTool === 'pen' && activePenType === 'ink'}
            aria-label={`Bút mực (${formatNibPx(inkPreset.width)}px) — phím 1 hoặc P`}
            title={`Bút mực (${formatNibPx(inkPreset.width)}px) · Phím tắt: 1 hoặc P`}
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
            aria-label={`Bút dạ quang (${formatNibPx(highlighterPreset.width)}px) — phím 2`}
            title={`Bút dạ quang (${formatNibPx(highlighterPreset.width)}px) · Tô sáng dưới mực · Phím tắt: 2`}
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
            aria-label={`Bút nét đứt (${formatNibPx(dashedPreset.width)}px) — phím 3`}
            title={`Bút nét đứt (${formatNibPx(dashedPreset.width)}px) · Đường phụ hình học · Phím tắt: 3`}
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

        {/* 3B. Bảng màu nhanh thích ứng theo loại bút (Mực ↔ Dạ quang) + Nút bảng màu mở rộng (+) */}
        <div
          ref={colorAnchorRef}
          role="group"
          aria-label={isHighlighterActive ? 'Màu dạ quang nhanh' : 'Màu mực nhanh'}
          className="relative flex shrink-0 items-center gap-0.5"
        >
          {activeQuickColors.map((swatch) => {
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
            title="Bảng màu mở rộng & chọn màu tùy ý"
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
              <ExpandedColorPopover
                color={activePenPreset.color}
                isHighlighter={isHighlighterActive}
                smartDarkBoard={smartDarkBoard}
                recentColors={recentColors}
                onChange={handlePickExtendedColor}
              />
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
            title={`Cỡ ngòi: ${formatNibPx(activePenPreset.width)}px · Chỉnh cỡ ([ / ]), độ mượt & tự nắn nét`}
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
                  opacity: openMenu === 'size' ? 1 : isHighlighterActive ? 0.8 : 1,
                }}
                className="rounded-full shadow-2xs"
              />
            </span>
            <span className="font-mono">{formatNibPx(activePenPreset.width)}px</span>
            {inkMode !== 'ink' && (
              <span
                title={inkMode === 'line' ? 'Đang bật Tự nắn thẳng' : 'Đang bật Tự nắn hình'}
                className={cn(
                  'h-1.5 w-1.5 rounded-full',
                  openMenu === 'size' ? 'bg-amber-300' : 'bg-[var(--accent-os)]',
                )}
              />
            )}
          </button>

          {openMenu === 'size' && (
            <ToolbarPopoverAnchor anchorRef={sizeAnchorRef} preferAlign="left">
              <PenSettingsPopover
                preset={activePenPreset}
                smartDarkBoard={smartDarkBoard}
                inkMode={inkMode}
                onChangeInkMode={onChangeInkMode}
                onSelectPenStyle={(style) => {
                  if (style === 'highlighter') {
                    onSelectPenPreset(highlighterPreset.id);
                  } else if (style === 'dashed') {
                    onSelectPenPreset(dashedPreset.id);
                  } else {
                    onSelectPenPreset(inkPreset.id);
                    onUpdateActivePenPreset({ penKind: style, lineStyle: 'solid' });
                  }
                  onSelectTool('pen');
                }}
                onChange={onUpdateActivePenPreset}
              />
            </ToolbarPopoverAnchor>
          )}
        </div>

        <span aria-hidden="true" className={dividerClass} />

        {/* 4. Công cụ Tẩy 2 chế độ (phím E; hiển thị cỡ tẩy & chế độ khi kích hoạt) */}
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
                  ? `Tẩy nguyên nét (${eraserSize}px) — phím E`
                  : `Tẩy từng phần (${eraserSize}px) — phím E`
              }
              title={
                eraserMode === 'stroke'
                  ? `Tẩy nguyên nét (${eraserSize}px) · Phím E (bấm lại để đảo chế độ)`
                  : `Tẩy từng phần (${eraserSize}px) · Phím E (bấm lại để đảo chế độ)`
              }
              onClick={() => {
                if (activeTool === 'eraser') {
                  setOpenMenu((prev) => (prev === 'eraser' ? null : 'eraser'));
                } else {
                  onSelectTool('eraser');
                  setOpenMenu(null);
                }
              }}
              className="inline-flex h-8 cursor-pointer items-center justify-center gap-1 rounded-l-lg px-1.5 active:scale-95"
            >
              <Eraser className="h-4 w-4 shrink-0" aria-hidden="true" />
              {activeTool === 'eraser' && (
                <span className="font-mono text-[10px] font-semibold tabular-nums">
                  {eraserMode === 'stroke' ? 'Nét' : `${eraserSize}px`}
                </span>
              )}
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
            </ToolbarPopoverAnchor>
          )}
        </div>

        {/* Công cụ Chọn đối tượng (Con trỏ chuẩn · phím V) + Khoanh tự do Lasso */}
        {onSelectSelectionMode && (
          <button
            type="button"
            data-testid="ink-select-pointer-btn"
            aria-pressed={isSelectionActive && isRectSelection}
            aria-label="Chọn & di chuyển đối tượng (Phím tắt V)"
            title="Chọn lại, kéo di chuyển, đổi kích thước & sửa hình đã chèn (Phím tắt: V)"
            onClick={() => {
              setOpenMenu(null);
              onSelectSelectionMode('rect');
            }}
            className={cn(
              'inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg transition-colors active:scale-95',
              isSelectionActive && isRectSelection
                ? 'bg-[var(--accent-os)] text-white'
                : iconBtnIdleClass,
            )}
          >
            <MousePointer2 className="h-4 w-4" aria-hidden="true" />
          </button>
        )}

        {/* Công cụ Chọn vùng (Khoanh tự do Lasso ↔ Khung chữ nhật Rect) */}
        <div ref={selectAnchorRef} className="relative flex shrink-0 items-center">
          <div
            className={cn(
              'inline-flex h-8 items-center rounded-lg transition-colors',
              (isSelectionActive && !isRectSelection) || openMenu === 'select'
                ? 'bg-[var(--accent-os)] text-white'
                : iconBtnIdleClass,
            )}
          >
            <button
              type="button"
              data-testid="ink-lasso-btn"
              aria-pressed={isSelectionActive}
              aria-label={
                isRectSelection ? 'Chọn khung chữ nhật (V)' : 'Khoanh chọn tự do Lasso (V)'
              }
              title={
                isRectSelection
                  ? 'Khoanh chọn tự do Lasso · Bấm đơn lên hình để chọn nhanh'
                  : 'Khoanh chọn tự do Lasso (bấm đơn lên hình để chọn nhanh)'
              }
              onClick={() => {
                if (isSelectionActive && !isRectSelection && onSelectSelectionMode) {
                  setOpenMenu((prev) => (prev === 'select' ? null : 'select'));
                } else {
                  setOpenMenu(null);
                  if (onSelectSelectionMode) {
                    onSelectSelectionMode('lasso');
                  } else {
                    onSelectLassoTool();
                  }
                }
              }}
              className="inline-flex h-8 w-7 cursor-pointer items-center justify-center rounded-l-lg active:scale-95"
            >
              {isRectSelection ? (
                <SquareDashed className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Lasso className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
            {onSelectSelectionMode && (
              <button
                type="button"
                data-testid="ink-selection-options-btn"
                aria-expanded={openMenu === 'select'}
                aria-label="Đổi chế độ chọn Lasso hoặc Khung chữ nhật"
                title="Đổi giữa Khoanh tự do (Lasso) và Khung chữ nhật"
                onClick={() => setOpenMenu((prev) => (prev === 'select' ? null : 'select'))}
                className={cn(
                  'inline-flex h-8 w-4 cursor-pointer items-center justify-center rounded-r-lg transition-colors',
                  (isSelectionActive && !isRectSelection) || openMenu === 'select'
                    ? 'hover:bg-white/15'
                    : smartDarkBoard
                      ? 'hover:bg-slate-600/60'
                      : 'hover:bg-black/5',
                )}
              >
                <ChevronDown className="h-3 w-3 opacity-80" aria-hidden="true" />
              </button>
            )}
          </div>

          {openMenu === 'select' && onSelectSelectionMode && (
            <ToolbarPopoverAnchor anchorRef={selectAnchorRef} preferAlign="left">
              <SelectionModePopover
                mode={selectionMode}
                smartDarkBoard={smartDarkBoard}
                onChange={(m) => {
                  onSelectSelectionMode(m);
                  setOpenMenu(null);
                }}
              />
            </ToolbarPopoverAnchor>
          )}
        </div>

        {/* Bàn tay kéo trang (H hoặc giữ Space) */}
        <button
          type="button"
          data-testid="ink-pan-btn"
          aria-pressed={activeTool === 'pan'}
          aria-label="Bàn tay kéo trang (Phím tắt H)"
          title="Bàn tay kéo trang (Phím tắt: H hoặc giữ Space)"
          onClick={() => {
            setOpenMenu(null);
            onSelectTool(activeTool === 'pan' ? 'pen' : 'pan');
          }}
          className={cn(
            'inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg transition-colors active:scale-95',
            activeTool === 'pan' ? 'bg-[var(--accent-os)] text-white' : iconBtnIdleClass,
          )}
        >
          <Hand className="h-4 w-4" aria-hidden="true" />
        </button>

        {/* Slot sạch cho Chèn khoảng trống (PdfSlice) */}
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

        {/* 5. Lối vào 1 chạm Công thức f(x) + Dựng hình GeoGebra + Ngăn Σ Toán đầy đủ */}
        <button
          type="button"
          data-testid="ink-formula-btn"
          aria-pressed={activeMathPopover === 'formula' || activeTool === 'text'}
          aria-label="Chèn Công thức Toán KaTeX (Alt+F)"
          title="Chèn Công thức Toán KaTeX (Alt+F · nhấn T để đặt trực tiếp tại vị trí click)"
          onClick={() => {
            setOpenMenu(null);
            onOpenMathTool('formula');
          }}
          className={cn(
            'inline-flex h-8 shrink-0 cursor-pointer items-center gap-1 rounded-lg px-2 text-xs font-semibold transition-colors active:scale-95',
            activeMathPopover === 'formula' || activeTool === 'text'
              ? 'bg-[#6D28D9] text-white'
              : smartDarkBoard
                ? 'bg-violet-500/15 text-violet-200 hover:bg-violet-500/30'
                : 'bg-violet-50 text-[#6D28D9] hover:bg-violet-100 dark:bg-violet-500/15 dark:text-violet-300 dark:hover:bg-violet-500/25',
          )}
        >
          <span className="font-serif text-[13px] leading-none font-bold italic">f(x)</span>
          <span className="hidden 2xl:inline">Công thức</span>
        </button>

        <button
          type="button"
          data-testid="ink-geo-quick-btn"
          aria-pressed={activeTool === 'geo'}
          aria-label="Dựng hình động GeoGebra (Alt+G)"
          title="Dựng hình động GeoGebra 1 chạm (Alt+G)"
          onClick={() => {
            setOpenMenu(null);
            onOpenMathTool('geo');
          }}
          className={cn(
            'inline-flex h-8 shrink-0 cursor-pointer items-center gap-1 rounded-lg px-2 text-xs font-semibold transition-colors active:scale-95',
            activeTool === 'geo'
              ? 'bg-[var(--accent-os)] text-white'
              : smartDarkBoard
                ? 'text-sky-200 hover:bg-slate-700/70'
                : 'text-[#1D4F6E] hover:bg-[var(--bg-surface)] dark:text-sky-300',
          )}
        >
          <Compass className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="hidden xl:inline">Dựng hình</span>
        </button>

        <div ref={mathAnchorRef} className="relative shrink-0">
          <button
            type="button"
            data-testid="ink-math-menu-btn"
            aria-expanded={openMenu === 'math'}
            aria-label="Mở bộ công cụ Toán học"
            title="Bộ công cụ Toán học: Công thức KaTeX, Dựng hình, Đồ thị, 3D, Bảng biến thiên, Sơ đồ Đại số"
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

        {/* Bảng tối thông minh 1 chạm */}
        {onToggleSmartDarkBoard && (
          <button
            type="button"
            data-testid="ink-dark-board-btn"
            aria-pressed={smartDarkBoard}
            aria-label={smartDarkBoard ? 'Chuyển về bảng giấy sáng' : 'Bật bảng tối thông minh'}
            title={
              smartDarkBoard
                ? 'Bảng tối thông minh đang BẬT (bấm để về giấy sáng)'
                : 'Bật bảng tối thông minh (tự đảo mực đen thành phấn trắng)'
            }
            onClick={() => {
              setOpenMenu(null);
              onToggleSmartDarkBoard();
            }}
            className={cn(
              'inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg transition-colors active:scale-95',
              smartDarkBoard ? 'bg-slate-700 text-amber-300 hover:bg-slate-600' : iconBtnIdleClass,
            )}
          >
            {smartDarkBoard ? (
              <Sun className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        )}

        {/* Bảng phím tắt (?) */}
        {onOpenShortcutGuide && (
          <button
            type="button"
            data-testid="ink-shortcuts-btn"
            aria-label="Mở bảng tra cứu phím tắt (?)"
            title="Phím tắt & cử chỉ nhanh (?)"
            onClick={() => {
              setOpenMenu(null);
              onOpenShortcutGuide();
            }}
            className={cn(
              'inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg transition-colors active:scale-95',
              iconBtnIdleClass,
            )}
          >
            <Keyboard className="h-4 w-4" aria-hidden="true" />
          </button>
        )}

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

export default InkFloatingToolbar;
