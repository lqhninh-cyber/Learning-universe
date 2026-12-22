import {
  Box,
  ChevronLeft,
  ChevronRight,
  Circle,
  Compass,
  Eraser,
  Highlighter,
  Lasso,
  Maximize2,
  Menu,
  Mic,
  MicOff,
  Minimize2,
  Pause,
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
  drawFormattedMathTextOnCanvas,
  type EraserMode,
  type InkActiveTool,
  type InkPage,
  type PenPreset,
  type SelectionMode,
} from '@/features/math-ink';
import { cn } from '@/shared/lib/cn';
import { EraserModePopover, PenSettingsPopover } from './InkToolbarPopovers';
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
  readonly onSelectTool: (tool: InkActiveTool) => void;
  readonly onSelectLassoTool: () => void;
  readonly onSelectEraserMode: (mode: EraserMode) => void;
  readonly onClearActivePage: () => void;
  readonly onOpenMathTool: (
    kind: 'geo' | 'formula' | 'graph' | 'solid3d' | 'variation' | 'shapes' | 'ruler',
  ) => void;
  readonly rulerVisible: boolean;
  readonly isZenMode: boolean;
  readonly onToggleZenMode: () => void;
  /** Slot dành sẵn cho công cụ Chèn khoảng trống ở Đợt 3 (ẩn hoàn toàn khi chưa truyền) */
  readonly spaceInsertSlot?: ReactNode;
  readonly smartDarkBoard?: boolean;
}

