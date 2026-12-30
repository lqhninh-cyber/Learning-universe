import { renderIntegralVisual } from './integralEngine';
import {
  computeSmartLabelPosition,
  formatMathExpressionPretty,
  type GraphAxesBounds,
  type LabelRect,
} from './geoDynamicMarks';
import { evaluateGeoScene, renderGeoSceneOnCanvas, type GeoOverlayState } from './geoEngine';
import { clampNormalizedCrop, collectSortedVisualLayerItems } from './imageAndShapeEngine';
import { renderLassoPath } from './lassoEngine';
import {
  compileMathExpression,
  computeDefiniteIntegral,
  findCurveIntersections,
  findSpecialGraphPoints,
} from './mathExprParser';
import { getPdfSliceDisplayScale, normalizePdfBackgroundSlices } from './pdfSliceEngine';
import type { SnapGuideLine } from './snapGuidesEngine';
import { renderSolid3DOnCanvas } from './solid3dEngine';
import {
  buildVariableWidthOutline,
  fillVariableWidthOutline,
  renderPenHoverCursor,
  sampleMidpointQuadraticCurve,
  type PenHoverCursorState,
} from './strokeEngine';
import type {
  InkGraphItem,
  InkImageItem,
  InkPage,
  InkPdfBackground,
  InkPoint,
  InkShapeItem,
  InkStroke,
  InkTextItem,
  InkWorksheetBackground,
  PaperConfig,
} from './types';
import { renderVariationTableOnCanvas } from './variationTableEngine';

export const SMART_DARK_BOARD_BG = '#14181F';
export const SMART_DARK_INK_FALLBACK = '#F1F5F9';

