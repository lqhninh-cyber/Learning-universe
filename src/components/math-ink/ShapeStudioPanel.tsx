import {
  Braces,
  Circle,
  Diamond,
  Grid3x3,
  Hexagon,
  Minus,
  Move,
  MoveRight,
  Pentagon,
  Shapes,
  Square,
  Triangle,
  Type,
} from 'lucide-react';
import type { FC } from 'react';
import {
  is1DDirectionalShape,
  mapColorForSmartDarkBoard,
  type InkShapeItem,
  type ShapeToolKind,
} from '@/features/math-ink';
import { cn } from '@/shared/lib/cn';
import { DockedMathPanel } from './DockedMathPanel';

export interface ShapeStudioStyleDraft {
  readonly color: string;
  readonly width: number;
  readonly borderStyle: 'solid' | 'dashed';
  readonly fillOpacity: number;
}

export interface ShapeStudioPanelProps {
  readonly activeShape: ShapeToolKind;
  readonly styleDraft: ShapeStudioStyleDraft;
  readonly continuousDraw: boolean;
  readonly editingShape?: InkShapeItem | null;
  readonly smartDarkBoard?: boolean;
  readonly onSelectShape: (kind: ShapeToolKind) => void;
  readonly onChangeStyleDraft: (patch: Partial<ShapeStudioStyleDraft>) => void;
  readonly onToggleContinuousDraw: (next: boolean) => void;
  readonly onUpdateEditingShape?: (patch: Partial<Omit<InkShapeItem, 'id'>>) => void;
  readonly onSelectTextTool: () => void;
  readonly onClose: () => void;
}

interface ShapeItemMeta {
  readonly id: ShapeToolKind;
  readonly label: string;
  readonly icon: typeof Minus;
}

const LINE_VECTOR_SHAPES: readonly ShapeItemMeta[] = [
  { id: 'line', label: 'Đoạn thẳng', icon: Minus },
  { id: 'dashed-line', label: 'Nét đứt', icon: Minus },
  { id: 'dash-dot-line', label: 'Chấm gạch', icon: Minus },
  { id: 'arrow', label: 'Vectơ →', icon: MoveRight },
  { id: 'double-arrow', label: 'Mũi tên ↔', icon: MoveRight },
  { id: 'curly-brace', label: 'Ngoặc nhọn {', icon: Braces },
];

const MATH_AXES_SHAPES: readonly ShapeItemMeta[] = [
  { id: 'axes-oxy', label: 'Hệ trục Oxy', icon: Move },
  { id: 'coord-grid', label: 'Lưới tọa độ', icon: Grid3x3 },
  { id: 'number-line', label: 'Trục số', icon: MoveRight },
];

const POLYGON_SHAPES: readonly ShapeItemMeta[] = [
  { id: 'circle', label: 'Đường tròn', icon: Circle },
  { id: 'ellipse', label: 'Elip', icon: Circle },
  { id: 'rect', label: 'Chữ nhật', icon: Square },
  { id: 'trapezoid', label: 'Hình thang', icon: Diamond },
  { id: 'parallelogram', label: 'Mặt phẳng (α)', icon: Diamond },
  { id: 'triangle', label: 'Tam giác', icon: Triangle },
  { id: 'right-triangle', label: 'TG vuông', icon: Triangle },
  { id: 'diamond', label: 'Hình thoi', icon: Diamond },
  { id: 'pentagon', label: 'Ngũ giác', icon: Pentagon },
  { id: 'hexagon', label: 'Lục giác', icon: Hexagon },
];

const SHAPE_COLORS: readonly { readonly hex: string; readonly label: string }[] = [
  { hex: '#0F172A', label: 'Đen mực' },
  { hex: '#2563EB', label: 'Xanh dương' },
  { hex: '#DC2626', label: 'Đỏ' },
  { hex: '#16A34A', label: 'Xanh lá' },
  { hex: '#7C3AED', label: 'Tím' },
  { hex: '#EA580C', label: 'Cam' },
];

const FILL_PRESETS: readonly { readonly value: number; readonly label: string }[] = [
  { value: 0, label: 'Không tô' },
  { value: 0.12, label: 'Nhẹ 12%' },
  { value: 0.25, label: 'Rõ 25%' },
];

