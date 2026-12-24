import type { InkPoint, InkPointerType, InkStroke } from './types';

export interface PointerSampleLike {
  readonly clientX: number;
  readonly clientY: number;
  readonly pressure?: number;
  readonly timeStamp?: number;
  readonly pointerType?: string;
}

export interface CoalescedPointerEventLike extends PointerSampleLike {
  getCoalescedEvents?: () => readonly PointerSampleLike[];
}

export interface CanvasBoundsLike {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

export interface AdaptiveFilterOptions {
  /** Hệ số làm mượt chữ viết (0 -> 0.92, mặc định 0.58) */
  readonly streamline?: number;
  /** Khoảng cách tối thiểu giữa 2 điểm liên tiếp (px, mặc định 0.5px) */
  readonly minPointDistance?: number;
  /** Loại thiết bị đầu vào để quyết định ưu tiên lực nhấn phần cứng hay vận tốc */
  readonly pointerType?: InkPointerType;
  /** Ngưỡng vận tốc thấp (px/ms) — dưới ngưỡng này lọc rung mạnh nhất */
  readonly lowVelocityThreshold?: number;
  /** Ngưỡng vận tốc cao (px/ms) — trên ngưỡng này giảm trễ gần về 0 */
  readonly highVelocityThreshold?: number;
}

export interface AdaptiveStrokeFilterState {
  lastRaw: InkPoint | null;
  lastFiltered: InkPoint | null;
  smoothedVelocity: number;
  lastTimestamp: number | null;
}

export interface OutlinePoint {
  readonly x: number;
  readonly y: number;
}

export interface VariableWidthOutline {
  readonly left: readonly OutlinePoint[];
  readonly right: readonly OutlinePoint[];
  readonly polygon: readonly OutlinePoint[];
}

export interface StrokeAABB {
  readonly minX: number;
  readonly minY: number;
  readonly maxX: number;
  readonly maxY: number;
}

export interface PenHoverCursorState {
  readonly x: number;
  readonly y: number;
  readonly radius: number;
  readonly color: string;
  readonly isEraser?: boolean;
  readonly isErasing?: boolean;
  readonly isDarkSurface?: boolean;
}

export const MIN_POINT_DEDUP_DISTANCE_PX = 0.5;
export const LOW_VELOCITY_PX_PER_MS = 0.25;
export const HIGH_VELOCITY_PX_PER_MS = 1.5;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function normalizePointerType(raw?: string): InkPointerType {
  if (raw === 'pen' || raw === 'touch' || raw === 'mouse') return raw;
  return 'mouse';
}

function hasUsableHardwarePressure(
  pressure: number | undefined,
  pointerType: InkPointerType,
): pressure is number {
  if (typeof pressure !== 'number' || !Number.isFinite(pressure) || pressure <= 0) {
    return false;
  }
  if (pointerType === 'pen') {
    return true;
  }
  // Chuột & touch thường báo mặc định đúng 0.5; chỉ dùng nếu cảm biến lực thực sự dao động
  return Math.abs(pressure - 0.5) > 0.015;
}

/**
 * Trích xuất chuỗi điểm phần cứng tần số cao (120–240 Hz) từ `event.getCoalescedEvents?.()`,
 * tự fallback về `[event]` nếu trình duyệt không hỗ trợ hoặc mảng rỗng.
 */
export function extractCoalescedCanvasPoints(
  event: CoalescedPointerEventLike,
  rect: CanvasBoundsLike,
  pageWidth: number,
  pageHeight: number,
  fallbackNowMs?: number,
): InkPoint[] {
  const coalesced =
    typeof event.getCoalescedEvents === 'function' ? event.getCoalescedEvents() : undefined;
  const samples: readonly PointerSampleLike[] =
    coalesced && coalesced.length > 0 ? coalesced : [event];

  const safeW = Math.max(1, rect.width);
  const safeH = Math.max(1, rect.height);
  const baseNow =
    typeof fallbackNowMs === 'number' && Number.isFinite(fallbackNowMs)
      ? fallbackNowMs
      : typeof event.timeStamp === 'number' &&
          Number.isFinite(event.timeStamp) &&
          event.timeStamp > 0
        ? event.timeStamp
        : Date.now();

  const points: InkPoint[] = [];
  for (let i = 0; i < samples.length; i += 1) {
    const sample = samples[i]!;
    const x = ((sample.clientX - rect.left) / safeW) * pageWidth;
    const y = ((sample.clientY - rect.top) / safeH) * pageHeight;
    const rawP = sample.pressure;
    const pressure =
      typeof rawP === 'number' && Number.isFinite(rawP) && rawP > 0
        ? clamp(rawP, 0.01, 1)
        : undefined;
    const rawTs = sample.timeStamp;
    const timestamp =
      typeof rawTs === 'number' && Number.isFinite(rawTs) && rawTs > 0 ? rawTs : baseNow + i * 4;
    points.push({ x, y, pressure, timestamp });
  }

  return points;
}

/**
 * Khởi tạo trạng thái bộ lọc One-Euro thích ứng vận tốc cho 1 nét vẽ mới.
 */
export function createAdaptiveStrokeFilterState(): AdaptiveStrokeFilterState {
  return {
    lastRaw: null,
    lastFiltered: null,
    smoothedVelocity: 0,
    lastTimestamp: null,
  };
}

/**
 * Bộ lọc nhiễu thích ứng theo vận tốc (One-Euro nhẹ + Adaptive EMA):
 * - Loại bỏ điểm trùng có khoảng cách `< 0.5px` (tính từ điểm đã lọc trước đó).
 * - Ở vận tốc thấp `< 0.25 px/ms`: làm mượt mạnh để khử rung khi viết chữ nhỏ / ký hiệu toán.
 * - Ở vận tốc cao `> 1.5 px/ms`: giảm trễ tiến sát `0` (`alpha -> 1`) để bám sát đầu bút.
 * - Tương thích 100% khi điểm thiếu `pressure` hoặc `timestamp`.
 */
export function pushAdaptiveStrokePoint(
  state: AdaptiveStrokeFilterState,
  raw: InkPoint,
  options: AdaptiveFilterOptions = {},
): InkPoint | null {
  const minDist = options.minPointDistance ?? MIN_POINT_DEDUP_DISTANCE_PX;
  const streamline = clamp(options.streamline ?? 0.58, 0, 0.92);
  const pointerType = normalizePointerType(options.pointerType);
  const lowVel = options.lowVelocityThreshold ?? LOW_VELOCITY_PX_PER_MS;
  const highVel = Math.max(lowVel + 0.1, options.highVelocityThreshold ?? HIGH_VELOCITY_PX_PER_MS);

  const rawTimestamp =
    typeof raw.timestamp === 'number' && Number.isFinite(raw.timestamp)
      ? raw.timestamp
      : state.lastTimestamp !== null
        ? state.lastTimestamp + 16
        : 0;

  // Điểm đầu tiên của nét
  if (!state.lastFiltered || !state.lastRaw) {
    const initialPressure = hasUsableHardwarePressure(raw.pressure, pointerType)
      ? clamp(raw.pressure, 0.08, 1)
      : 0.56;
    const first: InkPoint = {
      x: raw.x,
      y: raw.y,
      pressure: initialPressure,
      timestamp: rawTimestamp,
    };
    state.lastRaw = raw;
    state.lastFiltered = first;
    state.lastTimestamp = rawTimestamp;
    state.smoothedVelocity = 0;
    return first;
  }

  // Khử điểm trùng < 0.5px
  const distFromRaw = Math.hypot(raw.x - state.lastRaw.x, raw.y - state.lastRaw.y);
  const distFromFiltered = Math.hypot(raw.x - state.lastFiltered.x, raw.y - state.lastFiltered.y);
  if (distFromRaw < minDist && distFromFiltered < minDist) {
    return null;
  }

  const rawDt = state.lastTimestamp !== null ? rawTimestamp - state.lastTimestamp : 16;
  const dtMs = clamp(rawDt > 0 ? rawDt : 8, 1, 80);
  const dtSec = dtMs / 1000;

  // Ước lượng vận tốc tức thời (px/ms) và làm mượt đạo hàm (One-Euro derivative LPF)
  const instVelocity = distFromRaw / dtMs;
  const dCutoff = 12; // Hz
  const dAlpha = 1 / (1 + 1 / (2 * Math.PI * dCutoff * dtSec));
  const velocity = state.smoothedVelocity + (instVelocity - state.smoothedVelocity) * dAlpha;
  state.smoothedVelocity = velocity;

  // Nội suy hệ số bám alpha thích ứng theo vận tốc + tần số lấy mẫu:
  // - v <= 0.25 px/ms: lọc mạnh theo streamline (alpha thấp hơn)
  // - v >= 1.50 px/ms: trễ ~ 0 (alpha -> 0.98..1.0)
  let alpha: number;
  if (streamline <= 0.01) {
    alpha = 1;
  } else {
    const velT = clamp((velocity - lowVel) / (highVel - lowVel), 0, 1);
    // One-Euro cutoff: tăng mạnh theo vận tốc từ minCutoff (~4..14Hz) lên rất cao (>240Hz)
    const minCutoff = 14 - streamline * 10.5; // streamline=0.58 -> ~7.9Hz; streamline=0.9 -> ~4.55Hz
    const maxCutoff = 320;
    const cutoff = minCutoff + (maxCutoff - minCutoff) * (velT * velT);
    const oneEuroAlpha = 1 / (1 + 1 / (2 * Math.PI * cutoff * dtSec));

    // Giới hạn sàn hợp lý để chữ viết nhỏ vẫn nhạy tay ở 240Hz
    const lowFloor = clamp(0.42 - streamline * 0.24, 0.16, 0.5);
    const adaptiveMin = lowFloor + (1 - lowFloor) * Math.pow(velT, 1.35);
    alpha = clamp(Math.max(oneEuroAlpha, adaptiveMin * 0.72), 0.16, 1);
    if (velocity >= highVel) {
      alpha = Math.max(alpha, 0.96);
    }
  }

  const nextX = state.lastFiltered.x + (raw.x - state.lastFiltered.x) * alpha;
  const nextY = state.lastFiltered.y + (raw.y - state.lastFiltered.y) * alpha;

  // Kiểm tra lại khoảng cách sau lọc để không sinh điểm chồng khít < minDist
  if (Math.hypot(nextX - state.lastFiltered.x, nextY - state.lastFiltered.y) < minDist) {
    state.lastRaw = raw;
    state.lastTimestamp = rawTimestamp;
    return null;
  }

  let nextPressure: number;
  const prevP = state.lastFiltered.pressure ?? 0.56;
  if (hasUsableHardwarePressure(raw.pressure, pointerType)) {
    const clampedP = clamp(raw.pressure, 0.08, 1);
    nextPressure = prevP * 0.35 + clampedP * 0.65;
  } else {
    // Giả lập độ dày tự nhiên theo vận tốc cho chuột / thiết bị không có cảm biến lực
    const targetP = clamp(0.78 - velocity * 0.26, 0.26, 0.88);
    nextPressure = prevP * 0.62 + targetP * 0.38;
  }

  const filtered: InkPoint = {
    x: nextX,
    y: nextY,
    pressure: nextPressure,
    timestamp: rawTimestamp,
  };

  state.lastRaw = raw;
  state.lastFiltered = filtered;
  state.lastTimestamp = rawTimestamp;
  return filtered;
}

/**
 * Hàm thuần lọc toàn bộ 1 mảng điểm thô qua bộ lọc thích ứng vận tốc.
 */
export function filterStrokePoints(
  rawPoints: readonly InkPoint[],
  options: AdaptiveFilterOptions = {},
): InkPoint[] {
  const state = createAdaptiveStrokeFilterState();
  const out: InkPoint[] = [];
  for (let i = 0; i < rawPoints.length; i += 1) {
    const filtered = pushAdaptiveStrokePoint(state, rawPoints[i]!, options);
    if (filtered) out.push(filtered);
  }
  return out;
}

/**
 * Làm mịn bảo toàn góc nhọn nhẹ (dùng trước khi nội suy đường cong quadratic).
 */
export function smoothCornerPreservingPoints(
  pts: readonly InkPoint[],
  streamline = 0.58,
): InkPoint[] {
  if (pts.length <= 2) return [...pts];
  const strength = clamp(streamline, 0, 0.92);
  if (strength <= 0.03) return [...pts];

  const passes = strength >= 0.72 ? 2 : 1;
  let current: InkPoint[] = [...pts];

  for (let pass = 0; pass < passes; pass += 1) {
    const nextPass: InkPoint[] = [current[0]!];
    const neighborWeight = 0.12 + strength * 0.12;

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

      let localNeighborW = neighborWeight;
      if (lenU > 1.2 && lenV > 1.2) {
        const cosTheta = (ux * vx + uy * vy) / (lenU * lenV);
        if (cosTheta < -0.2) {
          localNeighborW *= 0.15;
        } else if (cosTheta < 0.25) {
          localNeighborW *= 0.5;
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
        timestamp: cur.timestamp,
      });
    }

    nextPass.push(current[current.length - 1]!);
    current = nextPass;
  }

