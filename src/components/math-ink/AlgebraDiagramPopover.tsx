import { Check, GitBranch } from 'lucide-react';
import { type FC, useEffect, useRef, useState } from 'react';
import {
  ALGEBRA_DIAGRAM_PRESETS,
  createAlgebraDiagramFromPreset,
  renderAlgebraDiagramOnCanvas,
  type AffineFrameConfig,
  type AlgebraDiagramArrow,
  type AlgebraDiagramNode,
  type AlgebraDiagramPresetKind,
  type InkAlgebraDiagramItem,
} from '@/features/math-ink';
import { cn } from '@/shared/lib/cn';
import { DockedMathPanel } from './DockedMathPanel';

export interface AlgebraDiagramPopoverProps {
  readonly initialDiagram?: InkAlgebraDiagramItem | null;
  readonly defaultColor?: string;
  readonly smartDarkBoard?: boolean;
  readonly onInsert: (diagram: Omit<InkAlgebraDiagramItem, 'id' | 'x' | 'y'>) => void;
  readonly onUpdateExisting?: (diagramId: string, patch: Partial<InkAlgebraDiagramItem>) => void;
  readonly onClose: () => void;
}

const DEFAULT_AFFINE_CFG: AffineFrameConfig = {
  angleDeg: 62,
  gridRange: 3,
  showGrid: true,
  originLabel: 'O',
  e1Label: 'e₁',
  e2Label: 'e₂',
  samplePoint: {
    enabled: true,
    u: 2,
    v: 1.5,
    label: 'M(2; 1,5)',
  },
};