export const ShapeStudioPanel: FC<ShapeStudioPanelProps> = ({
  activeShape,
  styleDraft,
  continuousDraw,
  editingShape = null,
  smartDarkBoard = false,
  onSelectShape,
  onChangeStyleDraft,
  onToggleContinuousDraw,
  onUpdateEditingShape,
  onSelectTextTool,
  onClose,
}) => {
  const effectiveKind = editingShape ? editingShape.kind : activeShape;
  const effectiveColor = editingShape ? editingShape.color : styleDraft.color;
  const effectiveWidth = editingShape ? editingShape.width : styleDraft.width;
  const effectiveBorder: 'solid' | 'dashed' = editingShape
    ? editingShape.kind === 'dashed-line' || editingShape.borderStyle === 'dashed'
      ? 'dashed'
      : 'solid'
    : styleDraft.borderStyle;
  const effectiveFill = editingShape ? (editingShape.fillOpacity ?? 0) : styleDraft.fillOpacity;
  const is1D = is1DDirectionalShape(effectiveKind);

  const applyKind = (kind: ShapeToolKind) => {
    if (editingShape && onUpdateEditingShape) {
      onUpdateEditingShape({ kind });
    } else {
      onSelectShape(kind);
    }
  };

  const applyStyle = (patch: Partial<ShapeStudioStyleDraft>) => {
    onChangeStyleDraft(patch);
    if (editingShape && onUpdateEditingShape) {
      onUpdateEditingShape(patch);
    }
  };

  const renderGroup = (title: string, items: readonly ShapeItemMeta[]) => (
    <div className="space-y-1.5">
      <p className="font-mono text-[10px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
        {title}
      </p>
      <div className="grid grid-cols-3 gap-1.5">
        {items.map((item) => {
          const Icon = item.icon;
          const active = effectiveKind === item.id;
          return (
            <button
              key={item.id}
              type="button"
              data-testid={`shape-tool-${item.id}`}
              aria-pressed={active}
              onClick={() => applyKind(item.id)}
              className={cn(
                'flex cursor-pointer flex-col items-center gap-1 rounded-xl border px-2 py-2 text-[11px] font-medium transition-all duration-150 hover:-translate-y-[1px] active:scale-[0.98]',
                active
                  ? 'border-[var(--accent-os)] bg-[var(--accent-os)] text-white shadow-2xs'
                  : smartDarkBoard
                    ? 'border-slate-700 bg-slate-800/75 text-slate-200 hover:bg-slate-700'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--accent-os)]/45 hover:text-[var(--text-main)]',
              )}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="w-full truncate text-center">{item.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <DockedMathPanel
      testId="shape-studio-panel"
      title={editingShape ? 'Chỉnh sửa Hình 2D / Vectơ' : 'Hình 2D, Vectơ & Lưới Toán'}
      subtitle="Giữ Shift để bắt góc 15° (vectơ) hoặc khóa tỉ lệ 1:1"
      icon={<Shapes className="h-3.5 w-3.5" aria-hidden="true" />}
      onClose={onClose}
      closeAriaLabel="Đóng bảng Hình 2D"
      smartDarkBoard={smartDarkBoard}
    >
      {!editingShape && (
        <button
          type="button"
          data-testid="shape-open-text-tool-btn"
          onClick={onSelectTextTool}
          className={cn(
            'flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-all hover:-translate-y-[1px] active:scale-[0.98]',
            smartDarkBoard
              ? 'border-slate-700 bg-slate-800/80 text-slate-100 hover:border-sky-400/60'
              : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-main)] hover:border-[var(--accent-os)]/50 hover:text-[var(--accent-os)]',
          )}
        >
          <span className="flex items-center gap-2">
            <Type className="h-3.5 w-3.5 text-[var(--accent-os)]" aria-hidden="true" />
            <span>Đặt chữ / Công thức tại điểm bấm</span>
          </span>
          <kbd className="rounded border border-[var(--border-hairline)] px-1.5 py-0.5 font-mono text-[10px] opacity-70">
            T
          </kbd>
        </button>
      )}

      {renderGroup('Trục & Lưới Toán học', MATH_AXES_SHAPES)}
      {renderGroup('Đường, Vectơ & Ngoặc gom', LINE_VECTOR_SHAPES)}
      {renderGroup('Đa giác, Đường tròn & Mặt phẳng', POLYGON_SHAPES)}

      {/* TÙY CHỈNH KIỂU NÉT, TÔ NỀN MỜ, ĐỘ DÀY & MÀU SẮC */}
      <div
        className={cn(
          'space-y-2.5 border-t pt-2.5',
          smartDarkBoard ? 'border-slate-700/80' : 'border-[var(--border-hairline)]',
        )}
      >
        {/* Kiểu viền Liền / Đứt */}
        <div className="flex items-center justify-between gap-2 text-[11px]">
          <span className="font-medium text-[var(--text-secondary)]">Kiểu nét viền</span>
          <div className="grid grid-cols-2 gap-1">
            {(
              [
                { id: 'solid', label: 'Nét liền' },
                { id: 'dashed', label: 'Nét đứt' },
              ] as const
            ).map((opt) => {
              const active = effectiveBorder === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  data-testid={`shape-border-${opt.id}`}
                  aria-pressed={active}
                  onClick={() => applyStyle({ borderStyle: opt.id })}
                  className={cn(
                    'cursor-pointer rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors',
                    active
                      ? 'border-[var(--accent-os)] bg-[var(--accent-os)] text-white'
                      : smartDarkBoard
                        ? 'border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-main)]',
                  )}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Tô nền bán trong suốt cho hình khép kín / khung lưới */}
        {!is1D && (
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="font-medium text-[var(--text-secondary)]">Tô nền mờ</span>
            <div className="flex items-center gap-1">
              {FILL_PRESETS.map((fp) => {
                const active = Math.abs(effectiveFill - fp.value) < 0.02;
                return (
                  <button
                    key={fp.label}
                    type="button"
                    data-testid={`shape-fill-${Math.round(fp.value * 100)}`}
                    aria-pressed={active}
                    onClick={() => applyStyle({ fillOpacity: fp.value })}
                    className={cn(
                      'cursor-pointer rounded-lg border px-2 py-1 text-[10.5px] font-semibold transition-colors',
                      active
                        ? 'border-[var(--accent-os)] bg-[var(--accent-os)] text-white'
                        : smartDarkBoard
                          ? 'border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700'
                          : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-main)]',
                    )}
                  >
                    {fp.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Độ dày nét */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-medium text-[var(--text-secondary)]">Độ dày nét</span>
            <span className="font-mono font-semibold">{effectiveWidth.toFixed(1)} px</span>
          </div>
          <input
            type="range"
            data-testid="shape-width-slider"
            min={1.2}
            max={5}
            step={0.3}
            value={effectiveWidth}
            onChange={(e) => applyStyle({ width: Number(e.target.value) })}
            aria-label="Độ dày nét hình 2D"
            className="h-1.5 w-full cursor-pointer accent-[var(--accent-os)]"
          />
        </div>

        {/* Màu sắc & Chế độ vẽ liên tiếp */}
        <div className="flex items-center justify-between gap-2 pt-0.5">
          <div className="flex items-center gap-1.5">
            {SHAPE_COLORS.map((swatch) => {
              const selected = effectiveColor.toLowerCase() === swatch.hex.toLowerCase();
              const displayHex = smartDarkBoard
                ? mapColorForSmartDarkBoard(swatch.hex, true)
                : swatch.hex;
              return (
                <button
                  key={swatch.hex}
                  type="button"
                  data-testid={`shape-color-${swatch.hex.slice(1).toLowerCase()}`}
                  aria-label={`Màu hình ${swatch.label}`}
                  title={swatch.label}
                  onClick={() => applyStyle({ color: swatch.hex })}
                  style={{ backgroundColor: displayHex }}
                  className={cn(
                    'h-5 w-5 cursor-pointer rounded-full border border-black/20 transition-transform hover:scale-110',
                    selected && 'ring-2 ring-[var(--accent-os)] ring-offset-1',
                  )}
                />
              );
            })}
          </div>

          {!editingShape && (
            <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-medium select-none">
              <input
                type="checkbox"
                data-testid="shape-continuous-toggle"
                checked={continuousDraw}
                onChange={(e) => onToggleContinuousDraw(e.target.checked)}
                className="accent-[var(--accent-os)]"
              />
              <span>Vẽ liên tiếp</span>
            </label>
          )}
        </div>
      </div>
    </DockedMathPanel>
  );
};

export default ShapeStudioPanel;
