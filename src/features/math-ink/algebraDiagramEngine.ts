import type {
  AffineFrameConfig,
  AlgebraDiagramArrow,
  AlgebraDiagramNode,
  AlgebraDiagramPresetKind,
  InkAlgebraDiagramItem,
} from './types';

export interface AlgebraDiagramPresetMeta {
  readonly id: AlgebraDiagramPresetKind;
  readonly label: string;
  readonly subtitle: string;
}

export const ALGEBRA_DIAGRAM_PRESETS: readonly AlgebraDiagramPresetMeta[] = [
  {
    id: 'homomorphism-triangle',
    label: 'Tam giác Đồng cấu',
    subtitle: 'G → G/ker φ → G′ (Định lý cơ bản về đồng cấu)',
  },
  {
    id: 'commutative-square',
    label: 'Hình vuông Giao hoán',
    subtitle: 'h ∘ f = k ∘ g (Đồng cấu vành / môđun / ánh xạ tuyến tính)',
  },
  {
    id: 'short-exact-seq',
    label: 'Dãy khớp ngắn',
    subtitle: '0 → A → B → C → 0 (Đơn ánh móc & Toàn ánh mũi tên kép)',
  },
  {
    id: 'affine-frame',
    label: 'Hệ mục tiêu Affine',
    subtitle: 'Mục tiêu nghiêng (O; e₁, e₂) kèm lưới bình hành & tọa độ M(u, v)',
  },
];

const DIAGRAM_SYMBOL_REPLACEMENTS: ReadonlyArray<readonly [RegExp, string]> = [
  [/\\overline\{varphi\}|\\bar\{varphi\}|φ̄/g, 'φ̄'],
  [/\\overline\{phi\}|\\bar\{phi\}/g, 'φ̄'],
  [/\\overline\{f\}|\\bar\{f\}/g, 'f̄'],
  [/\\varphi\b/g, 'φ'],
  [/\\phi\b/g, 'ϕ'],
  [/\\pi\b/g, 'π'],
  [/\\psi\b/g, 'ψ'],
  [/\\iota\b/g, 'ι'],
  [/\\sigma\b/g, 'σ'],
  [/\\tau\b/g, 'τ'],
  [/\\alpha\b/g, 'α'],
  [/\\beta\b/g, 'β'],
  [/\\theta\b/g, 'θ'],
  [/\\ker\b/g, 'ker '],
  [/\\operatorname\{Im\}|\\Im\b/g, 'Im '],
  [/\\operatorname\{Coker\}/g, 'Coker '],
  [/\\cong\b/g, '≅'],
  [/\\oplus\b/g, '⊕'],
  [/\\otimes\b/g, '⊗'],
  [/\\times\b/g, '×'],
  [/\\exists!/g, '∃!'],
  [/\\exists\b/g, '∃'],
  [/\\mathbb\{R\}/g, 'ℝ'],
  [/\\mathbb\{Z\}/g, 'ℤ'],
  [/\\mathbb\{Q\}/g, 'ℚ'],
  [/\\mathbb\{C\}/g, 'ℂ'],
  [/_1\b/g, '₁'],
  [/_2\b/g, '₂'],
  [/_3\b/g, '₃'],
  [/_0\b/g, '₀'],
];

export function formatAlgebraLabelPretty(raw: string): string {
  let out = raw.trim();
  for (const [pattern, rep] of DIAGRAM_SYMBOL_REPLACEMENTS) {
    out = out.replace(pattern, rep);
  }
  return out;
}

