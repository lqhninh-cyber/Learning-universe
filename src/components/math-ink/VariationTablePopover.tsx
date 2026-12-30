import { Check, Minus, Plus, Sparkles, Table2 } from 'lucide-react';
import { type FC, useEffect, useRef, useState } from 'react';
import {
  generateVariationTableFromExpression,
  mapColorForSmartDarkBoard,
  parseIntegralBound,
  renderVariationTableOnCanvas,
  VARIATION_TABLE_PRESETS,
  type InkVariationTableItem,
  type VariationExtremaSummary,
  type VariationMarkerKind,
  type VariationSignValue,
  type VariationTableMode,
} from '@/features/math-ink';
import { cn } from '@/shared/lib/cn';
import { DockedMathPanel } from './DockedMathPanel';

export interface VariationTablePopoverProps {
  readonly initialTable?: InkVariationTableItem | null;
  readonly onInsert: (table: Omit<InkVariationTableItem, 'id' | 'x' | 'y'>) => void;
  readonly onUpdateExisting?: (tableId: string, patch: Partial<InkVariationTableItem>) => void;
  readonly onClose: () => void;
  readonly smartDarkBoard?: boolean;
}

const TABLE_COLORS = ['#111827', '#1D4ED8', '#1B5E4A', '#8C5828', '#DC2626'] as const;

const MARKER_CYCLE: readonly VariationMarkerKind[] = ['zero', 'double-bar', 'bar', 'none'];
const MARKER_TEXT: Readonly<Record<VariationMarkerKind, string>> = {
  zero: '0',
  'double-bar': '||',
  bar: '|',
  none: '·',
};

