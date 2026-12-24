import {
  Circle,
  Diamond,
  Eraser,
  Hexagon,
  Lasso,
  Minus,
  MoveRight,
  Pen,
  Pencil,
  PenTool,
  Pentagon,
  Square,
  SquareDashed,
  Trash2,
  Triangle,
  Type,
} from 'lucide-react';
import { type FC, useEffect, useRef, useState } from 'react';
import {
  drawInkStroke,
  mapColorForSmartDarkBoard,
  type EraserMode,
  type InkRecognitionMode,
  type PaperConfig,
  type PaperPattern,
  type PenKind,
  type PenPreset,
  type SelectionMode,
  type ShapeToolKind,
} from '@/features/math-ink';
import { cn } from '@/shared/lib/cn';

const PAPER_TEMPLATES: readonly { readonly id: PaperPattern; readonly label: string }[] = [
  { id: 'blank', label: 'Trắng trơn' },
  { id: 'ruled', label: 'Kẻ ngang' },
  { id: 'math', label: 'Ô ly Toán' },
  { id: 'math-sm', label: 'Ô ly nhỏ' },
  { id: 'math-lg', label: 'Ô ly lớn' },
  { id: 'dotted', label: 'Chấm bi' },
];

const PAPER_BACKGROUNDS: readonly { readonly hex: string; readonly label: string }[] = [
  { hex: '#FFFFFF', label: 'Trắng tinh' },
  { hex: '#FAF7F0', label: 'Giấy kem ấm' },
  { hex: '#F3F8FC', label: 'Xanh dịu' },
  { hex: '#13221E', label: 'Bảng phấn' },
];

export const PaperSettingsPopover: FC<{
  readonly paper: PaperConfig;
  readonly onChange: (patch: Partial<PaperConfig>) => void;
}> = ({ paper, onChange }) => (
  <div
    data-testid="paper-settings-popover"
    className="w-[min(92vw,340px)] space-y-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-workspace)] p-4 text-[var(--text-main)] shadow-2xl"
  >
    <p className="font-mono text-[10.5px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
      Kiểu giấy vở (Scrble Paper)
    </p>
    <div className="grid grid-cols-3 gap-1.5">
      {PAPER_TEMPLATES.map((tpl) => (
        <button
          key={tpl.id}
          type="button"
          data-testid={`paper-pattern-${tpl.id}`}
          onClick={() => onChange({ pattern: tpl.id })}
          className={cn(
            'cursor-pointer rounded-lg border px-2 py-2 text-xs font-medium transition-colors',
            paper.pattern === tpl.id
              ? 'border-[var(--accent-os)] bg-[var(--accent-os)] text-white'
              : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-main)]',
          )}
        >
          {tpl.label}
        </button>
      ))}
    </div>

    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-2.5">
      <div className="inline-flex rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-0.5 text-xs">
        <button
          type="button"
          onClick={() => onChange({ orientation: 'portrait' })}
          className={cn(
            'cursor-pointer rounded-md px-2.5 py-1 font-medium',
            paper.orientation === 'portrait'
              ? 'bg-[var(--accent-os)] text-white'
              : 'text-[var(--text-secondary)]',
          )}
        >
          Dọc
        </button>
        <button
          type="button"
          onClick={() => onChange({ orientation: 'landscape' })}
          className={cn(
            'cursor-pointer rounded-md px-2.5 py-1 font-medium',
            paper.orientation === 'landscape'
              ? 'bg-[var(--accent-os)] text-white'
              : 'text-[var(--text-secondary)]',
          )}
        >
          Ngang
        </button>
      </div>

      <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-[var(--text-secondary)]">
        <input
          type="checkbox"
          checked={paper.showBorderLines}
          onChange={(e) => onChange({ showBorderLines: e.target.checked })}
          className="accent-[var(--accent-os)]"
        />
        <span>Đường lề đỏ</span>
      </label>
    </div>

    <div className="flex items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-2.5">
      <span className="font-mono text-[10.5px] text-[var(--text-muted)]">Màu giấy:</span>
      <div className="flex items-center gap-2">
        {PAPER_BACKGROUNDS.map((bg) => (
          <button
            key={bg.hex}
            type="button"
            title={bg.label}
            aria-label={`Chọn nền giấy ${bg.label}`}
            onClick={() => onChange({ backgroundColor: bg.hex })}
            style={{ backgroundColor: bg.hex }}
            className={cn(
              'h-6 w-6 cursor-pointer rounded-full border transition-transform hover:scale-110',
              paper.backgroundColor === bg.hex
                ? 'ring-2 ring-[var(--accent-os)] ring-offset-1'
                : 'border-[var(--border-strong)]',
            )}
          />
        ))}
      </div>
    </div>
  </div>
);

const INK_NIB_TYPES: readonly {
  readonly id: Exclude<PenKind, 'highlighter'>;
  readonly label: string;
  readonly icon: typeof Pen;
}[] = [
  { id: 'ballpoint', label: 'Bút gel', icon: Pen },
  { id: 'fountain', label: 'Bút máy', icon: PenTool },
  { id: 'pencil', label: 'Bút chì', icon: Pencil },
];

const PEN_WIDTH_PRESETS: readonly { readonly label: string; readonly width: number }[] = [
  { label: 'Mảnh', width: 1.2 },
  { label: 'Vừa', width: 2 },
  { label: 'Đậm', width: 3.5 },
  { label: 'Rất đậm', width: 6 },
];