  return current;
}

/**
 * Chuẩn hóa nguồn độ dày cho từng điểm (tương thích hoàn toàn với dữ liệu nét cũ thiếu `pressure`/`timestamp`).
 */
function resolvePointEffectivePressures(
  pts: readonly InkPoint[],
  pointerType?: InkPointerType,
): number[] {
  const n = pts.length;
  if (n === 0) return [];

  let hasRealPressure = false;
  let minP = 1;
  let maxP = 0;
  for (let i = 0; i < n; i += 1) {
    const p = pts[i]!.pressure;
    if (typeof p === 'number' && Number.isFinite(p) && p > 0) {
      minP = Math.min(minP, p);
      maxP = Math.max(maxP, p);
      if (pointerType === 'pen' || Math.abs(p - 0.5) > 0.015) {
        hasRealPressure = true;
      }
    }
  }
  if (maxP - minP > 0.02) {
    hasRealPressure = true;
  }

  if (hasRealPressure) {
    return pts.map((pt) => clamp(pt.pressure ?? 0.55, 0.08, 1));
  }

  // Fallback mượt theo vận tốc (khi là chuột hoặc nét cũ không lưu pressure/timestamp)
  const pressures: number[] = new Array(n);
  let runningP = 0.58;
  for (let i = 0; i < n; i += 1) {
    if (i === 0) {
      pressures[i] = runningP;
      continue;
    }
    const prev = pts[i - 1]!;
    const cur = pts[i]!;
    const dist = Math.hypot(cur.x - prev.x, cur.y - prev.y);
    const hasTs =
      typeof cur.timestamp === 'number' &&
      typeof prev.timestamp === 'number' &&
      cur.timestamp > prev.timestamp;
    const dt = hasTs ? clamp(cur.timestamp! - prev.timestamp!, 2, 80) : 16;
    const vel = dist / dt;
    const targetP = clamp(0.76 - vel * 0.22, 0.3, 0.86);
    runningP = runningP * 0.65 + targetP * 0.35;
    pressures[i] = runningP;
  }
  return pressures;
}

