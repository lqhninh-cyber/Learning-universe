import type {
  GeoConicObject,
  GeoLineObject,
  GeoObject,
  GeoPointObject,
  GeoQuickPolygonPreset,
  GeoSegmentMarkKind,
} from './types';

export interface GeoVec2 {
  readonly x: number;
  readonly y: number;
}

export interface LabelRect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface GraphAxesBounds {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  /** Hoành độ trục Oy trên canvas */
  readonly axisX: number;
  /** Tung độ trục Ox trên canvas */
  readonly axisY: number;
}

export interface SmartLabelPlacement {
  /** Tọa độ x trái của chữ khi vẽ (`textAlign = 'left'`) */
  readonly x: number;
  /** Tọa độ y baseline của chữ khi vẽ (`textBaseline = 'alphabetic'`) */
  readonly y: number;
  /** Hình chữ nhật bao trọn nhãn (dùng đẩy vào danh sách `existingBoxes`) */
  readonly box: LabelRect;
}

export const ON_LINE_TOLERANCE_PX = 2;
export const ON_CIRCLE_TOLERANCE_PX = 2;
export const RIGHT_ANGLE_TOLERANCE_DEG = 0.5;

function normalizeVec(dx: number, dy: number): GeoVec2 {
  const len = Math.hypot(dx, dy);
  if (len < 1e-6) return { x: 1, y: 0 };
  return { x: dx / len, y: dy / len };
}

/**
 * Tính khoảng cách từ điểm P đến đường thẳng vô hạn đi qua A, B và chân hình chiếu vuông góc.
 */
export function distancePointToInfiniteLine(
  point: GeoVec2,
  lineP1: GeoVec2,
  lineP2: GeoVec2,
): { readonly dist: number; readonly foot: GeoVec2; readonly t: number } {
  const abx = lineP2.x - lineP1.x;
  const aby = lineP2.y - lineP1.y;
  const lenSq = abx * abx + aby * aby;
  if (lenSq < 1e-6) {
    return {
      dist: Math.hypot(point.x - lineP1.x, point.y - lineP1.y),
      foot: lineP1,
      t: 0,
    };
  }
  const t = ((point.x - lineP1.x) * abx + (point.y - lineP1.y) * aby) / lenSq;
  const foot = { x: lineP1.x + abx * t, y: lineP1.y + aby * t };
  return { dist: Math.hypot(point.x - foot.x, point.y - foot.y), foot, t };
}

/**
 * Kiểm tra điểm A đã nằm trên đường/đoạn d (khoảng cách < 2px).
 * Khi trả về `true`, TUYỆT ĐỐI KHÔNG sinh điểm chân đường vuông góc phụ H đè lên A.
 */
export function isPointOnLineWithinTolerance(
  point: GeoVec2,
  lineP1: GeoVec2,
  lineP2: GeoVec2,
  tolerancePx: number = ON_LINE_TOLERANCE_PX,
): boolean {
  const { dist } = distancePointToInfiniteLine(point, lineP1, lineP2);
  return dist < tolerancePx;
}

/**
 * Quyết định có tạo điểm chân đường vuông góc phụ H hay neo trực tiếp vào điểm A.
 */
export function shouldCreatePerpendicularFootPoint(
  point: GeoVec2,
  lineP1: GeoVec2,
  lineP2: GeoVec2,
  tolerancePx: number = ON_LINE_TOLERANCE_PX,
): boolean {
  return !isPointOnLineWithinTolerance(point, lineP1, lineP2, tolerancePx);
}

export interface TangentBranchGeometry {
  readonly touchPoint: GeoVec2;
  readonly dir: GeoVec2;
  readonly radDir: GeoVec2;
}

export type CircleTangentSolution =
  | { readonly mode: 'inside' }
  | {
      readonly mode: 'on-circle';
      readonly branch: TangentBranchGeometry;
    }
  | {
      readonly mode: 'outside';
      readonly branches: readonly [TangentBranchGeometry, TangentBranchGeometry];
    };

/**
 * Giải tiếp tuyến từ điểm P tới đường tròn (O, R):
 * - |OP - R| <= 2px -> đúng 1 tiếp tuyến vuông góc OP ngay tại P (không sinh điểm H)
 * - OP > R + 2px -> tìm chính xác 2 tiếp điểm T1, T2 và 2 phương tiếp tuyến PT1, PT2
 * - OP < R - 2px -> P nằm trong đường tròn (không có tiếp tuyến)
 */