function normalizeHexForInput(color: string): string {
  const trimmed = color.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) return trimmed.toLowerCase();
  if (/^#[0-9a-fA-F]{3}$/.test(trimmed)) {
    const r = trimmed[1]!;
    const g = trimmed[2]!;
    const b = trimmed[3]!;
    return `#${r}${r}${g}${g}${b}${b}`.toLowerCase();
  }
  return '#0f172a';
}

function formatPxValue(value: number): string {
  return Number.isInteger(value) ? `${value}` : value.toFixed(1);
}

const EXTENDED_TEACHING_COLOR_GROUPS: readonly {
  readonly label: string;
  readonly swatches: readonly { readonly hex: string; readonly label: string }[];
}[] = [
  {
    label: 'Cơ bản',
    swatches: [
      { hex: '#0F172A', label: 'Đen mực' },
      { hex: '#334155', label: 'Than chì' },
      { hex: '#64748B', label: 'Xám đá' },
      { hex: '#FFFFFF', label: 'Trắng phấn' },
      { hex: '#1D4ED8', label: 'Xanh bút bi' },
      { hex: '#2563EB', label: 'Xanh dương' },
      { hex: '#0284C7', label: 'Xanh da trời' },
      { hex: '#0D9488', label: 'Xanh ngọc' },
    ],
  },
  {
    label: 'Nhấn mạnh & Chứng minh',
    swatches: [
      { hex: '#DC2626', label: 'Đỏ tươi' },
      { hex: '#B91C1C', label: 'Đỏ son' },
      { hex: '#EA580C', label: 'Cam nổi bật' },
      { hex: '#D97706', label: 'Hổ phách' },
      { hex: '#16A34A', label: 'Xanh lá' },
      { hex: '#15803D', label: 'Lục đậm' },
      { hex: '#7C3AED', label: 'Tím đại số' },
      { hex: '#DB2777', label: 'Hồng nhấn' },
    ],
  },
  {
    label: 'Học thuật & Phụ trợ',
    swatches: [
      { hex: '#17332C', label: 'Xanh thông' },
      { hex: '#4F46E5', label: 'Chàm đậm' },
      { hex: '#9333EA', label: 'Tím huế' },
      { hex: '#92400E', label: 'Nâu đất' },
    ],
  },
];

const EXTENDED_HIGHLIGHTER_COLORS: readonly {
  readonly hex: string;
  readonly label: string;
}[] = [
  { hex: '#FACC15', label: 'Vàng chanh' },
  { hex: '#FDE047', label: 'Vàng nắng' },
  { hex: '#FEF08A', label: 'Vàng kem' },
  { hex: '#FBBF24', label: 'Hổ phách sáng' },
  { hex: '#4ADE80', label: 'Xanh lá neon' },
  { hex: '#86EFAC', label: 'Xanh cốm sáng' },
  { hex: '#34D399', label: 'Ngọc bích sáng' },
  { hex: '#2DD4BF', label: 'Xanh bạc hà' },
  { hex: '#38BDF8', label: 'Xanh da trời' },
  { hex: '#22D3EE', label: 'Xanh băng' },
  { hex: '#60A5FA', label: 'Xanh dương sáng' },
  { hex: '#818CF8', label: 'Chàm pastel' },
  { hex: '#F472B6', label: 'Hồng phấn' },
  { hex: '#FB7185', label: 'Hồng đào' },
  { hex: '#FB923C', label: 'Cam đào' },
  { hex: '#C084FC', label: 'Tím oải hương' },
];