/**
 * Lấy mẫu đường cong midpoint-quadratic mượt kèm áp lực đã chuẩn hóa.
 */
export function sampleMidpointQuadraticCurve(
  pts: readonly InkPoint[],
  streamline = 0.58,
  stepPx = 1.8,
  pointerType?: InkPointerType,
): InkPoint[] {
  if (pts.length === 0) return [];
  const effectivePressures = resolvePointEffectivePressures(pts, pointerType);
  const hydrated: InkPoint[] = pts.map((pt, idx) => ({
    x: pt.x,
    y: pt.y,
    pressure: effectivePressures[idx],
    timestamp: pt.timestamp,
  }));

  if (hydrated.length === 1) return hydrated;

  const smooth = smoothCornerPreservingPoints(hydrated, streamline);
  if (smooth.length === 2) {
    const a = smooth[0]!;
    const b = smooth[1]!;
    const dist = Math.hypot(b.x - a.x, b.y - a.y);
    const steps = Math.max(1, Math.min(64, Math.ceil(dist / stepPx)));
    const sampled: InkPoint[] = [];
    for (let s = 0; s <= steps; s += 1) {
      const t = s / steps;
      sampled.push({
        x: a.x + (b.x - a.x) * t,
        y: a.y + (b.y - a.y) * t,
        pressure: (a.pressure ?? 0.55) + ((b.pressure ?? 0.55) - (a.pressure ?? 0.55)) * t,
      });
    }
    return sampled;
  }

  const sampled: InkPoint[] = [smooth[0]!];
  let prevX = smooth[0]!.x;
  let prevY = smooth[0]!.y;
  let prevP = smooth[0]!.pressure ?? 0.55;

  for (let i = 1; i < smooth.length; i += 1) {
    const ctrl = smooth[i]!;
    const isLast = i === smooth.length - 1;
    const endX = isLast ? ctrl.x : (ctrl.x + smooth[i + 1]!.x) / 2;
    const endY = isLast ? ctrl.y : (ctrl.y + smooth[i + 1]!.y) / 2;
    const endP = isLast
      ? (ctrl.pressure ?? 0.55)
      : ((ctrl.pressure ?? 0.55) + (smooth[i + 1]!.pressure ?? 0.55)) / 2;

    const approxLen =
      Math.hypot(ctrl.x - prevX, ctrl.y - prevY) + Math.hypot(endX - ctrl.x, endY - ctrl.y);
    const steps = Math.max(1, Math.min(28, Math.ceil(approxLen / stepPx)));

    for (let s = 1; s <= steps; s += 1) {
      const t = s / steps;
      const omt = 1 - t;
      const x = omt * omt * prevX + 2 * omt * t * ctrl.x + t * t * endX;
      const y = omt * omt * prevY + 2 * omt * t * ctrl.y + t * t * endY;
      const pressure = prevP + (endP - prevP) * t;
      sampled.push({ x, y, pressure });
    }

    prevX = endX;
    prevY = endY;
    prevP = endP;
  }

  return sampled;
}