export function createAlgebraDiagramFromPreset(
  preset: AlgebraDiagramPresetKind,
  color = '#0F172A',
): Omit<InkAlgebraDiagramItem, 'id' | 'x' | 'y'> {
  if (preset === 'homomorphism-triangle') {
    const nodes: readonly AlgebraDiagramNode[] = [
      { id: 'n1', nx: 0.2, ny: 0.24, label: 'G' },
      { id: 'n2', nx: 0.8, ny: 0.24, label: "G'" },
      { id: 'n3', nx: 0.2, ny: 0.8, label: 'G / ker φ' },
    ];
    const arrows: readonly AlgebraDiagramArrow[] = [
      {
        fromId: 'n1',
        toId: 'n2',
        label: 'φ',
        style: 'solid',
        arrowKind: 'normal',
        labelSide: 'left',
      },
      {
        fromId: 'n1',
        toId: 'n3',
        label: 'π',
        style: 'solid',
        arrowKind: 'epi',
        labelSide: 'right',
      },
      {
        fromId: 'n3',
        toId: 'n2',
        label: '∃! φ̄',
        style: 'dashed',
        arrowKind: 'mono',
        labelSide: 'right',
      },
    ];
    return {
      preset,
      width: 340,
      height: 240,
      color,
      title: 'Định lý đồng cấu',
      showCommutativeMark: true,
      nodes,
      arrows,
    };
  }

  if (preset === 'commutative-square') {
    const nodes: readonly AlgebraDiagramNode[] = [
      { id: 'n1', nx: 0.2, ny: 0.24, label: 'A' },
      { id: 'n2', nx: 0.8, ny: 0.24, label: 'B' },
      { id: 'n3', nx: 0.2, ny: 0.78, label: 'C' },
      { id: 'n4', nx: 0.8, ny: 0.78, label: 'D' },
    ];
    const arrows: readonly AlgebraDiagramArrow[] = [
      {
        fromId: 'n1',
        toId: 'n2',
        label: 'f',
        style: 'solid',
        arrowKind: 'normal',
        labelSide: 'left',
      },
      {
        fromId: 'n1',
        toId: 'n3',
        label: 'g',
        style: 'solid',
        arrowKind: 'normal',
        labelSide: 'right',
      },
      {
        fromId: 'n2',
        toId: 'n4',
        label: 'h',
        style: 'solid',
        arrowKind: 'normal',
        labelSide: 'left',
      },
      {
        fromId: 'n3',
        toId: 'n4',
        label: 'k',
        style: 'solid',
        arrowKind: 'normal',
        labelSide: 'right',
      },
    ];
    return {
      preset,
      width: 330,
      height: 240,
      color,
      showCommutativeMark: true,
      nodes,
      arrows,
    };
  }

  if (preset === 'short-exact-seq') {
    const nodes: readonly AlgebraDiagramNode[] = [
      { id: 'n0', nx: 0.09, ny: 0.52, label: '0' },
      { id: 'n1', nx: 0.3, ny: 0.52, label: 'A' },
      { id: 'n2', nx: 0.52, ny: 0.52, label: 'B' },
      { id: 'n3', nx: 0.74, ny: 0.52, label: 'C' },
      { id: 'n4', nx: 0.92, ny: 0.52, label: '0' },
    ];
    const arrows: readonly AlgebraDiagramArrow[] = [
      { fromId: 'n0', toId: 'n1', label: '', style: 'solid', arrowKind: 'normal' },
      {
        fromId: 'n1',
        toId: 'n2',
        label: 'f',
        style: 'solid',
        arrowKind: 'mono',
        labelSide: 'left',
      },
      { fromId: 'n2', toId: 'n3', label: 'g', style: 'solid', arrowKind: 'epi', labelSide: 'left' },
      { fromId: 'n3', toId: 'n4', label: '', style: 'solid', arrowKind: 'normal' },
    ];
    return {
      preset,
      width: 440,
      height: 140,
      color,
      title: 'Dãy khớp ngắn',
      showCommutativeMark: false,
      nodes,
      arrows,
    };
  }

  // 'affine-frame'
  const affineConfig: AffineFrameConfig = {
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
  return {
    preset: 'affine-frame',
    width: 360,
    height: 290,
    color,
    title: 'Mục tiêu Affine (O; e₁, e₂)',
    showCommutativeMark: false,
    nodes: [],
    arrows: [],
    affineConfig,
  };
}

function drawVectorOverbar(
  ctx: CanvasRenderingContext2D,
  x: number,
  yTop: number,
  w: number,
  color: string,
): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(x, yTop);
  ctx.lineTo(x + w, yTop);
  ctx.lineTo(x + w - 3.5, yTop - 2.2);
  ctx.moveTo(x + w, yTop);
  ctx.lineTo(x + w - 3.5, yTop + 2.2);
  ctx.stroke();
  ctx.restore();
}