export const ExpandedColorPopover: FC<{
  readonly color: string;
  readonly isHighlighter?: boolean;
  readonly smartDarkBoard?: boolean;
  readonly recentColors?: readonly string[];
  readonly onChange: (hex: string) => void;
}> = ({ color, isHighlighter = false, smartDarkBoard = false, recentColors = [], onChange }) => {
  const normalizedActive = color.trim().toLowerCase();

  const renderSwatch = (swatch: { readonly hex: string; readonly label: string }) => {
    const isSelected = normalizedActive === swatch.hex.toLowerCase();
    const previewHex =
      !isHighlighter && smartDarkBoard ? mapColorForSmartDarkBoard(swatch.hex, true) : swatch.hex;
    return (
      <button
        key={swatch.hex}
        type="button"
        title={swatch.label}
        aria-label={`Chọn màu ${swatch.label} (${swatch.hex})`}
        aria-pressed={isSelected}
        onClick={() => onChange(swatch.hex)}
        className={cn(
          'flex h-8 w-full cursor-pointer items-center justify-center rounded-xl border transition-transform hover:scale-105 active:scale-95',
          isSelected
            ? smartDarkBoard
              ? 'border-sky-400 bg-slate-800 ring-2 ring-sky-400/50'
              : 'border-[var(--accent-os)] bg-[var(--bg-surface)] ring-2 ring-[var(--accent-os)]/30'
            : smartDarkBoard
              ? 'border-slate-700/70 bg-slate-800/50 hover:bg-slate-700/70'
              : 'border-[var(--border-hairline)] bg-[var(--bg-surface)]/50 hover:bg-[var(--bg-surface)]',
        )}
      >
        <span
          style={{ backgroundColor: previewHex }}
          className={cn(
            'h-4.5 w-4.5 rounded-full border shadow-2xs',
            swatch.hex.toLowerCase() === '#ffffff'
              ? 'border-slate-300'
              : smartDarkBoard
                ? 'border-white/25'
                : 'border-black/15',
          )}
        />
      </button>
    );
  };

  return (
    <div
      data-testid="expanded-color-popover"
      className={cn(
        'w-[276px] space-y-2.5 rounded-2xl border p-3.5 shadow-2xl',
        smartDarkBoard
          ? 'border-slate-700/80 bg-[#1B222D] text-slate-100'
          : 'border-[var(--border-hairline)] bg-[var(--bg-workspace)] text-[var(--text-main)]',
      )}
    >
      <div className="flex items-center justify-between">
        <p
          className={cn(
            'font-mono text-[10px] font-semibold tracking-wider uppercase',
            smartDarkBoard ? 'text-slate-400' : 'text-[var(--text-muted)]',
          )}
        >
          {isHighlighter ? 'Bảng màu Dạ quang (16 màu)' : 'Bảng màu mở rộng (20 màu)'}
        </p>
        <span
          className={cn(
            'font-mono text-[10px] uppercase',
            smartDarkBoard ? 'text-slate-400' : 'text-[var(--text-muted)]',
          )}
        >
          {normalizedActive}
        </span>
      </div>

      {isHighlighter ? (
        <div className="grid grid-cols-4 gap-1.5">
          {EXTENDED_HIGHLIGHTER_COLORS.map(renderSwatch)}
        </div>
      ) : (
        <div className="space-y-2">
          {EXTENDED_TEACHING_COLOR_GROUPS.map((group) => (
            <div key={group.label} className="space-y-1">
              <p
                className={cn(
                  'font-mono text-[9.5px] font-medium tracking-wider uppercase',
                  smartDarkBoard ? 'text-slate-400' : 'text-[var(--text-muted)]',
                )}
              >
                {group.label}
              </p>
              <div className="grid grid-cols-4 gap-1.5">{group.swatches.map(renderSwatch)}</div>
            </div>
          ))}
        </div>
      )}

      {recentColors.length > 0 && (
        <div
          className={cn(
            'space-y-1.5 border-t pt-2',
            smartDarkBoard ? 'border-slate-700/80' : 'border-[var(--border-hairline)]',
          )}
        >
          <p
            className={cn(
              'font-mono text-[9.5px] font-semibold tracking-wider uppercase',
              smartDarkBoard ? 'text-slate-400' : 'text-[var(--text-muted)]',
            )}
          >
            Màu dùng gần đây
          </p>
          <div className="flex flex-wrap items-center gap-1.5">
            {recentColors.map((hex) => {
              const isSelected = normalizedActive === hex.toLowerCase();
              return (
                <button
                  key={hex}
                  type="button"
                  title={`Dùng lại màu ${hex}`}
                  aria-label={`Chọn màu gần đây ${hex}`}
                  onClick={() => onChange(hex)}
                  style={{ backgroundColor: hex }}
                  className={cn(
                    'h-6 w-6 cursor-pointer rounded-full border transition-transform hover:scale-110 active:scale-95',
                    smartDarkBoard ? 'border-white/30' : 'border-black/20',
                    isSelected && 'ring-2 ring-[var(--accent-os)] ring-offset-1',
                  )}
                />
              );
            })}
          </div>
        </div>
      )}

      <div
        className={cn(
          'flex items-center justify-between gap-2 border-t pt-2.5',
          smartDarkBoard ? 'border-slate-700/80' : 'border-[var(--border-hairline)]',
        )}
      >
        <label className="flex flex-1 cursor-pointer items-center gap-2.5 text-xs font-medium">
          <input
            type="color"
            data-testid="custom-color-input"
            value={normalizeHexForInput(color)}
            onChange={(e) => onChange(e.target.value)}
            aria-label="Chọn màu tùy ý từ bảng màu hệ thống"
            className="h-7 w-9 cursor-pointer rounded-md border border-[var(--border-hairline)] bg-transparent p-0.5"
          />
          <span>Màu tùy ý...</span>
        </label>
        <span
          className={cn(
            'rounded-md px-1.5 py-0.5 font-mono text-[10.5px] uppercase',
            smartDarkBoard
              ? 'bg-slate-800 text-slate-300'
              : 'bg-[var(--bg-surface)] text-[var(--text-secondary)]',
          )}
        >
          {normalizeHexForInput(color)}
        </span>
      </div>
    </div>
  );
};

const PenStrokePreviewCanvas: FC<{
  readonly preset: PenPreset;
  readonly smartDarkBoard?: boolean;
}> = ({ preset, smartDarkBoard = false }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = 248;
    const h = 44;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const points = Array.from({ length: 38 }, (_, i) => {
      const t = i / 37;
      return {
        x: 16 + t * (w - 32),
        y: h / 2 - Math.sin(t * Math.PI * 2.2) * 12,
        pressure: 0.42 + 0.36 * Math.sin(t * Math.PI),
      };
    });

    const effectiveOpacity =
      preset.opacity ??
      (preset.penKind === 'highlighter' ? 0.34 : preset.penKind === 'pencil' ? 0.78 : 1);

    drawInkStroke(
      ctx,
      {
        id: 'preview',
        penKind: preset.penKind,
        lineStyle: preset.lineStyle ?? 'solid',
        color: preset.color,
        width: Math.min(20, preset.width),
        opacity: effectiveOpacity,
        streamline: preset.streamline ?? 0.58,
        points,
      },
      { isDarkSurface: smartDarkBoard, smartDarkBoard },
    );
  }, [
    preset.color,
    preset.lineStyle,
    preset.opacity,
    preset.penKind,
    preset.streamline,
    preset.width,
    smartDarkBoard,
  ]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: '100%', height: 44 }}
      className={cn(
        'block rounded-xl border',
        smartDarkBoard
          ? 'border-slate-700/70 bg-[#14181F]'
          : 'border-[var(--border-hairline)]/60 bg-[var(--bg-surface)]/65',
      )}
    />
  );
};