export function computeCircleTangents(
  point: GeoVec2,
  circle: { readonly cx: number; readonly cy: number; readonly r: number },
  onCircleTolerancePx: number = ON_CIRCLE_TOLERANCE_PX,
): CircleTangentSolution {
  const dx = point.x - circle.cx;
  const dy = point.y - circle.cy;
  const d = Math.hypot(dx, dy);
  const r = Math.max(1e-3, circle.r);

  if (d < r - onCircleTolerancePx) {
    return { mode: 'inside' };
  }

  const baseAngle = Math.atan2(dy, dx);
  if (Math.abs(d - r) <= onCircleTolerancePx) {
    const radDir = { x: Math.cos(baseAngle), y: Math.sin(baseAngle) };
    const dir = { x: -radDir.y, y: radDir.x };
    return {
      mode: 'on-circle',
      branch: {
        touchPoint: { x: point.x, y: point.y },
        dir,
        radDir,
      },
    };
  }

  const alpha = Math.acos(Math.max(-1, Math.min(1, r / d)));
  const makeBranch = (sign: 1 | -1): TangentBranchGeometry => {
    const theta = baseAngle + sign * alpha;
    const touchPoint = {
      x: circle.cx + Math.cos(theta) * r,
      y: circle.cy + Math.sin(theta) * r,
    };
    const radDir = normalizeVec(touchPoint.x - circle.cx, touchPoint.y - circle.cy);
    const dir = normalizeVec(touchPoint.x - point.x, touchPoint.y - point.y);
    return { touchPoint, dir, radDir };
  };

  return {
    mode: 'outside',
    branches: [makeBranch(1), makeBranch(-1)],
  };
}

/**
 * Khóa bán kính R cố định quanh tâm O: chỉ cập nhật góc cực θ = atan2(y - Oy, x - Ox).
 */
export function constrainPointToCircleRadius(
  center: GeoVec2,
  cursor: GeoVec2,
  lockedRadius: number,
): { readonly point: GeoVec2; readonly angleRad: number } {
  const safeR = Math.max(4, lockedRadius);
  const angleRad = Math.atan2(cursor.y - center.y, cursor.x - center.x);
  return {
    point: {
      x: Number((center.x + Math.cos(angleRad) * safeR).toFixed(3)),
      y: Number((center.y + Math.sin(angleRad) * safeR).toFixed(3)),
    },
    angleRad,
  };
}

/**
 * Tính đường tròn nội tiếp tam giác ABC (tâm I và bán kính r).
 */
export function computeTriangleIncircle(
  a: GeoVec2,
  b: GeoVec2,
  c: GeoVec2,
): { readonly cx: number; readonly cy: number; readonly r: number } | null {
  const sideA = Math.hypot(b.x - c.x, b.y - c.y);
  const sideB = Math.hypot(a.x - c.x, a.y - c.y);
  const sideC = Math.hypot(a.x - b.x, a.y - b.y);
  const perimeter = sideA + sideB + sideC;
  if (perimeter < 1e-4) return null;

  const twiceArea = Math.abs((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x));
  if (twiceArea < 1e-2) return null;

  const cx = (sideA * a.x + sideB * b.x + sideC * c.x) / perimeter;
  const cy = (sideA * a.y + sideB * b.y + sideC * c.y) / perimeter;
  const r = twiceArea / perimeter;
  if (!Number.isFinite(r) || r < 2) return null;
  return { cx, cy, r };
}

/**
 * Tính các điểm mẫu trơn của Parabol hình học có đỉnh V và đi qua điểm P.
 * Hỗ trợ trục đối xứng thẳng đứng, nằm ngang hoặc xoay tự do (angleDeg).
 */
export function sampleGeometricParabola(
  vertex: GeoVec2,
  pass: GeoVec2,
  opts?: {
    readonly axisOrientation?: 'vertical' | 'horizontal' | 'free';
    readonly axisAngleDeg?: number;
    readonly halfSpanPx?: number;
    readonly sampleCount?: number;
  },
): readonly GeoVec2[] {
  const orientation = opts?.axisOrientation ?? 'vertical';
  let axisDir: GeoVec2;
  if (orientation === 'vertical') {
    axisDir = { x: 0, y: pass.y >= vertex.y ? 1 : -1 };
  } else if (orientation === 'horizontal') {
    axisDir = { x: pass.x >= vertex.x ? 1 : -1, y: 0 };
  } else {
    const rad = ((opts?.axisAngleDeg ?? -90) * Math.PI) / 180;
    axisDir = { x: Math.cos(rad), y: Math.sin(rad) };
  }

  const perpDir: GeoVec2 = { x: -axisDir.y, y: axisDir.x };
  const relX = pass.x - vertex.x;
  const relY = pass.y - vertex.y;
  // u = khoảng cách vuông góc tới trục đối xứng; v = tọa độ dọc theo trục đối xứng
  const uPass = relX * perpDir.x + relY * perpDir.y;
  const vPass = relX * axisDir.x + relY * axisDir.y;

  if (Math.abs(uPass) < 2 || Math.abs(vPass) < 2) {
    return [];
  }

  // Phương trình parabol cục bộ: v = a * u^2
  const a = vPass / (uPass * uPass);
  const maxU = Math.max(opts?.halfSpanPx ?? 240, Math.abs(uPass) * 2.2);
  const steps = Math.max(24, opts?.sampleCount ?? 72);
  const pts: GeoVec2[] = [];

  for (let i = 0; i <= steps; i += 1) {
    const u = -maxU + (2 * maxU * i) / steps;
    const v = a * u * u;
    // Trần giới hạn tránh vẽ vọt quá xa ngoài khung trang
    if (Math.abs(v) > 2200) continue;
    pts.push({
      x: vertex.x + perpDir.x * u + axisDir.x * v,
      y: vertex.y + perpDir.y * u + axisDir.y * v,
    });
  }
  return pts;
}

/**
 * Phép đối xứng trục của điểm P qua đường thẳng đi qua (lineP1, lineP2).
 */
