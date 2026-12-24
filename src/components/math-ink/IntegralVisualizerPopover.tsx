import { Check, Layers, RotateCcw, Sparkles } from 'lucide-react';
import {
  type FC,
  type PointerEvent as ReactPointerEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  computeIntegralMetrics,
  formatIntegralValue,
  INTEGRAL_VISUAL_PRESETS,
  renderIntegralVisual,
  type InkIntegralVisualItem,
  type IntegralCrossSectionShape,
  type IntegralRevolutionAxis,
  type IntegralRiemannRule,
  type IntegralVisualMode,
} from '@/features/math-ink';
import { cn } from '@/shared/lib/cn';
import { DockedMathPanel } from './DockedMathPanel';

export interface IntegralVisualizerPopoverProps {
  /** Nếu truyền vào -> mở ở chế độ chỉnh sửa tại chỗ hình đang chọn */
  readonly initialItem?: InkIntegralVisualItem | null;
  readonly onInsert: (item: Omit<InkIntegralVisualItem, 'id' | 'x' | 'y'>) => void;
  readonly onUpdateExisting?: (itemId: string, patch: Partial<InkIntegralVisualItem>) => void;
  readonly onClose: () => void;
  readonly smartDarkBoard?: boolean;
}

const ACCENT_COLORS = ['#2563EB', '#1B5E4A', '#7C3AED', '#DC2626', '#0891B2', '#EA580C'] as const;

const MODE_TABS: readonly { readonly id: IntegralVisualMode; readonly label: string }[] = [
  { id: 'area-2d', label: 'Diện tích 2D' },
  { id: 'revolution-3d', label: 'Tròn xoay 3D' },
  { id: 'cross-section-3d', label: 'Thiết diện S(x)' },
];

const CROSS_SECTION_OPTIONS: readonly {
  readonly id: IntegralCrossSectionShape;
  readonly label: string;
  readonly formula: string;
}[] = [
  { id: 'square', label: 'Vuông', formula: 'w²' },
  { id: 'equilateral', label: 'Δ đều', formula: '√3/4·w²' },
  { id: 'semicircle', label: 'Nửa tròn', formula: 'π/8·w²' },
  { id: 'rect-half', label: 'CN ½', formula: '½w²' },
];

const RIEMANN_RULES: readonly { readonly id: IntegralRiemannRule; readonly label: string }[] = [
  { id: 'left', label: 'Trái' },
  { id: 'mid', label: 'Giữa' },
  { id: 'right', label: 'Phải' },
];

const IntegralGlyphIcon: FC<{ readonly className?: string }> = ({ className }) => (
  <span
    aria-hidden="true"
    className={cn('font-serif text-[15px] leading-none font-bold italic', className)}
  >
    ∫
  </span>
);