export const VariationTablePopover: FC<VariationTablePopoverProps> = ({
  initialTable = null,
  onInsert,
  onUpdateExisting,
  onClose,
  smartDarkBoard = false,
}) => {
  const isEditing = Boolean(initialTable && onUpdateExisting);
  const defaultPreset = VARIATION_TABLE_PRESETS[0]!;

  const [mode, setMode] = useState<VariationTableMode>(initialTable?.mode ?? defaultPreset.mode);
  const [color, setColor] = useState<string>(initialTable?.color ?? '#111827');
  const [widthPx, setWidthPx] = useState<number>(initialTable?.width ?? 520);
  const [xLabel, setXLabel] = useState<string>(initialTable?.xLabel ?? defaultPreset.xLabel);
  const [derivativeLabel, setDerivativeLabel] = useState<string>(
    initialTable?.derivativeLabel ?? defaultPreset.derivativeLabel,
  );
  const [valueLabel, setValueLabel] = useState<string>(
    initialTable?.valueLabel ?? defaultPreset.valueLabel,
  );
  const [xPoints, setXPoints] = useState<string[]>(() => [
    ...(initialTable?.xPoints ?? defaultPreset.xPoints),
  ]);
  const [pointMarkers, setPointMarkers] = useState<VariationMarkerKind[]>(() => [
    ...(initialTable?.pointMarkers ?? defaultPreset.pointMarkers),
  ]);
  const [intervalSigns, setIntervalSigns] = useState<VariationSignValue[]>(() => [
    ...(initialTable?.intervalSigns ?? defaultPreset.intervalSigns),
  ]);
  const [yValues, setYValues] = useState<string[]>(() => [
    ...(initialTable?.yValues ?? defaultPreset.yValues),
  ]);
  const [autoExpr, setAutoExpr] = useState<string>('x^3 - 3x + 2');
  const [useClosedDomain, setUseClosedDomain] = useState<boolean>(false);
  const [domainAExpr, setDomainAExpr] = useState<string>('-1');
  const [domainBExpr, setDomainBExpr] = useState<string>('3');
  const [extremaSummary, setExtremaSummary] = useState<VariationExtremaSummary | null>(null);
  const [autoExprError, setAutoExprError] = useState<string | null>(null);

  const previewRef = useRef<HTMLCanvasElement>(null);
  const heightPx = mode === 'sign' ? Math.round(widthPx * 0.25) : Math.round(widthPx * 0.44);

  const handleAutoGenerateFromExpr = () => {
    let closedDomain: { readonly a: number; readonly b: number } | undefined;
    if (useClosedDomain) {
      const a = parseIntegralBound(domainAExpr);
      const b = parseIntegralBound(domainBExpr);
      if (a === null || b === null || !(b > a)) {
        setAutoExprError('Cận đoạn [a; b] không hợp lệ (cần a < b, hỗ trợ số hoặc pi).');
        return;
      }
      closedDomain = { a, b };
    }
    const res = generateVariationTableFromExpression(autoExpr, -10, 10, closedDomain);
    if (!res.ok) {
      setAutoExprError(res.error);
      setExtremaSummary(null);
      return;
    }
    setAutoExprError(null);
    setExtremaSummary(res.extremaSummary ?? null);
    setMode('variation');
    setXLabel('x');
    setDerivativeLabel("y'");
    setValueLabel('y');
    setXPoints([...res.xPoints]);
    setPointMarkers([...res.pointMarkers]);
    setIntervalSigns([...res.intervalSigns]);
    setYValues([...res.yValues]);
  };

  const applyPreset = (presetId: string) => {
    const preset = VARIATION_TABLE_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setMode(preset.mode);
    setXLabel(preset.xLabel);
    setDerivativeLabel(preset.derivativeLabel);
    setValueLabel(preset.valueLabel);
    setXPoints([...preset.xPoints]);
    setPointMarkers([...preset.pointMarkers]);
    setIntervalSigns([...preset.intervalSigns]);
    setYValues([...preset.yValues]);
  };

  const handleAddCriticalPoint = () => {
    if (xPoints.length >= 7) return;
    const insertIdx = xPoints.length - 1;
    setXPoints((prev) => [...prev.slice(0, insertIdx), '2', prev[insertIdx]!]);
    setPointMarkers((prev) => [...prev, 'zero']);
    setIntervalSigns((prev) => {
      const last = prev[prev.length - 1] ?? '+';
      return [...prev, last === '+' ? '-' : '+'];
    });
    setYValues((prev) => [...prev.slice(0, insertIdx), '0', prev[insertIdx]!]);
  };

  const handleRemoveCriticalPoint = () => {
    if (xPoints.length <= 3) return;
    const removeIdx = xPoints.length - 2;
    setXPoints((prev) => prev.filter((_, idx) => idx !== removeIdx));
    setPointMarkers((prev) => prev.slice(0, -1));
    setIntervalSigns((prev) => prev.slice(0, -1));
    setYValues((prev) => prev.filter((_, idx) => idx !== removeIdx));
  };

  const cycleMarker = (markerIdx: number) => {
    setPointMarkers((prev) =>
      prev.map((m, i) => {
        if (i !== markerIdx) return m;
        const nextIdx = (MARKER_CYCLE.indexOf(m) + 1) % MARKER_CYCLE.length;
        return MARKER_CYCLE[nextIdx] ?? 'zero';
      }),
    );
  };

  const toggleSign = (signIdx: number) => {
    setIntervalSigns((prev) => prev.map((s, i) => (i === signIdx ? (s === '+' ? '-' : '+') : s)));
  };

  useEffect(() => {
    const canvas = previewRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const previewW = 396;
    const previewH = mode === 'sign' ? 104 : 168;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = previewW * dpr;
    canvas.height = previewH * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, previewW, previewH);

    renderVariationTableOnCanvas(
      ctx,
      {
        id: 'preview-vt',
        x: 4,
        y: 4,
        width: previewW - 8,
        height: previewH - 8,
        mode,
        color: smartDarkBoard ? mapColorForSmartDarkBoard(color, true) : color,
        xLabel,
        derivativeLabel,
        valueLabel,
        xPoints,
        pointMarkers,
        intervalSigns,
        yValues,
      },
      smartDarkBoard,
    );
  }, [
    color,
    derivativeLabel,
    intervalSigns,
    mode,
    pointMarkers,
    smartDarkBoard,
    valueLabel,
    xLabel,
    xPoints,
    yValues,
  ]);

  const handleSubmit = () => {
    const payload: Omit<InkVariationTableItem, 'id' | 'x' | 'y'> = {
      width: widthPx,
      height: heightPx,
      mode,
      color,
      xLabel: xLabel.trim() || 'x',
      derivativeLabel: derivativeLabel.trim() || (mode === 'sign' ? 'f(x)' : "y'"),
      valueLabel: valueLabel.trim() || 'y',
      xPoints,
      pointMarkers,
      intervalSigns,
      yValues,
    };

    if (isEditing && initialTable && onUpdateExisting) {
      onUpdateExisting(initialTable.id, payload);
    } else {
      onInsert(payload);
    }
    onClose();
  };

  return (
    <DockedMathPanel
      testId="variation-table-popover"
      title={isEditing ? 'Chỉnh sửa Bảng biến thiên' : 'Bảng biến thiên & Xét dấu'}
      subtitle="Chọn mẫu chuẩn hoặc chỉnh trực tiếp các mốc x, y', y"
      icon={<Table2 className="h-3.5 w-3.5" aria-hidden="true" />}
      onClose={onClose}
      closeAriaLabel="Đóng hộp tạo bảng biến thiên"
      smartDarkBoard={smartDarkBoard}
    >
      {/* Tạo nhanh Bảng biến thiên tự động từ biểu thức y = f(x) (trên ℝ hoặc đoạn [a; b]) */}
      <div className="mb-2.5 space-y-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2">
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-1 font-mono text-[10px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
            <Sparkles className="h-3 w-3 text-[var(--accent-os)]" aria-hidden="true" />
            <span>Tạo tự động từ y = f(x)</span>
          </span>
          <div className="inline-flex rounded-md border border-[var(--border-hairline)] bg-[var(--bg-workspace)] p-0.5 font-mono text-[10px]">
            <button
              type="button"
              data-testid="vt-domain-full"
              onClick={() => {
                setUseClosedDomain(false);
                setExtremaSummary(null);
              }}
              className={cn(
                'cursor-pointer rounded px-1.5 py-0.5 font-semibold transition-colors',
                !useClosedDomain
                  ? 'bg-[var(--accent-os)] text-white'
                  : 'text-[var(--text-secondary)]',
              )}
            >
              (-∞; +∞)
            </button>
            <button
              type="button"
              data-testid="vt-domain-closed"
              onClick={() => setUseClosedDomain(true)}
              className={cn(
                'cursor-pointer rounded px-1.5 py-0.5 font-semibold transition-colors',
                useClosedDomain
                  ? 'bg-[var(--accent-os)] text-white'
                  : 'text-[var(--text-secondary)]',
              )}
            >
              Đoạn [a; b]
            </button>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <input
            type="text"
            data-testid="vt-auto-expr-input"
            value={autoExpr}
            onChange={(e) => {
              setAutoExpr(e.target.value);
              setAutoExprError(null);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAutoGenerateFromExpr();
              }
            }}
            placeholder="VD: x^3 - 3x + 2, (2x-1)/(x-1)"
            aria-label="Biểu thức hàm số tạo bảng biến thiên"
            className="min-w-0 flex-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-workspace)] px-2 py-1 font-mono text-xs text-[var(--text-main)] focus:border-[var(--accent-os)] focus:outline-none"
          />
          <button
            type="button"
            data-testid="vt-auto-generate-btn"
            onClick={handleAutoGenerateFromExpr}
            className="shrink-0 cursor-pointer rounded-lg bg-[var(--accent-os)] px-2.5 py-1 text-[11px] font-semibold text-white transition-opacity hover:opacity-95 active:scale-95"
          >
            Tự điền
          </button>
        </div>
        {useClosedDomain && (
          <div className="flex items-center gap-1.5 font-mono text-[11px]">
            <span className="text-[var(--text-muted)]">Đoạn từ a =</span>
            <input
              type="text"
              data-testid="vt-domain-a-input"
              value={domainAExpr}
              onChange={(e) => setDomainAExpr(e.target.value)}
              aria-label="Cận dưới đoạn khảo sát a"
              placeholder="-1"
              className="w-16 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-workspace)] px-1.5 py-0.5 text-center text-xs"
            />
            <span className="text-[var(--text-muted)]">đến b =</span>
            <input
              type="text"
              data-testid="vt-domain-b-input"
              value={domainBExpr}
              onChange={(e) => setDomainBExpr(e.target.value)}
              aria-label="Cận trên đoạn khảo sát b"
              placeholder="3 hoặc pi"
              className="w-20 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-workspace)] px-1.5 py-0.5 text-center text-xs"
            />
          </div>
        )}
        {extremaSummary && (
          <p
            data-testid="vt-extrema-summary"
            className="rounded-md bg-emerald-500/12 px-2 py-0.5 font-mono text-[10.5px] font-semibold text-emerald-700 dark:text-emerald-300"
          >
            Trên [{domainAExpr}; {domainBExpr}]: max y = {extremaSummary.maxLabel} · min y ={' '}
            {extremaSummary.minLabel}
          </p>
        )}
        {autoExprError && (
          <p className="font-mono text-[10px] text-[#DC2626] dark:text-[#FCA5A5]">
            {autoExprError}
          </p>
        )}
      </div>

      {/* 4 mẫu chuẩn nhanh */}
      <div className="mb-2.5 grid grid-cols-4 gap-1">
        {VARIATION_TABLE_PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            data-testid={`vt-preset-${preset.id}`}
            onClick={() => applyPreset(preset.id)}
            title={preset.description}
            className="cursor-pointer rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-1.5 py-1.5 text-[10.5px] font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--accent-os)] hover:text-[var(--text-main)]"
          >
            {preset.label}
          </button>
        ))}
      </div>

      {/* Xem trước Canvas trực tiếp */}
      <div
        className={cn(
          'mb-2.5 overflow-hidden rounded-xl border border-[var(--border-hairline)] p-1',
          smartDarkBoard ? 'bg-[#14181F]' : 'bg-[#F8FAF9] dark:bg-[#101816]',
        )}
      >
        <canvas
          ref={previewRef}
          style={{ width: '100%', height: mode === 'sign' ? 104 : 168 }}
          className="block"
        />
      </div>

      {/* Chọn chế độ + thêm/bớt mốc */}
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="inline-flex rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-0.5">
          <button
            type="button"
            data-testid="vt-mode-variation"
            onClick={() => {
              setMode('variation');
              if (derivativeLabel === 'f(x)') setDerivativeLabel("y'");
            }}
            className={cn(
              'cursor-pointer rounded-md px-2 py-1 text-[10.5px] font-semibold transition-colors',
              mode === 'variation'
                ? 'bg-[var(--accent-os)] text-white'
                : 'text-[var(--text-secondary)]',
            )}
          >
            Bảng biến thiên
          </button>
          <button
            type="button"
            data-testid="vt-mode-sign"
            onClick={() => {
              setMode('sign');
              if (derivativeLabel === "y'") setDerivativeLabel('f(x)');
            }}
            className={cn(
              'cursor-pointer rounded-md px-2 py-1 text-[10.5px] font-semibold transition-colors',
              mode === 'sign' ? 'bg-[var(--accent-os)] text-white' : 'text-[var(--text-secondary)]',
            )}
          >
            Bảng xét dấu
          </button>
        </div>

        <div className="inline-flex items-center gap-1">
          <span className="font-mono text-[10px] text-[var(--text-muted)]">
            {xPoints.length - 2} mốc:
          </span>
          <button
            type="button"
            data-testid="vt-remove-point"
            disabled={xPoints.length <= 3}
            onClick={handleRemoveCriticalPoint}
            title="Bớt 1 mốc x"
            className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] disabled:opacity-35"
          >
            <Minus className="h-3 w-3" />
          </button>
          <button
            type="button"
            data-testid="vt-add-point"
            disabled={xPoints.length >= 7}
            onClick={handleAddCriticalPoint}
            title="Thêm 1 mốc x"
            className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] disabled:opacity-35"
          >
            <Plus className="h-3 w-3" />
          </button>
        </div>
      </div>

      {/* Trình sửa tương tác các dòng x, y', y */}
      <div className="mb-3 space-y-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]/65 p-2.5 text-[11px]">
        {/* Dòng x */}
        <div className="flex items-center gap-1.5">
          <input
            type="text"
            value={xLabel}
            onChange={(e) => setXLabel(e.target.value)}
            aria-label="Nhãn dòng x"
            className="w-9 shrink-0 rounded border border-[var(--border-hairline)] bg-[var(--bg-workspace)] px-1 py-1 text-center font-serif font-bold italic"
          />
          <div
            className="grid flex-1 gap-1"
            style={{ gridTemplateColumns: `repeat(${xPoints.length}, minmax(0, 1fr))` }}
          >
            {xPoints.map((val, idx) => (
              <input
                key={`xp-${idx}`}
                type="text"
                data-testid={`vt-x-input-${idx}`}
                value={val}
                onChange={(e) =>
                  setXPoints((prev) => prev.map((v, i) => (i === idx ? e.target.value : v)))
                }
                aria-label={`Mốc x thứ ${idx + 1}`}
                className="min-w-0 rounded border border-[var(--border-hairline)] bg-[var(--bg-workspace)] px-1 py-1 text-center font-mono text-[10.5px] focus:border-[var(--accent-os)] focus:outline-none"
              />
            ))}
          </div>
        </div>

        {/* Dòng dấu y' / f(x) */}
        <div className="flex items-center gap-1.5">
          <input
            type="text"
            value={derivativeLabel}
            onChange={(e) => setDerivativeLabel(e.target.value)}
            aria-label="Nhãn dòng đạo hàm hoặc xét dấu"
            className="w-9 shrink-0 rounded border border-[var(--border-hairline)] bg-[var(--bg-workspace)] px-1 py-1 text-center font-serif font-bold italic"
          />
          <div className="flex flex-1 flex-wrap items-center justify-between gap-1">
            {intervalSigns.map((sign, idx) => (
              <div key={`slot-${idx}`} className="flex flex-1 items-center gap-1">
                <button
                  type="button"
                  data-testid={`vt-sign-btn-${idx}`}
                  onClick={() => toggleSign(idx)}
                  title="Bấm để đảo dấu + / −"
                  className={cn(
                    'flex-1 cursor-pointer rounded-md border py-1 font-mono text-xs font-bold transition-colors',
                    sign === '+'
                      ? 'border-[#1B5E4A]/40 bg-[#EDF7F3] text-[#1B5E4A] dark:bg-[#13261F] dark:text-[#52B394]'
                      : 'border-[#8F3D35]/40 bg-[#FDF2F2] text-[#8F3D35] dark:bg-[#261414] dark:text-[#F87171]',
                  )}
                >
                  {sign === '-' ? '−' : '+'}
                </button>
                {idx < pointMarkers.length && (
                  <button
                    type="button"
                    data-testid={`vt-marker-btn-${idx}`}
                    onClick={() => cycleMarker(idx)}
                    title="Đổi ký hiệu tại mốc: 0 → || (không xác định) → | → trống"
                    className="h-7 min-w-[26px] cursor-pointer rounded-md border border-[var(--border-hairline)] bg-[var(--bg-workspace)] px-1 font-mono text-[11px] font-bold text-[var(--text-main)] hover:border-[var(--accent-os)]"
                  >
                    {MARKER_TEXT[pointMarkers[idx]!]}
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Dòng giá trị y (khi ở chế độ Bảng biến thiên) */}
        {mode === 'variation' && (
          <div className="flex items-center gap-1.5">
            <input
              type="text"
              value={valueLabel}
              onChange={(e) => setValueLabel(e.target.value)}
              aria-label="Nhãn dòng y"
              className="w-9 shrink-0 rounded border border-[var(--border-hairline)] bg-[var(--bg-workspace)] px-1 py-1 text-center font-serif font-bold italic"
            />
            <div
              className="grid flex-1 gap-1"
              style={{ gridTemplateColumns: `repeat(${yValues.length}, minmax(0, 1fr))` }}
            >
              {yValues.map((val, idx) => (
                <input
                  key={`yv-${idx}`}
                  type="text"
                  data-testid={`vt-y-input-${idx}`}
                  value={val}
                  onChange={(e) =>
                    setYValues((prev) => prev.map((v, i) => (i === idx ? e.target.value : v)))
                  }
                  placeholder={pointMarkers[idx - 1] === 'double-bar' ? '+∞ | -∞' : '0'}
                  aria-label={`Giá trị y thứ ${idx + 1}`}
                  className="min-w-0 rounded border border-[var(--border-hairline)] bg-[var(--bg-workspace)] px-1 py-1 text-center font-mono text-[10.5px] focus:border-[var(--accent-os)] focus:outline-none"
                />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Cỡ bảng + màu mực + nút chèn */}
      <div className="mb-2.5 flex items-center gap-2 text-[11px]">
        <span className="shrink-0 text-[var(--text-muted)]">Cỡ bảng ({widthPx}px)</span>
        <input
          type="range"
          min={340}
          max={760}
          step={20}
          value={widthPx}
          onChange={(e) => setWidthPx(Number(e.target.value))}
          className="flex-1 accent-[var(--accent-os)]"
        />
      </div>

      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          {TABLE_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setColor(c)}
              style={{ backgroundColor: c }}
              aria-label={`Màu mực bảng ${c}`}
              className={cn(
                'h-5 w-5 cursor-pointer rounded-full border border-black/15',
                color === c && 'ring-2 ring-[var(--accent-os)] ring-offset-1',
              )}
            />
          ))}
        </div>

        <button
          type="button"
          data-testid="insert-variation-table-confirm"
          onClick={handleSubmit}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#17332C] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#21463C]"
        >
          <Check className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{isEditing ? 'Cập nhật bảng' : 'Chèn vào trang'}</span>
        </button>
      </div>
    </DockedMathPanel>
  );
};