/**
 * Xây dựng đa giác viền nét thanh–đậm (Variable-Width Outline + Start/End Taper + Rounded Caps):
 * - Hỗ trợ lực nhấn thật (`pointerType === 'pen'`) hoặc biến thiên vận tốc (`mouse` / nét cũ).
 * - Đầu và đuôi nét vuốt thon nhẹ, bo tròn khép kín thành 1 đa giác duy nhất để `ctx.fill()` 60fps.
 */
export function buildVariableWidthOutline(
  points: readonly InkPoint[],
  options: {
    readonly width: number;
    readonly streamline?: number;
    readonly pointerType?: InkPointerType;
    readonly taperStart?: boolean;
    readonly taperEnd?: boolean;
  },
): VariableWidthOutline | null {
  if (points.length === 0) return null;

  const baseRadius = Math.max(0.55, options.width / 2);
  const dense = sampleMidpointQuadraticCurve(
    points,
    options.streamline ?? 0.58,
    1.8,
    options.pointerType,
  );

  // Chấm đơn hoặc nét siêu ngắn -> đa giác tròn mịn
  if (dense.length === 1) {
    const p = dense[0]!;
    const r = baseRadius * (0.78 + (p.pressure ?? 0.55) * 0.4);
    const capPts: OutlinePoint[] = [];
    const segs = 12;
    for (let i = 0; i < segs; i += 1) {
      const a = (i / segs) * Math.PI * 2;
      capPts.push({ x: p.x + Math.cos(a) * r, y: p.y + Math.sin(a) * r });
    }
    return { left: capPts.slice(0, 6), right: capPts.slice(6), polygon: capPts };
  }

  const cumLen: number[] = [0];
  let totalLen = 0;
  for (let i = 1; i < dense.length; i += 1) {
    totalLen += Math.hypot(dense[i]!.x - dense[i - 1]!.x, dense[i]!.y - dense[i - 1]!.y);
    cumLen.push(totalLen);
  }

  if (totalLen < 0.25) {
    const p = dense[0]!;
    const r = baseRadius * 0.9;
    const capPts: OutlinePoint[] = [];
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * Math.PI * 2;
      capPts.push({ x: p.x + Math.cos(a) * r, y: p.y + Math.sin(a) * r });
    }
    return { left: capPts.slice(0, 6), right: capPts.slice(6), polygon: capPts };
  }

  const enableStartTaper = options.taperStart !== false && totalLen >= 6;
  const enableEndTaper = options.taperEnd !== false && totalLen >= 6;
  const startTaperDist = enableStartTaper ? Math.min(8, totalLen * 0.16) : 0;
  const endTaperDist = enableEndTaper ? Math.min(15, totalLen * 0.24) : 0;
  const isPen = options.pointerType === 'pen';

  const left: OutlinePoint[] = [];
  const right: OutlinePoint[] = [];
  const radii: number[] = [];
  const tangents: { tx: number; ty: number }[] = [];

  for (let i = 0; i < dense.length; i += 1) {
    const cur = dense[i]!;
    const prev = dense[Math.max(0, i - 1)]!;
    const next = dense[Math.min(dense.length - 1, i + 1)]!;

    let tx = next.x - prev.x;
    let ty = next.y - prev.y;
    const tLen = Math.hypot(tx, ty);
    if (tLen > 1e-4) {
      tx /= tLen;
      ty /= tLen;
    } else if (tangents.length > 0) {
      tx = tangents[tangents.length - 1]!.tx;
      ty = tangents[tangents.length - 1]!.ty;
    } else {
      tx = 1;
      ty = 0;
    }
    tangents.push({ tx, ty });

    const nx = -ty;
    const ny = tx;

    const dStart = cumLen[i]!;
    const dEnd = totalLen - dStart;

    const startFactor =
      startTaperDist > 0.5 && dStart < startTaperDist ? 0.55 + 0.45 * (dStart / startTaperDist) : 1;
    const endFactor =
      endTaperDist > 0.5 && dEnd < endTaperDist
        ? 0.38 + 0.62 * Math.pow(dEnd / endTaperDist, 0.85)
        : 1;

    const pressureVal = clamp(cur.pressure ?? 0.55, 0.08, 1);
    // Bút cảm ứng lực: biên độ thanh–đậm giàu cảm xúc hơn; chuột: dịu và tự nhiên
    const pressureFactor = isPen
      ? 0.52 + Math.pow(pressureVal, 0.82) * 0.96
      : 0.78 + pressureVal * 0.42;

    const r = Math.max(0.32, baseRadius * startFactor * endFactor * pressureFactor);
    radii.push(r);

    left.push({ x: cur.x + nx * r, y: cur.y + ny * r });
    right.push({ x: cur.x - nx * r, y: cur.y - ny * r });
  }

  // Ghép 1 đa giác khép kín gồm: viền trái -> mũ tròn đuôi -> viền phải ngược -> mũ tròn đầu
  const polygon: OutlinePoint[] = [];
  for (let i = 0; i < left.length; i += 1) {
    polygon.push(left[i]!);
  }

  const lastPt = dense[dense.length - 1]!;
  const lastR = radii[radii.length - 1]!;
  const lastT = tangents[tangents.length - 1]!;
  const endAngleBase = Math.atan2(lastT.tx, -lastT.ty); // hướng từ left sang right qua phía trước
  const capSteps = 4;
  for (let s = 1; s < capSteps; s += 1) {
    const a = endAngleBase - (Math.PI * s) / capSteps;
    polygon.push({ x: lastPt.x + Math.cos(a) * lastR, y: lastPt.y + Math.sin(a) * lastR });
  }

  for (let i = right.length - 1; i >= 0; i -= 1) {
    polygon.push(right[i]!);
  }

  const firstPt = dense[0]!;
  const firstR = radii[0]!;
  const firstT = tangents[0]!;
  const startAngleBase = Math.atan2(-firstT.tx, firstT.ty); // hướng từ right sang left qua phía sau
  for (let s = 1; s < capSteps; s += 1) {
    const a = startAngleBase - (Math.PI * s) / capSteps;
    polygon.push({ x: firstPt.x + Math.cos(a) * firstR, y: firstPt.y + Math.sin(a) * firstR });
  }

  return { left, right, polygon };
}