export function reflectPointAcrossLine(point: GeoVec2, lineP1: GeoVec2, lineP2: GeoVec2): GeoVec2 {
  const { foot } = distancePointToInfiniteLine(point, lineP1, lineP2);
  return {
    x: 2 * foot.x - point.x,
    y: 2 * foot.y - point.y,
  };
}

/**
 * Phép đối xứng tâm của điểm P qua tâm O.
 */
export function reflectPointAcrossPoint(point: GeoVec2, center: GeoVec2): GeoVec2 {
  return {
    x: 2 * center.x - point.x,
    y: 2 * center.y - point.y,
  };
}

/**
 * Sinh danh sách tọa độ đỉnh cho 5 mẫu đa giác nhanh từ 2 điểm kéo (p1, p2):
 * - poly-equilateral: Tam giác đều cạnh p1-p2
 * - poly-square: Hình vuông cạnh p1-p2
 * - poly-rhombus: Hình thoi đường chéo p1-p2 (tỉ lệ đường chéo phụ 0.62)
 * - poly-trapezoid: Hình thang cân đáy lớn p1-p2 (đáy nhỏ 0.56, cao 0.52)
 * - poly-hexagon: Lục giác đều tâm p1, đỉnh p2
 */
export function computeQuickPolygonVertices(
  preset: GeoQuickPolygonPreset,
  p1: GeoVec2,
  p2: GeoVec2,
): readonly GeoVec2[] {
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const len = Math.hypot(dx, dy);
  if (len < 6) return [p1, p2];

  const ux = dx / len;
  const uy = dy / len;
  // Pháp tuyến hướng lên trên màn hình khi vẽ từ trái sang phải
  const nx = uy;
  const ny = -ux;

  if (preset === 'poly-equilateral') {
    const h = (len * Math.sqrt(3)) / 2;
    const midX = (p1.x + p2.x) / 2;
    const midY = (p1.y + p2.y) / 2;
    return [p1, p2, { x: midX + nx * h, y: midY + ny * h }];
  }

  if (preset === 'poly-square') {
    return [
      p1,
      p2,
      { x: p2.x + nx * len, y: p2.y + ny * len },
      { x: p1.x + nx * len, y: p1.y + ny * len },
    ];
  }

  if (preset === 'poly-rhombus') {
    const midX = (p1.x + p2.x) / 2;
    const midY = (p1.y + p2.y) / 2;
    const halfMinor = len * 0.32;
    return [
      p1,
      { x: midX + nx * halfMinor, y: midY + ny * halfMinor },
      p2,
      { x: midX - nx * halfMinor, y: midY - ny * halfMinor },
    ];
  }

  if (preset === 'poly-trapezoid') {
    const h = len * 0.54;
    const inset = len * 0.22;
    return [
      p1,
      p2,
      { x: p2.x - ux * inset + nx * h, y: p2.y - uy * inset + ny * h },
      { x: p1.x + ux * inset + nx * h, y: p1.y + uy * inset + ny * h },
    ];
  }

  // poly-hexagon: tâm p1, đỉnh đầu p2
  const baseAngle = Math.atan2(dy, dx);
  const verts: GeoVec2[] = [];
  for (let i = 0; i < 6; i += 1) {
    const a = baseAngle + (i * Math.PI) / 3;
    verts.push({
      x: p1.x + Math.cos(a) * len,
      y: p1.y + Math.sin(a) * len,
    });
  }
  return verts;
}

export interface DynamicAngleGeometry {
  readonly vertex: GeoVec2;
  readonly dir1: GeoVec2;
  readonly dir2: GeoVec2;
  readonly bisectorDir: GeoVec2;
  readonly angleRad: number;
  readonly angleDeg: number;
  readonly isRightAngle: boolean;
  readonly startRad: number;
  readonly endRad: number;
  readonly counterclockwise: boolean;
}

/**
 * Tính toán hình học cho Góc động ∠ABC (đỉnh B):
 * - Tự tính góc thực trong [0°, 180°]
 * - Tự đánh dấu `isRightAngle = true` khi |angleDeg - 90| <= 0.5°
 */
export function computeDynamicAngleGeometry(
  p1: GeoVec2,
  vertex: GeoVec2,
  p3: GeoVec2,
  rightAngleToleranceDeg: number = RIGHT_ANGLE_TOLERANCE_DEG,
): DynamicAngleGeometry | null {
  const d1 = Math.hypot(p1.x - vertex.x, p1.y - vertex.y);
  const d2 = Math.hypot(p3.x - vertex.x, p3.y - vertex.y);
  if (d1 < 2 || d2 < 2) return null;

  const dir1 = { x: (p1.x - vertex.x) / d1, y: (p1.y - vertex.y) / d1 };
  const dir2 = { x: (p3.x - vertex.x) / d2, y: (p3.y - vertex.y) / d2 };

  const dot = Math.max(-1, Math.min(1, dir1.x * dir2.x + dir1.y * dir2.y));
  const angleRad = Math.acos(dot);
  const angleDeg = (angleRad * 180) / Math.PI;
  const isRightAngle = Math.abs(angleDeg - 90) <= rightAngleToleranceDeg;

  const a1 = Math.atan2(dir1.y, dir1.x);
  const a2 = Math.atan2(dir2.y, dir2.x);
  // Chọn cung ngắn hơn (<= 180°) nối từ tia BA sang tia BC
  let delta = a2 - a1;
  while (delta <= -Math.PI) delta += Math.PI * 2;
  while (delta > Math.PI) delta -= Math.PI * 2;
  const counterclockwise = delta < 0;

  const midAngle = a1 + delta / 2;
  const bisectorDir = { x: Math.cos(midAngle), y: Math.sin(midAngle) };

  return {
    vertex,
    dir1,
    dir2,
    bisectorDir,
    angleRad,
    angleDeg,
    isRightAngle,
    startRad: a1,
    endRad: a2,
    counterclockwise,
  };
}