export const AlgebraDiagramPopover: FC<AlgebraDiagramPopoverProps> = ({
  initialDiagram = null,
  defaultColor = '#0F172A',
  smartDarkBoard = false,
  onInsert,
  onUpdateExisting,
  onClose,
}) => {
  const initialTemplate = initialDiagram ?? {
    ...createAlgebraDiagramFromPreset('homomorphism-triangle', defaultColor),
  };

  const [preset, setPreset] = useState<AlgebraDiagramPresetKind>(initialTemplate.preset);
  const [title, setTitle] = useState<string>(initialTemplate.title ?? '');
  const [color, setColor] = useState<string>(initialTemplate.color || defaultColor);
  const [showCommutativeMark, setShowCommutativeMark] = useState<boolean>(
    initialTemplate.showCommutativeMark ?? true,
  );
  const [nodes, setNodes] = useState<AlgebraDiagramNode[]>(() => [...initialTemplate.nodes]);
  const [arrows, setArrows] = useState<AlgebraDiagramArrow[]>(() => [...initialTemplate.arrows]);
  const [affineCfg, setAffineCfg] = useState<AffineFrameConfig>(
    () => initialTemplate.affineConfig ?? DEFAULT_AFFINE_CFG,
  );

  const previewRef = useRef<HTMLCanvasElement>(null);

  const handleSelectPreset = (nextPreset: AlgebraDiagramPresetKind) => {
    const built = createAlgebraDiagramFromPreset(nextPreset, color);
    setPreset(nextPreset);
    setTitle(built.title ?? '');
    setShowCommutativeMark(built.showCommutativeMark ?? false);
    setNodes([...built.nodes]);
    setArrows([...built.arrows]);
    if (built.affineConfig) {
      setAffineCfg(built.affineConfig);
    }
  };

  useEffect(() => {
    const canvas = previewRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = 316;
    const h = 196;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    renderAlgebraDiagramOnCanvas(
      ctx,
      {
        id: 'preview-alg',
        preset,
        x: 4,
        y: 4,
        width: w - 8,
        height: h - 8,
        color: smartDarkBoard && color.toLowerCase() === '#0f172a' ? '#F1F5F9' : color,
        title,
        showCommutativeMark,
        nodes,
        arrows,
        affineConfig: preset === 'affine-frame' ? affineCfg : undefined,
      },
      smartDarkBoard,
    );
  }, [affineCfg, arrows, color, nodes, preset, showCommutativeMark, smartDarkBoard, title]);

  const handleConfirm = () => {
    const defaultSize = createAlgebraDiagramFromPreset(preset, color);
    const payload: Omit<InkAlgebraDiagramItem, 'id' | 'x' | 'y'> = {
      preset,
      width: initialDiagram?.width ?? defaultSize.width,
      height: initialDiagram?.height ?? defaultSize.height,
      color,
      title: title.trim() || undefined,
      showCommutativeMark,
      nodes,
      arrows,
      ...(preset === 'affine-frame' ? { affineConfig: affineCfg } : {}),
    };

    if (initialDiagram && onUpdateExisting) {
      onUpdateExisting(initialDiagram.id, payload);
    } else {
      onInsert(payload);
    }
    onClose();
  };

  return (
    <DockedMathPanel
      testId="algebra-diagram-popover"
      title={initialDiagram ? 'Chỉnh sửa Biểu đồ Đại số / Affine' : 'Biểu đồ Giao hoán & Affine'}
      subtitle="Cấu trúc đại số (Đồng cấu, Dãy khớp) & Mục tiêu Affine"
      icon={<GitBranch className="h-3.5 w-3.5" aria-hidden="true" />}
      onClose={onClose}
      closeAriaLabel="Đóng bảng biểu đồ Đại số và Affine"
      smartDarkBoard={smartDarkBoard}
    >
      {/* Chọn mẫu sơ đồ */}
      <div className="grid grid-cols-2 gap-1.5">
        {ALGEBRA_DIAGRAM_PRESETS.map((item) => {
          const active = preset === item.id;
          return (
            <button
              key={item.id}
              type="button"
              data-testid={`algebra-preset-${item.id}`}
              onClick={() => handleSelectPreset(item.id)}
              title={item.subtitle}
              className={cn(
                'cursor-pointer rounded-xl border px-2.5 py-1.5 text-left text-xs font-semibold transition-colors',
                active
                  ? 'border-[var(--accent-os)] bg-[var(--accent-os)] text-white'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-main)] hover:border-[var(--accent-os)]/50',
              )}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Xem trước trực tiếp */}
      <div
        className={
          smartDarkBoard
            ? 'overflow-hidden rounded-xl border border-slate-700 bg-[#14181F]'
            : 'overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-white'
        }
      >
        <canvas ref={previewRef} className="h-[196px] w-full" />
      </div>

      {/* Cấu hình riêng cho Hệ mục tiêu Affine vs Biểu đồ giao hoán */}
      {preset === 'affine-frame' ? (
        <div className="space-y-2.5 text-xs">
          <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
            <span>Góc nghiêng trục (θ)</span>
            <span className="font-semibold text-[var(--accent-os)]">{affineCfg.angleDeg}°</span>
          </div>
          <input
            type="range"
            data-testid="affine-angle-slider"
            min={30}
            max={135}
            step={2}
            value={affineCfg.angleDeg}
            onChange={(e) =>
              setAffineCfg((prev) => ({ ...prev, angleDeg: Number(e.target.value) }))
            }
            aria-label="Góc nghiêng giữa hai vectơ cơ sở Affine"
            className="w-full accent-[var(--accent-os)]"
          />

          <div className="grid grid-cols-3 gap-1.5 font-mono text-[10.5px]">
            <label className="space-y-0.5">
              <span className="text-[var(--text-muted)]">Gốc</span>
              <input
                type="text"
                value={affineCfg.originLabel}
                onChange={(e) => setAffineCfg((prev) => ({ ...prev, originLabel: e.target.value }))}
                className="w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-1 text-xs"
              />
            </label>
            <label className="space-y-0.5">
              <span className="text-[var(--text-muted)]">Vectơ 1</span>
              <input
                type="text"
                value={affineCfg.e1Label}
                onChange={(e) => setAffineCfg((prev) => ({ ...prev, e1Label: e.target.value }))}
                className="w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-1 text-xs"
              />
            </label>
            <label className="space-y-0.5">
              <span className="text-[var(--text-muted)]">Vectơ 2</span>
              <input
                type="text"
                value={affineCfg.e2Label}
                onChange={(e) => setAffineCfg((prev) => ({ ...prev, e2Label: e.target.value }))}
                className="w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-1 text-xs"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-0.5">
            <label className="inline-flex cursor-pointer items-center gap-1.5">
              <input
                type="checkbox"
                checked={affineCfg.showGrid}
                onChange={(e) => setAffineCfg((prev) => ({ ...prev, showGrid: e.target.checked }))}
                className="accent-[var(--accent-os)]"
              />
              <span>Lưới bình hành song hành</span>
            </label>
            <label className="inline-flex cursor-pointer items-center gap-1.5">
              <input
                type="checkbox"
                checked={affineCfg.samplePoint?.enabled ?? false}
                onChange={(e) =>
                  setAffineCfg((prev) => ({
                    ...prev,
                    samplePoint: {
                      u: prev.samplePoint?.u ?? 2,
                      v: prev.samplePoint?.v ?? 1.5,
                      label: prev.samplePoint?.label ?? 'M(2; 1,5)',
                      enabled: e.target.checked,
                    },
                  }))
                }
                className="accent-[var(--accent-os)]"
              />
              <span>Điểm tọa độ mẫu M(u; v)</span>
            </label>
          </div>

          {affineCfg.samplePoint?.enabled && (
            <div className="grid grid-cols-3 gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2 font-mono text-[10.5px]">
              <label className="space-y-0.5">
                <span className="text-[var(--text-muted)]">u</span>
                <input
                  type="number"
                  step="0.5"
                  value={affineCfg.samplePoint.u}
                  onChange={(e) => {
                    const u = Number(e.target.value);
                    const v = affineCfg.samplePoint?.v ?? 1.5;
                    setAffineCfg((prev) => ({
                      ...prev,
                      samplePoint: {
                        enabled: true,
                        u,
                        v,
                        label: `M(${u}; ${v})`,
                      },
                    }));
                  }}
                  className="w-full rounded border border-[var(--border-hairline)] bg-[var(--bg-workspace)] px-1.5 py-0.5 text-xs"
                />
              </label>
              <label className="space-y-0.5">
                <span className="text-[var(--text-muted)]">v</span>
                <input
                  type="number"
                  step="0.5"
                  value={affineCfg.samplePoint.v}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    const u = affineCfg.samplePoint?.u ?? 2;
                    setAffineCfg((prev) => ({
                      ...prev,
                      samplePoint: {
                        enabled: true,
                        u,
                        v,
                        label: `M(${u}; ${v})`,
                      },
                    }));
                  }}
                  className="w-full rounded border border-[var(--border-hairline)] bg-[var(--bg-workspace)] px-1.5 py-0.5 text-xs"
                />
              </label>
              <label className="space-y-0.5">
                <span className="text-[var(--text-muted)]">Nhãn</span>
                <input
                  type="text"
                  value={affineCfg.samplePoint.label}
                  onChange={(e) =>
                    setAffineCfg((prev) => ({
                      ...prev,
                      samplePoint: {
                        ...(prev.samplePoint ?? { enabled: true, u: 2, v: 1.5 }),
                        label: e.target.value,
                      },
                    }))
                  }
                  className="w-full rounded border border-[var(--border-hairline)] bg-[var(--bg-workspace)] px-1.5 py-0.5 text-xs"
                />
              </label>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-2.5 text-xs">
          {/* Chỉnh tên các đỉnh */}
          <div className="space-y-1">
            <span className="font-mono text-[10px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
              Nhãn các cấu trúc (Đỉnh)
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              {nodes.map((nd, idx) => (
                <input
                  key={nd.id}
                  type="text"
                  data-testid={`algebra-node-input-${idx}`}
                  value={nd.label}
                  aria-label={`Nhãn đỉnh ${idx + 1}`}
                  onChange={(e) => {
                    const val = e.target.value;
                    setNodes((prev) =>
                      prev.map((item, i) => (i === idx ? { ...item, label: val } : item)),
                    );
                  }}
                  className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-1 font-serif text-xs font-semibold italic"
                />
              ))}
            </div>
          </div>

          {/* Chỉnh nhãn và kiểu mũi tên ánh xạ */}
          <div className="space-y-1">
            <span className="font-mono text-[10px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
              Ánh xạ / Đồng cấu (Mũi tên)
            </span>
            <div className="max-h-[128px] space-y-1 overflow-y-auto pr-0.5">
              {arrows.map((ar, idx) => {
                const fromNode = nodes.find((n) => n.id === ar.fromId);
                const toNode = nodes.find((n) => n.id === ar.toId);
                return (
                  <div key={`${ar.fromId}-${ar.toId}-${idx}`} className="flex items-center gap-1.5">
                    <span className="w-16 shrink-0 truncate font-mono text-[10px] text-[var(--text-muted)]">
                      {fromNode?.label}→{toNode?.label}
                    </span>
                    <input
                      type="text"
                      value={ar.label}
                      placeholder="Nhãn..."
                      aria-label={`Nhãn mũi tên ${idx + 1}`}
                      onChange={(e) => {
                        const val = e.target.value;
                        setArrows((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, label: val } : item)),
                        );
                      }}
                      className="min-w-0 flex-1 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-0.5 font-serif text-xs italic"
                    />
                    <select
                      aria-label={`Kiểu mũi tên ${idx + 1}`}
                      value={ar.arrowKind ?? 'normal'}
                      onChange={(e) => {
                        const arrowKind = e.target.value as NonNullable<
                          AlgebraDiagramArrow['arrowKind']
                        >;
                        setArrows((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, arrowKind } : item)),
                        );
                      }}
                      className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-1 py-0.5 font-mono text-[10px]"
                    >
                      <option value="normal">→ Thường</option>
                      <option value="epi">↠ Toàn ánh</option>
                      <option value="mono">↪ Đơn ánh</option>
                      <option value="iso">≅ Đẳng cấu</option>
                      <option value="mapsto">↦ Phần tử</option>
                    </select>
                    <button
                      type="button"
                      title="Đổi nét liền / nét đứt"
                      onClick={() =>
                        setArrows((prev) =>
                          prev.map((item, i) =>
                            i === idx
                              ? { ...item, style: item.style === 'dashed' ? 'solid' : 'dashed' }
                              : item,
                          ),
                        )
                      }
                      className={cn(
                        'cursor-pointer rounded-md border px-1.5 py-0.5 font-mono text-[10px]',
                        ar.style === 'dashed'
                          ? 'border-[var(--accent-os)] bg-[var(--accent-os)]/15 text-[var(--accent-os)]'
                          : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-muted)]',
                      )}
                    >
                      {ar.style === 'dashed' ? 'Đứt' : 'Liền'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          <label className="inline-flex cursor-pointer items-center gap-1.5 pt-0.5 text-xs text-[var(--text-secondary)]">
            <input
              type="checkbox"
              checked={showCommutativeMark}
              onChange={(e) => setShowCommutativeMark(e.target.checked)}
              className="accent-[var(--accent-os)]"
            />
            <span>Hiển thị ký hiệu vòng giao hoán (↻) ở tâm</span>
          </label>
        </div>
      )}

      <div className="flex items-center justify-between border-t border-[var(--border-hairline)] pt-2.5">
        <div className="flex items-center gap-1.5" role="group" aria-label="Màu biểu đồ">
          {(['#0F172A', '#2563EB', '#0F766E', '#7C3AED', '#DC2626'] as const).map((hex) => (
            <button
              key={hex}
              type="button"
              aria-label={`Chọn màu biểu đồ ${hex}`}
              onClick={() => setColor(hex)}
              style={{
                backgroundColor: smartDarkBoard && hex === '#0F172A' ? '#F1F5F9' : hex,
              }}
              className={cn(
                'h-5 w-5 cursor-pointer rounded-full border border-black/20 transition-transform hover:scale-110',
                color.toLowerCase() === hex.toLowerCase() &&
                  'ring-2 ring-[var(--accent-os)] ring-offset-1',
              )}
            />
          ))}
        </div>

        <button
          type="button"
          data-testid="insert-algebra-diagram-confirm"
          onClick={handleConfirm}
          className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg bg-[var(--accent-os)] px-3.5 text-xs font-semibold text-white transition-opacity hover:opacity-95"
        >
          <Check className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{initialDiagram ? 'Cập nhật biểu đồ' : 'Chèn vào trang'}</span>
        </button>
      </div>
    </DockedMathPanel>
  );
};

export default AlgebraDiagramPopover;