function drawCategoryArrow(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  arrow: AlgebraDiagramArrow,
  color: string,
): void {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 8) return;

  const ux = dx / len;
  const uy = dy / len;
  const nx = -uy;
  const ny = ux;

  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 1.75;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (arrow.style === 'dashed') {
    ctx.setLineDash([6, 4]);
  }

  let startX = x1;
  let startY = y1;
  if (arrow.arrowKind === 'mono') {
    // Móc tròn chuẩn đơn ánh ↪ ở gốc mũi tên
    const hookR = 4.2;
    startX = x1 + ux * hookR * 1.4;
    startY = y1 + uy * hookR * 1.4;
    ctx.save();
    ctx.setLineDash([]);
    const angle = Math.atan2(uy, ux);
    ctx.beginPath();
    ctx.arc(
      startX - nx * hookR,
      startY - ny * hookR,
      hookR,
      angle + Math.PI / 2,
      angle + Math.PI * 1.5,
      false,
    );
    ctx.stroke();
    ctx.restore();
  } else if (arrow.arrowKind === 'mapsto') {
    ctx.save();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(x1 + nx * 5, y1 + ny * 5);
    ctx.lineTo(x1 - nx * 5, y1 - ny * 5);
    ctx.stroke();
    ctx.restore();
  }

  ctx.beginPath();
  ctx.moveTo(startX, startY);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.setLineDash([]);

  const drawHeadAt = (hx: number, hy: number) => {
    const headLen = 7.5;
    const headWing = 4.2;
    ctx.beginPath();
    ctx.moveTo(hx - ux * headLen + nx * headWing, hy - uy * headLen + ny * headWing);
    ctx.lineTo(hx, hy);
    ctx.lineTo(hx - ux * headLen - nx * headWing, hy - uy * headLen - ny * headWing);
    ctx.stroke();
  };

  drawHeadAt(x2, y2);
  if (arrow.arrowKind === 'epi') {
    // Mũi tên kép toàn ánh ↠
    drawHeadAt(x2 - ux * 5.2, y2 - uy * 5.2);
  }

  const cleanLabel = formatAlgebraLabelPretty(arrow.label);
  const effectiveLabel =
    arrow.arrowKind === 'iso' && !cleanLabel.includes('≅')
      ? `${cleanLabel} (≅)`.trim()
      : cleanLabel;

  if (effectiveLabel) {
    const midX = (startX + x2) / 2;
    const midY = (startY + y2) / 2;
    const side = arrow.labelSide === 'right' ? -1 : 1;
    // Bảo đảm nhãn luôn chếch lên trên hoặc ra rìa thoáng của sơ đồ
    const offsetDist = 13;
    let lx = midX + nx * offsetDist * side;
    let ly = midY + ny * offsetDist * side;
    if (Math.abs(uy) < 0.2) {
      // Mũi tên ngang: ưu tiên đặt phía trên đoạn mũi tên nếu side='left'
      ly = midY + (arrow.labelSide === 'right' ? 15 : -9);
      lx = midX;
    }

    ctx.font = 'italic 600 13.5px "Times New Roman", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(effectiveLabel, lx, ly);
  }

  ctx.restore();
}