function computeHexLuminance(hex: string): number | null {
  const clean = hex.trim().replace('#', '');
  let r: number;
  let g: number;
  let b: number;
  if (clean.length === 3) {
    r = Number.parseInt(clean[0]! + clean[0]!, 16);
    g = Number.parseInt(clean[1]! + clean[1]!, 16);
    b = Number.parseInt(clean[2]! + clean[2]!, 16);
  } else if (clean.length === 6) {
    r = Number.parseInt(clean.slice(0, 2), 16);
    g = Number.parseInt(clean.slice(2, 4), 16);
    b = Number.parseInt(clean.slice(4, 6), 16);
  } else {
    return null;
  }
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return null;
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

function isDarkHex(hex: string): boolean {
  const lum = computeHexLuminance(hex);
  return lum !== null && lum < 0.45;
}

/**
 * Chế độ bảng tối thông minh:
 * Chỉ ánh xạ hiển thị màu mực đen/rất tối (độ sáng < 25%) sang `#F1F5F9` lúc render,
 * giữ nguyên toàn bộ màu nhấn (đỏ, xanh dương, xanh lá, vàng, cam...) và KHÔNG thay đổi màu lưu trong store.
 */
export function mapColorForSmartDarkBoard(color: string, smartDarkBoard: boolean): string {
  if (!smartDarkBoard) return color;
  const lum = computeHexLuminance(color);
  if (lum !== null && lum < 0.25) {
    return SMART_DARK_INK_FALLBACK;
  }
  return color;
}

export function drawPaperBackground(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  paper: PaperConfig,
  options?: { readonly dpr?: number; readonly smartDarkBoard?: boolean },
): void {
  const safeDpr = Math.max(1, Math.min(4, options?.dpr ?? 1));
  const smartDarkBoard = options?.smartDarkBoard === true;
  const effectiveBg = smartDarkBoard ? SMART_DARK_BOARD_BG : paper.backgroundColor;
  const dark = smartDarkBoard || isDarkHex(effectiveBg);
  const snap = (coord: number) => Math.round(coord * safeDpr) / safeDpr + 0.5 / safeDpr;
  const hairline = 1 / safeDpr;

  ctx.save();
  ctx.fillStyle = effectiveBg;
  ctx.fillRect(0, 0, width, height);

  const gridColor = dark ? 'rgba(148, 163, 184, 0.16)' : 'rgba(96, 165, 250, 0.34)';
  const minorGridColor = dark ? 'rgba(148, 163, 184, 0.1)' : 'rgba(147, 197, 253, 0.25)';
  const marginColor = dark ? 'rgba(248, 113, 113, 0.38)' : 'rgba(239, 68, 68, 0.44)';

  if (paper.pattern === 'math' || paper.pattern === 'math-sm' || paper.pattern === 'math-lg') {
    const step = paper.pattern === 'math-sm' ? 20 : paper.pattern === 'math-lg' ? 40 : 28;
    ctx.strokeStyle = gridColor;
    ctx.lineWidth = hairline;
    ctx.beginPath();
    for (let x = step; x < width; x += step) {
      const sx = snap(x);
      ctx.moveTo(sx, 0);
      ctx.lineTo(sx, height);
    }
    for (let y = step; y < height; y += step) {
      const sy = snap(y);
      ctx.moveTo(0, sy);
      ctx.lineTo(width, sy);
    }
    ctx.stroke();
  } else if (paper.pattern === 'ruled') {
    const step = 34;
    ctx.strokeStyle = gridColor;
    ctx.lineWidth = hairline;
    ctx.beginPath();
    for (let y = 72; y < height; y += step) {
      const sy = snap(y);
      ctx.moveTo(0, sy);
      ctx.lineTo(width, sy);
    }
    ctx.stroke();
  } else if (paper.pattern === 'dotted') {
    const step = 28;
    ctx.fillStyle = dark ? 'rgba(148, 163, 184, 0.32)' : 'rgba(100, 116, 139, 0.36)';
    const dotR = Math.max(0.95, 1.15);
    for (let x = step; x < width; x += step) {
      const sx = Math.round(x * safeDpr) / safeDpr;
      for (let y = step; y < height; y += step) {
        const sy = Math.round(y * safeDpr) / safeDpr;
        ctx.beginPath();
        ctx.arc(sx, sy, dotR, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Đường kẻ lề đỏ & tiêu đề chuẩn pixel
  if (paper.showBorderLines && paper.pattern !== 'blank') {
    ctx.strokeStyle = marginColor;
    ctx.lineWidth = Math.max(hairline, 1.1 / safeDpr);
    ctx.beginPath();
    const leftM = snap(76);
    const rightM = snap(width - 43);
    ctx.moveTo(leftM, 0);
    ctx.lineTo(leftM, height);
    ctx.moveTo(rightM, 0);
    ctx.lineTo(rightM, height);
    ctx.stroke();

    // Đường ngăn tiêu đề nét đứt nhẹ phía trên
    ctx.strokeStyle = minorGridColor;
    ctx.lineWidth = hairline;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    const headerY = snap(68);
    ctx.moveTo(0, headerY);
    ctx.lineTo(width, headerY);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  ctx.restore();
}

/**
 * Bộ lọc ổn định nét bút thời gian thực (Spring-String Streamline Filter):
 * - Khử rung tay khi viết bằng chuột / touchpad ở tốc độ chậm.
 * - Tự động bắt kịp đầu bút khi vẩy nét nhanh để không bị trễ.
 * - Tự nội suy áp lực bút tự nhiên từ vận tốc di chuyển khi thiết bị không có cảm ứng lực.
 */
export function stabilizeInkPoint(
  prev: InkPoint,
  raw: InkPoint,
  streamline = 0.58,
  dtMs = 16,
): InkPoint {
  const clampedStreamline = Math.max(0, Math.min(0.92, streamline));
  const dx = raw.x - prev.x;
  const dy = raw.y - prev.y;
  const dist = Math.hypot(dx, dy);

  // Vận tốc tức thời (px/ms) để tự điều biến độ mở bộ lọc và áp lực giả lập
  const safeDt = Math.max(4, Math.min(80, dtMs));
  const velocity = dist / safeDt;

  // Khi lia nhanh (dist lớn), tăng hệ số alpha để nét bám sát mũi bút
  const dynamicAlpha = Math.max(
    0.16,
    Math.min(1, 1 - clampedStreamline * 0.76 + Math.min(0.28, dist / 95)),
  );

  const x = prev.x + dx * dynamicAlpha;
  const y = prev.y + dy * dynamicAlpha;

  const rawPressure = raw.pressure;
  const hasHardwarePressure =
    typeof rawPressure === 'number' && Math.abs(rawPressure - 0.5) > 0.015 && rawPressure > 0.05;

  let pressure: number;
  if (hasHardwarePressure) {
    const prevP = prev.pressure ?? rawPressure;
    pressure = prevP * 0.45 + rawPressure * 0.55;
  } else {
    // Giả lập lực nhấn tự nhiên từ tốc độ viết: nét uốn chậm đậm vừa, nét vẩy nhanh thanh nhẹ
    const targetP = Math.max(0.3, Math.min(0.88, 0.76 - velocity * 0.24));
    const prevP = prev.pressure ?? 0.56;
    pressure = prevP * 0.64 + targetP * 0.36;
  }

  return { x, y, pressure };
}

/**
 * Làm mịn đa tầng bảo toàn góc nhọn (Corner-Preserving Multi-Pass Smoothing):
 * - Loại bỏ hoàn toàn răng cưa vi mô khi viết chữ cái uốn lượn (a, e, g, s, ∫, α, β, φ).
 * - Tự động phát hiện và giữ sắc nét các góc gập chủ ý (> 105° như số 7, 4, Σ, Δ, dấu căn).
 */
export function smoothStrokePoints(pts: readonly InkPoint[], streamline = 0.58): InkPoint[] {
  if (pts.length <= 2) return [...pts];
  const strength = Math.max(0, Math.min(0.92, streamline));
  if (strength <= 0.03) return [...pts];

  const passes = strength >= 0.72 ? 3 : strength >= 0.38 ? 2 : 1;
  let current: InkPoint[] = [...pts];

  for (let pass = 0; pass < passes; pass += 1) {
    const nextPass: InkPoint[] = [current[0]!];
    const neighborWeight = 0.14 + strength * 0.14; // 0.14 -> 0.27

    for (let i = 1; i < current.length - 1; i += 1) {
      const prev = current[i - 1]!;
      const cur = current[i]!;
      const next = current[i + 1]!;

      const ux = cur.x - prev.x;
      const uy = cur.y - prev.y;
      const vx = next.x - cur.x;
      const vy = next.y - cur.y;
      const lenU = Math.hypot(ux, uy);
      const lenV = Math.hypot(vx, vy);

      // Bảo toàn góc nhọn chủ ý (cosTheta < -0.22 tương ứng góc rẽ > 103°)
      let localNeighborW = neighborWeight;
      if (lenU > 1.2 && lenV > 1.2) {
        const cosTheta = (ux * vx + uy * vy) / (lenU * lenV);
        if (cosTheta < -0.22) {
          localNeighborW *= 0.18;
        } else if (cosTheta < 0.25) {
          localNeighborW *= 0.55;
        }
      }
      const localCenterW = 1 - localNeighborW * 2;

      const pPrev = prev.pressure ?? 0.55;
      const pCur = cur.pressure ?? 0.55;
      const pNext = next.pressure ?? 0.55;

      nextPass.push({
        x: prev.x * localNeighborW + cur.x * localCenterW + next.x * localNeighborW,
        y: prev.y * localNeighborW + cur.y * localCenterW + next.y * localNeighborW,
        pressure: pPrev * 0.2 + pCur * 0.6 + pNext * 0.2,
      });
    }

    nextPass.push(current[current.length - 1]!);
    current = nextPass;
  }

  return current;
}

/**
 * Kết xuất nét Bút thường / Bút Gel Toán học (Variable-Width Tapered Gel Ink):
 * - Tự động vuốt thon nhẹ ở đầu nét và đuôi nét (tapered terminals) giúp chữ viết thanh thoát.
 * - Điều biến độ dày mượt theo lực nhấn / vận tốc (±22%) trên một dải băng liên tục không ngấn.
 */
function drawBallpointGelStroke(ctx: CanvasRenderingContext2D, stroke: InkStroke): void {
  const outline = buildVariableWidthOutline(stroke.points, {
    width: stroke.width,
    streamline: stroke.streamline ?? 0.58,
    pointerType: stroke.pointerType,
  });
  if (!outline) return;
  fillVariableWidthOutline(ctx, outline);
}

/**
 * Kết xuất nét bút máy ngòi dẹt nghiêng (Calligraphy Chisel Nib góc -34°, nâng cấp độ mịn cao):
 * - Nét đi lên-phải (↗) thanh mảnh, nét đi xuống-phải (↘) & sổ dọc (↓) đậm bản rộng.
 * - Vuốt thon nhẹ ở đuôi nét và khử hoàn toàn ngấn răng cưa ở các vòng cong chữ viết.
 */
function drawFountainCalligraphyStroke(ctx: CanvasRenderingContext2D, stroke: InkStroke): void {
  const NIB_ANGLE_RAD = (-34 * Math.PI) / 180;
  const cosA = Math.cos(NIB_ANGLE_RAD);
  const sinA = Math.sin(NIB_ANGLE_RAD);

  const nibFullLength = Math.max(2.6, stroke.width * 2.08);
  const minRibbonWidth = Math.max(1.1, stroke.width * 0.4);
  const dense = sampleMidpointQuadraticCurve(
    stroke.points,
    stroke.streamline ?? 0.68,
    1.45,
    stroke.pointerType,
  );

  if (dense.length === 1) {
    const p = dense[0]!;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(NIB_ANGLE_RAD);
    ctx.fillRect(-nibFullLength / 2, -minRibbonWidth / 2, nibFullLength, minRibbonWidth);
    ctx.restore();
    return;
  }

  // 1. Nét lõi thanh mảnh bảo đảm đoạn trùng góc ngòi (-34°) luôn liền mạch sắc nét
  ctx.lineWidth = minRibbonWidth;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(dense[0]!.x, dense[0]!.y);
  for (let i = 1; i < dense.length; i += 1) {
    ctx.lineTo(dense[i]!.x, dense[i]!.y);
  }
  ctx.stroke();

  // 2. Quét lưỡi ngòi dẹt với mật độ cao + vuốt nhẹ ở điểm kết thúc nét
  const n = dense.length;
  const tailCount = Math.min(10, Math.floor(n * 0.2));
  ctx.lineWidth = 0.35;
  ctx.lineJoin = 'round';
  for (let i = 0; i < n - 1; i += 1) {
    const p0 = dense[i]!;
    const p1 = dense[i + 1]!;
    const tailFactor0 =
      tailCount > 2 && n - 1 - i < tailCount ? 0.62 + 0.38 * ((n - 1 - i) / tailCount) : 1;
    const tailFactor1 =
      tailCount > 2 && n - 2 - i < tailCount
        ? 0.62 + 0.38 * (Math.max(0, n - 2 - i) / tailCount)
        : 1;

    const scale0 = (0.84 + (p0.pressure ?? 0.55) * 0.32) * tailFactor0;
    const scale1 = (0.84 + (p1.pressure ?? 0.55) * 0.32) * tailFactor1;
    const h0 = (nibFullLength * scale0) / 2;
    const h1 = (nibFullLength * scale1) / 2;

    const ax0 = p0.x - cosA * h0;
    const ay0 = p0.y - sinA * h0;
    const bx0 = p0.x + cosA * h0;
    const by0 = p0.y + sinA * h0;

    const ax1 = p1.x - cosA * h1;
    const ay1 = p1.y - sinA * h1;
    const bx1 = p1.x + cosA * h1;
    const by1 = p1.y + sinA * h1;

    ctx.beginPath();
    ctx.moveTo(ax0, ay0);
    ctx.lineTo(bx0, by0);
    ctx.lineTo(bx1, by1);
    ctx.lineTo(ax1, ay1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
}

export function drawInkStroke(
  ctx: CanvasRenderingContext2D,
  stroke: InkStroke,
  renderOpts?: { readonly isDarkSurface?: boolean; readonly smartDarkBoard?: boolean },
): void {
  const pts = stroke.points;
  if (pts.length === 0) return;

  const isDarkSurface = renderOpts?.isDarkSurface === true || renderOpts?.smartDarkBoard === true;
  const displayColor =
    stroke.penKind === 'highlighter'
      ? stroke.color
      : mapColorForSmartDarkBoard(stroke.color, renderOpts?.smartDarkBoard === true);

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = displayColor;
  ctx.fillStyle = displayColor;
  ctx.globalAlpha = stroke.opacity;

  if (stroke.penKind === 'highlighter') {
    ctx.lineCap = 'butt';
    ctx.globalCompositeOperation = isDarkSurface ? 'screen' : 'multiply';
    ctx.globalAlpha = isDarkSurface ? Math.min(stroke.opacity, 0.28) : stroke.opacity;
  }

  // Bút nét đứt (đường phụ, đường gióng hình học)
  if (stroke.lineStyle === 'dashed') {
    if (pts.length === 1) {
      ctx.beginPath();
      ctx.arc(pts[0]!.x, pts[0]!.y, Math.max(1, stroke.width / 2), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }
    const smooth = smoothStrokePoints(pts, stroke.streamline ?? 0.55);
    ctx.lineWidth = stroke.width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(smooth[0]!.x, smooth[0]!.y);
    for (let i = 1; i < smooth.length - 1; i += 1) {
      const cur = smooth[i]!;
      const next = smooth[i + 1]!;
      const midX = (cur.x + next.x) / 2;
      const midY = (cur.y + next.y) / 2;
      ctx.quadraticCurveTo(cur.x, cur.y, midX, midY);
    }
    const last = smooth[smooth.length - 1]!;
    ctx.lineTo(last.x, last.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
    return;
  }

  // Bút máy thư pháp (Fountain): ngòi dẹt nghiêng thanh-đậm chuẩn thư pháp Toán học
  if (stroke.penKind === 'fountain') {
    drawFountainCalligraphyStroke(ctx, stroke);
    ctx.restore();
    return;
  }

  if (pts.length === 1) {
    ctx.beginPath();
    ctx.arc(pts[0]!.x, pts[0]!.y, Math.max(1, stroke.width / 2), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  // Bút thường / Bút Gel (Ballpoint): dải băng vuốt thon hai đầu & điều biến độ dày mượt
  if (stroke.penKind === 'ballpoint') {
    drawBallpointGelStroke(ctx, stroke);
    ctx.restore();
    return;
  }

  // Bút chì (Pencil) & Dạ quang (Highlighter): đường cong spline đa tầng
  const smooth = smoothStrokePoints(pts, stroke.streamline ?? 0.5);
  const traceCurve = () => {
    ctx.beginPath();
    ctx.moveTo(smooth[0]!.x, smooth[0]!.y);
    for (let i = 1; i < smooth.length - 1; i += 1) {
      const cur = smooth[i]!;
      const next = smooth[i + 1]!;
      const midX = (cur.x + next.x) / 2;
      const midY = (cur.y + next.y) / 2;
      ctx.quadraticCurveTo(cur.x, cur.y, midX, midY);
    }
    const last = smooth[smooth.length - 1]!;
    ctx.lineTo(last.x, last.y);
    ctx.stroke();
  };

  if (stroke.penKind === 'pencil') {
    // Lớp bột than chì mờ bên ngoài + lõi chì sắc bên trong
    ctx.globalAlpha = stroke.opacity * 0.34;
    ctx.lineWidth = stroke.width * 1.28;
    traceCurve();
    ctx.globalAlpha = stroke.opacity * 0.92;
    ctx.lineWidth = stroke.width * 0.84;
    traceCurve();
  } else {
    ctx.lineWidth = stroke.width;
    traceCurve();
  }

  ctx.restore();
}

function drawPolygon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  sides: number,
  fillOpacity?: number,
): void {
  ctx.beginPath();
  for (let i = 0; i < sides; i += 1) {
    const angle = -Math.PI / 2 + (i * Math.PI * 2) / sides;
    const x = cx + Math.cos(angle) * rx;
    const y = cy + Math.sin(angle) * ry;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  if (fillOpacity && fillOpacity > 0) {
    ctx.save();
    ctx.globalAlpha *= fillOpacity;
    ctx.fillStyle = ctx.strokeStyle;
    ctx.fill();
    ctx.restore();
  }
  ctx.stroke();
}

function drawArrowHead(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  size: number,
): void {
  const angle = Math.atan2(y2 - y1, x2 - x1);
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - size * Math.cos(angle - Math.PI / 6), y2 - size * Math.sin(angle - Math.PI / 6));
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - size * Math.cos(angle + Math.PI / 6), y2 - size * Math.sin(angle + Math.PI / 6));
  ctx.stroke();
}

export function drawInkImageItem(
  ctx: CanvasRenderingContext2D,
  imgItem: InkImageItem,
  source: HTMLImageElement | ImageBitmap,
  darkPaper = false,
): void {
  const natW = 'naturalWidth' in source ? source.naturalWidth : source.width;
  const natH = 'naturalHeight' in source ? source.naturalHeight : source.height;
  if (natW <= 0 || natH <= 0 || imgItem.width <= 0 || imgItem.height <= 0) return;

  const crop = clampNormalizedCrop(imgItem.crop);
  const sx = crop.x * natW;
  const sy = crop.y * natH;
  const sw = Math.max(1, crop.w * natW);
  const sh = Math.max(1, crop.h * natH);

  const rotDeg = (((imgItem.rotationDeg ?? 0) % 360) + 360) % 360;
  const isQuarterTurn = rotDeg === 90 || rotDeg === 270;
  const localW = isQuarterTurn ? imgItem.height : imgItem.width;
  const localH = isQuarterTurn ? imgItem.width : imgItem.height;
  const cx = imgItem.x + imgItem.width / 2;
  const cy = imgItem.y + imgItem.height / 2;

  ctx.save();
  ctx.globalAlpha = Math.max(0.1, Math.min(1, imgItem.opacity ?? 1));

  if (imgItem.blendMode === 'paper-blend') {
    if (darkPaper) {
      if ('filter' in ctx) {
        ctx.filter = 'invert(0.92) hue-rotate(180deg) contrast(1.06)';
      }
      ctx.globalCompositeOperation = 'screen';
    } else {
      ctx.globalCompositeOperation = 'multiply';
    }
  }

  ctx.translate(cx, cy);
  if (rotDeg !== 0) {
    ctx.rotate((rotDeg * Math.PI) / 180);
  }
  if (imgItem.flipX) {
    ctx.scale(-1, 1);
  }

  ctx.drawImage(source, sx, sy, sw, sh, -localW / 2, -localH / 2, localW, localH);
  ctx.restore();
}

export function drawInkShape(ctx: CanvasRenderingContext2D, shape: InkShapeItem): void {
  ctx.save();
  ctx.strokeStyle = shape.color;
  ctx.lineWidth = shape.width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const { x1, y1, x2, y2, kind } = shape;
  const minX = Math.min(x1, x2);
  const minY = Math.min(y1, y2);
  const w = Math.abs(x2 - x1);
  const h = Math.abs(y2 - y1);
  const cx = (x1 + x2) / 2;
  const cy = (y1 + y2) / 2;
  const fillAlpha = Math.max(0, Math.min(0.6, shape.fillOpacity ?? 0));

  const fillCurrentPathIfNeeded = (overrideAlpha?: number) => {
    const alpha = overrideAlpha ?? fillAlpha;
    if (alpha <= 0) return;
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.fillStyle = shape.color;
    ctx.fill();
    ctx.restore();
  };

  if (kind === 'dashed-line' || shape.borderStyle === 'dashed') ctx.setLineDash([8, 6]);
  if (kind === 'dash-dot-line') ctx.setLineDash([10, 4, 2, 4]);

  if (
    kind === 'line' ||
    kind === 'dashed-line' ||
    kind === 'dash-dot-line' ||
    kind === 'arrow' ||
    kind === 'double-arrow'
  ) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    ctx.setLineDash([]);
    const headSize = Math.max(10, shape.width * 3.8);
    if (kind === 'arrow' || kind === 'double-arrow') {
      drawArrowHead(ctx, x1, y1, x2, y2, headSize);
    }
    if (kind === 'double-arrow') {
      drawArrowHead(ctx, x2, y2, x1, y1, headSize);
    }
  } else if (kind === 'curly-brace') {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    if (len >= 6) {
      const ux = dx / len;
      const uy = dy / len;
      const nx = -uy;
      const ny = ux;
      const amp = Math.min(22, Math.max(8, len * 0.12));
      const pAt = (t: number, nOff: number) => ({
        x: x1 + dx * t + nx * nOff,
        y: y1 + dy * t + ny * nOff,
      });
      const c1 = pAt(0.06, amp * 0.55);
      const m1 = pAt(0.42, amp * 0.55);
      const tip = pAt(0.5, amp * 1.15);
      const m2 = pAt(0.58, amp * 0.55);
      const c2 = pAt(0.94, amp * 0.55);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.quadraticCurveTo(pAt(0, amp * 0.55).x, pAt(0, amp * 0.55).y, c1.x, c1.y);
      ctx.lineTo(m1.x, m1.y);
      ctx.quadraticCurveTo(pAt(0.47, amp * 0.55).x, pAt(0.47, amp * 0.55).y, tip.x, tip.y);
      ctx.quadraticCurveTo(pAt(0.53, amp * 0.55).x, pAt(0.53, amp * 0.55).y, m2.x, m2.y);
      ctx.lineTo(c2.x, c2.y);
      ctx.quadraticCurveTo(pAt(1, amp * 0.55).x, pAt(1, amp * 0.55).y, x2, y2);
      ctx.stroke();
    }
  } else if (kind === 'number-line') {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    if (len >= 12) {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      ctx.setLineDash([]);
      const headSize = Math.max(10, shape.width * 3.8);
      drawArrowHead(ctx, x1, y1, x2, y2, headSize);

      const ux = dx / len;
      const uy = dy / len;
      const nx = -uy;
      const ny = ux;
      const usable = Math.max(0, len - headSize * 1.6);
      const step = 40;
      const halfSteps = Math.floor(usable / (2 * step));
      const midT = 0.48;
      for (let k = -halfSteps; k <= halfSteps; k += 1) {
        const distFromMid = k * step;
        const px = x1 + dx * midT + ux * distFromMid;
        const py = y1 + dy * midT + uy * distFromMid;
        const tickHalf = k === 0 ? 7 : 4.5;
        ctx.beginPath();
        ctx.moveTo(px - nx * tickHalf, py - ny * tickHalf);
        ctx.lineTo(px + nx * tickHalf, py + ny * tickHalf);
        ctx.stroke();
        if (k === 0 && len >= 90) {
          ctx.save();
          ctx.fillStyle = shape.color;
          ctx.font = '600 12px "Inter", system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('0', px - nx * 16, py - ny * 16);
          ctx.restore();
        }
      }
    }
  } else if (kind === 'axes-oxy') {
    if (w >= 20 && h >= 20) {
      if (fillAlpha > 0) {
        ctx.beginPath();
        ctx.rect(minX, minY, w, h);
        fillCurrentPathIfNeeded();
      }
      const headSize = Math.max(9, shape.width * 3.4);
      // Trục Ox & Oy cắt nhau tại tâm
      ctx.beginPath();
      ctx.moveTo(minX, cy);
      ctx.lineTo(minX + w, cy);
      ctx.moveTo(cx, minY + h);
      ctx.lineTo(cx, minY);
      ctx.stroke();

      ctx.setLineDash([]);
      drawArrowHead(ctx, minX, cy, minX + w, cy, headSize);
      drawArrowHead(ctx, cx, minY + h, cx, minY, headSize);

      // Vạch chia nhẹ trên 2 trục
      const step = 36;
      ctx.beginPath();
      for (let ox = step; ox < w / 2 - headSize; ox += step) {
        ctx.moveTo(cx + ox, cy - 3.5);
        ctx.lineTo(cx + ox, cy + 3.5);
        ctx.moveTo(cx - ox, cy - 3.5);
        ctx.lineTo(cx - ox, cy + 3.5);
      }
      for (let oy = step; oy < h / 2 - headSize; oy += step) {
        ctx.moveTo(cx - 3.5, cy + oy);
        ctx.lineTo(cx + 3.5, cy + oy);
        ctx.moveTo(cx - 3.5, cy - oy);
        ctx.lineTo(cx + 3.5, cy - oy);
      }
      ctx.stroke();

      ctx.save();
      ctx.fillStyle = shape.color;
      ctx.font = 'italic 600 14px Georgia, "Times New Roman", serif';
      ctx.fillText('x', minX + w - 12, cy + 16);
      ctx.fillText('y', cx + 8, minY + 13);
      ctx.fillText('O', cx - 15, cy + 15);
      ctx.restore();
    }
  } else if (kind === 'coord-grid') {
    if (w >= 24 && h >= 24) {
      ctx.beginPath();
      ctx.rect(minX, minY, w, h);
      fillCurrentPathIfNeeded(fillAlpha > 0 ? fillAlpha : 0.04);

      const gridStep = 24;
      ctx.save();
      ctx.setLineDash([]);
      ctx.lineWidth = Math.max(0.75, shape.width * 0.45);
      ctx.globalAlpha *= 0.28;
      ctx.beginPath();
      for (let gx = gridStep; gx < w / 2; gx += gridStep) {
        ctx.moveTo(cx + gx, minY);
        ctx.lineTo(cx + gx, minY + h);
        ctx.moveTo(cx - gx, minY);
        ctx.lineTo(cx - gx, minY + h);
      }
      for (let gy = gridStep; gy < h / 2; gy += gridStep) {
        ctx.moveTo(minX, cy + gy);
        ctx.lineTo(minX + w, cy + gy);
        ctx.moveTo(minX, cy - gy);
        ctx.lineTo(minX + w, cy - gy);
      }
      ctx.stroke();
      ctx.restore();

      // Khung bao ngoài & hai trục chính tại tâm lưới
      ctx.strokeRect(minX, minY, w, h);
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(minX + 4, cy);
      ctx.lineTo(minX + w - 4, cy);
      ctx.moveTo(cx, minY + h - 4);
      ctx.lineTo(cx, minY + 4);
      ctx.stroke();
      const headSize = Math.max(8, shape.width * 3);
      drawArrowHead(ctx, minX + 4, cy, minX + w - 4, cy, headSize);
      drawArrowHead(ctx, cx, minY + h - 4, cx, minY + 4, headSize);
    }
  } else if (kind === 'rect') {
    ctx.beginPath();
    ctx.rect(minX, minY, w, h);
    fillCurrentPathIfNeeded();
    ctx.stroke();
  } else if (kind === 'trapezoid') {
    const inset = w * 0.22;
    ctx.beginPath();
    ctx.moveTo(minX + inset, minY);
    ctx.lineTo(minX + w - inset, minY);
    ctx.lineTo(minX + w, minY + h);
    ctx.lineTo(minX, minY + h);
    ctx.closePath();
    fillCurrentPathIfNeeded();
    ctx.stroke();
  } else if (kind === 'parallelogram') {
    const shear = Math.min(w * 0.24, Math.max(12, h * 0.42));
    ctx.beginPath();
    ctx.moveTo(minX + shear, minY);
    ctx.lineTo(minX + w, minY);
    ctx.lineTo(minX + w - shear, minY + h);
    ctx.lineTo(minX, minY + h);
    ctx.closePath();
    fillCurrentPathIfNeeded(shape.fillOpacity ?? 0.08);
    ctx.stroke();

    // Cung góc mặt phẳng (α) ở góc trái dưới chuẩn sách giáo khoa Hình học
    if (w > 48 && h > 32) {
      const arcR = Math.min(22, w * 0.18, h * 0.34);
      const slopeAngle = Math.atan2(-h, shear);
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.arc(minX, minY + h, arcR, slopeAngle, 0);
      ctx.stroke();
    }
  } else if (kind === 'circle') {
    const r = Math.max(2, Math.min(w, h) / 2);
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    fillCurrentPathIfNeeded();
    ctx.stroke();
  } else if (kind === 'ellipse') {
    ctx.beginPath();
    ctx.ellipse(cx, cy, Math.max(2, w / 2), Math.max(2, h / 2), 0, 0, Math.PI * 2);
    fillCurrentPathIfNeeded();
    ctx.stroke();
  } else if (kind === 'triangle') {
    ctx.beginPath();
    ctx.moveTo(cx, minY);
    ctx.lineTo(minX + w, minY + h);
    ctx.lineTo(minX, minY + h);
    ctx.closePath();
    fillCurrentPathIfNeeded();
    ctx.stroke();
  } else if (kind === 'right-triangle') {
    ctx.beginPath();
    ctx.moveTo(minX, minY);
    ctx.lineTo(minX, minY + h);
    ctx.lineTo(minX + w, minY + h);
    ctx.closePath();
    fillCurrentPathIfNeeded();
    ctx.stroke();
    // Ký hiệu góc vuông nhỏ ở góc trái dưới
    const sq = Math.min(14, w * 0.2, h * 0.2);
    if (sq > 4) {
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(minX, minY + h - sq);
      ctx.lineTo(minX + sq, minY + h - sq);
      ctx.lineTo(minX + sq, minY + h);
      ctx.stroke();
    }
  } else if (kind === 'diamond') {
    ctx.beginPath();
    ctx.moveTo(cx, minY);
    ctx.lineTo(minX + w, cy);
    ctx.lineTo(cx, minY + h);
    ctx.lineTo(minX, cy);
    ctx.closePath();
    fillCurrentPathIfNeeded();
    ctx.stroke();
  } else if (kind === 'pentagon') {
    drawPolygon(ctx, cx, cy, Math.max(2, w / 2), Math.max(2, h / 2), 5, fillAlpha);
  } else if (kind === 'hexagon') {
    drawPolygon(ctx, cx, cy, Math.max(2, w / 2), Math.max(2, h / 2), 6, fillAlpha);
  }

  ctx.restore();
}

/**
 * Kết xuất đồ thị hàm số 2D chuẩn Toán học trên hệ trục Oxy:
 * - Hỗ trợ nhiều hàm số đồng thời.
 * - Tự ngắt đường tại tiệm cận đứng / điểm gián đoạn (không nối nét dọc giả).
 * - Hỗ trợ tô bóng miền tích phân xác định + tính diện tích xấp xỉ Simpson.
 * - Tự đánh dấu điểm đặc biệt (giao Ox, Oy, cực trị).
 */
export function renderFunctionGraphOnCanvas(
  ctx: CanvasRenderingContext2D,
  graph: InkGraphItem,
  isDarkPaper = false,
): void {
  ctx.save();
  const { x, y, width, height, xMin, xMax, yMin, yMax } = graph;
  const pad = 28;
  const plotX = x + pad;
  const plotY = y + pad;
  const plotW = Math.max(40, width - pad * 2);
  const plotH = Math.max(40, height - pad * 2);

  const toCanvasX = (vx: number) => plotX + ((vx - xMin) / (xMax - xMin)) * plotW;
  const toCanvasY = (vy: number) => plotY + ((yMax - vy) / (yMax - yMin)) * plotH;

  // Khung giấy nhẹ bao đồ thị
  ctx.fillStyle = isDarkPaper ? 'rgba(18, 28, 25, 0.88)' : 'rgba(255, 255, 255, 0.94)';
  ctx.strokeStyle = isDarkPaper ? 'rgba(255, 255, 255, 0.18)' : 'rgba(17, 26, 24, 0.16)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, 10);
  ctx.fill();
  ctx.stroke();

  // Lưới tọa độ bên trong vùng vẽ
  if (graph.showGrid) {
    ctx.strokeStyle = isDarkPaper ? 'rgba(255, 255, 255, 0.09)' : 'rgba(148, 163, 184, 0.28)';
    ctx.lineWidth = 0.8;
    const xStep = Math.max(1, Math.ceil((xMax - xMin) / 12));
    const yStep = Math.max(1, Math.ceil((yMax - yMin) / 10));

    ctx.beginPath();
    for (let gx = Math.ceil(xMin / xStep) * xStep; gx <= xMax; gx += xStep) {
      const px = toCanvasX(gx);
      ctx.moveTo(px, plotY);
      ctx.lineTo(px, plotY + plotH);
    }
    for (let gy = Math.ceil(yMin / yStep) * yStep; gy <= yMax; gy += yStep) {
      const py = toCanvasY(gy);
      ctx.moveTo(plotX, py);
      ctx.lineTo(plotX + plotW, py);
    }
    ctx.stroke();
  }

  // Hai trục tọa độ Ox, Oy
  const axisColor = isDarkPaper ? '#E2E8F0' : '#111827';
  ctx.strokeStyle = axisColor;
  ctx.fillStyle = axisColor;
  ctx.lineWidth = 1.4;

  const axisY = yMin <= 0 && yMax >= 0 ? toCanvasY(0) : plotY + plotH;
  const axisX = xMin <= 0 && xMax >= 0 ? toCanvasX(0) : plotX;

  ctx.beginPath();
  ctx.moveTo(plotX - 6, axisY);
  ctx.lineTo(plotX + plotW + 10, axisY);
  ctx.moveTo(axisX, plotY + plotH + 6);
  ctx.lineTo(axisX, plotY - 10);
  ctx.stroke();

  drawArrowHead(ctx, plotX, axisY, plotX + plotW + 10, axisY, 7);
  drawArrowHead(ctx, axisX, plotY + plotH, axisX, plotY - 10, 7);

  // Danh sách hộp nhãn đã đặt để thuật toán computeSmartLabelPosition chống chồng lấn tuyệt đối
  const existingLabelBoxes: LabelRect[] = [];
  const labelHaloColor = isDarkPaper ? 'rgba(20, 24, 31, 0.92)' : 'rgba(255, 255, 255, 0.92)';

  // Vạch chia số trên trục
  ctx.font = '10.5px "JetBrains Mono Variable", monospace';
  const tickStepX = Math.max(1, Math.ceil((xMax - xMin) / 10));
  const tickStepY = Math.max(1, Math.ceil((yMax - yMin) / 8));
  for (let gx = Math.ceil(xMin / tickStepX) * tickStepX; gx <= xMax; gx += tickStepX) {
    if (gx === 0) continue;
    const px = toCanvasX(gx);
    ctx.beginPath();
    ctx.moveTo(px, axisY - 3);
    ctx.lineTo(px, axisY + 3);
    ctx.stroke();
    const tickTxt = String(gx).replace('-', '−');
    const tw = ctx.measureText(tickTxt).width;
    ctx.fillText(tickTxt, px - tw / 2, axisY + 14);
    existingLabelBoxes.push({ x: px - tw / 2, y: axisY + 4, width: tw, height: 12 });
  }
  for (let gy = Math.ceil(yMin / tickStepY) * tickStepY; gy <= yMax; gy += tickStepY) {
    if (gy === 0) continue;
    const py = toCanvasY(gy);
    ctx.beginPath();
    ctx.moveTo(axisX - 3, py);
    ctx.lineTo(axisX + 3, py);
    ctx.stroke();
    const tickTxt = String(gy).replace('-', '−');
    const tw = ctx.measureText(tickTxt).width;
    ctx.fillText(tickTxt, axisX + 6, py + 3);
    existingLabelBoxes.push({ x: axisX + 6, y: py - 7, width: tw, height: 12 });
  }

  ctx.font = 'italic 700 13px "Times New Roman", serif';
  ctx.fillText('x', plotX + plotW + 13, axisY + 4);
  ctx.fillText('y', axisX + 7, plotY - 9);
  existingLabelBoxes.push(
    { x: plotX + plotW + 10, y: axisY - 8, width: 14, height: 14 },
    { x: axisX + 4, y: plotY - 20, width: 14, height: 14 },
  );
  if (xMin <= 0 && xMax >= 0 && yMin <= 0 && yMax >= 0) {
    ctx.fillText('O', axisX - 13, axisY + 14);
    existingLabelBoxes.push({ x: axisX - 15, y: axisY + 2, width: 14, height: 14 });
  }

  const paramMEnabled = Boolean(graph.paramM?.enabled);
  const paramMValue = graph.paramM?.value ?? 0;
  const evalWithM = (fn: (x: number, m?: number) => number) => (vx: number) => fn(vx, paramMValue);

  // Tính trước hộp chú thích góc trên trái để các nhãn giao điểm / cực trị tự né không đè vào
  const legendEntries: Array<{ readonly color: string; readonly label: string }> = [];
  ctx.font = '600 11.5px "Times New Roman", Georgia, serif';
  let previewLegendY = y + 18;
  for (const fnEntry of graph.functions) {
    if (!fnEntry.visible || !fnEntry.expression.trim()) continue;
    const pretty = formatMathExpressionPretty(fnEntry.expression);
    const label = `y = ${pretty}`;
    legendEntries.push({ color: fnEntry.color, label });
    const tw = ctx.measureText(label).width;
    existingLabelBoxes.push({ x: x + 8, y: previewLegendY - 12, width: tw + 12, height: 16 });
    previewLegendY += 17;
  }
  if (paramMEnabled) {
    const mLabel = `m = ${Number(paramMValue.toFixed(2))}`;
    legendEntries.push({ color: isDarkPaper ? '#C084FC' : '#7C3AED', label: mLabel });
    const tw = ctx.measureText(mLabel).width;
    existingLabelBoxes.push({ x: x + 8, y: previewLegendY - 12, width: tw + 12, height: 16 });
  }

  const axesBounds: GraphAxesBounds = {
    x: plotX,
    y: plotY,
    width: plotW,
    height: plotH,
    axisX,
    axisY,
  };

  // Clip vùng vẽ đồ thị để đường cong không tràn khung
  ctx.save();
  ctx.beginPath();
  ctx.rect(plotX, plotY, plotW, plotH);
  ctx.clip();

  const ySpan = Math.max(1, yMax - yMin);

  // 1. Tô bóng miền tích phân xác định nếu bật
  if (graph.integral?.enabled) {
    const targetFnEntry = graph.functions[graph.integral.funcIndex];
    if (targetFnEntry && targetFnEntry.visible) {
      const compiled = compileMathExpression(targetFnEntry.expression);
      if (compiled.ok) {
        const a = Math.min(graph.integral.from, graph.integral.to);
        const b = Math.max(graph.integral.from, graph.integral.to);
        const steps = 120;
        const step = (b - a) / steps;
        const yZero = toCanvasY(0);

        ctx.fillStyle = `${targetFnEntry.color}30`;
        ctx.beginPath();
        ctx.moveTo(toCanvasX(a), yZero);
        for (let i = 0; i <= steps; i += 1) {
          const vx = a + i * step;
          const vy = compiled.evaluate(vx, paramMValue);
          if (Number.isFinite(vy)) {
            ctx.lineTo(toCanvasX(vx), toCanvasY(vy));
          }
        }
        ctx.lineTo(toCanvasX(b), yZero);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  // 1b. Tự động phát hiện & vẽ đường tiệm cận (đứng / ngang / xiên) nếu bật
  if (graph.showAsymptotes) {
    for (const fnEntry of graph.functions) {
      if (!fnEntry.visible || !fnEntry.expression.trim()) continue;
      const compiled = compileMathExpression(fnEntry.expression);
      if (!compiled.ok) continue;
      const fn = evalWithM(compiled.evaluate);

      ctx.save();
      ctx.strokeStyle = isDarkPaper ? 'rgba(148, 163, 184, 0.65)' : 'rgba(100, 116, 139, 0.72)';
      ctx.lineWidth = 1.25;
      ctx.setLineDash([5, 4]);

      // Tiệm cận đứng: dò điểm đổi dấu biên độ lớn & tinh chỉnh bằng chia đôi trên g(x) = 1/f(x)
      const poleSteps = 260;
      const poleDx = (xMax - xMin) / poleSteps;
      const drawnPoles: number[] = [];
      for (let i = 0; i < poleSteps; i += 1) {
        const a = xMin + i * poleDx;
        const b = a + poleDx;
        const fa = fn(a);
        const fb = fn(b);
        const oppositeHuge =
          Number.isFinite(fa) &&
          Number.isFinite(fb) &&
          fa * fb < 0 &&
          Math.abs(fa - fb) > ySpan * 1.8;
        const nonFiniteMid =
          !Number.isFinite(fa) || !Number.isFinite(fb) || !Number.isFinite(fn((a + b) / 2));

        if (!oppositeHuge && !nonFiniteMid) continue;

        let lo = a;
        let hi = b;
        for (let iter = 0; iter < 22; iter += 1) {
          const mid = (lo + hi) / 2;
          const fLo = fn(lo);
          const fMid = fn(mid);
          if (!Number.isFinite(fMid)) {
            lo = mid;
            hi = mid;
            break;
          }
          if (Number.isFinite(fLo) && fLo * fMid <= 0) {
            hi = mid;
          } else {
            lo = mid;
          }
        }
        const poleX = (lo + hi) / 2;
        const nearTest = Math.abs(fn(poleX + 1e-4));
        if (
          (!Number.isFinite(nearTest) || nearTest > ySpan * 3.5) &&
          !drawnPoles.some((p) => Math.abs(p - poleX) < poleDx * 1.5)
        ) {
          drawnPoles.push(poleX);
          const px = toCanvasX(poleX);
          ctx.beginPath();
          ctx.moveTo(px, plotY);
          ctx.lineTo(px, plotY + plotH);
          ctx.stroke();
        }
      }

      // Tiệm cận ngang / xiên khi |x| -> ∞
      const probeAsymptoteLine = (
        farX: number,
      ): { readonly m: number; readonly b: number } | null => {
        const x1 = farX * 0.8;
        const x2 = farX;
        const y1 = fn(x1);
        const y2 = fn(x2);
        if (!Number.isFinite(y1) || !Number.isFinite(y2)) return null;
        const m = (y2 - y1) / (x2 - x1);
        if (!Number.isFinite(m) || Math.abs(m) > 12) return null;
        const b = y2 - m * x2;
        const xCheck = farX * 0.5;
        const yCheck = fn(xCheck);
        if (!Number.isFinite(yCheck) || Math.abs(yCheck - (m * xCheck + b)) > 0.12) return null;
        return { m, b };
      };

      const posAsym = probeAsymptoteLine(Math.max(80, Math.abs(xMax) * 12));
      const negAsym = probeAsymptoteLine(-Math.max(80, Math.abs(xMin) * 12));
      const asymLines: Array<{ readonly m: number; readonly b: number }> = [];
      if (posAsym) asymLines.push(posAsym);
      if (
        negAsym &&
        (!posAsym ||
          Math.abs(negAsym.m - posAsym.m) > 1e-2 ||
          Math.abs(negAsym.b - posAsym.b) > 1e-2)
      ) {
        asymLines.push(negAsym);
      }

      for (const line of asymLines) {
        ctx.beginPath();
        ctx.moveTo(toCanvasX(xMin), toCanvasY(line.m * xMin + line.b));
        ctx.lineTo(toCanvasX(xMax), toCanvasY(line.m * xMax + line.b));
        ctx.stroke();
      }

      ctx.setLineDash([]);
      ctx.restore();
    }
  }

  // 2. Vẽ từng đường cong hàm số (tự phát hiện tiệm cận đứng)
  const samples = Math.max(240, Math.round(plotW * 0.9));
  const dx = (xMax - xMin) / samples;
  const epsX = Math.max(1e-4, (xMax - xMin) * 0.004);
  const scaleX = plotW / Math.max(1e-6, xMax - xMin);
  const scaleY = plotH / Math.max(1e-6, yMax - yMin);

  for (const fnEntry of graph.functions) {
    if (!fnEntry.visible || !fnEntry.expression.trim()) continue;
    const compiled = compileMathExpression(fnEntry.expression);
    if (!compiled.ok) continue;
    const evalFn = evalWithM(compiled.evaluate);

    ctx.strokeStyle = fnEntry.color;
    ctx.lineWidth = 2.2;
    ctx.lineJoin = 'round';
    ctx.beginPath();

    let drawing = false;
    let prevY = 0;
    for (let i = 0; i <= samples; i += 1) {
      const vx = xMin + i * dx;
      const vy = evalFn(vx);
      const valid = Number.isFinite(vy) && Math.abs(vy) < ySpan * 12;

      if (!valid) {
        drawing = false;
        continue;
      }

      // Ngắt nét nếu bước nhảy quá lớn (tiệm cận đứng như 1/(x-1) hoặc tan(x))
      if (drawing && Math.abs(vy - prevY) > ySpan * 0.85) {
        drawing = false;
      }

      const px = toCanvasX(vx);
      const py = toCanvasY(vy);
      if (!drawing) {
        ctx.moveTo(px, py);
        drawing = true;
      } else {
        ctx.lineTo(px, py);
      }
      prevY = vy;
    }
    ctx.stroke();

    // Đánh dấu các điểm đặc biệt (giao trục, đỉnh parabol, cực trị) kèm tự dịch nhãn tránh đè trục & đường cong
    if (graph.showSpecialPoints) {
      const pts = findSpecialGraphPoints(evalFn, xMin, xMax, yMin, yMax);
      ctx.font = '600 10.5px "JetBrains Mono Variable", monospace';
      for (const sp of pts) {
        const px = toCanvasX(sp.x);
        const py = toCanvasY(sp.y);
        ctx.fillStyle = isDarkPaper ? '#14181F' : '#FFFFFF';
        ctx.strokeStyle = fnEntry.color;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(px, py, 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Ước lượng vector tiếp tuyến đường cong tại điểm đặc biệt trên tọa độ canvas
        const yLeft = evalFn(sp.x - epsX);
        const yRight = evalFn(sp.x + epsX);
        const slope =
          Number.isFinite(yLeft) && Number.isFinite(yRight) ? (yRight - yLeft) / (2 * epsX) : 0;
        const tangentCanvas = {
          x: scaleX,
          y: -Math.max(-25, Math.min(25, slope)) * scaleY,
        };

        const prettyCoord = sp.label.replace(/-/g, '−');
        const tw = ctx.measureText(prettyCoord).width;
        const placed = computeSmartLabelPosition(
          { x: px, y: py },
          tangentCanvas,
          axesBounds,
          existingLabelBoxes,
          { width: tw + 4, height: 13 },
        );
        existingLabelBoxes.push(placed.box);

        ctx.save();
        ctx.lineJoin = 'round';
        ctx.strokeStyle = labelHaloColor;
        ctx.lineWidth = 3.2;
        ctx.strokeText(prettyCoord, placed.x + 2, placed.y);
        ctx.fillStyle = axisColor;
        ctx.fillText(prettyCoord, placed.x + 2, placed.y);
        ctx.restore();
      }
    }
  }

  // 2a. Tự động đánh dấu giao điểm giữa các cặp đồ thị f_i(x) = f_j(x)
  if (graph.showIntersections !== false) {
    const visibleEvalFns: Array<{ readonly fn: (vx: number) => number; readonly color: string }> =
      [];
    for (const fnEntry of graph.functions) {
      if (!fnEntry.visible || !fnEntry.expression.trim()) continue;
      const compiled = compileMathExpression(fnEntry.expression);
      if (compiled.ok) {
        visibleEvalFns.push({ fn: evalWithM(compiled.evaluate), color: fnEntry.color });
      }
    }
    if (visibleEvalFns.length >= 2) {
      ctx.font = '700 10.5px "JetBrains Mono Variable", monospace';
      for (let i = 0; i < visibleEvalFns.length; i += 1) {
        for (let j = i + 1; j < visibleEvalFns.length; j += 1) {
          const interPts = findCurveIntersections(
            visibleEvalFns[i]!.fn,
            visibleEvalFns[j]!.fn,
            xMin,
            xMax,
            yMin,
            yMax,
          );
          for (const ip of interPts) {
            const px = toCanvasX(ip.x);
            const py = toCanvasY(ip.y);
            ctx.save();
            ctx.fillStyle = '#F59E0B';
            ctx.strokeStyle = isDarkPaper ? '#14181F' : '#FFFFFF';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(px, py, 4.3, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            const prettyCoord = ip.label.replace(/-/g, '−');
            const tw = ctx.measureText(prettyCoord).width;
            const placed = computeSmartLabelPosition(
              { x: px, y: py },
              { x: scaleX, y: 0 },
              axesBounds,
              existingLabelBoxes,
              { width: tw + 4, height: 13 },
            );
            existingLabelBoxes.push(placed.box);

            ctx.lineJoin = 'round';
            ctx.strokeStyle = labelHaloColor;
            ctx.lineWidth = 3.4;
            ctx.strokeText(prettyCoord, placed.x + 2, placed.y);
            ctx.fillStyle = isDarkPaper ? '#FCD34D' : '#B45309';
            ctx.fillText(prettyCoord, placed.x + 2, placed.y);
            ctx.restore();
          }
        }
      }
    }
  }

  // 2b. Đường ngang tương giao y = m & tự đánh dấu giao điểm biện luận số nghiệm f(x) = m
  if (paramMEnabled && graph.paramM?.showHorizontalLine) {
    const pyM = toCanvasY(paramMValue);
    const mColor = isDarkPaper ? '#C084FC' : '#7C3AED';
    ctx.save();
    ctx.strokeStyle = mColor;
    ctx.lineWidth = 1.75;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(plotX, pyM);
    ctx.lineTo(plotX + plotW, pyM);
    ctx.stroke();
    ctx.setLineDash([]);

    const primaryEntry = graph.functions[0];
    let hitCount = 0;
    if (primaryEntry && primaryEntry.visible && primaryEntry.expression.trim()) {
      const compiled = compileMathExpression(primaryEntry.expression);
      if (compiled.ok) {
        const evalFn = evalWithM(compiled.evaluate);
        const scanN = 260;
        const scanStep = (xMax - xMin) / scanN;
        const roots: number[] = [];
        let prevDiff = evalFn(xMin) - paramMValue;
        for (let i = 1; i <= scanN; i += 1) {
          const curX = xMin + i * scanStep;
          const curDiff = evalFn(curX) - paramMValue;
          if (
            Number.isFinite(prevDiff) &&
            Number.isFinite(curDiff) &&
            Math.abs(curDiff - prevDiff) < ySpan * 0.85 &&
            prevDiff * curDiff <= 0
          ) {
            let lo = curX - scanStep;
            let hi = curX;
            let dLo = prevDiff;
            for (let it = 0; it < 16; it += 1) {
              const mid = (lo + hi) / 2;
              const dMid = evalFn(mid) - paramMValue;
              if (!Number.isFinite(dMid)) break;
              if (dLo * dMid <= 0) hi = mid;
              else {
                lo = mid;
                dLo = dMid;
              }
            }
            const rx = (lo + hi) / 2;
            if (!roots.some((r) => Math.abs(r - rx) < scanStep * 1.2)) {
              roots.push(rx);
            }
          }
          prevDiff = curDiff;
        }
        hitCount = roots.length;
        for (const rx of roots) {
          const px = toCanvasX(rx);
          ctx.fillStyle = mColor;
          ctx.strokeStyle = isDarkPaper ? '#14181F' : '#FFFFFF';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(px, pyM, 4.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }
    }

    ctx.font = '600 10.5px "JetBrains Mono Variable", monospace';
    ctx.fillStyle = mColor;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    ctx.fillText(
      `y = ${Number(paramMValue.toFixed(2))} (${hitCount} nghiệm)`,
      plotX + plotW - 6,
      Math.max(plotY + 14, Math.min(plotY + plotH - 4, pyM - 4)),
    );
    ctx.restore();
  }

  // 3. Vẽ tiếp tuyến tại hoành độ x₀ nếu bật
  let tangentReadout: string | null = null;
  if (graph.tangent?.enabled) {
    const tEntry = graph.functions[graph.tangent.funcIndex] ?? graph.functions[0];
    if (tEntry && tEntry.visible && tEntry.expression.trim()) {
      const compiled = compileMathExpression(tEntry.expression);
      if (compiled.ok) {
        const x0 = graph.tangent.x0;
        const y0 = compiled.evaluate(x0, paramMValue);
        const h = 1e-4;
        const yPlus = compiled.evaluate(x0 + h, paramMValue);
        const yMinus = compiled.evaluate(x0 - h, paramMValue);
        if (Number.isFinite(y0) && Number.isFinite(yPlus) && Number.isFinite(yMinus)) {
          const slope = (yPlus - yMinus) / (2 * h);
          const intercept = y0 - slope * x0;
          const tanColor = isDarkPaper ? '#FBBF24' : '#D97706';

          ctx.save();
          ctx.strokeStyle = tanColor;
          ctx.lineWidth = 1.75;
          ctx.setLineDash([7, 4]);
          ctx.beginPath();
          ctx.moveTo(toCanvasX(xMin), toCanvasY(slope * xMin + intercept));
          ctx.lineTo(toCanvasX(xMax), toCanvasY(slope * xMax + intercept));
          ctx.stroke();
          ctx.setLineDash([]);

          const px0 = toCanvasX(x0);
          const py0 = toCanvasY(y0);
          ctx.fillStyle = tanColor;
          ctx.strokeStyle = isDarkPaper ? '#14181F' : '#FFFFFF';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(px0, py0, 4.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();

          const fmt = (v: number) => Number(v.toFixed(2)).toString().replace('-', '−');
          const bSign = intercept >= 0 ? `+ ${fmt(intercept)}` : `− ${fmt(Math.abs(intercept))}`;
          tangentReadout =
            Math.abs(slope) < 1e-3
              ? `TT tại x₀=${fmt(x0)}: y = ${fmt(y0)}`
              : `TT tại x₀=${fmt(x0)}: y = ${fmt(slope)}x ${bSign}`;
        }
      }
    }
  }

  ctx.restore();

  // Chú thích tên hàm định dạng toán học chuẩn (x², −, √, π) ở góc trên trái khung đồ thị
  let legendY = y + 18;
  ctx.font = 'italic 600 12px "Times New Roman", Georgia, serif';
  for (const item of legendEntries) {
    const tw = ctx.measureText(item.label).width;
    ctx.save();
    ctx.fillStyle = isDarkPaper ? 'rgba(20, 24, 31, 0.84)' : 'rgba(255, 255, 255, 0.88)';
    ctx.beginPath();
    ctx.roundRect(x + 8, legendY - 11.5, tw + 10, 15.5, 4);
    ctx.fill();
    ctx.fillStyle = item.color;
    ctx.fillText(item.label, x + 13, legendY);
    ctx.restore();
    legendY += 17;
  }

  let bottomNoteY = y + height - 10;
  if (graph.integral?.enabled) {
    const targetFnEntry = graph.functions[graph.integral.funcIndex];
    const compiled = targetFnEntry ? compileMathExpression(targetFnEntry.expression) : null;
    if (compiled?.ok) {
      const areaVal = computeDefiniteIntegral(
        compiled.evaluate,
        graph.integral.from,
        graph.integral.to,
      );
      if (areaVal !== null) {
        ctx.font = '600 11px "JetBrains Mono Variable", monospace';
        const areaText = `∫[${String(graph.integral.from).replace('-', '−')}; ${String(graph.integral.to).replace('-', '−')}] ≈ ${areaVal.toFixed(3).replace('-', '−')}`;
        ctx.fillStyle = axisColor;
        ctx.fillText(areaText, x + 12, bottomNoteY);
        bottomNoteY -= 15;
      }
    }
  }

  if (tangentReadout) {
    ctx.font = '600 10.5px "JetBrains Mono Variable", monospace';
    ctx.fillStyle = isDarkPaper ? '#FBBF24' : '#B45309';
    ctx.fillText(tangentReadout, x + 12, bottomNoteY);
  }

  ctx.restore();
}

export interface PageRenderOptions {
  readonly width: number;
  readonly height: number;
  readonly paper: PaperConfig;
  readonly page: InkPage;
  readonly activeStroke?: InkStroke | null;
  readonly previewShape?: InkShapeItem | null;
  readonly imageCache?: ReadonlyMap<string, HTMLImageElement>;
  readonly selectionRect?: {
    readonly x: number;
    readonly y: number;
    readonly w: number;
    readonly h: number;
  } | null;
  readonly lassoPoints?: readonly InkPoint[];
  readonly selectedIds?: ReadonlySet<string>;
  readonly spacerLineY?: number | null;
  readonly geoOverlay?: GeoOverlayState;
  /**
   * Khi bật trên màn hình tương tác, các mục `page.texts` được hiển thị qua lớp phủ KaTeX HTML vector
   * nên bỏ qua vẽ thô trên canvas để không bị bóng chữ LaTeX đè dưới công thức.
   * Khi xuất PNG / PDF / Ghi hình bài giảng (mặc định `false`), động cơ sẽ vẽ công thức toán định dạng đẹp trực tiếp lên Canvas 2D.
   */
  readonly skipScreenMathTexts?: boolean;
  /** Danh sách ID đối tượng đang bị quẹt qua trong 1 cú tẩy Stroke Eraser (ẩn tức thì trước khi chốt Undo) */
  readonly hiddenEraseIds?: ReadonlySet<string>;
  /** Hệ số DPR hiện tại để vẽ lưới chuẩn bán-pixel sắc nét */
  readonly dpr?: number;
  /** Bật Chế độ bảng tối thông minh (chỉ đổi hiển thị mực tối sang sáng, không đổi dữ liệu gốc) */
  readonly smartDarkBoard?: boolean;
  /** Bản đồ ImageBitmap / HTMLImageElement của các lát nền PDF theo assetId */
  readonly pdfAssetCache?: ReadonlyMap<string, ImageBitmap | HTMLImageElement>;
}

export interface SpaceCutPreviewState {
  readonly yCut: number;
  readonly deltaY: number;
}

export interface ActiveLayerRenderOptions {
  readonly width: number;
  readonly height: number;
  readonly activeStroke: InkStroke | null;
  readonly penHoverCursor: PenHoverCursorState | null;
  readonly lassoPoints?: readonly InkPoint[];
  readonly spaceCutPreview?: SpaceCutPreviewState | null;
  readonly snapGuides?: readonly SnapGuideLine[];
  readonly isDarkSurface?: boolean;
  readonly smartDarkBoard?: boolean;
}

function drawSpaceCutPreview(
  ctx: CanvasRenderingContext2D,
  width: number,
  preview: SpaceCutPreviewState,
): void {
  const { yCut, deltaY } = preview;
  ctx.save();
  if (Math.abs(deltaY) >= 2) {
    const topY = deltaY >= 0 ? yCut : yCut + deltaY;
    const h = Math.abs(deltaY);
    ctx.fillStyle = deltaY >= 0 ? 'rgba(29, 78, 216, 0.12)' : 'rgba(220, 38, 38, 0.12)';
    ctx.fillRect(0, topY, width, h);
  }

  ctx.strokeStyle = deltaY < -2 ? '#DC2626' : '#2563EB';
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 5]);
  ctx.beginPath();
  ctx.moveTo(0, yCut);
  ctx.lineTo(width, yCut);
  if (Math.abs(deltaY) >= 2) {
    ctx.moveTo(0, yCut + deltaY);
    ctx.lineTo(width, yCut + deltaY);
  }
  ctx.stroke();
  ctx.setLineDash([]);

  // Nhãn delta gọn ở giữa đường cắt
  const label =
    Math.abs(deltaY) < 2
      ? 'Kéo xuống để mở khe · Kéo lên để thu khe'
      : deltaY > 0
        ? `+${Math.round(deltaY)} px khoảng trống`
        : `${Math.round(deltaY)} px thu gọn`;
  ctx.font = '600 11px "JetBrains Mono Variable", monospace';
  const tw = ctx.measureText(label).width;
  const pillW = tw + 16;
  const pillX = Math.max(12, (width - pillW) / 2);
  const pillY = Math.max(8, yCut + deltaY / 2 - 11);
  ctx.fillStyle = deltaY < -2 ? '#991B1B' : '#1E3A8A';
  ctx.beginPath();
  ctx.roundRect(pillX, pillY, pillW, 22, 11);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.fillText(label, pillX + pillW / 2, pillY + 14.5);
  ctx.restore();
}

/**
 * Kết xuất lớp động (Active Stroke Layer) 60fps: chỉ vẽ nét đang kéo, vùng khoanh Lasso, đường cắt khoảng trống và con trỏ bút hover.
 */
export function renderActiveStrokeLayer(
  ctx: CanvasRenderingContext2D,
  opts: ActiveLayerRenderOptions,
): void {
  ctx.clearRect(0, 0, opts.width, opts.height);
  if (opts.activeStroke) {
    drawInkStroke(ctx, opts.activeStroke, {
      isDarkSurface: opts.isDarkSurface,
      smartDarkBoard: opts.smartDarkBoard,
    });
  }
  if (opts.lassoPoints && opts.lassoPoints.length > 1) {
    renderLassoPath(ctx, opts.lassoPoints, opts.isDarkSurface || opts.smartDarkBoard);
  }
  if (opts.spaceCutPreview) {
    drawSpaceCutPreview(ctx, opts.width, opts.spaceCutPreview);
  }
  if (opts.snapGuides && opts.snapGuides.length > 0) {
    ctx.save();
    const isDark = Boolean(opts.isDarkSurface || opts.smartDarkBoard);
    for (const guide of opts.snapGuides) {
      const color = guide.isPageCenter
        ? isDark
          ? '#38BDF8'
          : '#0284C7'
        : isDark
          ? '#F472B6'
          : '#EC4899';
      ctx.strokeStyle = color;
      ctx.lineWidth = guide.isPageCenter ? 1.2 : 1.1;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      if (guide.orientation === 'vertical') {
        ctx.moveTo(guide.position, guide.start);
        ctx.lineTo(guide.position, guide.end);
      } else {
        ctx.moveTo(guide.start, guide.position);
        ctx.lineTo(guide.end, guide.position);
      }
      ctx.stroke();

      // Dấu chéo nhỏ ở 2 đầu mút đường gióng
      ctx.setLineDash([]);
      const mark = 3.5;
      for (const endCoord of [guide.start, guide.end]) {
        const mx = guide.orientation === 'vertical' ? guide.position : endCoord;
        const my = guide.orientation === 'vertical' ? endCoord : guide.position;
        ctx.beginPath();
        ctx.moveTo(mx - mark, my - mark);
        ctx.lineTo(mx + mark, my + mark);
        ctx.moveTo(mx + mark, my - mark);
        ctx.lineTo(mx - mark, my + mark);
        ctx.stroke();
      }
    }
    ctx.restore();
  }
  if (opts.penHoverCursor) {
    renderPenHoverCursor(ctx, {
      ...opts.penHoverCursor,
      isDarkSurface:
        opts.penHoverCursor.isDarkSurface ?? Boolean(opts.isDarkSurface || opts.smartDarkBoard),
    });
  }
}

const LATEX_SYMBOL_MAP: ReadonlyArray<readonly [RegExp, string]> = [
  [/\\mathbb\{R\}|\\R\b/g, 'ℝ'],
  [/\\mathbb\{Z\}|\\Z\b/g, 'ℤ'],
  [/\\mathbb\{N\}|\\N\b/g, 'ℕ'],
  [/\\mathbb\{Q\}|\\Q\b/g, 'ℚ'],
  [/\\mathbb\{C\}|\\C\b/g, 'ℂ'],
  [/\\operatorname\{([^}]*)\}/g, '$1'],
  [/\\text\{([^}]*)\}/g, '$1'],
  [/\\mathrm\{([^}]*)\}/g, '$1'],
  [/\\iff\b|\\Leftrightarrow\b/g, '⇔'],
  [/\\implies\b|\\Rightarrow\b/g, '⇒'],
  [/\\Leftarrow\b/g, '⇐'],
  [/\\mapsto\b/g, '↦'],
  [/\\to\b|\\rightarrow\b/g, '→'],
  [/\\leftarrow\b/g, '←'],
  [/\\forall\b/g, '∀'],
  [/\\exists\b/g, '∃'],
  [/\\notin\b/g, '∉'],
  [/\\in\b/g, '∈'],
  [/\\subseteq\b/g, '⊆'],
  [/\\subset\b/g, '⊂'],
  [/\\supseteq\b/g, '⊇'],
  [/\\supset\b/g, '⊃'],
  [/\\cup\b/g, '∪'],
  [/\\cap\b/g, '∩'],
  [/\\setminus\b/g, '∖'],
  [/\\emptyset\b|\\varnothing\b/g, '∅'],
  [/\\infty\b/g, '∞'],
  [/\\pm\b/g, '±'],
  [/\\mp\b/g, '∓'],
  [/\\cdot\b/g, '·'],
  [/\\times\b/g, '×'],
  [/\\div\b/g, '÷'],
  [/\\le\b|\\leq\b/g, '≤'],
  [/\\ge\b|\\geq\b/g, '≥'],
  [/\\ne\b|\\neq\b/g, '≠'],
  [/\\approx\b/g, '≈'],
  [/\\equiv\b/g, '≡'],
  [/\\cong\b/g, '≅'],
  [/\\sim\b/g, '∼'],
  [/\\perp\b/g, '⊥'],
  [/\\parallel\b/g, '∥'],
  [/\\triangle\b/g, '△'],
  [/\\angle\b/g, '∠'],
  [/\^\\circ|\\circ\b/g, '°'],
  [/\\int\b/g, '∫'],
  [/\\sum\b/g, '∑'],
  [/\\prod\b/g, '∏'],
  [/\\partial\b/g, '∂'],
  [/\\nabla\b/g, '∇'],
  [/\\ker\b/g, 'ker '],
  [/\\im\b/g, 'Im '],
  [/\\lim\b/g, 'lim'],
  [/\\sin\b/g, 'sin'],
  [/\\cos\b/g, 'cos'],
  [/\\tan\b/g, 'tan'],
  [/\\cot\b/g, 'cot'],
  [/\\ln\b/g, 'ln'],
  [/\\log\b/g, 'log'],
  [/\\alpha\b/g, 'α'],
  [/\\beta\b/g, 'β'],
  [/\\gamma\b/g, 'γ'],
  [/\\Gamma\b/g, 'Γ'],
  [/\\delta\b/g, 'δ'],
  [/\\Delta\b/g, 'Δ'],
  [/\\varepsilon\b|\\epsilon\b/g, 'ε'],
  [/\\zeta\b/g, 'ζ'],
  [/\\eta\b/g, 'η'],
  [/\\theta\b/g, 'θ'],
  [/\\Theta\b/g, 'Θ'],
  [/\\lambda\b/g, 'λ'],
  [/\\Lambda\b/g, 'Λ'],
  [/\\mu\b/g, 'μ'],
  [/\\pi\b/g, 'π'],
  [/\\Pi\b/g, 'Π'],
  [/\\rho\b/g, 'ρ'],
  [/\\sigma\b/g, 'σ'],
  [/\\Sigma\b/g, 'Σ'],
  [/\\tau\b/g, 'τ'],
  [/\\varphi\b|\\phi\b/g, 'φ'],
  [/\\Phi\b/g, 'Φ'],
  [/\\psi\b/g, 'ψ'],
  [/\\omega\b/g, 'ω'],
  [/\\Omega\b/g, 'Ω'],
  [/\\dots\b|\\ldots\b|\\cdots\b/g, '…'],
  [/\\,|\\;|\\quad\b|\\qquad\b/g, ' '],
  [/\\left|\\right/g, ''],
];

function extractBracedGroup(
  src: string,
  openIdx: number,
): { content: string; nextIdx: number } | null {
  if (src[openIdx] !== '{') return null;
  let depth = 0;
  for (let i = openIdx; i < src.length; i += 1) {
    const ch = src[i];
    if (ch === '{') depth += 1;
    else if (ch === '}') {
      depth -= 1;
      if (depth === 0) {
        return { content: src.slice(openIdx + 1, i), nextIdx: i + 1 };
      }
    }
  }
  return { content: src.slice(openIdx + 1), nextIdx: src.length };
}

/**
 * Chuyển chuỗi LaTeX sang chuỗi ký hiệu toán học Unicode sạch đẹp (phục vụ kiểm thử & fallback một dòng).
 */
export function formatLatexToReadableMath(raw: string): string {
  let out = raw.trim();
  if (out.startsWith('$$') && out.endsWith('$$') && out.length > 4) {
    out = out.slice(2, -2).trim();
  } else if (out.startsWith('$') && out.endsWith('$') && out.length > 2) {
    out = out.slice(1, -1).trim();
  } else {
    out = out.replace(/\$\$([\s\S]+?)\$\$/g, '$1').replace(/\$([^$\n]+?)\$/g, '$1');
  }

  out = out.replace(/\\begin\{cases\}([\s\S]*?)\\end\{cases\}/g, (_m, body: string) =>
    body
      .split(/\\\\/)
      .map((r) => `{ ${r.replace(/&/g, '  ').trim()}`)
      .join('\n'),
  );
  out = out.replace(
    /\\begin\{(?:p|b|v)?matrix\}([\s\S]*?)\\end\{(?:p|b|v)?matrix\}/g,
    (_m, body: string) =>
      body
        .split(/\\\\/)
        .map((r) => `[ ${r.replace(/&/g, '   ').trim()} ]`)
        .join('\n'),
  );

  for (const [pattern, replacement] of LATEX_SYMBOL_MAP) {
    out = out.replace(pattern, replacement);
  }

  // Biểu diễn fallback ngắn gọn cho phân số / căn / vectơ trong chuỗi thuần văn bản
  out = out.replace(/\\(?:d|t)?frac\{([^{}]*)\}\{([^{}]*)\}/g, '($1)/($2)');
  out = out.replace(/\\sqrt\[([^{}\]]*)\]\{([^{}]*)\}/g, 'ⁿ√($2)');
  out = out.replace(/\\sqrt\{([^{}]*)\}/g, '√($1)');
  out = out.replace(/\\(?:overrightarrow|vec)\{([^{}]*)\}/g, '$1⃗');
  out = out.replace(/\\widehat\{([^{}]*)\}/g, '∠$1');

  return out;
}

type MathCanvasToken =
  | { readonly kind: 'text'; readonly value: string }
  | { readonly kind: 'frac'; readonly num: string; readonly den: string }
  | { readonly kind: 'sqrt'; readonly index?: string; readonly body: string }
  | { readonly kind: 'vec'; readonly body: string }
  | { readonly kind: 'hat'; readonly body: string }
  | { readonly kind: 'sup'; readonly body: string }
  | { readonly kind: 'sub'; readonly body: string };

function tokenizeMathLine(line: string): readonly MathCanvasToken[] {
  let normalized = line;
  for (const [pattern, replacement] of LATEX_SYMBOL_MAP) {
    normalized = normalized.replace(pattern, replacement);
  }

  const tokens: MathCanvasToken[] = [];
  let buf = '';
  let i = 0;

  const flushBuf = () => {
    if (buf) {
      tokens.push({ kind: 'text', value: buf });
      buf = '';
    }
  };

  while (i < normalized.length) {
    const rest = normalized.slice(i);

    // \frac{num}{den} hoặc \dfrac{num}{den}
    const fracMatch = rest.match(/^\\(?:d|t)?frac\s*/);
    if (fracMatch) {
      const g1Start = i + fracMatch[0].length;
      const g1 = extractBracedGroup(normalized, g1Start);
      if (g1) {
        let g2Start = g1.nextIdx;
        while (g2Start < normalized.length && normalized[g2Start] === ' ') g2Start += 1;
        const g2 = extractBracedGroup(normalized, g2Start);
        if (g2) {
          flushBuf();
          tokens.push({ kind: 'frac', num: g1.content, den: g2.content });
          i = g2.nextIdx;
          continue;
        }
      }
    }

    // \sqrt[n]{body} hoặc \sqrt{body}
    if (rest.startsWith('\\sqrt')) {
      let cursor = i + 5;
      let rootIdx: string | undefined;
      if (normalized[cursor] === '[') {
        const closeBracket = normalized.indexOf(']', cursor + 1);
        if (closeBracket !== -1) {
          rootIdx = normalized.slice(cursor + 1, closeBracket);
          cursor = closeBracket + 1;
        }
      }
      const grp = extractBracedGroup(normalized, cursor);
      if (grp) {
        flushBuf();
        tokens.push({ kind: 'sqrt', index: rootIdx, body: grp.content });
        i = grp.nextIdx;
        continue;
      }
    }

    // \overrightarrow{AB} hoặc \vec{u}
    const vecMatch = rest.match(/^\\(?:overrightarrow|vec)\s*/);
    if (vecMatch) {
      const grp = extractBracedGroup(normalized, i + vecMatch[0].length);
      if (grp) {
        flushBuf();
        tokens.push({ kind: 'vec', body: grp.content });
        i = grp.nextIdx;
        continue;
      }
    }

    // \widehat{ABC}
    const hatMatch = rest.match(/^\\widehat\s*/);
    if (hatMatch) {
      const grp = extractBracedGroup(normalized, i + hatMatch[0].length);
      if (grp) {
        flushBuf();
        tokens.push({ kind: 'hat', body: grp.content });
        i = grp.nextIdx;
        continue;
      }
    }

    // Mũ ^{...} hoặc ^x, chỉ số dưới _{...} hoặc _x
    if ((normalized[i] === '^' || normalized[i] === '_') && i + 1 < normalized.length) {
      const isSup = normalized[i] === '^';
      flushBuf();
      if (normalized[i + 1] === '{') {
        const grp = extractBracedGroup(normalized, i + 1);
        if (grp) {
          tokens.push({ kind: isSup ? 'sup' : 'sub', body: grp.content });
          i = grp.nextIdx;
          continue;
        }
      }
      tokens.push({ kind: isSup ? 'sup' : 'sub', body: normalized[i + 1]! });
      i += 2;
      continue;
    }

    if (normalized[i] === '{' || normalized[i] === '}') {
      i += 1;
      continue;
    }

    buf += normalized[i]!;
    i += 1;
  }

  flushBuf();
  return tokens;
}

function setMathFont(ctx: CanvasRenderingContext2D, fontSize: number, isMath: boolean): void {
  ctx.font = isMath
    ? `italic 600 ${Math.max(9, Math.round(fontSize))}px "Times New Roman", Georgia, serif`
    : `500 ${Math.max(9, Math.round(fontSize))}px "Be Vietnam Pro", system-ui, sans-serif`;
}

function measureMathTokensWidth(
  ctx: CanvasRenderingContext2D,
  tokens: readonly MathCanvasToken[],
  fontSize: number,
  isMath: boolean,
): number {
  let total = 0;
  for (const tok of tokens) {
    if (tok.kind === 'text') {
      setMathFont(ctx, fontSize, isMath);
      total += ctx.measureText(tok.value).width;
    } else if (tok.kind === 'sup' || tok.kind === 'sub') {
      const subTokens = tokenizeMathLine(tok.body);
      total += measureMathTokensWidth(ctx, subTokens, fontSize * 0.72, true) + 1;
    } else if (tok.kind === 'frac') {
      const numW = measureMathTokensWidth(ctx, tokenizeMathLine(tok.num), fontSize * 0.82, true);
      const denW = measureMathTokensWidth(ctx, tokenizeMathLine(tok.den), fontSize * 0.82, true);
      total += Math.max(numW, denW) + 8;
    } else if (tok.kind === 'sqrt') {
      const bodyW = measureMathTokensWidth(ctx, tokenizeMathLine(tok.body), fontSize * 0.94, true);
      total += bodyW + fontSize * 0.65 + 4;
    } else if (tok.kind === 'vec' || tok.kind === 'hat') {
      const bodyW = measureMathTokensWidth(ctx, tokenizeMathLine(tok.body), fontSize, true);
      total += bodyW + 3;
    }
  }
  return total;
}

function drawMathTokensAt(
  ctx: CanvasRenderingContext2D,
  tokens: readonly MathCanvasToken[],
  startX: number,
  baselineY: number,
  fontSize: number,
  isMath: boolean,
  color: string,
): number {
  let cursorX = startX;
  ctx.fillStyle = color;
  ctx.strokeStyle = color;

  for (const tok of tokens) {
    if (tok.kind === 'text') {
      setMathFont(ctx, fontSize, isMath);
      ctx.fillText(tok.value, cursorX, baselineY);
      cursorX += ctx.measureText(tok.value).width;
      continue;
    }

    if (tok.kind === 'sup') {
      const subSize = fontSize * 0.72;
      const subTokens = tokenizeMathLine(tok.body);
      cursorX = drawMathTokensAt(
        ctx,
        subTokens,
        cursorX,
        baselineY - fontSize * 0.38,
        subSize,
        true,
        color,
      );
      cursorX += 1;
      continue;
    }

    if (tok.kind === 'sub') {
      const subSize = fontSize * 0.72;
      const subTokens = tokenizeMathLine(tok.body);
      cursorX = drawMathTokensAt(
        ctx,
        subTokens,
        cursorX,
        baselineY + fontSize * 0.24,
        subSize,
        true,
        color,
      );
      cursorX += 1;
      continue;
    }

    if (tok.kind === 'frac') {
      const childSize = fontSize * 0.82;
      const numTokens = tokenizeMathLine(tok.num);
      const denTokens = tokenizeMathLine(tok.den);
      const numW = measureMathTokensWidth(ctx, numTokens, childSize, true);
      const denW = measureMathTokensWidth(ctx, denTokens, childSize, true);
      const barW = Math.max(numW, denW) + 6;
      const barY = baselineY - fontSize * 0.3;

      drawMathTokensAt(
        ctx,
        numTokens,
        cursorX + 1 + (barW - numW) / 2,
        barY - 4,
        childSize,
        true,
        color,
      );
      ctx.save();
      ctx.lineWidth = Math.max(1.1, fontSize * 0.065);
      ctx.beginPath();
      ctx.moveTo(cursorX + 1, barY);
      ctx.lineTo(cursorX + 1 + barW, barY);
      ctx.stroke();
      ctx.restore();

      drawMathTokensAt(
        ctx,
        denTokens,
        cursorX + 1 + (barW - denW) / 2,
        barY + childSize * 0.92 + 2,
        childSize,
        true,
        color,
      );
      cursorX += barW + 3;
      continue;
    }

    if (tok.kind === 'sqrt') {
      const bodySize = fontSize * 0.94;
      const bodyTokens = tokenizeMathLine(tok.body);
      const bodyW = measureMathTokensWidth(ctx, bodyTokens, bodySize, true);
      const radW = fontSize * 0.56;
      const topY = baselineY - fontSize * 0.84;

      if (tok.index) {
        setMathFont(ctx, fontSize * 0.55, true);
        ctx.fillText(tok.index, cursorX, baselineY - fontSize * 0.45);
      }

      ctx.save();
      ctx.lineWidth = Math.max(1.15, fontSize * 0.065);
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(cursorX + 1, baselineY - fontSize * 0.32);
      ctx.lineTo(cursorX + radW * 0.42, baselineY + 1);
      ctx.lineTo(cursorX + radW, topY);
      ctx.lineTo(cursorX + radW + bodyW + 3, topY);
      ctx.stroke();
      ctx.restore();

      drawMathTokensAt(ctx, bodyTokens, cursorX + radW + 1.5, baselineY, bodySize, true, color);
      cursorX += radW + bodyW + 4;
      continue;
    }

    if (tok.kind === 'vec') {
      const bodyTokens = tokenizeMathLine(tok.body);
      const bodyW = measureMathTokensWidth(ctx, bodyTokens, fontSize, true);
      const arrowY = baselineY - fontSize * 0.86;
      drawMathTokensAt(ctx, bodyTokens, cursorX + 1, baselineY, fontSize, true, color);
      ctx.save();
      ctx.lineWidth = Math.max(1.1, fontSize * 0.06);
      ctx.beginPath();
      ctx.moveTo(cursorX + 1, arrowY);
      ctx.lineTo(cursorX + 1 + bodyW, arrowY);
      ctx.lineTo(cursorX + 1 + bodyW - 4, arrowY - 2.6);
      ctx.moveTo(cursorX + 1 + bodyW, arrowY);
      ctx.lineTo(cursorX + 1 + bodyW - 4, arrowY + 2.6);
      ctx.stroke();
      ctx.restore();
      cursorX += bodyW + 3;
      continue;
    }

    if (tok.kind === 'hat') {
      const bodyTokens = tokenizeMathLine(tok.body);
      const bodyW = measureMathTokensWidth(ctx, bodyTokens, fontSize, true);
      const hatTopY = baselineY - fontSize * 0.96;
      const hatBaseY = baselineY - fontSize * 0.76;
      drawMathTokensAt(ctx, bodyTokens, cursorX + 1, baselineY, fontSize, true, color);
      ctx.save();
      ctx.lineWidth = Math.max(1.1, fontSize * 0.06);
      ctx.beginPath();
      ctx.moveTo(cursorX + 1, hatBaseY);
      ctx.lineTo(cursorX + 1 + bodyW / 2, hatTopY);
      ctx.lineTo(cursorX + 1 + bodyW, hatBaseY);
      ctx.stroke();
      ctx.restore();
      cursorX += bodyW + 3;
    }
  }

  return cursorX;
}

/**
 * Vẽ một mục công thức / nhãn văn bản toán học trực tiếp lên Canvas 2D
 * (hỗ trợ phân số chồng tầng, căn thức, chỉ số trên/dưới, mũi tên vectơ, hệ phương trình ngoặc nhọn).
 */
export function estimateCanvasTextItemBounds(textItem: InkTextItem): {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
} {
  const raw = textItem.text.trim();
  const lines = raw.split(/\\\\|\n/);
  const maxLineChars = Math.max(
    3,
    ...lines.map((ln) => ln.replace(/\\[a-zA-Z]+/g, 'XX').replace(/[{}^_$]/g, '').length),
  );
  const hasTallFraction = /\\(?:d|t)?frac/.test(raw);
  const lineStep = textItem.fontSize * (hasTallFraction ? 2.05 : 1.45);
  const contentW = Math.max(44, Math.min(540, Math.round(maxLineChars * textItem.fontSize * 0.56)));
  const contentH = Math.max(
    Math.round(textItem.fontSize * 1.55),
    Math.round(lines.length * lineStep),
  );
  const padX = textItem.boxStyle && textItem.boxStyle !== 'none' ? 12 : 6;
  const padY = textItem.boxStyle && textItem.boxStyle !== 'none' ? 8 : 4;
  return {
    x: Math.round(textItem.x - padX),
    y: Math.round(textItem.y - textItem.fontSize * 0.92 - padY),
    width: Math.round(contentW + padX * 2),
    height: Math.round(contentH + padY * 2),
  };
}

export function drawFormattedMathTextOnCanvas(
  ctx: CanvasRenderingContext2D,
  textItem: InkTextItem,
  darkPaper = false,
): void {
  ctx.save();
  let raw = textItem.text.trim();
  if (!raw) {
    ctx.restore();
    return;
  }

  if (textItem.boxStyle === 'box' || textItem.boxStyle === 'callout') {
    const frame = estimateCanvasTextItemBounds(textItem);
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(frame.x, frame.y, frame.width, frame.height, 8);
    if (textItem.boxStyle === 'callout') {
      ctx.fillStyle = darkPaper ? 'rgba(30, 41, 59, 0.9)' : 'rgba(248, 250, 252, 0.96)';
      ctx.fill();
      ctx.save();
      ctx.globalAlpha = darkPaper ? 0.22 : 0.12;
      ctx.fillStyle = textItem.color;
      ctx.fill();
      ctx.restore();
      ctx.strokeStyle = textItem.color;
      ctx.lineWidth = 1.25;
      ctx.stroke();

      // Thanh nhấn dọc bên trái thẻ Callout
      ctx.beginPath();
      ctx.roundRect(frame.x, frame.y, 4, frame.height, [8, 0, 0, 8]);
      ctx.fillStyle = textItem.color;
      ctx.fill();
    } else {
      ctx.fillStyle = darkPaper ? 'rgba(20, 24, 31, 0.9)' : 'rgba(255, 255, 255, 0.95)';
      ctx.fill();
      ctx.strokeStyle = textItem.color;
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
    ctx.restore();
  }

  const autoMath =
    textItem.isMath ||
    raw.includes('$') ||
    /\\(?:frac|dfrac|sqrt|int|sum|lim|overrightarrow|vec|begin|forall|exists|implies|iff)/.test(
      raw,
    );

  if (raw.startsWith('$$') && raw.endsWith('$$') && raw.length > 4) {
    raw = raw.slice(2, -2).trim();
  } else if (raw.startsWith('$') && raw.endsWith('$') && raw.length > 2) {
    raw = raw.slice(1, -1).trim();
  } else {
    raw = raw.replace(/\$\$([\s\S]+?)\$\$/g, '$1').replace(/\$([^$\n]+?)\$/g, '$1');
  }

  // Xử lý khối hệ phương trình \begin{cases} ... \end{cases} với dấu ngoặc nhọn cao
  const casesMatch = raw.match(/^(.*?)\\begin\{cases\}([\s\S]*?)\\end\{cases\}(.*)$/);
  if (casesMatch) {
    const prefix = casesMatch[1]?.trim() ?? '';
    const casesBody = casesMatch[2] ?? '';
    const rows = casesBody
      .split(/\\\\|\n/)
      .map((r) => r.replace(/&/g, '   ').trim())
      .filter(Boolean);
    const lineStep = textItem.fontSize * 1.48;
    const totalH = Math.max(textItem.fontSize, rows.length * lineStep);
    let startX = textItem.x;
    const centerY = textItem.y + ((rows.length - 1) * lineStep) / 2 - textItem.fontSize * 0.28;

    if (prefix) {
      startX =
        drawMathTokensAt(
          ctx,
          tokenizeMathLine(prefix),
          startX,
          centerY + textItem.fontSize * 0.28,
          textItem.fontSize,
          true,
          textItem.color,
        ) + 6;
    }

    // Dấu ngoặc nhọn hệ phương trình
    const topY = centerY - totalH / 2 + 2;
    const botY = centerY + totalH / 2 - 2;
    const braceW = Math.max(7, textItem.fontSize * 0.38);
    ctx.strokeStyle = textItem.color;
    ctx.lineWidth = Math.max(1.3, textItem.fontSize * 0.07);
    ctx.beginPath();
    ctx.moveTo(startX + braceW, topY);
    ctx.quadraticCurveTo(startX + braceW * 0.35, topY, startX + braceW * 0.35, topY + 6);
    ctx.lineTo(startX + braceW * 0.35, centerY - 4);
    ctx.lineTo(startX, centerY);
    ctx.lineTo(startX + braceW * 0.35, centerY + 4);
    ctx.lineTo(startX + braceW * 0.35, botY - 6);
    ctx.quadraticCurveTo(startX + braceW * 0.35, botY, startX + braceW, botY);
    ctx.stroke();

    rows.forEach((row, idx) => {
      drawMathTokensAt(
        ctx,
        tokenizeMathLine(row),
        startX + braceW + 5,
        textItem.y + idx * lineStep,
        textItem.fontSize * 0.94,
        true,
        textItem.color,
      );
    });
    ctx.restore();
    return;
  }

  // Ma trận cơ bản
  const expanded = raw.replace(
    /\\begin\{(?:p|b|v)?matrix\}([\s\S]*?)\\end\{(?:p|b|v)?matrix\}/g,
    (_m, body: string) =>
      body
        .split(/\\\\/)
        .map((r) => `( ${r.replace(/&/g, '   ').trim()} )`)
        .join('\n'),
  );

  const lines = expanded.split('\n');
  const hasTallFraction = /\\(?:d|t)?frac/.test(expanded);
  const lineStep = textItem.fontSize * (hasTallFraction ? 2.05 : 1.42);
  lines.forEach((line, idx) => {
    const tokens = tokenizeMathLine(line);
    drawMathTokensAt(
      ctx,
      tokens,
      textItem.x,
      textItem.y + idx * lineStep,
      textItem.fontSize,
      autoMath,
      textItem.color,
    );
  });

  ctx.restore();
}

function drawWorksheetBackground(
  ctx: CanvasRenderingContext2D,
  bg: InkWorksheetBackground,
  img: HTMLImageElement | undefined,
  pageW: number,
  pageH: number,
): void {
  if (!img || !img.complete || img.naturalWidth <= 0 || img.naturalHeight <= 0) return;

  const padX = 28;
  const padY = 28;
  const availW = Math.max(120, pageW - padX * 2);
  const availH =
    bg.fitMode === 'top-half'
      ? Math.max(120, pageH * 0.48 - padY)
      : Math.max(120, pageH - padY * 2);

  let drawW = availW;
  let drawH = (img.naturalHeight / img.naturalWidth) * drawW;

  if (bg.fitMode !== 'full-width' && drawH > availH) {
    drawH = availH;
    drawW = (img.naturalWidth / img.naturalHeight) * drawH;
  }

  const drawX = (pageW - drawW) / 2;
  const drawY = bg.fitMode === 'top-half' ? padY : (pageH - drawH) / 2;

  ctx.save();
  ctx.globalAlpha = Math.max(0.15, Math.min(1, bg.opacity));
  ctx.drawImage(img, drawX, drawY, drawW, drawH);
  ctx.restore();
}

function drawPdfSlicedBackground(
  ctx: CanvasRenderingContext2D,
  rawPdfBg: InkPdfBackground,
  source: ImageBitmap | HTMLImageElement | undefined,
  smartDarkBoard: boolean,
): void {
  if (!source) return;
  if (source instanceof HTMLImageElement && (!source.complete || source.naturalWidth <= 0)) {
    return;
  }

  const pdfBg = normalizePdfBackgroundSlices(rawPdfBg);
  const displayScale = getPdfSliceDisplayScale(pdfBg);
  ctx.save();
  if (smartDarkBoard) {
    // Giữ đề PDF dịu mắt, dễ đọc trên chế độ bảng tối mà không biến dạng hình đề
    ctx.globalAlpha = 0.92;
  }

  for (let i = 0; i < pdfBg.slices.length; i += 1) {
    const slice = pdfBg.slices[i]!;
    if (slice.sh <= 0.5) continue;
    const srcSy = Math.max(0, Math.min(pdfBg.naturalHeight, slice.sy));
    const srcSh = Math.max(1, Math.min(pdfBg.naturalHeight - srcSy, slice.sh));
    const dispH = srcSh * displayScale;
    ctx.drawImage(
      source,
      0,
      srcSy,
      pdfBg.naturalWidth,
      srcSh,
      pdfBg.drawX,
      slice.yCanvas,
      pdfBg.drawWidth,
      dispH,
    );
  }

  // Đường ngăn mảnh giữa vùng đề PDF và cột nháp phải (+45%)
  if (pdfBg.layoutMode === 'margin-right') {
    const dividerX = pdfBg.drawX + pdfBg.drawWidth + 0.5;
    ctx.strokeStyle = smartDarkBoard ? 'rgba(148, 163, 184, 0.35)' : 'rgba(59, 130, 246, 0.38)';
    ctx.lineWidth = 1;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(dividerX, 0);
    ctx.lineTo(dividerX, ctx.canvas.height);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  ctx.restore();
}

/**
 * Kết xuất toàn bộ 1 trang sổ toán học lên Canvas 2D.
 */
export function renderInkPageToCanvas(
  ctx: CanvasRenderingContext2D,
  opts: PageRenderOptions,
): void {
  const { width, height, paper, page } = opts;
  const smartDarkBoard = opts.smartDarkBoard === true;
  const darkPaper = smartDarkBoard || isDarkHex(paper.backgroundColor);

  // Vẽ nền giấy & lưới ô li toàn trang trước để mọi khe hở giữa các lát PdfSlice hiện giấy ô li liền mạch
  drawPaperBackground(ctx, width, height, paper, {
    dpr: opts.dpr,
    smartDarkBoard,
  });

  // 0a. Nền trang PDF cắt lát (PdfSlice) lấy từ IndexedDB LRU cache (fallback imageCache cho nền chuyển đổi)
  if (page.pdfBackground) {
    drawPdfSlicedBackground(
      ctx,
      page.pdfBackground,
      opts.pdfAssetCache?.get(page.pdfBackground.assetId) ??
        opts.imageCache?.get(page.pdfBackground.assetId),
      smartDarkBoard,
    );
  }

  // 0b. Lớp nền phiếu bài tập / đề bài khóa cũ (tương thích ngược)
  if (page.worksheetBackground) {
    drawWorksheetBackground(
      ctx,
      page.worksheetBackground,
      opts.imageCache?.get(page.worksheetBackground.id),
      width,
      height,
    );
  }

  const hidden = opts.hiddenEraseIds;

  // 1 -> 4. Lớp đối tượng hình chèn sắp thứ tự linh hoạt theo zOrder (bảo toàn nét bút & công thức ở lớp trên cùng)
  const sortedVisuals = collectSortedVisualLayerItems(page);
  for (const entry of sortedVisuals) {
    if (hidden?.has(entry.item.id)) continue;
    if (entry.kind === 'image') {
      const cached = opts.imageCache?.get(entry.item.id);
      if (cached && cached.complete && cached.naturalWidth > 0) {
        drawInkImageItem(ctx, entry.item, cached, darkPaper);
      }
    } else if (entry.kind === 'graph') {
      renderFunctionGraphOnCanvas(ctx, entry.item, darkPaper);
    } else if (entry.kind === 'variationTable') {
      renderVariationTableOnCanvas(
        ctx,
        smartDarkBoard
          ? { ...entry.item, color: mapColorForSmartDarkBoard(entry.item.color, true) }
          : entry.item,
        darkPaper,
      );
    } else if (entry.kind === 'integralVisual') {
      renderIntegralVisual(ctx, entry.item, darkPaper);
    } else if (entry.kind === 'solid3d') {
      renderSolid3DOnCanvas(
        ctx,
        smartDarkBoard
          ? { ...entry.item, color: mapColorForSmartDarkBoard(entry.item.color, true) }
          : entry.item,
      );
    } else if (entry.kind === 'shape') {
      drawInkShape(
        ctx,
        smartDarkBoard
          ? { ...entry.item, color: mapColorForSmartDarkBoard(entry.item.color, true) }
          : entry.item,
      );
    }
  }

  // 4b. Lớp Hình học động GeoGebra (Điểm, Tỉ lệ, Trung điểm, Giao điểm, Đường cao/Vuông góc/Song song, Đường tròn, Elip, Đa giác/Mặt phẳng)
  if ((page.geoObjects && page.geoObjects.length > 0) || opts.geoOverlay?.hoveredHit) {
    const visibleGeo = hidden
      ? (page.geoObjects ?? []).filter((obj) => !hidden.has(obj.id))
      : page.geoObjects;
    const geoScene = evaluateGeoScene(visibleGeo);
    const effectiveOverlay = opts.geoOverlay
      ? { ...opts.geoOverlay, selectedIds: opts.selectedIds }
      : opts.selectedIds && opts.selectedIds.size > 0
        ? { selectedIds: opts.selectedIds }
        : undefined;
    renderGeoSceneOnCanvas(ctx, geoScene, width, height, effectiveOverlay);
  }

  // 5. Các nét mực viết tay: DẠ QUANG LUÔN VẼ TRƯỚC (dưới nét chữ, multiply/screen) rồi mới vẽ mực thường
  const strokeRenderOpts = { isDarkSurface: darkPaper, smartDarkBoard };
  for (const stroke of page.strokes) {
    if (hidden?.has(stroke.id)) continue;
    if (stroke.penKind === 'highlighter') drawInkStroke(ctx, stroke, strokeRenderOpts);
  }
  for (const stroke of page.strokes) {
    if (hidden?.has(stroke.id)) continue;
    if (stroke.penKind !== 'highlighter') drawInkStroke(ctx, stroke, strokeRenderOpts);
  }

  // 6. Ghi chú chữ / công thức toán định dạng đẹp trên canvas (khi xuất PNG, PDF hoặc ghi hình bài giảng)
  if (!opts.skipScreenMathTexts) {
    for (const textItem of page.texts) {
      drawFormattedMathTextOnCanvas(
        ctx,
        smartDarkBoard
          ? { ...textItem, color: mapColorForSmartDarkBoard(textItem.color, true) }
          : textItem,
        darkPaper,
      );
    }
  }

  // 7. Nét đang vẽ & hình đang kéo xem trước
  if (opts.activeStroke) {
    drawInkStroke(ctx, opts.activeStroke, strokeRenderOpts);
  }
  if (opts.previewShape) {
    drawInkShape(ctx, opts.previewShape);
  }

  // 8. Vùng chọn chữ nhật / Lasso / Thanh Page Spacer
  if (opts.selectionRect) {
    ctx.save();
    ctx.strokeStyle = '#1D4ED8';
    ctx.fillStyle = 'rgba(29, 78, 216, 0.08)';
    ctx.lineWidth = 1.4;
    ctx.setLineDash([6, 4]);
    ctx.fillRect(
      opts.selectionRect.x,
      opts.selectionRect.y,
      opts.selectionRect.w,
      opts.selectionRect.h,
    );
    ctx.strokeRect(
      opts.selectionRect.x,
      opts.selectionRect.y,
      opts.selectionRect.w,
      opts.selectionRect.h,
    );
    ctx.restore();
  }

  if (opts.lassoPoints && opts.lassoPoints.length > 1) {
    ctx.save();
    ctx.strokeStyle = '#1D4ED8';
    ctx.fillStyle = 'rgba(29, 78, 216, 0.08)';
    ctx.lineWidth = 1.4;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(opts.lassoPoints[0]!.x, opts.lassoPoints[0]!.y);
    for (let i = 1; i < opts.lassoPoints.length; i += 1) {
      ctx.lineTo(opts.lassoPoints[i]!.x, opts.lassoPoints[i]!.y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  if (typeof opts.spacerLineY === 'number') {
    ctx.save();
    ctx.strokeStyle = '#0284C7';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 5]);
    ctx.beginPath();
    ctx.moveTo(0, opts.spacerLineY);
    ctx.lineTo(width, opts.spacerLineY);
    ctx.stroke();
    ctx.restore();
  }
}