export function formatAngleDegreesLabel(angleDeg: number): string {
  const rounded = Math.round(angleDeg * 10) / 10;
  if (Math.abs(rounded - Math.round(rounded)) < 0.05) {
    return `${Math.round(rounded)}°`;
  }
  return `${rounded.toFixed(1)}°`;
}

/**
 * Kết xuất Góc động lên Canvas 2D:
 * - Tự động chuyển sang ô vuông góc vuông khi |angle - 90°| <= 0.5°
 * - Hỗ trợ 1 / 2 / 3 cung đồng tâm và bật/tắt nhãn số đo độ
 */
export function renderDynamicAngleOnCanvas(
  ctx: CanvasRenderingContext2D,
  geom: DynamicAngleGeometry,
  opts: {
    readonly color: string;
    readonly arcCount?: 1 | 2 | 3;
    readonly showDegrees?: boolean;
    readonly label?: string;
    readonly selected?: boolean;
    readonly haloColor?: string;
  },
): void {
  const arcCount = opts.arcCount ?? 1;
  const color = opts.color;
  const haloColor = opts.haloColor ?? 'rgba(255, 255, 255, 0.92)';

  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = opts.selected ? 2.4 : 1.75;
  ctx.setLineDash([]);

  if (geom.isRightAngle) {
    const sq = 15;
    const a = { x: geom.vertex.x + geom.dir1.x * sq, y: geom.vertex.y + geom.dir1.y * sq };
    const c = {
      x: geom.vertex.x + (geom.dir1.x + geom.dir2.x) * sq,
      y: geom.vertex.y + (geom.dir1.y + geom.dir2.y) * sq,
    };
    const b = { x: geom.vertex.x + geom.dir2.x * sq, y: geom.vertex.y + geom.dir2.y * sq };

    // Tô nền mờ dịu nhẹ bên trong ô góc vuông
    ctx.fillStyle = `${color}22`;
    ctx.beginPath();
    ctx.moveTo(geom.vertex.x, geom.vertex.y);
    ctx.lineTo(a.x, a.y);
    ctx.lineTo(c.x, c.y);
    ctx.lineTo(b.x, b.y);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(c.x, c.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  } else {
    const baseR = 22;
    const gapR = 4.6;
    const outerR = baseR + (arcCount - 1) * gapR;

    // Tô hình quạt bán trong suốt nhẹ
    ctx.fillStyle = `${color}1C`;
    ctx.beginPath();
    ctx.moveTo(geom.vertex.x, geom.vertex.y);
    ctx.arc(
      geom.vertex.x,
      geom.vertex.y,
      outerR,
      geom.startRad,
      geom.endRad,
      geom.counterclockwise,
    );
    ctx.closePath();
    ctx.fill();

    for (let i = 0; i < arcCount; i += 1) {
      const r = baseR + i * gapR;
      ctx.beginPath();
      ctx.arc(geom.vertex.x, geom.vertex.y, r, geom.startRad, geom.endRad, geom.counterclockwise);
      ctx.stroke();
    }
  }

  const textToShow =
    opts.label?.trim() || (opts.showDegrees !== false ? formatAngleDegreesLabel(geom.angleDeg) : '');
  if (textToShow) {
    const labelDist = geom.isRightAngle ? 30 : 28 + (arcCount - 1) * 5 + 8;
    const lx = geom.vertex.x + geom.bisectorDir.x * labelDist;
    const ly = geom.vertex.y + geom.bisectorDir.y * labelDist;
    ctx.font = '600 12px "JetBrains Mono Variable", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = haloColor;
    ctx.lineWidth = 3.5;
    ctx.strokeText(textToShow, lx, ly);
    ctx.fillStyle = color;
    ctx.fillText(textToShow, lx, ly);
  }

  ctx.restore();
}

export interface SegmentMarkTransform {
  readonly midX: number;
  readonly midY: number;
  readonly angleRad: number;
  readonly dir: GeoVec2;
  readonly normal: GeoVec2;
  readonly length: number;
}

/**
 * Tính trung điểm & góc phương đoạn thẳng để luôn căn giữa và xoay khớp 100% ký hiệu `segmentMark`.
 */
export function computeSegmentMarkTransform(p1: GeoVec2, p2: GeoVec2): SegmentMarkTransform {
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const length = Math.hypot(dx, dy);
  const dir = length > 1e-6 ? { x: dx / length, y: dy / length } : { x: 1, y: 0 };
  return {
    midX: (p1.x + p2.x) / 2,
    midY: (p1.y + p2.y) / 2,
    angleRad: Math.atan2(dy, dx),
    dir,
    normal: { x: -dir.y, y: dir.x },
    length,
  };
}

/**
 * Chuẩn hóa ký hiệu đoạn thẳng (tương thích ngược trường `tickMarks` cũ + trường `segmentMark` mới).
 */
export function resolveEffectiveSegmentMark(lineObj: GeoLineObject): GeoSegmentMarkKind {
  if (lineObj.segmentMark) return lineObj.segmentMark;
  if ('tickMarks' in lineObj && typeof lineObj.tickMarks === 'number') {
    if (lineObj.tickMarks === 1) return 'tick-1';
    if (lineObj.tickMarks === 2) return 'tick-2';
    if (lineObj.tickMarks === 3) return 'tick-3';
  }
  return 'none';
}

/**
 * Vẽ ký hiệu đoạn thẳng động (|, ||, |||, >, >>) căn giữa và xoay chính xác theo phương đoạn thẳng.
 */
export function renderSegmentMarkOnCanvas(
  ctx: CanvasRenderingContext2D,
  p1: GeoVec2,
  p2: GeoVec2,
  mark: GeoSegmentMarkKind,
  color: string,
  lineWidth: number = 1.75,
): void {
  if (mark === 'none') return;
  const tr = computeSegmentMarkTransform(p1, p2);
  if (tr.length < 14) return;

  ctx.save();
  ctx.translate(tr.midX, tr.midY);
  ctx.rotate(tr.angleRad);
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1.5, lineWidth);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.setLineDash([]);

  if (mark === 'tick-1' || mark === 'tick-2' || mark === 'tick-3') {
    const count = mark === 'tick-1' ? 1 : mark === 'tick-2' ? 2 : 3;
    const spacing = 4.6;
    const halfLen = 6.8;
    for (let i = 0; i < count; i += 1) {
      const offsetX = (i - (count - 1) / 2) * spacing;
      ctx.beginPath();
      ctx.moveTo(offsetX, -halfLen);
      ctx.lineTo(offsetX, halfLen);
      ctx.stroke();
    }
  } else if (mark === 'parallel-1' || mark === 'parallel-2') {
    const count = mark === 'parallel-1' ? 1 : 2;
    const spacing = 6.2;
    const wingX = 5.8;
    const wingY = 5.4;
    for (let i = 0; i < count; i += 1) {
      const tipX = (i - (count - 1) / 2) * spacing + 2.5;
      ctx.beginPath();
      ctx.moveTo(tipX - wingX, -wingY);
      ctx.lineTo(tipX, 0);
      ctx.lineTo(tipX - wingX, wingY);
      ctx.stroke();
    }
  }

  ctx.restore();
}