export const IntegralVisualizerPopover: FC<IntegralVisualizerPopoverProps> = ({
  initialItem = null,
  onInsert,
  onUpdateExisting,
  onClose,
  smartDarkBoard = false,
}) => {
  const isEditing = Boolean(initialItem && onUpdateExisting);
  const defaultPreset = INTEGRAL_VISUAL_PRESETS[0]!.config;

  const [mode, setMode] = useState<IntegralVisualMode>(initialItem?.mode ?? defaultPreset.mode);
  const [fExpr, setFExpr] = useState(initialItem?.fExpr ?? defaultPreset.fExpr);
  const [gExpr, setGExpr] = useState(initialItem?.gExpr ?? defaultPreset.gExpr);
  const [aExpr, setAExpr] = useState(initialItem?.aExpr ?? defaultPreset.aExpr);
  const [bExpr, setBExpr] = useState(initialItem?.bExpr ?? defaultPreset.bExpr);
  const [color, setColor] = useState(initialItem?.color ?? defaultPreset.color);
  const [secondaryColor, setSecondaryColor] = useState(
    initialItem?.secondaryColor ?? defaultPreset.secondaryColor ?? '#DC2626',
  );
  const [showStats, setShowStats] = useState(initialItem?.showStats ?? true);

  // Tùy chọn Diện tích 2D
  const [hatchDiff, setHatchDiff] = useState(initialItem?.hatchDiff ?? true);
  const [riemannEnabled, setRiemannEnabled] = useState(initialItem?.riemannEnabled ?? false);
  const [riemannCount, setRiemannCount] = useState(initialItem?.riemannCount ?? 12);
  const [riemannRule, setRiemannRule] = useState<IntegralRiemannRule>(
    initialItem?.riemannRule ?? 'mid',
  );

  // Tùy chọn Tròn xoay 3D & Thiết diện S(x)
  const [revolutionAxis, setRevolutionAxis] = useState<IntegralRevolutionAxis>(
    initialItem?.revolutionAxis ?? 'ox',
  );
  const [yaw, setYaw] = useState(initialItem?.yaw ?? 30);
  const [pitch, setPitch] = useState(initialItem?.pitch ?? 22);
  const [sweepAngle, setSweepAngle] = useState(initialItem?.sweepAngle ?? 300);
  const [sliceEnabled, setSliceEnabled] = useState(initialItem?.sliceEnabled ?? true);
  const [sliceT, setSliceT] = useState(initialItem?.sliceT ?? 0.55);
  const [crossSectionShape, setCrossSectionShape] = useState<IntegralCrossSectionShape>(
    initialItem?.crossSectionShape ?? 'equilateral',
  );
  const [sliceCount, setSliceCount] = useState(initialItem?.sliceCount ?? 14);
  const [widthPx, setWidthPx] = useState(initialItem?.width ?? 420);

  const previewCanvasRef = useRef<HTMLCanvasElement>(null);
  const dragRef = useRef<{ active: boolean; lastX: number; lastY: number }>({
    active: false,
    lastX: 0,
    lastY: 0,
  });

  const previewItem = useMemo<InkIntegralVisualItem>(
    () => ({
      id: initialItem?.id ?? 'preview-integral',
      mode,
      x: 4,
      y: 4,
      width: 312,
      height: 196,
      fExpr,
      gExpr,
      aExpr,
      bExpr,
      color,
      secondaryColor,
      showStats,
      hatchDiff,
      riemannEnabled,
      riemannCount,
      riemannRule,
      revolutionAxis,
      yaw,
      pitch,
      sweepAngle,
      sliceEnabled,
      sliceT,
      crossSectionShape,
      sliceCount,
    }),
    [
      aExpr,
      bExpr,
      color,
      crossSectionShape,
      fExpr,
      gExpr,
      hatchDiff,
      initialItem?.id,
      mode,
      pitch,
      revolutionAxis,
      riemannCount,
      riemannEnabled,
      riemannRule,
      secondaryColor,
      showStats,
      sliceCount,
      sliceEnabled,
      sliceT,
      sweepAngle,
      yaw,
    ],
  );

  const metrics = useMemo(() => computeIntegralMetrics(previewItem), [previewItem]);

  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = 320;
    const h = 204;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    renderIntegralVisual(ctx, previewItem, smartDarkBoard);
  }, [previewItem, smartDarkBoard]);

  const handleApplyPreset = (presetId: string) => {
    const found = INTEGRAL_VISUAL_PRESETS.find((p) => p.id === presetId);
    if (!found) return;
    const c = found.config;
    setMode(c.mode);
    setFExpr(c.fExpr);
    setGExpr(c.gExpr);
    setAExpr(c.aExpr);
    setBExpr(c.bExpr);
    setColor(c.color);
    setSecondaryColor(c.secondaryColor ?? '#DC2626');
    setShowStats(c.showStats);
    setHatchDiff(c.hatchDiff ?? false);
    setRiemannEnabled(c.riemannEnabled ?? false);
    setRiemannCount(c.riemannCount ?? 12);
    setRiemannRule(c.riemannRule ?? 'mid');
    setRevolutionAxis(c.revolutionAxis ?? 'ox');
    setYaw(c.yaw ?? 30);
    setPitch(c.pitch ?? 22);
    setSweepAngle(c.sweepAngle ?? 300);
    setSliceEnabled(c.sliceEnabled ?? true);
    setSliceT(c.sliceT ?? 0.55);
    setCrossSectionShape(c.crossSectionShape ?? 'equilateral');
    setSliceCount(c.sliceCount ?? 14);
  };

  const is3DMode = mode !== 'area-2d';

  const handlePreviewPointerDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!is3DMode) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    dragRef.current = { active: true, lastX: e.clientX, lastY: e.clientY };
  };

  const handlePreviewPointerMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!is3DMode || !dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.lastX;
    const dy = e.clientY - dragRef.current.lastY;
    dragRef.current.lastX = e.clientX;
    dragRef.current.lastY = e.clientY;
    setYaw((prev) => Math.round((prev + dx * 0.75 + 360) % 360));
    setPitch((prev) => Math.max(-55, Math.min(72, Math.round(prev + dy * 0.55))));
  };

  const handlePreviewPointerUp = () => {
    dragRef.current.active = false;
  };

  const handleConfirm = () => {
    const payload: Omit<InkIntegralVisualItem, 'id' | 'x' | 'y'> = {
      mode,
      width: widthPx,
      height: Math.round(widthPx * 0.72),
      fExpr: fExpr.trim() || 'x^2',
      gExpr: gExpr.trim(),
      aExpr: aExpr.trim() || '0',
      bExpr: bExpr.trim() || '1',
      color,
      secondaryColor,
      showStats,
      hatchDiff,
      riemannEnabled,
      riemannCount,
      riemannRule,
      revolutionAxis,
      yaw,
      pitch,
      sweepAngle,
      sliceEnabled,
      sliceT,
      crossSectionShape,
      sliceCount,
    };

    if (isEditing && initialItem && onUpdateExisting) {
      onUpdateExisting(initialItem.id, payload);
    } else {
      onInsert(payload);
    }
    onClose();
  };

  return (
    <DockedMathPanel
      testId="integral-visualizer-popover"
      title={isEditing ? 'Chỉnh sửa Ứng dụng Tích phân' : 'Ứng dụng Tích phân (S & V)'}
      subtitle="Diện tích phẳng, Tổng Riemann, Tròn xoay 3D & Thiết diện S(x)"
      icon={<IntegralGlyphIcon />}
      onClose={onClose}
      closeAriaLabel="Đóng bảng Ứng dụng Tích phân"
      smartDarkBoard={smartDarkBoard}
    >
      {/* 3 Tab chế độ trực quan */}
      <div
        role="tablist"
        aria-label="Chế độ trực quan Tích phân"
        className="grid grid-cols-3 gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-0.5 text-[10.5px] font-semibold"
      >
        {MODE_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={mode === tab.id}
            data-testid={`integral-mode-${tab.id}`}
            onClick={() => setMode(tab.id)}
            className={cn(
              'cursor-pointer rounded-md px-1 py-1.5 text-center transition-all duration-150 focus-visible:ring-2 focus-visible:ring-[var(--accent-os)] focus-visible:outline-none active:scale-[0.98]',
              mode === tab.id
                ? 'bg-[var(--accent-os)] text-white shadow-xs'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-main)]',
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* 5 Preset kinh điển 1 chạm */}
      <div className="space-y-1">
        <div className="flex items-center gap-1 font-mono text-[10px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
          <Sparkles className="h-3 w-3 text-[var(--accent-os)]" aria-hidden="true" />
          <span>Mẫu bài giảng 1 chạm</span>
        </div>
        <div className="flex flex-wrap gap-1">
          {INTEGRAL_VISUAL_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              data-testid={`integral-preset-${preset.id}`}
              title={`${preset.label}: ${preset.description}`}
              onClick={() => handleApplyPreset(preset.id)}
              className="cursor-pointer rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-1 text-[10.5px] font-medium text-[var(--text-secondary)] transition-all duration-150 hover:-translate-y-[1px] hover:border-[var(--accent-os)]/50 hover:text-[var(--text-main)] focus-visible:ring-2 focus-visible:ring-[var(--accent-os)] focus-visible:outline-none active:scale-[0.98]"
            >
              {preset.shortLabel}
            </button>
          ))}
        </div>
      </div>

      {/* Khung xem trước trực tiếp (hỗ trợ kéo xoay 3D 60fps) */}
      <div className="overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
        <canvas
          ref={previewCanvasRef}
          data-testid="integral-preview-canvas"
          onPointerDown={handlePreviewPointerDown}
          onPointerMove={handlePreviewPointerMove}
          onPointerUp={handlePreviewPointerUp}
          onPointerCancel={handlePreviewPointerUp}
          className={cn(
            'block h-[204px] w-full touch-none',
            is3DMode ? 'cursor-grab active:cursor-grabbing' : 'cursor-default',
          )}
        />
        <div className="flex items-center justify-between border-t border-[var(--border-hairline)] px-2.5 py-1 font-mono text-[10px] text-[var(--text-muted)]">
          <span className="truncate">
            {is3DMode
              ? 'Kéo trên hình để xoay góc nhìn 3D'
              : metrics.ok
                ? `S ≈ ${formatIntegralValue(metrics.area, true)}`
                : (metrics.error ?? 'Kiểm tra biểu thức')}
          </span>
          {is3DMode && (
            <span className="shrink-0 pl-2">
              {yaw}° / {pitch}°
            </span>
          )}
        </div>
      </div>

      {/* Nhập f(x), g(x) và cận [a, b] */}
      <div className="grid grid-cols-2 gap-2 text-xs">
        <label className="space-y-1">
          <span className="block font-mono text-[10px] font-semibold text-[var(--text-muted)]">
            Hàm trên f(x)
          </span>
          <input
            type="text"
            data-testid="integral-f-input"
            value={fExpr}
            onChange={(e) => setFExpr(e.target.value)}
            placeholder="4 - x^2"
            className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-mono text-xs text-[var(--text-main)] focus:border-[var(--accent-os)] focus:outline-none"
          />
        </label>
        <label className="space-y-1">
          <span className="block font-mono text-[10px] font-semibold text-[var(--text-muted)]">
            Hàm dưới g(x) (tùy chọn)
          </span>
          <input
            type="text"
            data-testid="integral-g-input"
            value={gExpr}
            onChange={(e) => setGExpr(e.target.value)}
            placeholder="0"
            className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-mono text-xs text-[var(--text-main)] focus:border-[var(--accent-os)] focus:outline-none"
          />
        </label>
        <label className="space-y-1">
          <span className="block font-mono text-[10px] font-semibold text-[var(--text-muted)]">
            Cận dưới a (hỗ trợ pi)
          </span>
          <input
            type="text"
            data-testid="integral-a-input"
            value={aExpr}
            onChange={(e) => setAExpr(e.target.value)}
            placeholder="0 hoặc -pi/2"
            className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-mono text-xs text-[var(--text-main)] focus:border-[var(--accent-os)] focus:outline-none"
          />
        </label>
        <label className="space-y-1">
          <span className="block font-mono text-[10px] font-semibold text-[var(--text-muted)]">
            Cận trên b (hỗ trợ pi)
          </span>
          <input
            type="text"
            data-testid="integral-b-input"
            value={bExpr}
            onChange={(e) => setBExpr(e.target.value)}
            placeholder="2*pi"
            className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-mono text-xs text-[var(--text-main)] focus:border-[var(--accent-os)] focus:outline-none"
          />
        </label>
      </div>

      {/* Điều khiển chuyên sâu theo từng chế độ */}
      {mode === 'area-2d' && (
        <div className="space-y-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex cursor-pointer items-center gap-1.5 text-[var(--text-secondary)]">
              <input
                type="checkbox"
                checked={hatchDiff}
                onChange={(e) => setHatchDiff(e.target.checked)}
                className="accent-[var(--accent-os)]"
              />
              <span>Gạch vi phân dx</span>
            </label>
            <label className="inline-flex cursor-pointer items-center gap-1.5 text-[var(--text-secondary)]">
              <input
                type="checkbox"
                data-testid="integral-riemann-toggle"
                checked={riemannEnabled}
                onChange={(e) => setRiemannEnabled(e.target.checked)}
                className="accent-[var(--accent-os)]"
              />
              <span>Tổng Riemann</span>
            </label>
          </div>

          {riemannEnabled && (
            <div className="space-y-2 border-t border-[var(--border-hairline)] pt-2">
              <label className="block space-y-1">
                <span className="flex justify-between font-mono text-[10px] text-[var(--text-muted)]">
                  <span>Số cột chia n</span>
                  <span className="font-semibold text-[var(--accent-os)]">{riemannCount}</span>
                </span>
                <input
                  type="range"
                  data-testid="integral-riemann-count-slider"
                  min={4}
                  max={40}
                  step={1}
                  value={riemannCount}
                  onChange={(e) => setRiemannCount(Number(e.target.value))}
                  className="w-full accent-[var(--accent-os)]"
                />
              </label>
              <div className="grid grid-cols-3 gap-1">
                {RIEMANN_RULES.map((rule) => (
                  <button
                    key={rule.id}
                    type="button"
                    onClick={() => setRiemannRule(rule.id)}
                    className={cn(
                      'cursor-pointer rounded-md border py-1 text-[10.5px] font-semibold transition-colors',
                      riemannRule === rule.id
                        ? 'border-[var(--accent-os)] bg-[var(--accent-os)] text-white'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-workspace)] text-[var(--text-secondary)] hover:text-[var(--text-main)]',
                    )}
                  >
                    {rule.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {mode === 'revolution-3d' && (
        <div className="space-y-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2.5 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-[var(--text-secondary)]">Trục quay</span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                data-testid="integral-axis-ox"
                onClick={() => setRevolutionAxis('ox')}
                className={cn(
                  'cursor-pointer rounded-md border px-2.5 py-0.5 font-mono text-[10.5px] font-semibold transition-colors',
                  revolutionAxis === 'ox'
                    ? 'border-[var(--accent-os)] bg-[var(--accent-os)] text-white'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-workspace)] text-[var(--text-secondary)]',
                )}
              >
                Quanh Ox (đĩa)
              </button>
              <button
                type="button"
                data-testid="integral-axis-oy"
                onClick={() => setRevolutionAxis('oy')}
                className={cn(
                  'cursor-pointer rounded-md border px-2.5 py-0.5 font-mono text-[10.5px] font-semibold transition-colors',
                  revolutionAxis === 'oy'
                    ? 'border-[var(--accent-os)] bg-[var(--accent-os)] text-white'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-workspace)] text-[var(--text-secondary)]',
                )}
              >
                Quanh Oy (trụ)
              </button>
            </div>
          </div>

          <label className="block space-y-1">
            <span className="flex justify-between font-mono text-[10px] text-[var(--text-muted)]">
              <span>Góc xoay mở θ</span>
              <span className="font-semibold text-[var(--accent-os)]">{sweepAngle}°</span>
            </span>
            <input
              type="range"
              data-testid="integral-sweep-slider"
              min={0}
              max={360}
              step={5}
              value={sweepAngle}
              onChange={(e) => setSweepAngle(Number(e.target.value))}
              className="w-full accent-[var(--accent-os)]"
            />
          </label>

          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] text-[var(--text-secondary)]">
                <input
                  type="checkbox"
                  checked={sliceEnabled}
                  onChange={(e) => setSliceEnabled(e.target.checked)}
                  className="accent-[var(--accent-os)]"
                />
                <span>Lát cắt vi phân dx tại x₀</span>
              </label>
              {sliceEnabled && (
                <span className="font-mono text-[10px] font-semibold text-[#EA580C]">
                  {Math.round(sliceT * 100)}%
                </span>
              )}
            </div>
            {sliceEnabled && (
              <input
                type="range"
                data-testid="integral-slice-t-slider"
                min={0.05}
                max={0.95}
                step={0.02}
                value={sliceT}
                onChange={(e) => setSliceT(Number(e.target.value))}
                className="w-full accent-[#EA580C]"
              />
            )}
          </div>
        </div>
      )}

      {mode === 'cross-section-3d' && (
        <div className="space-y-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2.5 text-xs">
          <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold text-[var(--text-muted)] uppercase">
            <Layers className="h-3 w-3 text-[var(--accent-os)]" aria-hidden="true" />
            <span>Hình dạng thiết diện S(x)</span>
          </div>
          <div className="grid grid-cols-2 gap-1">
            {CROSS_SECTION_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                data-testid={`integral-cross-${opt.id}`}
                onClick={() => setCrossSectionShape(opt.id)}
                className={cn(
                  'flex cursor-pointer items-center justify-between rounded-lg border px-2 py-1 text-[10.5px] font-semibold transition-colors',
                  crossSectionShape === opt.id
                    ? 'border-[var(--accent-os)] bg-[var(--accent-os)] text-white'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-workspace)] text-[var(--text-secondary)] hover:text-[var(--text-main)]',
                )}
              >
                <span>{opt.label}</span>
                <span className="font-mono text-[9.5px] opacity-85">{opt.formula}</span>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-1">
              <span className="flex justify-between font-mono text-[10px] text-[var(--text-muted)]">
                <span>Số lát cắt</span>
                <span className="font-semibold text-[var(--accent-os)]">{sliceCount}</span>
              </span>
              <input
                type="range"
                data-testid="integral-slice-count-slider"
                min={6}
                max={24}
                step={1}
                value={sliceCount}
                onChange={(e) => setSliceCount(Number(e.target.value))}
                className="w-full accent-[var(--accent-os)]"
              />
            </label>
            <label className="space-y-1">
              <span className="flex justify-between font-mono text-[10px] text-[var(--text-muted)]">
                <span>Lát nổi bật x₀</span>
                <span className="font-semibold text-[#EA580C]">{Math.round(sliceT * 100)}%</span>
              </span>
              <input
                type="range"
                min={0.05}
                max={0.95}
                step={0.02}
                value={sliceT}
                onChange={(e) => setSliceT(Number(e.target.value))}
                className="w-full accent-[#EA580C]"
              />
            </label>
          </div>
        </div>
      )}

      {/* Tùy chọn chung: hiện công thức kết quả & cỡ khung */}
      <div className="flex items-center justify-between gap-2 text-xs">
        <label className="inline-flex cursor-pointer items-center gap-1.5 text-[var(--text-secondary)]">
          <input
            type="checkbox"
            checked={showStats}
            onChange={(e) => setShowStats(e.target.checked)}
            className="accent-[var(--accent-os)]"
          />
          <span>Hiện hộp công thức & kết quả</span>
        </label>
        <label className="inline-flex items-center gap-1.5 font-mono text-[10px] text-[var(--text-muted)]">
          <span>{widthPx}px</span>
          <input
            type="range"
            min={300}
            max={620}
            step={20}
            value={widthPx}
            onChange={(e) => setWidthPx(Number(e.target.value))}
            className="w-20 accent-[var(--accent-os)]"
          />
        </label>
      </div>

      {/* Hàng đáy: Chọn màu nhấn + Nút xác nhận */}
      <div className="flex items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-2.5">
        <div className="flex items-center gap-1.5">
          {ACCENT_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setColor(c)}
              aria-label={`Chọn màu ${c}`}
              style={{ backgroundColor: c }}
              className={cn(
                'h-5 w-5 cursor-pointer rounded-full border transition-transform hover:scale-110',
                color === c
                  ? 'ring-2 ring-[var(--accent-os)] ring-offset-1'
                  : 'border-[var(--border-hairline)]',
              )}
            />
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          {is3DMode && (
            <button
              type="button"
              title="Đặt lại góc nhìn 3D mặc định"
              onClick={() => {
                setYaw(30);
                setPitch(22);
              }}
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-main)]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            data-testid="insert-integral-visual-confirm"
            disabled={!metrics.ok}
            onClick={handleConfirm}
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg bg-[var(--accent-os)] px-3 text-xs font-semibold text-white transition-opacity hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isEditing ? 'Cập nhật hình' : 'Chèn vào trang'}</span>
          </button>
        </div>
      </div>
    </DockedMathPanel>
  );
};

export default IntegralVisualizerPopover;