export const PenSettingsPopover: FC<{
  readonly preset: PenPreset;
  readonly smartDarkBoard?: boolean;
  readonly inkMode?: InkRecognitionMode;
  readonly onChangeInkMode?: (mode: InkRecognitionMode) => void;
  readonly onSelectPenStyle?: (style: 'fountain' | 'ballpoint' | 'highlighter' | 'dashed') => void;
  readonly onChange: (patch: Partial<Omit<PenPreset, 'id'>>) => void;
}> = ({
  preset,
  smartDarkBoard = false,
  inkMode = 'ink',
  onChangeInkMode,
  onSelectPenStyle,
  onChange,
}) => {
  const isHighlighter = preset.penKind === 'highlighter';
  const isDashed = preset.lineStyle === 'dashed';
  const highlighterOpacity = preset.opacity ?? 0.34;
  const currentStyle: 'fountain' | 'ballpoint' | 'highlighter' | 'dashed' = isHighlighter
    ? 'highlighter'
    : isDashed
      ? 'dashed'
      : preset.penKind === 'fountain'
        ? 'fountain'
        : 'ballpoint';

  return (
    <div
      data-testid="pen-settings-popover"
      className={cn(
        'w-[280px] space-y-3 rounded-2xl border p-3.5 shadow-2xl',
        smartDarkBoard
          ? 'border-slate-700/80 bg-[#1B222D] text-slate-100'
          : 'border-[var(--border-hairline)] bg-[var(--bg-workspace)] text-[var(--text-main)]',
      )}
    >
      {/* Xem trước đường nét thật */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <p
            className={cn(
              'font-mono text-[10px] font-semibold tracking-wider uppercase',
              smartDarkBoard ? 'text-slate-400' : 'text-[var(--text-muted)]',
            )}
          >
            {isHighlighter
              ? 'Cỡ ngòi · Bút dạ quang'
              : isDashed
                ? 'Cỡ ngòi · Bút nét đứt'
                : 'Cỡ ngòi · Bút mực'}
          </p>
          <span className="font-mono text-[11px] font-semibold tabular-nums">
            {formatPxValue(preset.width)} px
          </span>
        </div>

        <PenStrokePreviewCanvas preset={preset} smartDarkBoard={smartDarkBoard} />

        {/* 4 mức preset cỡ ngòi chuẩn */}
        <div className="grid grid-cols-4 gap-1.5">
          {PEN_WIDTH_PRESETS.map((item) => {
            const active = Math.abs(preset.width - item.width) < 0.15;
            const dotPx = Math.max(3, Math.min(11, Math.round(item.width * 1.7)));
            return (
              <button
                key={item.label}
                type="button"
                data-testid={`pen-width-preset-${item.width}`}
                aria-pressed={active}
                onClick={() => onChange({ width: item.width })}
                className={cn(
                  'flex cursor-pointer flex-col items-center gap-1 rounded-xl border px-1 py-1.5 text-[10.5px] font-medium transition-colors',
                  active
                    ? 'border-[var(--accent-os)] bg-[var(--accent-os)] text-white'
                    : smartDarkBoard
                      ? 'border-slate-700 bg-slate-800/70 text-slate-200 hover:bg-slate-700'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-main)]',
                )}
              >
                <span className="flex h-3.5 items-center justify-center">
                  <span
                    style={{ width: dotPx, height: dotPx }}
                    className="rounded-full bg-current"
                  />
                </span>
                <span className="leading-tight">{item.label}</span>
                <span className="font-mono text-[9.5px] opacity-80">
                  {formatPxValue(item.width)}px
                </span>
              </button>
            );
          })}
        </div>

        {/* Thanh trượt tinh chỉnh liên tục 1px–28px */}
        <input
          type="range"
          data-testid="pen-width-slider"
          min={1}
          max={28}
          step={0.1}
          value={Math.min(28, Math.max(1, preset.width))}
          onChange={(e) => onChange({ width: Number(e.target.value) })}
          aria-label="Tinh chỉnh cỡ ngòi từ 1px đến 28px"
          className="w-full accent-[var(--accent-os)]"
        />
      </div>

      {/* Chọn nhanh 4 kiểu ngòi chuẩn (đồng bộ trực tiếp với thanh công cụ) */}
      {onSelectPenStyle && (
        <div
          className={cn(
            'space-y-1.5 border-t pt-2.5',
            smartDarkBoard ? 'border-slate-700/80' : 'border-[var(--border-hairline)]',
          )}
        >
          <p
            className={cn(
              'font-mono text-[10px] font-semibold tracking-wider uppercase',
              smartDarkBoard ? 'text-slate-400' : 'text-[var(--text-muted)]',
            )}
          >
            Loại bút & kiểu ngòi
          </p>
          <div className="grid grid-cols-2 gap-1.5">
            {(
              [
                { id: 'fountain', label: 'Bút máy (thanh–đậm)' },
                { id: 'ballpoint', label: 'Bút bi (nét đều)' },
                { id: 'highlighter', label: 'Dạ quang (dưới chữ)' },
                { id: 'dashed', label: 'Bút nét đứt' },
              ] as const
            ).map((opt) => {
              const active = currentStyle === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  data-testid={`pen-style-${opt.id}`}
                  aria-pressed={active}
                  onClick={() => onSelectPenStyle(opt.id)}
                  className={cn(
                    'cursor-pointer rounded-lg border px-2 py-1.5 text-left text-[10.5px] font-medium transition-colors',
                    active
                      ? 'border-[var(--accent-os)] bg-[var(--accent-os)] text-white'
                      : smartDarkBoard
                        ? 'border-slate-700 bg-slate-800/70 text-slate-200 hover:bg-slate-700'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-main)]',
                  )}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Thanh chỉnh độ mờ (opacity) riêng cho Bút dạ quang */}
      {isHighlighter && (
        <div
          className={cn(
            'space-y-1.5 border-t pt-2.5',
            smartDarkBoard ? 'border-slate-700/80' : 'border-[var(--border-hairline)]',
          )}
        >
          <div
            className={cn(
              'flex items-center justify-between font-mono text-[10px]',
              smartDarkBoard ? 'text-slate-400' : 'text-[var(--text-muted)]',
            )}
          >
            <span>Độ mờ dạ quang (Opacity)</span>
            <span className="font-semibold tabular-nums">
              {Math.round(highlighterOpacity * 100)}%
            </span>
          </div>
          <input
            type="range"
            data-testid="highlighter-opacity-slider"
            min={0.12}
            max={0.7}
            step={0.02}
            value={highlighterOpacity}
            onChange={(e) => onChange({ opacity: Number(e.target.value) })}
            aria-label="Độ mờ bút dạ quang"
            className="w-full accent-[var(--accent-os)]"
          />
          <div className="grid grid-cols-3 gap-1">
            {(
              [
                { label: 'Nhẹ 22%', val: 0.22 },
                { label: 'Chuẩn 34%', val: 0.34 },
                { label: 'Đậm 50%', val: 0.5 },
              ] as const
            ).map((opt) => {
              const active = Math.abs(highlighterOpacity - opt.val) < 0.03;
              return (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() => onChange({ opacity: opt.val })}
                  className={cn(
                    'cursor-pointer rounded-lg border py-1 text-[10px] font-medium transition-colors',
                    active
                      ? 'border-[var(--accent-os)] bg-[var(--accent-os)] text-white'
                      : smartDarkBoard
                        ? 'border-slate-700 bg-slate-800/70 text-slate-300 hover:bg-slate-700'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-main)]',
                  )}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Kiểu đầu ngòi phụ cho Bút mực */}
      {!isHighlighter && !isDashed && (
        <div
          className={cn(
            'space-y-1.5 border-t pt-2.5',
            smartDarkBoard ? 'border-slate-700/80' : 'border-[var(--border-hairline)]',
          )}
        >
          <p
            className={cn(
              'font-mono text-[10px] font-semibold tracking-wider uppercase',
              smartDarkBoard ? 'text-slate-400' : 'text-[var(--text-muted)]',
            )}
          >
            Kiểu nét mực
          </p>
          <div className="grid grid-cols-3 gap-1.5">
            {INK_NIB_TYPES.map((item) => {
              const Icon = item.icon;
              const active = preset.penKind === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onChange({ penKind: item.id, lineStyle: 'solid' })}
                  className={cn(
                    'flex cursor-pointer items-center justify-center gap-1 rounded-lg border py-1.5 text-[10.5px] font-medium transition-colors',
                    active
                      ? 'border-[var(--accent-os)] bg-[var(--accent-os)] text-white'
                      : smartDarkBoard
                        ? 'border-slate-700 bg-slate-800/70 text-slate-200 hover:bg-slate-700'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-main)]',
                  )}
                >
                  <Icon className="h-3 w-3" aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Độ mượt chữ viết (Khử rung) */}
      <div
        className={cn(
          'space-y-1.5 border-t pt-2.5',
          smartDarkBoard ? 'border-slate-700/80' : 'border-[var(--border-hairline)]',
        )}
      >
        <div
          className={cn(
            'flex items-center justify-between font-mono text-[10px]',
            smartDarkBoard ? 'text-slate-400' : 'text-[var(--text-muted)]',
          )}
        >
          <span>Độ mượt chữ viết (Khử rung)</span>
          <span>{Math.round((preset.streamline ?? 0.58) * 100)}%</span>
        </div>
        <div className="grid grid-cols-3 gap-1">
          {(
            [
              { label: 'Tự nhiên', val: 0.25 },
              { label: 'Mượt chuẩn', val: 0.58 },
              { label: 'Thư pháp', val: 0.82 },
            ] as const
          ).map((item) => {
            const curStreamline = preset.streamline ?? 0.58;
            const active = Math.abs(curStreamline - item.val) < 0.08;
            return (
              <button
                key={item.label}
                type="button"
                data-testid={`pen-streamline-${Math.round(item.val * 100)}`}
                onClick={() => onChange({ streamline: item.val })}
                className={cn(
                  'cursor-pointer rounded-md border py-1 text-[10px] font-medium transition-colors',
                  active
                    ? 'border-[var(--accent-os)] bg-[var(--accent-os)] text-white'
                    : smartDarkBoard
                      ? 'border-slate-700 bg-slate-800/70 text-slate-300 hover:bg-slate-700'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-main)]',
                )}
              >
                {item.label}
              </button>
            );
          })}
        </div>
        <input
          type="range"
          data-testid="pen-streamline-slider"
          min={0}
          max={0.9}
          step={0.04}
          value={preset.streamline ?? 0.58}
          onChange={(e) => onChange({ streamline: Number(e.target.value) })}
          aria-label="Độ mượt chữ viết"
          className="w-full accent-[var(--accent-os)]"
        />
      </div>

      {/* Chế độ Tự nắn nét / Tự nắn hình */}
      {onChangeInkMode && (
        <div
          className={cn(
            'space-y-1.5 border-t pt-2.5',
            smartDarkBoard ? 'border-slate-700/80' : 'border-[var(--border-hairline)]',
          )}
        >
          <div className="flex items-center justify-between">
            <p
              className={cn(
                'font-mono text-[10px] font-semibold tracking-wider uppercase',
                smartDarkBoard ? 'text-slate-400' : 'text-[var(--text-muted)]',
              )}
            >
              Tự nắn nét khi vẽ
            </p>
            <span
              className={cn(
                'font-mono text-[9.5px]',
                smartDarkBoard ? 'text-slate-400' : 'text-[var(--text-muted)]',
              )}
            >
              Hoặc giữ 0.45s
            </span>
          </div>
          <div className="grid grid-cols-3 gap-1">
            {(
              [
                { id: 'ink', label: 'Tự do' },
                { id: 'line', label: 'Nắn thẳng' },
                { id: 'shape-and-line', label: 'Nắn hình' },
              ] as const
            ).map((opt) => {
              const active = inkMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  data-testid={`pen-ink-mode-${opt.id}`}
                  aria-pressed={active}
                  onClick={() => onChangeInkMode(opt.id)}
                  className={cn(
                    'cursor-pointer rounded-md border py-1 text-[10px] font-medium transition-colors',
                    active
                      ? 'border-[var(--accent-os)] bg-[var(--accent-os)] text-white'
                      : smartDarkBoard
                        ? 'border-slate-700 bg-slate-800/70 text-slate-300 hover:bg-slate-700'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-main)]',
                  )}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export const InkModePopover: FC<{
  readonly mode: InkRecognitionMode;
  readonly onChange: (mode: InkRecognitionMode) => void;
}> = ({ mode, onChange }) => {
  const options: readonly {
    readonly id: InkRecognitionMode;
    readonly label: string;
    readonly desc: string;
  }[] = [
    { id: 'ink', label: 'Mực tự do (Ink)', desc: 'Viết tay mượt tự nhiên' },
    { id: 'shape', label: 'Tự nắn hình (Ink to Shape)', desc: 'Nắn tròn, elip, vuông, tam giác' },
    { id: 'line', label: 'Tự nắn thẳng (Ink to Line)', desc: 'Nắn nét thẳng hút góc 45°' },
    { id: 'shape-and-line', label: 'Nắn Hình & Đường', desc: 'Tự nhận diện cả hai' },
  ];

  return (
    <div
      data-testid="ink-mode-popover"
      className="w-68 space-y-1 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-workspace)] p-2 shadow-2xl"
    >
      {options.map((opt) => (
        <button
          key={opt.id}
          type="button"
          onClick={() => onChange(opt.id)}
          className={cn(
            'flex w-full cursor-pointer flex-col rounded-xl px-3 py-2 text-left transition-colors',
            mode === opt.id
              ? 'bg-[var(--accent-os)] text-white'
              : 'text-[var(--text-main)] hover:bg-[var(--bg-surface)]',
          )}
        >
          <span className="text-[13px] font-semibold">{opt.label}</span>
          <span
            className={cn(
              'text-[11.5px]',
              mode === opt.id ? 'text-white/85' : 'text-[var(--text-muted)]',
            )}
          >
            {opt.desc}
          </span>
        </button>
      ))}
    </div>
  );
};

const SHAPE_LIST: readonly {
  readonly id: ShapeToolKind;
  readonly label: string;
  readonly icon: typeof Minus;
}[] = [
  { id: 'line', label: 'Nét liền', icon: Minus },
  { id: 'dashed-line', label: 'Nét đứt', icon: Minus },
  { id: 'dash-dot-line', label: 'Chấm gạch', icon: Minus },
  { id: 'arrow', label: 'Vectơ →', icon: MoveRight },
  { id: 'double-arrow', label: 'Mũi tên ↔', icon: MoveRight },
  { id: 'circle', label: 'Đường tròn', icon: Circle },
  { id: 'ellipse', label: 'Elip', icon: Circle },
  { id: 'rect', label: 'Chữ nhật', icon: Square },
  { id: 'parallelogram', label: 'Mặt phẳng (α)', icon: Diamond },
  { id: 'triangle', label: 'Tam giác', icon: Triangle },
  { id: 'right-triangle', label: 'TG vuông', icon: Triangle },
  { id: 'diamond', label: 'Hình thoi', icon: Diamond },
  { id: 'pentagon', label: 'Ngũ giác', icon: Pentagon },
  { id: 'hexagon', label: 'Lục giác', icon: Hexagon },
];

export const ShapePickerPopover: FC<{
  readonly activeShape: ShapeToolKind;
  readonly onSelectShape: (kind: ShapeToolKind) => void;
  readonly onSelectTextTool: () => void;
}> = ({ activeShape, onSelectShape, onSelectTextTool }) => (
  <div
    data-testid="shape-picker-popover"
    className="w-[320px] space-y-2.5 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-workspace)] p-3.5 shadow-2xl"
  >
    <button
      type="button"
      onClick={onSelectTextTool}
      className="flex w-full cursor-pointer items-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2.5 text-[13px] font-semibold text-[var(--text-main)] hover:border-[var(--accent-os)]/50 hover:text-[var(--accent-os)]"
    >
      <Type className="h-4 w-4 text-[var(--accent-os)]" aria-hidden="true" />
      <span>Chèn chữ / Công thức KaTeX (T)</span>
    </button>

    <div className="grid grid-cols-3 gap-1.5">
      {SHAPE_LIST.map((item) => {
        const Icon = item.icon;
        const active = activeShape === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelectShape(item.id)}
            className={cn(
              'flex cursor-pointer flex-col items-center gap-1.5 rounded-xl border px-2 py-2.5 text-xs font-medium transition-colors',
              active
                ? 'border-[var(--accent-os)] bg-[var(--accent-os)] text-white'
                : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-main)]',
            )}
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
            <span className="truncate">{item.label}</span>
          </button>
        );
      })}
    </div>
  </div>
);

export const EraserModePopover: FC<{
  readonly mode: EraserMode;
  readonly eraserSize: number;
  readonly smartDarkBoard?: boolean;
  readonly onChangeMode: (mode: EraserMode) => void;
  readonly onChangeSize: (size: number) => void;
  readonly onClearPage: () => void;
}> = ({ mode, eraserSize, smartDarkBoard = false, onChangeMode, onChangeSize, onClearPage }) => {
  const [confirmClear, setConfirmClear] = useState(false);
  const isStrokeMode = mode === 'stroke';
  const previewDotSize = Math.max(8, Math.min(48, Math.round(eraserSize)));

  return (
    <div
      data-testid="eraser-mode-popover"
      className={cn(
        'w-[276px] space-y-3 rounded-2xl border p-3.5 shadow-2xl',
        smartDarkBoard
          ? 'border-slate-700/80 bg-[#1B222D] text-slate-100'
          : 'border-[var(--border-hairline)] bg-[var(--bg-workspace)] text-[var(--text-main)]',
      )}
    >
      <div className="space-y-1.5">
        <p
          className={cn(
            'font-mono text-[10px] font-semibold tracking-wider uppercase',
            smartDarkBoard ? 'text-slate-400' : 'text-[var(--text-muted)]',
          )}
        >
          Chế độ tẩy
        </p>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            data-testid="eraser-mode-stroke"
            aria-pressed={isStrokeMode}
            onClick={() => onChangeMode('stroke')}
            className={cn(
              'flex cursor-pointer flex-col items-start gap-0.5 rounded-xl border px-2.5 py-2 text-left transition-colors',
              isStrokeMode
                ? 'border-[var(--accent-os)] bg-[var(--accent-os)] text-white'
                : smartDarkBoard
                  ? 'border-slate-700 bg-slate-800/70 text-slate-200 hover:bg-slate-700'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-main)] hover:bg-[var(--bg-surface-hover)]',
            )}
          >
            <span className="flex items-center gap-1.5 text-xs font-semibold">
              <Eraser className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Tẩy nguyên nét</span>
            </span>
            <span
              className={cn(
                'text-[10.5px]',
                isStrokeMode
                  ? 'text-white/85'
                  : smartDarkBoard
                    ? 'text-slate-400'
                    : 'text-[var(--text-muted)]',
              )}
            >
              Xóa trọn nét chạm
            </span>
          </button>

          <button
            type="button"
            data-testid="eraser-mode-partial"
            aria-pressed={!isStrokeMode}
            onClick={() => onChangeMode('segment-md')}
            className={cn(
              'flex cursor-pointer flex-col items-start gap-0.5 rounded-xl border px-2.5 py-2 text-left transition-colors',
              !isStrokeMode
                ? 'border-[var(--accent-os)] bg-[var(--accent-os)] text-white'
                : smartDarkBoard
                  ? 'border-slate-700 bg-slate-800/70 text-slate-200 hover:bg-slate-700'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-main)] hover:bg-[var(--bg-surface-hover)]',
            )}
          >
            <span className="flex items-center gap-1.5 text-xs font-semibold">
              <Eraser className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Tẩy từng phần</span>
            </span>
            <span
              className={cn(
                'text-[10.5px]',
                !isStrokeMode
                  ? 'text-white/85'
                  : smartDarkBoard
                    ? 'text-slate-400'
                    : 'text-[var(--text-muted)]',
              )}
            >
              Gọt đoạn theo đầu tẩy
            </span>
          </button>
        </div>
      </div>

      {/* Thanh chọn kích thước đầu tẩy */}
      <div
        className={cn(
          'space-y-1.5 border-t pt-2.5',
          smartDarkBoard ? 'border-slate-700/80' : 'border-[var(--border-hairline)]',
        )}
      >
        <div className="flex items-center justify-between">
          <span
            className={cn(
              'font-mono text-[10px] font-semibold tracking-wider uppercase',
              smartDarkBoard ? 'text-slate-400' : 'text-[var(--text-muted)]',
            )}
          >
            Kích thước đầu tẩy
          </span>
          <span className="flex items-center gap-2 font-mono text-[11px] font-semibold tabular-nums">
            <span className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-xl border border-[var(--border-hairline)]/60 bg-[var(--bg-surface)]/50">
              <span
                data-testid="eraser-preview-ring"
                style={{ width: previewDotSize, height: previewDotSize }}
                className={cn(
                  'inline-block rounded-full border-2 border-dashed transition-all duration-100',
                  smartDarkBoard
                    ? 'border-slate-200 bg-rose-400/15'
                    : 'border-slate-700 bg-rose-500/10',
                )}
              />
            </span>
            <span>{eraserSize} px</span>
          </span>
        </div>

        <input
          type="range"
          data-testid="eraser-size-slider"
          min={6}
          max={48}
          step={2}
          value={eraserSize}
          onChange={(e) => onChangeSize(Number(e.target.value))}
          aria-label="Kích thước đầu tẩy"
          className="w-full accent-[var(--accent-os)]"
        />

        <div className="grid grid-cols-3 gap-1">
          {(
            [
              { label: 'Nhỏ', val: 10 },
              { label: 'Vừa', val: 20 },
              { label: 'Lớn', val: 34 },
            ] as const
          ).map((item) => {
            const active = Math.abs(eraserSize - item.val) <= 2;
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => onChangeSize(item.val)}
                className={cn(
                  'cursor-pointer rounded-lg border py-1 text-[10.5px] font-medium transition-colors',
                  active
                    ? 'border-[var(--accent-os)] bg-[var(--accent-os)] text-white'
                    : smartDarkBoard
                      ? 'border-slate-700 bg-slate-800/70 text-slate-300 hover:bg-slate-700'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-main)]',
                )}
              >
                {item.label} ({item.val})
              </button>
            );
          })}
        </div>
      </div>

      {/* Xóa sạch trang (có xác nhận 2 bước) */}
      <div
        className={cn(
          'border-t pt-2.5',
          smartDarkBoard ? 'border-slate-700/80' : 'border-[var(--border-hairline)]',
        )}
      >
        {confirmClear ? (
          <div
            className={cn(
              'space-y-2 rounded-xl border p-2.5',
              smartDarkBoard
                ? 'border-rose-500/40 bg-rose-950/40 text-rose-100'
                : 'border-rose-200 bg-rose-50/80 text-rose-900 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-100',
            )}
          >
            <p className="text-xs font-semibold">Xóa sạch toàn bộ nét và hình trên trang này?</p>
            <div className="flex items-center justify-end gap-1.5">
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className={cn(
                  'cursor-pointer rounded-lg px-2.5 py-1 text-xs font-medium',
                  smartDarkBoard
                    ? 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                    : 'bg-[var(--bg-workspace)] text-[var(--text-secondary)] hover:text-[var(--text-main)]',
                )}
              >
                Hủy
              </button>
              <button
                type="button"
                data-testid="confirm-clear-page-btn"
                onClick={() => {
                  setConfirmClear(false);
                  onClearPage();
                }}
                className="cursor-pointer rounded-lg bg-[#DC2626] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#B91C1C]"
              >
                Xác nhận xóa
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            data-testid="clear-page-btn"
            onClick={() => setConfirmClear(true)}
            className={cn(
              'flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-colors',
              smartDarkBoard
                ? 'text-rose-300 hover:bg-rose-950/50'
                : 'text-[#B91C1C] hover:bg-[#FBF4F3] dark:text-rose-300 dark:hover:bg-[#241615]',
            )}
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Xóa sạch trang hiện tại</span>
          </button>
        )}
      </div>
    </div>
  );
};