/**
 * Tạo đối tượng `Path2D` (nếu trình duyệt hỗ trợ) từ đa giác viền nét để tối ưu vẽ 60fps.
 */
export function buildStrokeOutlinePath2D(outline: VariableWidthOutline): Path2D | null {
  if (typeof Path2D === 'undefined' || outline.polygon.length < 3) return null;
  const path = new Path2D();
  const poly = outline.polygon;
  path.moveTo(poly[0]!.x, poly[0]!.y);
  for (let i = 1; i < poly.length; i += 1) {
    path.lineTo(poly[i]!.x, poly[i]!.y);
  }
  path.closePath();
  return path;
}

/**
 * Kết xuất nét thanh–đậm bằng `Path2D` + `ctx.fill()`, tự động fallback khi thiếu `Path2D`.
 */
export function fillVariableWidthOutline(
  ctx: CanvasRenderingContext2D,
  outline: VariableWidthOutline,
): void {
  if (outline.polygon.length < 3) return;
  const path = buildStrokeOutlinePath2D(outline);
  if (path) {
    ctx.fill(path);
    return;
  }
  const poly = outline.polygon;
  ctx.beginPath();
  ctx.moveTo(poly[0]!.x, poly[0]!.y);
  for (let i = 1; i < poly.length; i += 1) {
    ctx.lineTo(poly[i]!.x, poly[i]!.y);
  }
  ctx.closePath();
  ctx.fill();
}