// ============================================================================
// PHẦN 4B — ĐỊNH DẠNG CÔNG THỨC SẠCH & TỰ DỊCH NHÃN ĐỒ THỊ CHỐNG CHỒNG LẤN
// ============================================================================

const SUPERSCRIPT_MAP: Readonly<Record<string, string>> = {
  '0': '⁰',
  '1': '¹',
  '2': '²',
  '3': '³',
  '4': '⁴',
  '5': '⁵',
  '6': '⁶',
  '7': '⁷',
  '8': '⁸',
  '9': '⁹',
  '+': '⁺',
  '-': '⁻',
  '−': '⁻',
  '(': '⁽',
  ')': '⁾',
  n: 'ⁿ',
  i: 'ⁱ',
  x: 'ˣ',
  y: 'ʸ',
  k: 'ᵏ',
  m: 'ᵐ',
  a: 'ᵃ',
  b: 'ᵇ',
  c: 'ᶜ',
  t: 'ᵗ',
};

function toUnicodeSuperscript(rawExp: string): string | null {
  const clean = rawExp.replace(/\s+/g, '');
  if (!clean) return null;
  let out = '';
  for (const ch of clean) {
    const mapped = SUPERSCRIPT_MAP[ch];
    if (!mapped) return null;
    out += mapped;
  }
  return out;
}

/**
 * Định dạng hiển thị biểu thức toán học sạch trên Canvas & danh sách hàm (KHÔNG lộ chuỗi ASCII thô):
 * - `x^2 - 2*x - 3` -> `x² − 2x − 3`
 * - `x^-1` / `x^(-1)` -> `x⁻¹`
 * - `x^n` -> `xⁿ`
 * - `sqrt(x + 1)` -> `√(x + 1)`
 * - `pi` -> `π`
 */