export const SelectionModePopover: FC<{
  readonly mode: SelectionMode;
  readonly smartDarkBoard?: boolean;
  readonly onChange: (mode: SelectionMode) => void;
}> = ({ mode, smartDarkBoard = false, onChange }) => {
  const options: readonly {
    readonly id: Exclude<SelectionMode, 'spacer'>;
    readonly label: string;
    readonly desc: string;
    readonly icon: typeof SquareDashed;
  }[] = [
    {
      id: 'lasso',
      label: 'Khoanh tự do (Lasso)',
      desc: 'Khoanh chọn linh hoạt cụm nét & hình',
      icon: Lasso,
    },
    {
      id: 'rect',
      label: 'Khung chữ nhật',
      desc: 'Kéo chọn nhanh khối chữ, bảng, đồ thị',
      icon: SquareDashed,
    },
  ];

  return (
    <div
      data-testid="selection-mode-popover"
      className={cn(
        'w-64 space-y-1 rounded-2xl border p-2 shadow-2xl',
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
        Chế độ chọn vùng (V)
      </p>
      {options.map((opt) => {
        const Icon = opt.icon;
        const active = mode === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            data-testid={`selection-mode-${opt.id}`}
            aria-pressed={active}
            onClick={() => onChange(opt.id)}
            className={cn(
              'flex w-full cursor-pointer items-start gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors',
              active
                ? 'bg-[var(--accent-os)] text-white'
                : smartDarkBoard
                  ? 'text-slate-100 hover:bg-slate-700/70'
                  : 'text-[var(--text-main)] hover:bg-[var(--bg-surface)]',
            )}
          >
            <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="min-w-0">
              <span className="block text-xs font-semibold">{opt.label}</span>
              <span
                className={cn(
                  'block text-[10.5px]',
                  active
                    ? 'text-white/85'
                    : smartDarkBoard
                      ? 'text-slate-400'
                      : 'text-[var(--text-muted)]',
                )}
              >
                {opt.desc}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
};