function renderAffineFrameDiagram(
  ctx: CanvasRenderingContext2D,
  item: InkAlgebraDiagramItem,
  isDarkPaper: boolean,
): void {
  const cfg = item.affineConfig ?? {
    angleDeg: 62,
    gridRange: 3,
    showGrid: true,
    originLabel: 'O',
    e1Label: 'e₁',
    e2Label: 'e₂',
  };

  const { x, y, width, height, color } = item;
  const theta = (Math.max(25, Math.min(150, cfg.angleDeg)) * Math.PI) / 180;
  const cosT = Math.cos(theta);
  const sinT = Math.sin(theta);

  const range = Math.max(2, Math.min(5, Math.round(cfg.gridRange)));
  const unit = Math.min(width, height) / (range * 2 + 1.8);

  const ox = x + width * 0.42;
  const oy = y + height * 0.58;

  const toCanvas = (u: number, v: number) => ({
    px: ox + u * unit + v * unit * cosT,
    py: oy - v * unit * sinT,
  });

  ctx.save();
  // Khung nền nhẹ
  ctx.fillStyle = isDarkPaper ? 'rgba(20, 24, 31, 0.72)' : 'rgba(255, 255, 255, 0.82)';
  ctx.strokeStyle = isDarkPaper ? 'rgba(148, 163, 184, 0.28)' : 'rgba(15, 23, 42, 0.14)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, 10);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.roundRect(x + 2, y + 2, width - 4, height - 4, 8);
  ctx.clip();

  // 1. Lưới bình hành song hành Affine
  if (cfg.showGrid) {
    ctx.strokeStyle = isDarkPaper ? 'rgba(148, 163, 184, 0.18)' : 'rgba(59, 130, 246, 0.22)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    for (let k = -range; k <= range + 1; k += 1) {
      const a = toCanvas(-range, k);
      const b = toCanvas(range + 1, k);
      ctx.moveTo(a.px, a.py);
      ctx.lineTo(b.px, b.py);

      const c = toCanvas(k, -range);
      const d = toCanvas(k, range + 1);
      ctx.moveTo(c.px, c.py);
      ctx.lineTo(d.px, d.py);
    }
    ctx.stroke();
  }

  // 2. Hai trục tọa độ Affine kéo dài
  const axisColor = isDarkPaper ? '#CBD5E1' : '#475569';
  ctx.strokeStyle = axisColor;
  ctx.lineWidth = 1.3;
  const uStart = toCanvas(-range + 0.2, 0);
  const uEnd = toCanvas(range + 0.9, 0);
  const vStart = toCanvas(0, -range * 0.7);
  const vEnd = toCanvas(0, range + 0.9);
  ctx.beginPath();
  ctx.moveTo(uStart.px, uStart.py);
  ctx.lineTo(uEnd.px, uEnd.py);
  ctx.moveTo(vStart.px, vStart.py);
  ctx.lineTo(vEnd.px, vEnd.py);
  ctx.stroke();

  // Cung góc nghiêng θ giữa hai trục cơ sở
  const arcR = Math.min(22, unit * 0.52);
  ctx.save();
  ctx.strokeStyle = isDarkPaper ? '#94A3B8' : '#64748B';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.arc(ox, oy, arcR, -theta, 0, false);
  ctx.stroke();
  ctx.font = 'italic 11px "Times New Roman", Georgia, serif';
  ctx.fillStyle = isDarkPaper ? '#94A3B8' : '#64748B';
  ctx.fillText(
    `${Math.round(cfg.angleDeg)}°`,
    ox + arcR * Math.cos(-theta / 2) + 4,
    oy + arcR * Math.sin(-theta / 2) + 3,
  );
  ctx.restore();

  // 3. Hai vectơ cơ sở e₁, e₂ đậm nét tại gốc O
  const e1Tip = toCanvas(1, 0);
  const e2Tip = toCanvas(0, 1);
  const vec1Color = color;
  const vec2Color = isDarkPaper ? '#38BDF8' : '#2563EB';

  const drawBasisVector = (tx: number, ty: number, vColor: string) => {
    const dx = tx - ox;
    const dy = ty - oy;
    const len = Math.hypot(dx, dy);
    if (len < 4) return;
    const ux = dx / len;
    const uy = dy / len;
    const nx = -uy;
    const ny = ux;
    ctx.save();
    ctx.strokeStyle = vColor;
    ctx.fillStyle = vColor;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(ox, oy);
    ctx.lineTo(tx, ty);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.lineTo(tx - ux * 8 + nx * 4, ty - uy * 8 + ny * 4);
    ctx.lineTo(tx - ux * 8 - nx * 4, ty - uy * 8 - ny * 4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };

  drawBasisVector(e1Tip.px, e1Tip.py, vec1Color);
  drawBasisVector(e2Tip.px, e2Tip.py, vec2Color);

  // Gốc O và nhãn vectơ e₁, e₂
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(ox, oy, 3.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.font = 'italic 700 14px "Times New Roman", Georgia, serif';
  ctx.fillText(cfg.originLabel || 'O', ox - 16, oy + 15);

  const e1Txt = formatAlgebraLabelPretty(cfg.e1Label || 'e₁');
  ctx.fillStyle = vec1Color;
  ctx.fillText(e1Txt, e1Tip.px - 4, e1Tip.py + 17);
  drawVectorOverbar(ctx, e1Tip.px - 4, e1Tip.py + 4, ctx.measureText(e1Txt).width, vec1Color);

  const e2Txt = formatAlgebraLabelPretty(cfg.e2Label || 'e₂');
  ctx.fillStyle = vec2Color;
  ctx.fillText(e2Txt, e2Tip.px - 20, e2Tip.py - 3);
  drawVectorOverbar(ctx, e2Tip.px - 20, e2Tip.py - 16, ctx.measureText(e2Txt).width, vec2Color);

  // 4. Điểm mẫu M(u, v) kèm đường gióng hình bình hành nét đứt
  if (cfg.samplePoint?.enabled) {
    const { u, v, label } = cfg.samplePoint;
    const mPt = toCanvas(u, v);
    const uProj = toCanvas(u, 0);
    const vProj = toCanvas(0, v);
    const ptColor = isDarkPaper ? '#F87171' : '#DC2626';

    ctx.save();
    ctx.strokeStyle = ptColor;
    ctx.lineWidth = 1.3;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(uProj.px, uProj.py);
    ctx.lineTo(mPt.px, mPt.py);
    ctx.lineTo(vProj.px, vProj.py);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = ptColor;
    ctx.beginPath();
    ctx.arc(mPt.px, mPt.py, 3.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = 'italic 600 13px "Times New Roman", Georgia, serif';
    ctx.fillText(formatAlgebraLabelPretty(label || `M(${u}; ${v})`), mPt.px + 7, mPt.py - 6);
    ctx.restore();
  }

  ctx.restore();
}

/**
 * Kết xuất Biểu đồ giao hoán Đại số hoặc Hệ mục tiêu Affine trực tiếp lên Canvas 2D.
 */
export function renderAlgebraDiagramOnCanvas(
  ctx: CanvasRenderingContext2D,
  item: InkAlgebraDiagramItem,
  isDarkPaper = false,
): void {
  if (item.preset === 'affine-frame') {
    renderAffineFrameDiagram(ctx, item, isDarkPaper);
    return;
  }

  const { x, y, width, height, color } = item;
  ctx.save();

  // Khung viền mảnh học thuật
  ctx.fillStyle = isDarkPaper ? 'rgba(20, 24, 31, 0.68)' : 'rgba(255, 255, 255, 0.78)';
  ctx.strokeStyle = isDarkPaper ? 'rgba(148, 163, 184, 0.24)' : 'rgba(15, 23, 42, 0.12)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, 10);
  ctx.fill();
  ctx.stroke();

  if (item.title?.trim()) {
    ctx.font = '600 10.5px "JetBrains Mono Variable", monospace';
    ctx.fillStyle = isDarkPaper ? '#94A3B8' : '#64748B';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(item.title.trim(), x + 10, y + 8);
  }

  // Tính tọa độ thật và bán kính vùng chữ từng đỉnh
  ctx.font = 'italic 600 16px "Times New Roman", Georgia, serif';
  const nodePositions = new Map<
    string,
    {
      readonly px: number;
      readonly py: number;
      readonly padRx: number;
      readonly padRy: number;
      readonly text: string;
    }
  >();

  for (const node of item.nodes) {
    const px = x + node.nx * width;
    const py = y + node.ny * height;
    const pretty = formatAlgebraLabelPretty(node.label);
    const tw = Math.max(14, ctx.measureText(pretty).width);
    nodePositions.set(node.id, {
      px,
      py,
      padRx: tw / 2 + 10,
      padRy: 14,
      text: pretty,
    });
  }

  // Vẽ các mũi tên đồng cấu cắt gọn ngay ngoài biên chữ của đỉnh
  for (const arrow of item.arrows) {
    const src = nodePositions.get(arrow.fromId);
    const dst = nodePositions.get(arrow.toId);
    if (!src || !dst) continue;

    const dx = dst.px - src.px;
    const dy = dst.py - src.py;
    const dist = Math.hypot(dx, dy);
    if (dist < 16) continue;

    const angle = Math.atan2(dy, dx);
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);

    // Khoảng lùi theo elip bao quanh nhãn đỉnh
    const srcGap = 1 / Math.hypot(cosA / Math.max(8, src.padRx), sinA / Math.max(8, src.padRy));
    const dstGap = 1 / Math.hypot(cosA / Math.max(8, dst.padRx), sinA / Math.max(8, dst.padRy));

    if (dist <= srcGap + dstGap + 6) continue;

    drawCategoryArrow(
      ctx,
      src.px + cosA * srcGap,
      src.py + sinA * srcGap,
      dst.px - cosA * dstGap,
      dst.py - sinA * dstGap,
      arrow,
      color,
    );
  }

  // Vẽ nhãn các đỉnh (Nhóm, Vành, Môđun, Không gian thương...)
  ctx.font = 'italic 600 16px "Times New Roman", Georgia, serif';
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const pos of nodePositions.values()) {
    ctx.fillText(pos.text, pos.px, pos.py);
  }

  // Vẽ ký hiệu giao hoán ↻ ở trọng tâm các đỉnh nếu bật
  if (item.showCommutativeMark && item.nodes.length >= 3) {
    let sumX = 0;
    let sumY = 0;
    for (const pos of nodePositions.values()) {
      sumX += pos.px;
      sumY += pos.py;
    }
    const cx = sumX / item.nodes.length;
    const cy = sumY / item.nodes.length;
    const r = 9;
    ctx.save();
    ctx.strokeStyle = isDarkPaper ? 'rgba(148, 163, 184, 0.7)' : 'rgba(71, 85, 105, 0.65)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(cx, cy, r, -Math.PI * 0.75, Math.PI * 0.85, false);
    ctx.stroke();
    // Đầu mũi tên nhỏ của vòng giao hoán
    const endAngle = Math.PI * 0.85;
    const ex = cx + r * Math.cos(endAngle);
    const ey = cy + r * Math.sin(endAngle);
    ctx.beginPath();
    ctx.moveTo(ex - 3.5, ey - 3.5);
    ctx.lineTo(ex, ey);
    ctx.lineTo(ex + 3.8, ey - 1.5);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}
