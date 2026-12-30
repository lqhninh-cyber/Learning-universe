import { Check, Maximize2, Plus, Table2, Trash2, TrendingUp } from 'lucide-react';
import { type FC, useEffect, useMemo, useRef, useState } from 'react';
import {
  compileMathExpression,
  computeAutoFitYRange,
  computeDefiniteIntegral,
  formatMathExpressionPretty,
  renderFunctionGraphOnCanvas,
  type GraphFunctionEntry,
  type InkGraphItem,
} from '@/features/math-ink';
import { DockedMathPanel } from './DockedMathPanel';

export interface FunctionGraphPopoverProps {
  readonly initialGraph?: InkGraphItem | null;
  readonly onInsert: (graph: Omit<InkGraphItem, 'id' | 'x' | 'y'>) => void;
  readonly onInsertWithVariationTable?: (
    graph: Omit<InkGraphItem, 'id' | 'x' | 'y'>,
    primaryExpression: string,
  ) => void;
  readonly onUpdateExisting?: (graphId: string, patch: Partial<InkGraphItem>) => void;
  readonly onClose: () => void;
  readonly smartDarkBoard?: boolean;
}

const FUNC_COLORS = ['#1D4ED8', '#DC2626', '#1B5E4A', '#9333EA', '#D97706'] as const;

const FUNCTION_PRESETS: readonly { readonly label: string; readonly expr: string }[] = [
  { label: 'Bậc 3', expr: 'x^3 - 3x' },
  { label: 'Trùng phương', expr: 'x^4 - 2x^2 - 1' },
  { label: 'Phân thức 1/1', expr: '(2x - 1)/(x - 1)' },
  { label: 'Tiệm cận xiên', expr: '(x^2 - x + 1)/(x - 1)' },
  { label: 'Parabol', expr: 'x^2 - 2x - 3' },
  { label: 'Lượng giác', expr: '2sin(x)' },
  { label: 'Logarit', expr: 'ln(x)' },
];