/**
 * Vẽ con trỏ vòng tròn đầu bút / vòng viền đầu tẩy 1:1 trên lớp canvas động.
 * Với công cụ Tẩy: vẽ viền kép tương phản trên cả nền giấy sáng và bảng tối thông minh,
 * kèm nền đỏ mờ khi đang nhấn giữ tẩy để phân biệt rõ trạng thái đang xóa.
 */
export function renderPenHoverCursor(
  ctx: CanvasRenderingContext2D,
  cursor: PenHoverCursorState,
): void {
  ctx.save();
  const radius = Math.max(cursor.isEraser ? 4 : 2, cursor.radius);
  if (cursor.isEraser) {
    const isDark = cursor.isDarkSurface === true;
    const isErasing = cursor.isErasing === true;

    // Nền đỏ mờ nhẹ khi đang ấn kéo tẩy
    if (isErasing) {
      ctx.beginPath();
      ctx.arc(cursor.x, cursor.y, radius, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(239, 68, 68, 0.10)';
      ctx.fill();
    }

    // Viền ngoài mảnh màu tương phản ngược (1.5px) đảm bảo nổi bật trên mọi nền & mọi màu mực
    ctx.beginPath();
    ctx.arc(cursor.x, cursor.y, radius + 0.75, 0, Math.PI * 2);
    ctx.lineWidth = 1.5;
    ctx.setLineDash([]);
    ctx.strokeStyle = isDark ? 'rgba(15, 23, 42, 0.88)' : 'rgba(255, 255, 255, 0.92)';
    ctx.stroke();

    // Viền trong nét đứt [4, 3] bám đúng bán kính hit-test thực tế
    ctx.beginPath();
    ctx.arc(cursor.x, cursor.y, radius, 0, Math.PI * 2);
    ctx.lineWidth = 1.4;
    ctx.setLineDash([4, 3]);
    ctx.strokeStyle = isErasing
      ? isDark
        ? 'rgba(248, 113, 113, 0.95)'
        : 'rgba(220, 38, 38, 0.92)'
      : isDark
        ? 'rgba(241, 245, 249, 0.92)'
        : 'rgba(15, 23, 42, 0.85)';
    ctx.stroke();
    ctx.setLineDash([]);

    // Chấm tâm nhỏ giúp căn chuẩn tâm tẩy khi dùng cursor: none
    ctx.beginPath();
    ctx.arc(cursor.x, cursor.y, 1.5, 0, Math.PI * 2);
    ctx.fillStyle = isErasing
      ? 'rgba(239, 68, 68, 0.9)'
      : isDark
        ? 'rgba(241, 245, 249, 0.8)'
        : 'rgba(15, 23, 42, 0.65)';
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(cursor.x, cursor.y, radius, 0, Math.PI * 2);
    ctx.lineWidth = 1;
    ctx.strokeStyle = cursor.color;
    ctx.globalAlpha = 0.85;
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Tính hộp bao AABB cho 1 nét mực để lọc nhanh trước khi tính khoảng cách hình học.
 */
export function computeStrokeAABB(stroke: Pick<InkStroke, 'points'>): StrokeAABB | null {
  const pts = stroke.points;
  if (pts.length === 0) return null;
  let minX = pts[0]!.x;
  let maxX = pts[0]!.x;
  let minY = pts[0]!.y;
  let maxY = pts[0]!.y;
  for (let i = 1; i < pts.length; i += 1) {
    const p = pts[i]!;
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }
  return { minX, minY, maxX, maxY };
}

function pointToSegmentDistSq(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number,
): number {
  const abx = bx - ax;
  const aby = by - ay;
  const lenSq = abx * abx + aby * aby;
  if (lenSq <= 1e-8) {
    const dx = px - ax;
    const dy = py - ay;
    return dx * dx + dy * dy;
  }
  const t = clamp(((px - ax) * abx + (py - ay) * aby) / lenSq, 0, 1);
  const cx = ax + abx * t;
  const cy = ay + aby * t;
  const dx = px - cx;
  const dy = py - cy;
  return dx * dx + dy * dy;
}

function segmentsIntersect(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  cx: number,
  cy: number,
  dx: number,
  dy: number,
): boolean {
  const orient = (px: number, py: number, qx: number, qy: number, rx: number, ry: number) =>
    (qx - px) * (ry - py) - (qy - py) * (rx - px);
  const o1 = orient(ax, ay, bx, by, cx, cy);
  const o2 = orient(ax, ay, bx, by, dx, dy);
  const o3 = orient(cx, cy, dx, dy, ax, ay);
  const o4 = orient(cx, cy, dx, dy, bx, by);
  return o1 * o2 < 0 && o3 * o4 < 0;
}

function segmentToSegmentDistSq(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  cx: number,
  cy: number,
  dx: number,
  dy: number,
): number {
  if (segmentsIntersect(ax, ay, bx, by, cx, cy, dx, dy)) return 0;
  return Math.min(
    pointToSegmentDistSq(ax, ay, cx, cy, dx, dy),
    pointToSegmentDistSq(bx, by, cx, cy, dx, dy),
    pointToSegmentDistSq(cx, cy, ax, ay, bx, by),
    pointToSegmentDistSq(dx, dy, ax, ay, bx, by),
  );
}

/**
 * Kiểm tra giao cắt cho Stroke Eraser giữa đoạn tẩy `[segA, segB]` và 1 nét mực:
 * - Bước 1: Lọc nhanh bằng AABB mở rộng thêm `eraserRadius + stroke.width / 2`.
 * - Bước 2: Kiểm tra khoảng cách đoạn–đoạn `<= eraserRadius + stroke.width / 2`.
 */
export function doesEraserSegmentHitStroke(
  stroke: Pick<InkStroke, 'points' | 'width'>,
  segA: OutlinePoint,
  segB: OutlinePoint,
  eraserRadius: number,
): boolean {
  const pts = stroke.points;
  if (pts.length === 0) return false;

  const threshold = Math.max(0.5, eraserRadius + stroke.width / 2);
  const bounds = computeStrokeAABB(stroke);
  if (!bounds) return false;

  const segMinX = Math.min(segA.x, segB.x) - threshold;
  const segMaxX = Math.max(segA.x, segB.x) + threshold;
  const segMinY = Math.min(segA.y, segB.y) - threshold;
  const segMaxY = Math.max(segA.y, segB.y) + threshold;

  // Lọc nhanh AABB
  if (
    bounds.maxX < segMinX ||
    bounds.minX > segMaxX ||
    bounds.maxY < segMinY ||
    bounds.minY > segMaxY
  ) {
    return false;
  }

  const thresholdSq = threshold * threshold;
  if (pts.length === 1) {
    return (
      pointToSegmentDistSq(pts[0]!.x, pts[0]!.y, segA.x, segA.y, segB.x, segB.y) <= thresholdSq
    );
  }

  for (let i = 0; i < pts.length - 1; i += 1) {
    const p0 = pts[i]!;
    const p1 = pts[i + 1]!;
    if (
      segmentToSegmentDistSq(segA.x, segA.y, segB.x, segB.y, p0.x, p0.y, p1.x, p1.y) <= thresholdSq
    ) {
      return true;
    }
  }

  return false;
}

/**
 * Trả về tập ID các nét bị đoạn tẩy `[segA, segB]` cắt ngang.
 */
export function findStrokesHitByEraserSegment(
  strokes: readonly InkStroke[],
  segA: OutlinePoint,
  segB: OutlinePoint,
  eraserRadius: number,
): string[] {
  const hitIds: string[] = [];
  for (let i = 0; i < strokes.length; i += 1) {
    const st = strokes[i]!;
    if (doesEraserSegmentHitStroke(st, segA, segB, eraserRadius)) {
      hitIds.push(st.id);
    }
  }
  return hitIds;
}