const PRESET_LABELS: readonly string[] = ['Bút Đen', 'Bút Đỏ', 'Bút Xanh', 'Dạ quang vàng'];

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
  onSelectTool,
  onSelectLassoTool,
  onSelectEraserMode,
  onClearActivePage,
  onOpenMathTool,
  rulerVisible,
  isZenMode,
  onToggleZenMode,
  spaceInsertSlot,
  smartDarkBoard = false,
}) => {
  const [openMenu, setOpenMenu] = useState<null | 'pen' | 'eraser' | 'math'>(null);
  const penAnchorRef = useRef<HTMLDivElement>(null);
  const eraserAnchorRef = useRef<HTMLDivElement>(null);
  const mathAnchorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!openMenu) return;
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (
        penAnchorRef.current?.contains(target) ||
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

  const fourPresets = penPresets.slice(0, 4);
  const isLassoActive = activeTool === 'select' && selectionMode === 'lasso';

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
            'inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg transition-colors',
            isDrawerOpen
              ? 'bg-[var(--accent-os)] text-white'
              : smartDarkBoard
                ? 'text-slate-200 hover:bg-slate-700/70'
                : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-main)]',
          )}
        >
          <Menu className="h-4 w-4" aria-hidden="true" />
        </button>

        <span
          aria-hidden="true"
          className={cn(
            'mx-0.5 h-5 w-px shrink-0',
            smartDarkBoard ? 'bg-slate-700' : 'bg-[var(--border-hairline)]',
          )}
        />

        {/* 2. Undo / Redo */}
        <button
          type="button"
          data-testid="ink-undo-btn"
          disabled={!canUndo}
          onClick={onUndo}
          aria-label="Hoàn tác (Ctrl+Z)"
          title="Hoàn tác (Ctrl+Z)"
          className={cn(
            'inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg transition-colors disabled:cursor-not-allowed disabled:opacity-35',
            smartDarkBoard
              ? 'text-slate-200 hover:bg-slate-700/70'
              : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-main)]',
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
            'inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg transition-colors disabled:cursor-not-allowed disabled:opacity-35',
            smartDarkBoard
              ? 'text-slate-200 hover:bg-slate-700/70'
              : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-main)]',
          )}
        >
          <Redo2 className="h-4 w-4" aria-hidden="true" />
        </button>

        <span
          aria-hidden="true"
          className={cn(
            'mx-0.5 h-5 w-px shrink-0',
            smartDarkBoard ? 'bg-slate-700' : 'bg-[var(--border-hairline)]',
          )}
        />

        {/* 3. 4 Preset bút 1 chạm (Đen 1.6px, Đỏ 1.8px, Xanh 1.6px, Dạ quang vàng 14px) */}
        <div ref={penAnchorRef} className="relative flex shrink-0 items-center gap-1 px-0.5">
          {fourPresets.map((preset, idx) => {
            const isSelected = activeTool === 'pen' && activePenPreset.id === preset.id;
            const isHighlighter = preset.penKind === 'highlighter';
            const label = PRESET_LABELS[idx] ?? `Bút ${idx + 1}`;
            const swatchColor =
              smartDarkBoard && !isHighlighter && preset.color.toLowerCase() === '#111827'
                ? '#F1F5F9'
                : preset.color;

            return (
              <button
                key={preset.id}
                type="button"
                data-testid={`pen-preset-${preset.id}`}
                aria-pressed={isSelected}
                aria-label={`${label} (${preset.width}px) — bấm lại để chỉnh màu và cỡ ngòi`}
                title={
                  isSelected
                    ? `${label} (${preset.width.toFixed(1)}px) · Bấm lần nữa để chỉnh màu/cỡ ngòi`
                    : `${label} (${preset.width.toFixed(1)}px)`
                }
                onClick={() => {
                  if (isSelected) {
                    setOpenMenu((prev) => (prev === 'pen' ? null : 'pen'));
                  } else {
                    onSelectPenPreset(preset.id);
                    onSelectTool('pen');
                    setOpenMenu(null);
                  }
                }}
                className={cn(
                  'relative inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg transition-all',
                  isSelected
                    ? smartDarkBoard
                      ? 'bg-slate-700 ring-2 ring-sky-400'
                      : 'bg-[var(--bg-surface)] ring-2 ring-[var(--accent-os)]'
                    : smartDarkBoard
                      ? 'hover:bg-slate-700/60'
                      : 'hover:bg-[var(--bg-surface)]',
                )}
              >
                {isHighlighter ? (
                  <Highlighter
                    className="h-4 w-4"
                    style={{ color: preset.color }}
                    aria-hidden="true"
                  />
                ) : (
                  <span
                    style={{ backgroundColor: swatchColor }}
                    className={cn(
                      'rounded-full border shadow-2xs transition-transform',
                      smartDarkBoard ? 'border-white/30' : 'border-black/20',
                      isSelected ? 'h-4 w-4 scale-105' : 'h-3.5 w-3.5',
                    )}
                  />
                )}
              </button>
            );
          })}

          {openMenu === 'pen' && (
            <ToolbarPopoverAnchor anchorRef={penAnchorRef} preferAlign="left">
              <div data-ink-toolbar-popover="true">
                <PenSettingsPopover preset={activePenPreset} onChange={onUpdateActivePenPreset} />
              </div>
            </ToolbarPopoverAnchor>
          )}
        </div>

        <span
          aria-hidden="true"
          className={cn(
            'mx-0.5 h-5 w-px shrink-0',
            smartDarkBoard ? 'bg-slate-700' : 'bg-[var(--border-hairline)]',
          )}
        />

        {/* 4. Công cụ cốt lõi: Tẩy (Stroke mặc định), Lasso Select, [Slot SpaceCut Đợt 3], Laser L, Toán, Zen */}
        <div ref={eraserAnchorRef} className="relative shrink-0">
          <button
            type="button"
            data-testid="ink-eraser-btn"
            aria-pressed={activeTool === 'eraser'}
            aria-label="Tẩy nét (bấm lần 2 để đổi giữa Tẩy nguyên nét và Tẩy điểm ảnh)"
            title={
              eraserMode === 'stroke'
                ? 'Tẩy nguyên nét (Stroke Eraser) · Bấm lần 2 để đổi chế độ'
                : 'Tẩy theo đoạn · Bấm lần 2 để đổi chế độ'
            }
            onClick={() => {
              if (activeTool === 'eraser') {
                setOpenMenu((prev) => (prev === 'eraser' ? null : 'eraser'));
              } else {
                onSelectTool('eraser');
                setOpenMenu(null);
              }
            }}
            className={cn(
              'inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg transition-colors',
              activeTool === 'eraser' || openMenu === 'eraser'
                ? 'bg-[var(--accent-os)] text-white'
                : smartDarkBoard
                  ? 'text-slate-200 hover:bg-slate-700/70'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-main)]',
            )}
          >
            <Eraser className="h-4 w-4" aria-hidden="true" />
          </button>
          {openMenu === 'eraser' && (
            <ToolbarPopoverAnchor anchorRef={eraserAnchorRef} preferAlign="left">
              <div data-ink-toolbar-popover="true">
                <EraserModePopover
                  mode={eraserMode}
                  onChange={(m) => {
                    onSelectEraserMode(m);
                    onSelectTool('eraser');
                    setOpenMenu(null);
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
            'inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg transition-colors',
            isLassoActive
              ? 'bg-[var(--accent-os)] text-white'
              : smartDarkBoard
                ? 'text-slate-200 hover:bg-slate-700/70'
                : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-main)]',
          )}
        >
          <Lasso className="h-4 w-4" aria-hidden="true" />
        </button>

        {/* Slot sạch chờ Chèn khoảng trống ở Đợt 3 */}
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
            'inline-flex h-8 shrink-0 cursor-pointer items-center justify-center gap-1 rounded-lg px-2 text-xs font-semibold transition-colors',
            activeTool === 'laser'
              ? 'bg-[#EF4444] text-white'
              : smartDarkBoard
                ? 'text-slate-200 hover:bg-slate-700/70 hover:text-rose-300'
                : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[#DC2626]',
          )}
        >
          <Pointer className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">Laser</span>
        </button>

        {/* Ngăn Toán học (Dựng hình, Đồ thị, Công thức, 3D, Bảng biến thiên, Hình 2D, Thước) */}
        <div ref={mathAnchorRef} className="relative shrink-0">
          <button
            type="button"
            data-testid="ink-math-menu-btn"
            aria-expanded={openMenu === 'math'}
            aria-label="Mở ngăn công cụ Toán học"
            title="Công cụ Toán học (Dựng hình, Đồ thị, Công thức, 3D, Bảng biến thiên)"
            onClick={() => setOpenMenu((prev) => (prev === 'math' ? null : 'math'))}
            className={cn(
              'inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg px-2.5 text-xs font-semibold transition-colors',
              openMenu === 'math' || activeTool === 'geo'
                ? 'bg-[var(--accent-os)] text-white'
                : smartDarkBoard
                  ? 'bg-slate-800 text-slate-100 hover:bg-slate-700'
                  : 'bg-[var(--bg-surface)] text-[var(--text-main)] hover:bg-[var(--bg-surface-hover)]',
            )}
          >
            <Sigma className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Toán</span>
          </button>

          {openMenu === 'math' && (
            <ToolbarPopoverAnchor anchorRef={mathAnchorRef} preferAlign="right">
              <div
                data-ink-toolbar-popover="true"
                data-testid="ink-math-menu-popover"
                className="w-60 space-y-1 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-workspace)] p-2 text-[var(--text-main)] shadow-2xl"
              >
                <button
                  type="button"
                  data-testid="ink-geo-btn"
                  onClick={() => {
                    setOpenMenu(null);
                    onOpenMathTool('geo');
                  }}
                  className={cn(
                    'flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold transition-colors',
                    activeTool === 'geo'
                      ? 'bg-[var(--accent-os)] text-white'
                      : 'hover:bg-[var(--bg-surface)]',
                  )}
                >
                  <Compass className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Dựng hình động GeoGebra</span>
                </button>
                <button
                  type="button"
                  data-testid="ink-graph-btn"
                  onClick={() => {
                    setOpenMenu(null);
                    onOpenMathTool('graph');
                  }}
                  className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold hover:bg-[var(--bg-surface)]"
                >
                  <TrendingUp className="h-4 w-4 shrink-0 text-[#1B5E4A]" aria-hidden="true" />
                  <span>Đồ thị hàm số f(x)</span>
                </button>
                <button
                  type="button"
                  data-testid="ink-formula-btn"
                  onClick={() => {
                    setOpenMenu(null);
                    onOpenMathTool('formula');
                  }}
                  className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold hover:bg-[var(--bg-surface)]"
                >
                  <Sigma className="h-4 w-4 shrink-0 text-[#6D28D9]" aria-hidden="true" />
                  <span>Công thức toán KaTeX</span>
                </button>
                <button
                  type="button"
                  data-testid="ink-solid3d-btn"
                  onClick={() => {
                    setOpenMenu(null);
                    onOpenMathTool('solid3d');
                  }}
                  className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold hover:bg-[var(--bg-surface)]"
                >
                  <Box className="h-4 w-4 shrink-0 text-[#1D4F6E]" aria-hidden="true" />
                  <span>Hình không gian 3D</span>
                </button>
                <button
                  type="button"
                  data-testid="ink-variation-btn"
                  onClick={() => {
                    setOpenMenu(null);
                    onOpenMathTool('variation');
                  }}
                  className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold hover:bg-[var(--bg-surface)]"
                >
                  <Table2 className="h-4 w-4 shrink-0 text-[#8C5828]" aria-hidden="true" />
                  <span>Bảng biến thiên / Xét dấu</span>
                </button>
                <div className="my-1 border-t border-[var(--border-hairline)]" />
                <button
                  type="button"
                  data-testid="ink-shapes-btn"
                  onClick={() => {
                    setOpenMenu(null);
                    onOpenMathTool('shapes');
                  }}
                  className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium hover:bg-[var(--bg-surface)]"
                >
                  <Shapes className="h-4 w-4 shrink-0 text-[var(--text-secondary)]" aria-hidden="true" />
                  <span>Hình 2D, Nét đứt & Vectơ</span>
                </button>
                <button
                  type="button"
                  data-testid="ink-ruler-toggle"
                  onClick={() => {
                    setOpenMenu(null);
                    onOpenMathTool('ruler');
                  }}
                  className="flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-medium hover:bg-[var(--bg-surface)]"
                >
                  <span className="flex items-center gap-2.5">
                    <Ruler className="h-4 w-4 shrink-0 text-[var(--text-secondary)]" aria-hidden="true" />
                    <span>Thước kẻ thẳng</span>
                  </span>
                  <span className="font-mono text-[10px] text-[var(--text-muted)]">
                    {rulerVisible ? 'BẬT' : 'TẮT'}
                  </span>
                </button>
              </div>
            </ToolbarPopoverAnchor>
          )}
        </div>

        <span
          aria-hidden="true"
          className={cn(
            'mx-0.5 h-5 w-px shrink-0',
            smartDarkBoard ? 'bg-slate-700' : 'bg-[var(--border-hairline)]',
          )}
        />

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
            'inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg transition-colors',
            isZenMode
              ? 'bg-[var(--accent-os)] text-white'
              : smartDarkBoard
                ? 'text-slate-200 hover:bg-slate-700/70'
                : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-main)]',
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