export const FunctionGraphPopover: FC<FunctionGraphPopoverProps> = ({
  initialGraph = null,
  onInsert,
  onInsertWithVariationTable,
  onUpdateExisting,
  onClose,
  smartDarkBoard = false,
}) => {
  const [functions, setFunctions] = useState<GraphFunctionEntry[]>(() =>
    initialGraph && initialGraph.functions.length > 0
      ? [...initialGraph.functions]
      : [{ id: 'fn-1', expression: 'x^3 - 3x', color: FUNC_COLORS[0], visible: true }],
  );
  const [xMin, setXMin] = useState<number>(() => initialGraph?.xMin ?? -5);
  const [xMax, setXMax] = useState<number>(() => initialGraph?.xMax ?? 5);
  const [yMin, setYMin] = useState<number>(() => initialGraph?.yMin ?? -5);
  const [yMax, setYMax] = useState<number>(() => initialGraph?.yMax ?? 5);
  const [showGrid, setShowGrid] = useState<boolean>(() => initialGraph?.showGrid ?? true);
  const [showSpecialPoints, setShowSpecialPoints] = useState<boolean>(
    () => initialGraph?.showSpecialPoints ?? true,
  );
  const [showAsymptotes, setShowAsymptotes] = useState<boolean>(
    () => initialGraph?.showAsymptotes ?? true,
  );
  const [showIntersections, setShowIntersections] = useState<boolean>(
    () => initialGraph?.showIntersections ?? true,
  );
  const [integralEnabled, setIntegralEnabled] = useState<boolean>(
    () => initialGraph?.integral?.enabled ?? false,
  );
  const [integralFrom, setIntegralFrom] = useState<number>(() => initialGraph?.integral?.from ?? 0);
  const [integralTo, setIntegralTo] = useState<number>(() => initialGraph?.integral?.to ?? 2);

  const [tangentEnabled, setTangentEnabled] = useState<boolean>(
    () => initialGraph?.tangent?.enabled ?? false,
  );
  const [tangentX0, setTangentX0] = useState<number>(() => initialGraph?.tangent?.x0 ?? 1);

  const [paramMEnabled, setParamMEnabled] = useState<boolean>(
    () => initialGraph?.paramM?.enabled ?? false,
  );
  const [paramMValue, setParamMValue] = useState<number>(() => initialGraph?.paramM?.value ?? 1);
  const [paramMMin, setParamMMin] = useState<number>(() => initialGraph?.paramM?.min ?? -4);
  const [paramMMax, setParamMMax] = useState<number>(() => initialGraph?.paramM?.max ?? 4);
  const [paramMShowLine, setParamMShowLine] = useState<boolean>(
    () => initialGraph?.paramM?.showHorizontalLine ?? true,
  );

  const previewCanvasRef = useRef<HTMLCanvasElement>(null);

  const compiledStatuses = useMemo(
    () => functions.map((f) => compileMathExpression(f.expression)),
    [functions],
  );

  const integralValue = useMemo(() => {
    if (!integralEnabled) return null;
    const first = compiledStatuses[0];
    if (!first || !first.ok) return null;
    return computeDefiniteIntegral(first.evaluate, integralFrom, integralTo);
  }, [compiledStatuses, integralEnabled, integralFrom, integralTo]);

  const tangentInfo = useMemo(() => {
    if (!tangentEnabled) return null;
    const first = compiledStatuses[0];
    if (!first || !first.ok) return null;
    const mVal = paramMEnabled ? paramMValue : 0;
    const y0 = first.evaluate(tangentX0, mVal);
    const h = 1e-4;
    const yp = first.evaluate(tangentX0 + h, mVal);
    const ym = first.evaluate(tangentX0 - h, mVal);
    if (!Number.isFinite(y0) || !Number.isFinite(yp) || !Number.isFinite(ym)) return null;
    return {
      y0,
      slope: (yp - ym) / (2 * h),
    };
  }, [compiledStatuses, paramMEnabled, paramMValue, tangentEnabled, tangentX0]);

  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = 316;
    const h = 200;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    renderFunctionGraphOnCanvas(
      ctx,
      {
        id: 'preview-graph',
        x: 2,
        y: 2,
        width: w - 4,
        height: h - 4,
        xMin: Math.min(xMin, xMax - 1),
        xMax: Math.max(xMax, xMin + 1),
        yMin: Math.min(yMin, yMax - 1),
        yMax: Math.max(yMax, yMin + 1),
        showGrid,
        showSpecialPoints,
        showAsymptotes,
        showIntersections,
        functions,
        integral: {
          enabled: integralEnabled,
          funcIndex: 0,
          from: integralFrom,
          to: integralTo,
        },
        tangent: {
          enabled: tangentEnabled,
          funcIndex: 0,
          x0: tangentX0,
        },
        paramM: {
          enabled: paramMEnabled,
          value: paramMValue,
          min: Math.min(paramMMin, paramMMax - 1),
          max: Math.max(paramMMax, paramMMin + 1),
          showHorizontalLine: paramMShowLine,
        },
      },
      smartDarkBoard,
    );
  }, [
    functions,
    integralEnabled,
    integralFrom,
    integralTo,
    paramMEnabled,
    paramMMax,
    paramMMin,
    paramMShowLine,
    paramMValue,
    showAsymptotes,
    showGrid,
    showIntersections,
    showSpecialPoints,
    smartDarkBoard,
    tangentEnabled,
    tangentX0,
    xMax,
    xMin,
    yMax,
    yMin,
  ]);

  const handleAddFunction = () => {
    if (functions.length >= 4) return;
    const color = FUNC_COLORS[functions.length % FUNC_COLORS.length]!;
    setFunctions((prev) => [
      ...prev,
      { id: `fn-${Date.now().toString(36)}`, expression: '2x - 1', color, visible: true },
    ]);
  };

  const handleAutoFitY = () => {
    const mVal = paramMEnabled ? paramMValue : 0;
    const evals: Array<(x: number) => number> = [];
    functions.forEach((f, idx) => {
      const st = compiledStatuses[idx];
      if (f.visible && st && st.ok) {
        evals.push((vx: number) => st.evaluate(vx, mVal));
      }
    });
    const effXMin = Math.min(xMin, xMax - 1);
    const effXMax = Math.max(xMax, xMin + 1);
    const fitted = computeAutoFitYRange(evals, effXMin, effXMax);
    setYMin(fitted.yMin);
    setYMax(fitted.yMax);
  };

  const buildGraphPayload = (): Omit<InkGraphItem, 'id' | 'x' | 'y'> => ({
    width: initialGraph?.width ?? 440,
    height: initialGraph?.height ?? 300,
    xMin: Math.min(xMin, xMax - 1),
    xMax: Math.max(xMax, xMin + 1),
    yMin: Math.min(yMin, yMax - 1),
    yMax: Math.max(yMax, yMin + 1),
    showGrid,
    showSpecialPoints,
    showAsymptotes,
    showIntersections,
    functions,
    integral: {
      enabled: integralEnabled,
      funcIndex: 0,
      from: integralFrom,
      to: integralTo,
    },
    tangent: {
      enabled: tangentEnabled,
      funcIndex: 0,
      x0: tangentX0,
    },
    paramM: {
      enabled: paramMEnabled,
      value: paramMValue,
      min: Math.min(paramMMin, paramMMax - 1),
      max: Math.max(paramMMax, paramMMin + 1),
      showHorizontalLine: paramMShowLine,
    },
  });

  const handleConfirm = () => {
    const payload = buildGraphPayload();
    if (initialGraph && onUpdateExisting) {
      onUpdateExisting(initialGraph.id, payload);
    } else {
      onInsert(payload);
    }
    onClose();
  };

  const handleConfirmWithVariationTable = () => {
    if (!onInsertWithVariationTable) return;
    const primaryExpr = functions.find((f) => f.visible && f.expression.trim())?.expression ?? '';
    if (!primaryExpr.trim()) return;
    onInsertWithVariationTable(buildGraphPayload(), primaryExpr.trim());
    onClose();
  };

  return (
    <DockedMathPanel
      testId="function-graph-popover"
      title={initialGraph ? 'Chỉnh sửa Đồ thị f(x)' : 'Đồ thị hàm số f(x)'}
      subtitle="Hỗ trợ tiệm cận tự động, tiếp tuyến tại x₀ & tích phân"
      icon={<TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />}
      onClose={onClose}
      closeAriaLabel="Đóng bảng đồ thị hàm số"
      smartDarkBoard={smartDarkBoard}
    >
      {/* Mẫu hàm số nhanh */}
      <div className="flex flex-wrap items-center gap-1">
        {FUNCTION_PRESETS.map((preset) => (
          <button
            key={preset.label}
            type="button"
            onClick={() =>
              setFunctions((prev) =>
                prev.map((f, idx) => (idx === 0 ? { ...f, expression: preset.expr } : f)),
              )
            }
            title={`y = ${formatMathExpressionPretty(preset.expr)}`}
            className="cursor-pointer rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-0.5 font-mono text-[10px] font-medium text-[var(--text-secondary)] hover:border-[var(--accent-os)]/50 hover:text-[var(--text-main)]"
          >
            {preset.label}
          </button>
        ))}
      </div>

      {/* Danh sách các hàm số f1(x), f2(x)... */}
      <div className="space-y-1.5">
        {functions.map((fn, idx) => {
          const status = compiledStatuses[idx];
          const pretty = formatMathExpressionPretty(fn.expression);
          return (
            <div key={fn.id} className="space-y-0.5">
              <div className="flex items-center gap-1.5">
                <span
                  className="h-3 w-3 shrink-0 rounded-full"
                  style={{ backgroundColor: fn.color }}
                  aria-hidden="true"
                />
                <span className="shrink-0 font-serif text-xs font-bold italic">y =</span>
                <input
                  type="text"
                  data-testid={`graph-fn-input-${idx}`}
                  value={fn.expression}
                  onChange={(e) => {
                    const val = e.target.value;
                    setFunctions((prev) =>
                      prev.map((item, i) => (i === idx ? { ...item, expression: val } : item)),
                    );
                  }}
                  placeholder="VD: x^3 - 3x, sin(x), (2x-1)/(x-1)..."
                  aria-label={`Biểu thức hàm số ${idx + 1}`}
                  className="min-w-0 flex-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1 font-mono text-xs text-[var(--text-main)] focus:border-[var(--accent-os)] focus:outline-none"
                />
                {functions.length > 1 && (
                  <button
                    type="button"
                    aria-label={`Xóa hàm số ${idx + 1}`}
                    onClick={() => setFunctions((prev) => prev.filter((_, i) => i !== idx))}
                    className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded text-[var(--text-muted)] hover:text-[#DC2626]"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
              {status?.ok && pretty && (
                <p
                  data-testid={`graph-fn-pretty-${idx}`}
                  className="pl-7 font-serif text-[11.5px] text-[var(--text-secondary)] italic"
                >
                  Hiển thị: <span style={{ color: fn.color }}>y = {pretty}</span>
                </p>
              )}
              {status && !status.ok && fn.expression.trim() && (
                <p className="pl-7 font-mono text-[10px] text-[#DC2626] dark:text-[#FCA5A5]">
                  {status.error}
                </p>
              )}
            </div>
          );
        })}

        {functions.length < 4 && (
          <button
            type="button"
            onClick={handleAddFunction}
            className="inline-flex cursor-pointer items-center gap-1 font-mono text-[10.5px] font-semibold text-[var(--accent-os)] hover:underline"
          >
            <Plus className="h-3 w-3" aria-hidden="true" />
            <span>Thêm hàm số cùng trục</span>
          </button>
        )}
      </div>

      {/* Xem trước đồ thị trực tiếp */}
      <div
        className={
          smartDarkBoard
            ? 'overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[#14181F]'
            : 'overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-white'
        }
      >
        <canvas ref={previewCanvasRef} className="h-[200px] w-full" />
      </div>

      {/* Miền khảo sát + Tự căn trục */}
      <div className="space-y-1">
        <div className="flex items-center justify-between text-[11px]">
          <span className="font-mono text-[10px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
            Khung trục tọa độ
          </span>
          <button
            type="button"
            data-testid="graph-autofit-y-btn"
            onClick={handleAutoFitY}
            title="Tự động tính y min / y max vừa khít đường cong (bỏ qua cực điểm tiệm cận)"
            className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-0.5 font-mono text-[10px] font-semibold text-[var(--accent-os)] transition-colors hover:border-[var(--accent-os)]"
          >
            <Maximize2 className="h-2.5 w-2.5" aria-hidden="true" />
            <span>Tự căn trục</span>
          </button>
        </div>
        <div className="grid grid-cols-4 gap-1.5 font-mono text-[10.5px]">
          <label className="space-y-0.5">
            <span className="text-[var(--text-muted)]">x min</span>
            <input
              type="number"
              value={xMin}
              onChange={(e) => setXMin(Number(e.target.value))}
              className="w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-1.5 py-1 text-xs"
            />
          </label>
          <label className="space-y-0.5">
            <span className="text-[var(--text-muted)]">x max</span>
            <input
              type="number"
              value={xMax}
              onChange={(e) => setXMax(Number(e.target.value))}
              className="w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-1.5 py-1 text-xs"
            />
          </label>
          <label className="space-y-0.5">
            <span className="text-[var(--text-muted)]">y min</span>
            <input
              type="number"
              value={yMin}
              onChange={(e) => setYMin(Number(e.target.value))}
              className="w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-1.5 py-1 text-xs"
            />
          </label>
          <label className="space-y-0.5">
            <span className="text-[var(--text-muted)]">y max</span>
            <input
              type="number"
              value={yMax}
              onChange={(e) => setYMax(Number(e.target.value))}
              className="w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-1.5 py-1 text-xs"
            />
          </label>
        </div>
      </div>

      {/* Tùy chọn hiển thị + Tiệm cận + Tiếp tuyến + Tích phân */}
      <div className="space-y-2 text-xs text-[var(--text-secondary)]">
        <div className="grid grid-cols-2 gap-1.5">
          <label className="inline-flex cursor-pointer items-center gap-1.5">
            <input
              type="checkbox"
              checked={showGrid}
              onChange={(e) => setShowGrid(e.target.checked)}
              className="accent-[var(--accent-os)]"
            />
            <span>Lưới tọa độ</span>
          </label>
          <label className="inline-flex cursor-pointer items-center gap-1.5">
            <input
              type="checkbox"
              checked={showSpecialPoints}
              onChange={(e) => setShowSpecialPoints(e.target.checked)}
              className="accent-[var(--accent-os)]"
            />
            <span>Điểm đặc biệt</span>
          </label>
          <label className="inline-flex cursor-pointer items-center gap-1.5">
            <input
              type="checkbox"
              data-testid="graph-toggle-intersections"
              checked={showIntersections}
              onChange={(e) => setShowIntersections(e.target.checked)}
              className="accent-[var(--accent-os)]"
            />
            <span>Giao điểm f = g</span>
          </label>
          <label className="inline-flex cursor-pointer items-center gap-1.5">
            <input
              type="checkbox"
              data-testid="graph-asymptote-toggle"
              checked={showAsymptotes}
              onChange={(e) => setShowAsymptotes(e.target.checked)}
              className="accent-[var(--accent-os)]"
            />
            <span>Đường tiệm cận</span>
          </label>
          <label className="inline-flex cursor-pointer items-center gap-1.5">
            <input
              type="checkbox"
              data-testid="graph-tangent-toggle"
              checked={tangentEnabled}
              onChange={(e) => setTangentEnabled(e.target.checked)}
              className="accent-[var(--accent-os)]"
            />
            <span>Tiếp tuyến tại x₀</span>
          </label>
          <label className="inline-flex cursor-pointer items-center gap-1.5">
            <input
              type="checkbox"
              data-testid="graph-integral-toggle"
              checked={integralEnabled}
              onChange={(e) => setIntegralEnabled(e.target.checked)}
              className="accent-[var(--accent-os)]"
            />
            <span>Miền tích phân</span>
          </label>
          <label className="inline-flex cursor-pointer items-center gap-1.5">
            <input
              type="checkbox"
              data-testid="graph-param-m-toggle"
              checked={paramMEnabled}
              onChange={(e) => setParamMEnabled(e.target.checked)}
              className="accent-[var(--accent-os)]"
            />
            <span>Tham số trượt m</span>
          </label>
        </div>

        {paramMEnabled && (
          <div className="space-y-1.5 rounded-lg border border-violet-500/30 bg-[var(--bg-surface)] px-2.5 py-2 font-mono text-[11px]">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-violet-600 dark:text-violet-300">
                m = {paramMValue.toFixed(2)}
              </span>
              <label className="inline-flex cursor-pointer items-center gap-1 font-sans text-[10.5px] text-[var(--text-secondary)]">
                <input
                  type="checkbox"
                  data-testid="graph-param-m-line-toggle"
                  checked={paramMShowLine}
                  onChange={(e) => setParamMShowLine(e.target.checked)}
                  className="accent-violet-600"
                />
                <span>Đường cắt y = m</span>
              </label>
            </div>
            <input
              type="range"
              data-testid="graph-param-m-slider"
              min={paramMMin}
              max={paramMMax}
              step={0.1}
              value={paramMValue}
              onChange={(e) => setParamMValue(Number(e.target.value))}
              className="w-full accent-violet-600"
            />
            <div className="flex items-center justify-between gap-2 text-[10px] text-[var(--text-muted)]">
              <label className="inline-flex items-center gap-1">
                <span>Từ</span>
                <input
                  type="number"
                  value={paramMMin}
                  onChange={(e) => setParamMMin(Number(e.target.value))}
                  className="w-12 rounded border border-[var(--border-hairline)] bg-[var(--bg-workspace)] px-1 py-0.5 text-center"
                />
              </label>
              <label className="inline-flex items-center gap-1">
                <span>đến</span>
                <input
                  type="number"
                  value={paramMMax}
                  onChange={(e) => setParamMMax(Number(e.target.value))}
                  className="w-12 rounded border border-[var(--border-hairline)] bg-[var(--bg-workspace)] px-1 py-0.5 text-center"
                />
              </label>
            </div>
          </div>
        )}

        {tangentEnabled && (
          <div className="flex flex-wrap items-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-mono text-[11px]">
            <span>x₀ =</span>
            <input
              type="number"
              step="0.25"
              data-testid="graph-tangent-x0-input"
              value={tangentX0}
              onChange={(e) => setTangentX0(Number(e.target.value))}
              aria-label="Hoành độ tiếp điểm x0"
              className="w-16 rounded border border-[var(--border-hairline)] bg-[var(--bg-workspace)] px-1.5 py-0.5 text-center"
            />
            {tangentInfo && (
              <span className="ml-auto font-semibold text-[#B45309] dark:text-amber-300">
                f′({tangentX0}) ≈ {tangentInfo.slope.toFixed(2)}
              </span>
            )}
          </div>
        )}

        {integralEnabled && (
          <div className="flex flex-wrap items-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-mono text-[11px]">
            <span>Cận từ</span>
            <input
              type="number"
              step="0.5"
              value={integralFrom}
              onChange={(e) => setIntegralFrom(Number(e.target.value))}
              aria-label="Cận dưới tích phân"
              className="w-14 rounded border border-[var(--border-hairline)] bg-[var(--bg-workspace)] px-1.5 py-0.5 text-center"
            />
            <span>đến</span>
            <input
              type="number"
              step="0.5"
              value={integralTo}
              onChange={(e) => setIntegralTo(Number(e.target.value))}
              aria-label="Cận trên tích phân"
              className="w-14 rounded border border-[var(--border-hairline)] bg-[var(--bg-workspace)] px-1.5 py-0.5 text-center"
            />
            {integralValue !== null && (
              <span className="ml-auto font-bold text-[var(--accent-os)]">
                ≈ {integralValue.toFixed(3)}
              </span>
            )}
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-end gap-1.5 border-t border-[var(--border-hairline)] pt-2.5">
        {!initialGraph && onInsertWithVariationTable && compiledStatuses[0]?.ok && (
          <button
            type="button"
            data-testid="graph-insert-with-bbt-btn"
            onClick={handleConfirmWithVariationTable}
            title="Chèn Đồ thị và tự động sinh luôn Bảng biến thiên tương ứng ngay bên dưới"
            className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-[var(--accent-os)]/45 bg-[var(--accent-os)]/10 px-2.5 text-xs font-semibold text-[var(--accent-os)] transition-colors hover:bg-[var(--accent-os)]/18"
          >
            <Table2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>+ Chèn kèm BBT</span>
          </button>
        )}
        <button
          type="button"
          data-testid="insert-graph-confirm"
          onClick={handleConfirm}
          className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg bg-[var(--accent-os)] px-3.5 text-xs font-semibold text-white transition-opacity hover:opacity-95"
        >
          <Check className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{initialGraph ? 'Cập nhật đồ thị' : 'Chèn đồ thị vào trang'}</span>
        </button>
      </div>
    </DockedMathPanel>
  );
};

export default FunctionGraphPopover;