export function formatMathExpressionPretty(rawExpr: string): string {
  const trimmed = rawExpr.trim();
  if (!trimmed) return '';

  let s = trimmed;

  // 1. Thay hằng số và hàm phổ biến trước khi xử lý mũ/nhân
  s = s.replace(/\bsqrt\s*\(/gi, '√(');
  s = s.replace(/\bpi\b/gi, 'π');
  s = s.replace(/\binfinity\b|\binf\b/gi, '∞');
  s = s.replace(/<=/g, '≤').replace(/>=/g, '≥');

  // 2. Xử lý số mũ dạng ^{...}, ^(...), ^-1, ^2, ^n
  s = s.replace(/\^\{([^{}]+)\}/g, (_match, exp: string) => {
    const sup = toUnicodeSuperscript(exp);
    return sup ?? `^(${exp})`;
  });
  s = s.replace(/\^\(([^()]+)\)/g, (_match, exp: string) => {
    const sup = toUnicodeSuperscript(exp);
    return sup ?? `^(${exp})`;
  });
  s = s.replace(/\^(-?[0-9]+|[a-zA-Z])/g, (_match, exp: string) => {
    const sup = toUnicodeSuperscript(exp);
    return sup ?? `^${exp}`;
  });

  // 3. Bỏ dấu * thừa giữa hệ số / ngoặc đóng với biến / hàm / ngoặc mở (VD: 2*x -> 2x, 3*(x+1) -> 3(x+1))
  s = s.replace(/(\d|\)|π)\s*\*\s*([a-zA-Z(√π])/g, '$1$2');
  s = s.replace(/([a-zA-Z])\s*\*\s*(\(|√)/g, '$1$2');
  // Các dấu * còn lại (như 2 * 3) chuyển sang chấm nhân ·
  s = s.replace(/\s*\*\s*/g, ' · ');

  // 4. Chuẩn hóa dấu + và dấu trừ toán học − (phân biệt dấu âm đơn ngôi vs phép trừ nhị phân)
  let formatted = '';
  for (let i = 0; i < s.length; i += 1) {
    const ch = s[i]!;
    if (ch === '+' || ch === '-') {
      const prevNonSpace = formatted.trimEnd();
      const prevChar = prevNonSpace.length > 0 ? prevNonSpace[prevNonSpace.length - 1] : '';
      const isUnary =
        prevChar === '' ||
        prevChar === '(' ||
        prevChar === '[' ||
        prevChar === '=' ||
        prevChar === ',' ||
        prevChar === '/' ||
        prevChar === '·' ||
        prevChar === '+' ||
        prevChar === '−' ||
        prevChar === '^';

      const mathSign = ch === '-' ? '−' : '+';
      if (isUnary) {
        formatted = prevNonSpace + mathSign;
      } else {
        formatted = `${prevNonSpace} ${mathSign} `;
      }
      // Bỏ qua khoảng trắng ngay sau toán tử
      while (i + 1 < s.length && s[i + 1] === ' ') {
        i += 1;
      }
      continue;
    }
    formatted += ch;
  }

  return formatted.replace(/\s{2,}/g, ' ').trim();
}

function rectsOverlap(a: LabelRect, b: LabelRect, pad: number = 3): boolean {
  return !(
    a.x + a.width + pad <= b.x ||
    b.x + b.width + pad <= a.x ||
    a.y + a.height + pad <= b.y ||
    b.y + b.height + pad <= a.y
  );
}

function rectIntersectionArea(a: LabelRect, b: LabelRect, pad: number = 3): number {
  const ox = Math.max(0, Math.min(a.x + a.width + pad, b.x + b.width + pad) - Math.max(a.x, b.x));
  const oy = Math.max(
    0,
    Math.min(a.y + a.height + pad, b.y + b.height + pad) - Math.max(a.y, b.y),
  );
  return ox * oy;
}

/**
 * Tính vị trí đặt nhãn đồ thị thông minh (giao trục, đỉnh parabol/cực trị, tên hàm y = ...):
 * - Ưu tiên vector pháp tuyến ngoài của đường cong
 * - Né trục Ox, Oy và mọi nhãn đã đặt trước đó (`existingBoxes`)
 * - Giữ trọn nhãn trong vùng vẽ `axesRect`
 */
export function computeSmartLabelPosition(
  point: GeoVec2,
  curveTangent: GeoVec2,
  axesRect: GraphAxesBounds,
  existingBoxes: readonly LabelRect[],
  labelSize: { readonly width: number; readonly height: number } = { width: 56, height: 14 },
): SmartLabelPlacement {
  const w = Math.max(12, labelSize.width);
  const h = Math.max(10, labelSize.height);
  const margin = 4;

  const tDir = normalizeVec(curveTangent.x, curveTangent.y);
  // 2 hướng pháp tuyến vuông góc đường cong
  const n1: GeoVec2 = { x: -tDir.y, y: tDir.x };
  const n2: GeoVec2 = { x: tDir.y, y: -tDir.x };

  // Các hướng ứng viên: 2 pháp tuyến ngoài + 4 góc phần tư + 4 hướng chính, ở 2 vòng khoảng cách
  const unitDirs: readonly GeoVec2[] = [
    n1,
    n2,
    normalizeVec(1, -1),
    normalizeVec(-1, -1),
    normalizeVec(1, 1),
    normalizeVec(-1, 1),
    { x: 0, y: -1 },
    { x: 1, y: 0 },
    { x: 0, y: 1 },
    { x: -1, y: 0 },
  ];

  const radii = [14, 24, 34];

  const minX = axesRect.x + margin;
  const maxX = Math.max(minX, axesRect.x + axesRect.width - w - margin);
  const minY = axesRect.y + margin;
  const maxY = Math.max(minY, axesRect.y + axesRect.height - h - margin);

  let bestScore = Number.POSITIVE_INFINITY;
  let bestBox: LabelRect = {
    x: Math.max(minX, Math.min(maxX, point.x + 8)),
    y: Math.max(minY, Math.min(maxY, point.y - h - 6)),
    width: w,
    height: h,
  };

  for (let rIdx = 0; rIdx < radii.length; rIdx += 1) {
    const dist = radii[rIdx]!;
    for (let dIdx = 0; dIdx < unitDirs.length; dIdx += 1) {
      const dir = unitDirs[dIdx]!;
      // Dịch tâm nhãn ra dọc theo hướng ứng viên đủ xa để hộp nhãn không đè vào chính điểm gốc
      const cx = point.x + dir.x * (dist + w * 0.42);
      const cy = point.y + dir.y * (dist + h * 0.55);
      const rawX = cx - w / 2;
      const rawY = cy - h / 2;

      const clampedX = Math.max(minX, Math.min(maxX, rawX));
      const clampedY = Math.max(minY, Math.min(maxY, rawY));
      const clampShift = Math.hypot(clampedX - rawX, clampedY - rawY);

      const box: LabelRect = { x: clampedX, y: clampedY, width: w, height: h };

      let score = rIdx * 18 + clampShift * 12;

      // 1. Phạt cực nặng nếu chồng lấn bất kỳ nhãn đã đặt nào
      for (const ex of existingBoxes) {
        if (rectsOverlap(box, ex, 3)) {
          score += 6000 + rectIntersectionArea(box, ex, 3) * 20;
        }
      }

      // 2. Phạt mạnh nếu hộp nhãn đè lên trục Ox hoặc trục Oy
      const hitsOx = box.y - 3 <= axesRect.axisY && box.y + box.height + 3 >= axesRect.axisY;
      const hitsOy = box.x - 3 <= axesRect.axisX && box.x + box.width + 3 >= axesRect.axisX;
      if (hitsOx) score += 900;
      if (hitsOy) score += 900;

      // 3. Phạt nếu hộp nhãn phủ lên chính chấm tròn điểm gốc
      if (
        point.x >= box.x - 4 &&
        point.x <= box.x + box.width + 4 &&
        point.y >= box.y - 4 &&
        point.y <= box.y + box.height + 4
      ) {
        score += 1800;
      }

      // 4. Ưu tiên pháp tuyến ngoài đường cong (tránh đè dọc theo đường tiếp tuyến)
      const boxCenterX = box.x + box.width / 2;
      const boxCenterY = box.y + box.height / 2;
      const rel = normalizeVec(boxCenterX - point.x, boxCenterY - point.y);
      const tangentAlignment = Math.abs(rel.x * tDir.x + rel.y * tDir.y);
      score += tangentAlignment * 110;

      // 5. Thưởng nhẹ nếu nằm về phía xa giao điểm trục Ox/Oy (góc phần tư thoáng hơn)
      const distFromAxes =
        Math.min(Math.abs(boxCenterX - axesRect.axisX), 48) +
        Math.min(Math.abs(boxCenterY - axesRect.axisY), 48);
      score -= distFromAxes * 0.65;

      // Giữ ưu tiên nhẹ cho 2 hướng pháp tuyến đầu danh sách
      if (dIdx < 2) score -= 12;

      if (score < bestScore) {
        bestScore = score;
        bestBox = box;
      }
    }
  }

  return {
    x: bestBox.x,
    y: bestBox.y + bestBox.height - 2,
    box: bestBox,
  };
}

/**
 * Tìm ràng buộc khóa bán kính R khi người dùng kéo điểm `dragPointId`:
 * - Kích hoạt khi điểm đó là `throughId` của đường tròn `(O, A)` có bật `radiusLocked === true`
 *   HOẶC khi đang giữ phím `Shift` lúc kéo `A`.
 */
export function resolveLockedCircleConstraintForPoint(
  dragPointId: string,
  objects: readonly GeoObject[],
  resolvedPoints: ReadonlyMap<string, GeoVec2>,
  shiftHeld: boolean,
): { readonly center: GeoVec2; readonly lockedRadius: number } | null {
  for (const obj of objects) {
    if (
      obj.kind === 'geo-conic' &&
      obj.conicMode === 'circle-center-point' &&
      obj.throughId === dragPointId &&
      (obj.radiusLocked || shiftHeld)
    ) {
      const center = resolvedPoints.get(obj.centerId);
      const through = resolvedPoints.get(obj.throughId);
      if (!center || !through) continue;
      const lockedRadius =
        obj.radiusLocked && typeof obj.lockedRadius === 'number' && obj.lockedRadius >= 4
          ? obj.lockedRadius
          : Math.max(4, Math.hypot(through.x - center.x, through.y - center.y));
      return { center, lockedRadius };
    }
  }
  return null;
}

/**
 * Sinh tập đối tượng hình học (đỉnh + cạnh + đa giác tô màu) cho 5 mẫu đa giác nhanh từ 2 điểm (p1, p2).
 */
export function buildQuickPolygonGeoObjects(
  preset: GeoQuickPolygonPreset,
  p1Id: string,
  p1Pos: GeoVec2,
  p2Pos: GeoVec2,
  existingObjects: readonly GeoObject[],
  makeId: (prefix: string) => string,
  nextLabel: (pool: readonly GeoObject[]) => string,
  color: string,
  style: 'solid' | 'dashed',
): readonly GeoObject[] {
  const verts = computeQuickPolygonVertices(preset, p1Pos, p2Pos);
  if (verts.length < 3) return [];

  const created: GeoObject[] = [];
  const vertexIds: string[] = [];

  for (let i = 0; i < verts.length; i += 1) {
    if (i === 0 && preset !== 'poly-hexagon') {
      vertexIds.push(p1Id);
      continue;
    }
    const v = verts[i]!;
    const vid = makeId('gp');
    const label = nextLabel([...existingObjects, ...created]);
    const pt: GeoPointObject = {
      id: vid,
      kind: 'geo-point',
      pointMode: 'free',
      x: Number(v.x.toFixed(2)),
      y: Number(v.y.toFixed(2)),
      label,
      color,
    };
    created.push(pt);
    vertexIds.push(vid);
  }

  for (let i = 0; i < vertexIds.length; i += 1) {
    const aId = vertexIds[i]!;
    const bId = vertexIds[(i + 1) % vertexIds.length]!;
    const edge: GeoLineObject = {
      id: makeId('gl'),
      kind: 'geo-line',
      lineMode: 'segment',
      p1Id: aId,
      p2Id: bId,
      style,
      color,
      width: 2.1,
    };
    created.push(edge);
  }

  created.push({
    id: makeId('gpoly'),
    kind: 'geo-polygon',
    pointIds: vertexIds,
    color,
    fillOpacity: 0.14,
    borderStyle: style,
    width: 2.1,
  });

  return created;
}

/**
 * Sinh đối tượng ảnh động qua Phép đối xứng trục (`reflect-line`) hoặc Đối xứng tâm (`reflect-point`).
 * Hỗ trợ điểm, đoạn/đường/tia/vectơ, đường tròn `(O, A)` và đa giác; ảnh tự cập nhật khi hình gốc di chuyển.
 */
export function buildReflectedGeoObjects(
  sourceObj: GeoObject,
  existingObjects: readonly GeoObject[],
  mirrorMode: 'reflect-line' | 'reflect-point',
  mirrorId: string,
  makeId: (prefix: string) => string,
  color: string,
  style: 'solid' | 'dashed',
): readonly GeoObject[] {
  const byId = new Map<string, GeoObject>(existingObjects.map((o) => [o.id, o]));
  const created: GeoObject[] = [];
  const mirroredPointCache = new Map<string, string>();

  const reflectPointId = (srcPid: string): string => {
    const cached = mirroredPointCache.get(srcPid);
    if (cached) return cached;
    const orig = byId.get(srcPid);
    const origLabel = orig?.kind === 'geo-point' && orig.label.trim() ? orig.label.trim() : 'P';
    const nextLbl = origLabel.endsWith("'") ? `${origLabel}'` : `${origLabel}'`;
    const newId = makeId('gp');
    const ptObj: GeoPointObject =
      mirrorMode === 'reflect-line'
        ? {
            id: newId,
            kind: 'geo-point',
            pointMode: 'reflect-line',
            sourcePointId: srcPid,
            axisLineId: mirrorId,
            label: nextLbl,
            color,
          }
        : {
            id: newId,
            kind: 'geo-point',
            pointMode: 'reflect-point',
            sourcePointId: srcPid,
            centerPointId: mirrorId,
            label: nextLbl,
            color,
          };
    created.push(ptObj);
    mirroredPointCache.set(srcPid, newId);
    return newId;
  };

  if (sourceObj.kind === 'geo-point') {
    reflectPointId(sourceObj.id);
    return created;
  }

  if (
    sourceObj.kind === 'geo-line' &&
    (sourceObj.lineMode === 'segment' ||
      sourceObj.lineMode === 'line' ||
      sourceObj.lineMode === 'ray' ||
      sourceObj.lineMode === 'vector')
  ) {
    const p1 = reflectPointId(sourceObj.p1Id);
    const p2 = reflectPointId(sourceObj.p2Id);
    created.push({
      id: makeId('gl'),
      kind: 'geo-line',
      lineMode: sourceObj.lineMode,
      p1Id: p1,
      p2Id: p2,
      style: sourceObj.style ?? style,
      color,
      width: sourceObj.width,
    });
    return created;
  }

  if (sourceObj.kind === 'geo-conic' && sourceObj.conicMode === 'circle-center-point') {
    const cId = reflectPointId(sourceObj.centerId);
    const tId = reflectPointId(sourceObj.throughId);
    const conic: GeoConicObject = {
      id: makeId('gc'),
      kind: 'geo-conic',
      conicMode: 'circle-center-point',
      centerId: cId,
      throughId: tId,
      style: sourceObj.style ?? style,
      color,
      width: sourceObj.width,
      fillOpacity: sourceObj.fillOpacity,
    };
    created.push(conic);
    return created;
  }

  if (sourceObj.kind === 'geo-polygon') {
    const newVerts = sourceObj.pointIds.map((pid) => reflectPointId(pid));
    for (let i = 0; i < newVerts.length; i += 1) {
      created.push({
        id: makeId('gl'),
        kind: 'geo-line',
        lineMode: 'segment',
        p1Id: newVerts[i]!,
        p2Id: newVerts[(i + 1) % newVerts.length]!,
        style,
        color,
        width: sourceObj.width,
      });
    }
    created.push({
      id: makeId('gpoly'),
      kind: 'geo-polygon',
      pointIds: newVerts,
      color,
      fillOpacity: sourceObj.fillOpacity,
      borderStyle: sourceObj.borderStyle,
      width: sourceObj.width,
    });
    return created;
  }

  return created;
}
