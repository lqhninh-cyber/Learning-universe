import { formatMathExpressionPretty } from './geoDynamicMarks';
import { compileMathExpression } from './mathExprParser';
import type {
  InkIntegralVisualItem,
  IntegralCrossSectionShape,
  IntegralRevolutionAxis,
  IntegralRiemannRule,
  IntegralVisualMode,
} from './types';

export interface IntegralVisualPresetMeta {
  readonly id: string;
  readonly label: string;
  readonly shortLabel: string;
  readonly description: string;
  readonly config: Omit<InkIntegralVisualItem, 'id' | 'x' | 'y' | 'width' | 'height'>;
}

export const INTEGRAL_VISUAL_PRESETS: readonly IntegralVisualPresetMeta[] = [
  {
    id: 'parabola-line',
    label: 'Parabol & đường thẳng',
    shortLabel: 'Parabol–Đ.thẳng',
    description: 'f(x) = 4 − x², g(x) = x + 2 trên [−2, 1]',
    config: {
      mode: 'area-2d',
      fExpr: '4 - x^2',
      gExpr: 'x + 2',
      aExpr: '-2',
      bExpr: '1',
      color: '#2563EB',
      secondaryColor: '#DC2626',
      showStats: true,
      hatchDiff: true,
      riemannEnabled: false,
      riemannCount: 12,
      riemannRule: 'mid',
      revolutionAxis: 'ox',
      yaw: 28,
      pitch: 22,
      sweepAngle: 300,
      sliceEnabled: true,
      sliceT: 0.55,
      crossSectionShape: 'square',
      sliceCount: 12,
    },
  },
  {
    id: 'sin-sign-change',
    label: 'Đổi dấu sin(x)',
    shortLabel: 'Đổi dấu sin(x)',
    description: 'f(x) = sin(x), g(x) = 0 trên [0, 2π]',
    config: {
      mode: 'area-2d',
      fExpr: 'sin(x)',
      gExpr: '0',
      aExpr: '0',
      bExpr: '2*pi',
      color: '#2563EB',
      secondaryColor: '#EA580C',
      showStats: true,
      hatchDiff: false,
      riemannEnabled: true,
      riemannCount: 12,
      riemannRule: 'mid',
      revolutionAxis: 'ox',
      yaw: 28,
      pitch: 22,
      sweepAngle: 300,
      sliceEnabled: true,
      sliceT: 0.35,
      crossSectionShape: 'square',
      sliceCount: 12,
    },
  },
  {
    id: 'washer-ox',
    label: 'Vành khăn tròn xoay Ox',
    shortLabel: 'Vành khăn Ox',
    description: 'f(x) = √x, g(x) = x² trên [0, 1] quay quanh Ox',
    config: {
      mode: 'revolution-3d',
      fExpr: 'sqrt(x)',
      gExpr: 'x^2',
      aExpr: '0',
      bExpr: '1',
      color: '#2563EB',
      secondaryColor: '#0891B2',
      showStats: true,
      hatchDiff: false,
      riemannEnabled: false,
      riemannCount: 12,
      riemannRule: 'mid',
      revolutionAxis: 'ox',
      yaw: 32,
      pitch: 22,
      sweepAngle: 300,
      sliceEnabled: true,
      sliceT: 0.55,
      crossSectionShape: 'square',
      sliceCount: 12,
    },
  },
  {
    id: 'paraboloid-surface',
    label: 'Phễu / Paraboloid & Mặt tròn xoay',
    shortLabel: 'Paraboloid Sxq',
    description: 'f(x) = √x, g(x) = 0 trên [0, 4] quay quanh Ox',
    config: {
      mode: 'revolution-3d',
      fExpr: 'sqrt(x)',
      gExpr: '0',
      aExpr: '0',
      bExpr: '4',
      color: '#1B5E4A',
      secondaryColor: '#D97706',
      showStats: true,
      hatchDiff: false,
      riemannEnabled: false,
      riemannCount: 12,
      riemannRule: 'mid',
      revolutionAxis: 'ox',
      yaw: 34,
      pitch: 20,
      sweepAngle: 315,
      sliceEnabled: true,
      sliceT: 0.6,
      crossSectionShape: 'square',
      sliceCount: 12,
    },
  },
  {
    id: 'equilateral-cross',
    label: 'Thiết diện tam giác đều',
    shortLabel: 'Thiết diện Δ đều',
    description: 'Đáy tròn x² + y² = 4, mặt cắt tam giác đều trên [−2, 2]',
    config: {
      mode: 'cross-section-3d',
      fExpr: 'sqrt(4 - x^2)',
      gExpr: '-sqrt(4 - x^2)',
      aExpr: '-2',
      bExpr: '2',
      color: '#7C3AED',
      secondaryColor: '#0891B2',
      showStats: true,
      hatchDiff: false,
      riemannEnabled: false,
      riemannCount: 12,
      riemannRule: 'mid',
      revolutionAxis: 'ox',
      yaw: 38,
      pitch: 28,
      sweepAngle: 360,
      sliceEnabled: true,
      sliceT: 0.56,
      crossSectionShape: 'equilateral',
      sliceCount: 14,
    },
  },
];

export function createDefaultIntegralVisual(
  presetId?: string,
): Omit<InkIntegralVisualItem, 'id' | 'x' | 'y'> {
  const found =
    INTEGRAL_VISUAL_PRESETS.find((p) => p.id === presetId) ?? INTEGRAL_VISUAL_PRESETS[0]!;
  return {
    ...found.config,
    width: 420,
    height: 300,
  };
}

/**
 * Đọc biểu thức cận tích phân (hỗ trợ số thực, phân số, pi, pi/2, 2*pi, -pi, sqrt(2)...).
 */
export function parseIntegralBound(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const compiled = compileMathExpression(trimmed);
  if (!compiled.ok) return null;
  const val = compiled.evaluate(0);
  return Number.isFinite(val) ? val : null;
}

/**
 * Tích phân số bằng quy tắc Simpson tổng hợp ổn định:
 * - Xử lý tự động a > b (đảo dấu tích phân) và a == b (= 0).
 * - Khử điểm kỳ dị đầu mút (dịch vào trong eps nhỏ) và điểm gián đoạn cô lập.
 */
export function integrateSimpson(
  fn: (x: number) => number,
  a: number,
  b: number,
  steps = 200,
): number | null {
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  if (Math.abs(b - a) < 1e-11) return 0;

  const sign = a <= b ? 1 : -1;
  const lo = Math.min(a, b);
  const hi = Math.max(a, b);
  const span = hi - lo;
  const n = Math.max(4, steps % 2 === 0 ? steps : steps + 1);
  const h = span / n;
  const endpointEps = Math.min(1e-6, h * 0.01);

  const safeSample = (idx: number): number | null => {
    let x = lo + idx * h;
    let y = fn(x);
    if (Number.isFinite(y) && Math.abs(y) < 1e7) return y;
    if (idx === 0) {
      x = lo + endpointEps;
      y = fn(x);
      if (Number.isFinite(y) && Math.abs(y) < 1e7) return y;
    } else if (idx === n) {
      x = hi - endpointEps;
      y = fn(x);
      if (Number.isFinite(y) && Math.abs(y) < 1e7) return y;
    } else {
      const yL = fn(x - endpointEps);
      const yR = fn(x + endpointEps);
      if (Number.isFinite(yL) && Number.isFinite(yR) && Math.abs(yL) < 1e7 && Math.abs(yR) < 1e7) {
        return (yL + yR) / 2;
      }
    }
    return null;
  };

  const samples: (number | null)[] = new Array<number | null>(n + 1);
  let invalidCount = 0;
  for (let i = 0; i <= n; i += 1) {
    const v = safeSample(i);
    samples[i] = v;
    if (v === null) invalidCount += 1;
  }

  if (invalidCount > n * 0.25) return null;

  // Điền nội suy cho các điểm gián đoạn cô lập (nếu có)
  for (let i = 0; i <= n; i += 1) {
    if (samples[i] !== null) continue;
    let leftVal: number | null = null;
    let rightVal: number | null = null;
    for (let l = i - 1; l >= 0; l -= 1) {
      if (samples[l] !== null) {
        leftVal = samples[l]!;
        break;
      }
    }
    for (let r = i + 1; r <= n; r += 1) {
      if (samples[r] !== null) {
        rightVal = samples[r]!;
        break;
      }
    }
    if (leftVal !== null && rightVal !== null) {
      samples[i] = (leftVal + rightVal) / 2;
    } else if (leftVal !== null) {
      samples[i] = leftVal;
    } else if (rightVal !== null) {
      samples[i] = rightVal;
    } else {
      return null;
    }
  }

  let sum = 0;
  for (let i = 0; i <= n; i += 1) {
    const weight = i === 0 || i === n ? 1 : i % 2 === 1 ? 4 : 2;
    sum += weight * samples[i]!;
  }
  return sign * ((sum * h) / 3);
}

/**
 * Đạo hàm số sai phân trung tâm h = 1e-4, tự động chuyển sai phân 1 phía sát biên miền xác định.
 */
export function numericalDerivative(fn: (x: number) => number, x: number, h = 1e-4): number {
  const fPlus = fn(x + h);
  const fMinus = fn(x - h);
  if (Number.isFinite(fPlus) && Number.isFinite(fMinus)) {
    return (fPlus - fMinus) / (2 * h);
  }
  const f0 = fn(x);
  if (Number.isFinite(f0) && Number.isFinite(fPlus)) {
    return (fPlus - f0) / h;
  }
  if (Number.isFinite(f0) && Number.isFinite(fMinus)) {
    return (f0 - fMinus) / h;
  }
  return Number.NaN;
}

export function crossSectionAreaFromWidth(width: number, shape: IntegralCrossSectionShape): number {
  const w = Math.abs(width);
  if (shape === 'square') return w * w;
  if (shape === 'equilateral') return (Math.sqrt(3) / 4) * w * w;
  if (shape === 'semicircle') return (Math.PI / 8) * w * w;
  return 0.5 * w * w;
}

export function getCrossSectionMeta(shape: IntegralCrossSectionShape): {
  readonly label: string;
  readonly formulaShort: string;
} {
  if (shape === 'square') return { label: 'Hình vuông', formulaShort: 'w²' };
  if (shape === 'equilateral') return { label: 'Tam giác đều', formulaShort: '(√3/4)w²' };
  if (shape === 'semicircle') return { label: 'Nửa hình tròn', formulaShort: '(π/8)w²' };
  return { label: 'Chữ nhật h = w/2', formulaShort: '½w²' };
}

export function computeRiemannSum(
  fFn: (x: number) => number,
  gFn: (x: number) => number,
  a: number,
  b: number,
  count: number,
  rule: IntegralRiemannRule,
): number | null {
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  const n = Math.max(1, Math.min(100, Math.round(count)));
  const dx = (b - a) / n;
  let total = 0;
  for (let i = 0; i < n; i += 1) {
    const sampleX =
      rule === 'left' ? a + i * dx : rule === 'right' ? a + (i + 1) * dx : a + (i + 0.5) * dx;
    const diff = fFn(sampleX) - gFn(sampleX);
    if (!Number.isFinite(diff)) return null;
    total += diff * dx;
  }
  return total;
}

export interface ComputedIntegralMetrics {
  readonly ok: boolean;
  readonly error?: string;
  readonly a: number;
  readonly b: number;
  readonly lo: number;
  readonly hi: number;
  readonly hasG: boolean;
  readonly fFn: ((x: number) => number) | null;
  readonly gFn: ((x: number) => number) | null;
  /** ∫_a^b (f(x) - g(x)) dx */
  readonly signedIntegral: number | null;
  /** S = ∫_lo^hi |f(x) - g(x)| dx */
  readonly area: number | null;
  /** V_x = π ∫_lo^hi |f(x)² - g(x)²| dx */
  readonly volumeOx: number | null;
  /** V_y = 2π ∫_lo^hi x |f(x) - g(x)| dx (khi 0 <= lo < hi) */
  readonly volumeOy: number | null;
  /** S_xq = 2π ∫_lo^hi |f(x)| sqrt(1 + [f'(x)]²) dx */
  readonly surfaceAreaOx: number | null;
  /** V = ∫_lo^hi S(x) dx theo thiết diện */
  readonly crossSectionVolume: number | null;
  /** Tổng Riemann có dấu */
  readonly riemannSum: number | null;
}

function isTrivialZeroExpr(expr: string): boolean {
  const cleaned = expr.trim().replace(/\s+/g, '');
  return cleaned === '' || cleaned === '0' || cleaned === '+0' || cleaned === '-0';
}

export function computeIntegralMetrics(
  input: Pick<
    InkIntegralVisualItem,
    | 'fExpr'
    | 'gExpr'
    | 'aExpr'
    | 'bExpr'
    | 'crossSectionShape'
    | 'riemannEnabled'
    | 'riemannCount'
    | 'riemannRule'
  >,
): ComputedIntegralMetrics {
  const emptyFail = (error: string): ComputedIntegralMetrics => ({
    ok: false,
    error,
    a: 0,
    b: 1,
    lo: 0,
    hi: 1,
    hasG: false,
    fFn: null,
    gFn: null,
    signedIntegral: null,
    area: null,
    volumeOx: null,
    volumeOy: null,
    surfaceAreaOx: null,
    crossSectionVolume: null,
    riemannSum: null,
  });

  const a = parseIntegralBound(input.aExpr);
  const b = parseIntegralBound(input.bExpr);
  if (a === null || b === null) {
    return emptyFail('Cận tích phân a hoặc b không hợp lệ');
  }
  if (Math.abs(b - a) < 1e-7) {
    return emptyFail('Cần a ≠ b để dựng miền tích phân');
  }

  const fCompiled = compileMathExpression(input.fExpr);
  if (!fCompiled.ok) {
    return emptyFail(`f(x): ${fCompiled.error}`);
  }
  const hasG = !isTrivialZeroExpr(input.gExpr);
  let gFn: (x: number) => number = () => 0;
  if (hasG) {
    const gCompiled = compileMathExpression(input.gExpr);
    if (!gCompiled.ok) {
      return emptyFail(`g(x): ${gCompiled.error}`);
    }
    gFn = gCompiled.evaluate;
  }

  const fFn = fCompiled.evaluate;
  const lo = Math.min(a, b);
  const hi = Math.max(a, b);
  const shape: IntegralCrossSectionShape = input.crossSectionShape ?? 'square';

  const signedIntegral = integrateSimpson((x) => fFn(x) - gFn(x), a, b, 240);
  const area = integrateSimpson((x) => Math.abs(fFn(x) - gFn(x)), lo, hi, 240);
  const rawVolOx = integrateSimpson(
    (x) => {
      const fx = fFn(x);
      const gx = gFn(x);
      return Math.abs(fx * fx - gx * gx);
    },
    lo,
    hi,
    240,
  );
  const volumeOx = rawVolOx !== null ? Math.PI * rawVolOx : null;

  let volumeOy: number | null = null;
  if (lo >= -1e-7 && hi > lo) {
    const rawVolOy = integrateSimpson((x) => x * Math.abs(fFn(x) - gFn(x)), lo, hi, 240);
    volumeOy = rawVolOy !== null ? 2 * Math.PI * rawVolOy : null;
  }

  const rawSurface = integrateSimpson(
    (x) => {
      const fx = fFn(x);
      const dfx = numericalDerivative(fFn, x, 1e-4);
      if (!Number.isFinite(fx) || !Number.isFinite(dfx)) return Number.NaN;
      return Math.abs(fx) * Math.sqrt(1 + dfx * dfx);
    },
    lo,
    hi,
    260,
  );
  const surfaceAreaOx = rawSurface !== null ? 2 * Math.PI * rawSurface : null;

  const crossSectionVolume = integrateSimpson(
    (x) => crossSectionAreaFromWidth(fFn(x) - gFn(x), shape),
    lo,
    hi,
    240,
  );

  const riemannSum = input.riemannEnabled
    ? computeRiemannSum(fFn, gFn, a, b, input.riemannCount ?? 12, input.riemannRule ?? 'mid')
    : null;

  return {
    ok: true,
    a,
    b,
    lo,
    hi,
    hasG,
    fFn,
    gFn,
    signedIntegral,
    area,
    volumeOx,
    volumeOy,
    surfaceAreaOx,
    crossSectionVolume,
    riemannSum,
  };
}

function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return Math.max(1, x);
}

/**
 * Định dạng kết quả số đẹp + tự nhận diện bội phân số đơn giản của π (VD: 12.57 (4π), 1.05 (π/3), 0.94 (3π/10)).
 */
export function formatIntegralValue(value: number | null, detectPiMultiple = false): string {
  if (value === null || !Number.isFinite(value)) return '—';
  const normalized = Math.abs(value) < 1e-9 ? 0 : value;
  const decimalStr = normalized.toFixed(2);
  if (!detectPiMultiple || Math.abs(normalized) < 1e-4) {
    return decimalStr;
  }

  const ratio = normalized / Math.PI;
  // Kiểm tra bội phân số p/q của π với mẫu số 1..15
  let bestMatch: { readonly err: number; readonly label: string } | null = null;
  for (let q = 1; q <= 15; q += 1) {
    const p = Math.round(ratio * q);
    if (p === 0 || Math.abs(p) > 120) continue;
    const err = Math.abs(ratio - p / q);
    if (err < 1.8e-3 && (!bestMatch || err < bestMatch.err)) {
      const g = gcd(p, q);
      const sp = p / g;
      const sq = q / g;
      const signStr = sp < 0 ? '−' : '';
      const ap = Math.abs(sp);
      let label: string;
      if (sq === 1) {
        label = ap === 1 ? `${signStr}π` : `${signStr}${ap}π`;
      } else {
        label = ap === 1 ? `${signStr}π/${sq}` : `${signStr}${ap}π/${sq}`;
      }
      bestMatch = { err, label };
    }
  }

  if (!bestMatch) {
    const sqrtCandidates: readonly { readonly k: number; readonly sym: string }[] = [
      { k: Math.SQRT2, sym: '√2π' },
      { k: Math.sqrt(3), sym: '√3π' },
      { k: Math.sqrt(5), sym: '√5π' },
    ];
    for (const c of sqrtCandidates) {
      if (Math.abs(Math.abs(ratio) - c.k) < 2e-3) {
        bestMatch = { err: 0, label: ratio < 0 ? `−${c.sym}` : c.sym };
        break;
      }
    }
  }

  return bestMatch ? `${decimalStr} (${bestMatch.label})` : decimalStr;
}

function formatTickNumber(v: number): string {
  if (Math.abs(v) < 1e-7) return '0';
  const piRatio = v / Math.PI;
  if (Math.abs(piRatio - Math.round(piRatio)) < 1e-3 && Math.abs(Math.round(piRatio)) <= 6) {
    const k = Math.round(piRatio);
    if (k === 1) return 'π';
    if (k === -1) return '−π';
    return `${k < 0 ? '−' : ''}${Math.abs(k)}π`;
  }
  const halfPi = v / (Math.PI / 2);
  if (
    Math.abs(halfPi - Math.round(halfPi)) < 1e-3 &&
    Math.abs(Math.round(halfPi)) % 2 === 1 &&
    Math.abs(Math.round(halfPi)) <= 7
  ) {
    const k = Math.round(halfPi);
    if (k === 1) return 'π/2';
    if (k === -1) return '−π/2';
    return `${k < 0 ? '−' : ''}${Math.abs(k)}π/2`;
  }
  const rounded = Math.round(v * 100) / 100;
  return Number.isInteger(rounded) ? `${rounded}` : `${rounded}`;
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.trim().replace('#', '');
  if (clean.length === 3) {
    const r = Number.parseInt(clean[0]! + clean[0]!, 16);
    const g = Number.parseInt(clean[1]! + clean[1]!, 16);
    const b = Number.parseInt(clean[2]! + clean[2]!, 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
  if (clean.length === 6) {
    const r = Number.parseInt(clean.slice(0, 2), 16);
    const g = Number.parseInt(clean.slice(2, 4), 16);
    const b = Number.parseInt(clean.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
  return `rgba(37, 99, 235, ${alpha})`;
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function drawArrowHead(
  ctx: CanvasRenderingContext2D,
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
  size = 6,
) {
  const angle = Math.atan2(toY - fromY, toX - fromX);
  ctx.beginPath();
  ctx.moveTo(toX, toY);
  ctx.lineTo(
    toX - size * Math.cos(angle - Math.PI / 6),
    toY - size * Math.sin(angle - Math.PI / 6),
  );
  ctx.lineTo(
    toX - size * Math.cos(angle + Math.PI / 6),
    toY - size * Math.sin(angle + Math.PI / 6),
  );
  ctx.closePath();
  ctx.fill();
}

interface Vec3 {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

function rotate3D(p: Vec3, yawDeg: number, pitchDeg: number): Vec3 {
  const yr = (yawDeg * Math.PI) / 180;
  const pr = (pitchDeg * Math.PI) / 180;
  const cosY = Math.cos(yr);
  const sinY = Math.sin(yr);
  const cosP = Math.cos(pr);
  const sinP = Math.sin(pr);

  const x1 = p.x * cosY + p.z * sinY;
  const z1 = -p.x * sinY + p.z * cosY;
  const y2 = p.y * cosP - z1 * sinP;
  const z2 = p.y * sinP + z1 * cosP;
  return { x: x1, y: y2, z: z2 };
}

function drawStatsOverlay(
  ctx: CanvasRenderingContext2D,
  boxX: number,
  boxY: number,
  boxW: number,
  boxH: number,
  lines: readonly string[],
  isDarkBoard: boolean,
) {
  if (lines.length === 0) return;
  ctx.save();
  ctx.font = '600 10.5px "JetBrains Mono", ui-monospace, monospace';
  let maxTextW = 0;
  for (const line of lines) {
    const m = ctx.measureText(line);
    if (m.width > maxTextW) maxTextW = m.width;
  }
  const padX = 8;
  const padY = 5;
  const lineH = 14;
  const pillW = Math.min(boxW - 16, Math.ceil(maxTextW + padX * 2));
  const pillH = lines.length * lineH + padY * 2 - 2;
  const px = boxX + 8;
  const py = boxY + boxH - pillH - 8;

  drawRoundedRectPath(ctx, px, py, pillW, pillH, 7);
  ctx.fillStyle = isDarkBoard ? 'rgba(15, 23, 42, 0.86)' : 'rgba(255, 255, 255, 0.90)';
  ctx.fill();
  ctx.strokeStyle = isDarkBoard ? 'rgba(148, 163, 184, 0.35)' : 'rgba(15, 23, 42, 0.14)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = isDarkBoard ? '#F1F5F9' : '#0F172A';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  lines.forEach((line, idx) => {
    ctx.fillText(line, px + padX, py + padY + idx * lineH, pillW - padX * 2);
  });
  ctx.restore();
}

function renderArea2DMode(
  ctx: CanvasRenderingContext2D,
  item: InkIntegralVisualItem,
  metrics: ComputedIntegralMetrics,
  plotX: number,
  plotY: number,
  plotW: number,
  plotH: number,
  isDarkBoard: boolean,
) {
  const { lo, hi, fFn, gFn, hasG } = metrics;
  if (!fFn || !gFn) return;

  const spanX = Math.max(0.4, hi - lo);
  let xMin = lo - spanX * 0.22;
  let xMax = hi + spanX * 0.22;
  if (xMin > 0 && xMin < spanX * 0.45) xMin = -spanX * 0.14;
  if (xMax < 0 && -xMax < spanX * 0.45) xMax = spanX * 0.14;

  // Lấy mẫu trên [xMin, xMax] để auto-fit trục Oy
  const sampleCount = 160;
  let yMin = 0;
  let yMax = 0;
  for (let i = 0; i <= sampleCount; i += 1) {
    const x = lo + (i / sampleCount) * (hi - lo);
    const fy = fFn(x);
    const gy = gFn(x);
    if (Number.isFinite(fy) && Math.abs(fy) < 1e4) {
      if (fy < yMin) yMin = fy;
      if (fy > yMax) yMax = fy;
    }
    if (hasG && Number.isFinite(gy) && Math.abs(gy) < 1e4) {
      if (gy < yMin) yMin = gy;
      if (gy > yMax) yMax = gy;
    }
  }
  const rawSpanY = Math.max(0.8, yMax - yMin);
  yMin -= rawSpanY * 0.22;
  yMax += rawSpanY * 0.26;
  if (yMax - yMin < 1e-3) {
    yMin = -2;
    yMax = 2;
  }

  const toPxX = (x: number) => plotX + ((x - xMin) / (xMax - xMin)) * plotW;
  const toPxY = (y: number) => plotY + plotH - ((y - yMin) / (yMax - yMin)) * plotH;

  // Lưới tọa độ mảnh
  const gridColor = isDarkBoard ? 'rgba(148, 163, 184, 0.14)' : 'rgba(15, 23, 42, 0.08)';
  const axisColor = isDarkBoard ? 'rgba(226, 232, 240, 0.72)' : 'rgba(15, 23, 42, 0.68)';
  const labelColor = isDarkBoard ? '#CBD5E1' : '#334155';

  const pickStep = (span: number) => {
    const approxPi = span / Math.PI;
    if (
      approxPi >= 1.4 &&
      approxPi <= 4.5 &&
      Math.abs(hi / Math.PI - Math.round(hi / Math.PI)) < 0.05
    ) {
      return Math.PI / 2;
    }
    const raw = span / 6;
    const pow10 = Math.pow(10, Math.floor(Math.log10(raw)));
    const norm = raw / pow10;
    if (norm < 1.5) return pow10;
    if (norm < 3.5) return 2 * pow10;
    if (norm < 7.5) return 5 * pow10;
    return 10 * pow10;
  };

  const stepX = pickStep(xMax - xMin);
  const stepY = pickStep(yMax - yMin);

  ctx.save();
  ctx.strokeStyle = gridColor;
  ctx.lineWidth = 1;
  for (let gx = Math.ceil(xMin / stepX) * stepX; gx <= xMax; gx += stepX) {
    const px = toPxX(gx);
    ctx.beginPath();
    ctx.moveTo(px, plotY);
    ctx.lineTo(px, plotY + plotH);
    ctx.stroke();
  }
  for (let gy = Math.ceil(yMin / stepY) * stepY; gy <= yMax; gy += stepY) {
    const py = toPxY(gy);
    ctx.beginPath();
    ctx.moveTo(plotX, py);
    ctx.lineTo(plotX + plotW, py);
    ctx.stroke();
  }

  // Tô miền diện tích giữa f(x) và g(x) phân biệt 2 màu cho f >= g và f < g
  const fillSteps = 140;
  const posColor = hexToRgba(item.color, isDarkBoard ? 0.34 : 0.24);
  const negColor = hexToRgba(item.secondaryColor ?? '#EA580C', isDarkBoard ? 0.34 : 0.24);

  const regionSamples: { readonly x: number; readonly f: number; readonly g: number }[] = [];
  for (let i = 0; i <= fillSteps; i += 1) {
    const x = lo + (i / fillSteps) * (hi - lo);
    const fv = fFn(x);
    const gv = gFn(x);
    if (Number.isFinite(fv) && Number.isFinite(gv)) {
      regionSamples.push({ x, f: fv, g: gv });
    }
  }

  for (let i = 0; i < regionSamples.length - 1; i += 1) {
    const s0 = regionSamples[i]!;
    const s1 = regionSamples[i + 1]!;
    const midDiff = (s0.f - s0.g + (s1.f - s1.g)) / 2;
    ctx.fillStyle = midDiff >= 0 ? posColor : negColor;
    ctx.beginPath();
    ctx.moveTo(toPxX(s0.x), toPxY(s0.f));
    ctx.lineTo(toPxX(s1.x), toPxY(s1.f));
    ctx.lineTo(toPxX(s1.x), toPxY(s1.g));
    ctx.lineTo(toPxX(s0.x), toPxY(s0.g));
    ctx.closePath();
    ctx.fill();
  }

  // Gạch sọc vi phân dx tùy chọn
  if (item.hatchDiff && regionSamples.length >= 2) {
    const hatchCount = 24;
    ctx.strokeStyle = hexToRgba(item.color, isDarkBoard ? 0.45 : 0.34);
    ctx.lineWidth = 1;
    for (let i = 1; i < hatchCount; i += 1) {
      const x = lo + (i / hatchCount) * (hi - lo);
      const fv = fFn(x);
      const gv = gFn(x);
      if (!Number.isFinite(fv) || !Number.isFinite(gv)) continue;
      const px = toPxX(x);
      ctx.beginPath();
      ctx.moveTo(px, toPxY(fv));
      ctx.lineTo(px, toPxY(gv));
      ctx.stroke();
    }
  }

  // Tổng Riemann (các cột hình chữ nhật)
  if (item.riemannEnabled) {
    const rCount = Math.max(4, Math.min(40, Math.round(item.riemannCount ?? 12)));
    const rule: IntegralRiemannRule = item.riemannRule ?? 'mid';
    const dx = (hi - lo) / rCount;
    for (let i = 0; i < rCount; i += 1) {
      const xL = lo + i * dx;
      const xR = xL + dx;
      const xSample = rule === 'left' ? xL : rule === 'right' ? xR : (xL + xR) / 2;
      const fv = fFn(xSample);
      const gv = gFn(xSample);
      if (!Number.isFinite(fv) || !Number.isFinite(gv)) continue;
      const pxL = toPxX(xL);
      const pxR = toPxX(xR);
      const pyF = toPxY(fv);
      const pyG = toPxY(gv);
      const rectTop = Math.min(pyF, pyG);
      const rectH = Math.abs(pyF - pyG);
      const isPos = fv >= gv;
      ctx.fillStyle = isPos
        ? hexToRgba(item.color, isDarkBoard ? 0.28 : 0.2)
        : hexToRgba(item.secondaryColor ?? '#EA580C', isDarkBoard ? 0.28 : 0.2);
      ctx.strokeStyle = isPos ? item.color : (item.secondaryColor ?? '#EA580C');
      ctx.lineWidth = 1.1;
      ctx.fillRect(pxL, rectTop, Math.max(1, pxR - pxL), rectH);
      ctx.strokeRect(pxL, rectTop, Math.max(1, pxR - pxL), rectH);

      // Chấm nhỏ đánh dấu điểm lấy mẫu trên f(x)
      ctx.fillStyle = isPos ? item.color : (item.secondaryColor ?? '#EA580C');
      ctx.beginPath();
      ctx.arc(toPxX(xSample), pyF, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Hệ trục tọa độ Ox, Oy
  const zeroY = toPxY(0);
  const zeroX = toPxX(0);
  ctx.strokeStyle = axisColor;
  ctx.fillStyle = axisColor;
  ctx.lineWidth = 1.3;
  if (zeroY >= plotY && zeroY <= plotY + plotH) {
    ctx.beginPath();
    ctx.moveTo(plotX, zeroY);
    ctx.lineTo(plotX + plotW - 3, zeroY);
    ctx.stroke();
    drawArrowHead(ctx, plotX, zeroY, plotX + plotW - 1, zeroY, 6);
    ctx.font = 'italic 600 11px Georgia, serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    ctx.fillText('x', plotX + plotW - 4, zeroY - 5);
  }
  if (zeroX >= plotX && zeroX <= plotX + plotW) {
    ctx.beginPath();
    ctx.moveTo(zeroX, plotY + plotH);
    ctx.lineTo(zeroX, plotY + 3);
    ctx.stroke();
    drawArrowHead(ctx, zeroX, plotY + plotH, zeroX, plotY + 1, 6);
    ctx.font = 'italic 600 11px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('y', zeroX + 6, plotY + 2);
  }

  // Đánh dấu cận x = a và x = b bằng nét đứt dọc
  const boundColor = isDarkBoard ? '#FBBF24' : '#B45309';
  for (const boundVal of [metrics.a, metrics.b]) {
    const bx = toPxX(boundVal);
    ctx.save();
    ctx.strokeStyle = boundColor;
    ctx.lineWidth = 1.25;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(bx, plotY + 6);
    ctx.lineTo(bx, plotY + plotH - 6);
    ctx.stroke();
    ctx.restore();

    const labelY =
      zeroY >= plotY + 14 && zeroY <= plotY + plotH - 18 ? zeroY + 12 : plotY + plotH - 12;
    ctx.font = '600 10px "JetBrains Mono", monospace';
    ctx.fillStyle = boundColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(formatTickNumber(boundVal), bx, labelY);
  }

  // Vẽ đường cong f(x) và g(x) mượt
  const drawCurve = (fn: (x: number) => number, strokeColor: string, dashed: boolean) => {
    ctx.save();
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 2.2;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    if (dashed) ctx.setLineDash([6, 4]);
    ctx.beginPath();
    let started = false;
    let prevY = 0;
    for (let i = 0; i <= 180; i += 1) {
      const x = xMin + (i / 180) * (xMax - xMin);
      const y = fn(x);
      if (!Number.isFinite(y) || y < yMin - rawSpanY * 2 || y > yMax + rawSpanY * 2) {
        started = false;
        continue;
      }
      const px = toPxX(x);
      const py = toPxY(y);
      if (!started || Math.abs(py - prevY) > plotH * 0.75) {
        ctx.moveTo(px, py);
        started = true;
      } else {
        ctx.lineTo(px, py);
      }
      prevY = py;
    }
    ctx.stroke();
    ctx.restore();
  };

  drawCurve(fFn, item.color, false);
  if (hasG) {
    drawCurve(gFn, item.secondaryColor ?? '#DC2626', true);
  }

  // Nhãn công thức đẹp f(x), g(x) ở góc trên phải
  ctx.font = '600 10.5px Georgia, serif';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'top';
  ctx.fillStyle = item.color;
  ctx.fillText(`f(x) = ${formatMathExpressionPretty(item.fExpr)}`, plotX + plotW - 8, plotY + 6);
  if (hasG) {
    ctx.fillStyle = item.secondaryColor ?? '#DC2626';
    ctx.fillText(`g(x) = ${formatMathExpressionPretty(item.gExpr)}`, plotX + plotW - 8, plotY + 21);
  }

  // Nhãn trục số nhẹ (không chồng cận)
  ctx.font = '500 9.5px "JetBrains Mono", monospace';
  ctx.fillStyle = labelColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  if (zeroY >= plotY + 12 && zeroY <= plotY + plotH - 16) {
    for (let gx = Math.ceil(xMin / stepX) * stepX; gx <= xMax; gx += stepX) {
      if (
        Math.abs(gx) < stepX * 0.2 ||
        Math.abs(gx - metrics.a) < stepX * 0.35 ||
        Math.abs(gx - metrics.b) < stepX * 0.35
      ) {
        continue;
      }
      const px = toPxX(gx);
      if (px > plotX + 16 && px < plotX + plotW - 18) {
        ctx.fillText(formatTickNumber(gx), px, zeroY + 4);
      }
    }
  }
  ctx.restore();
}

function renderRevolution3DMode(
  ctx: CanvasRenderingContext2D,
  item: InkIntegralVisualItem,
  metrics: ComputedIntegralMetrics,
  plotX: number,
  plotY: number,
  plotW: number,
  plotH: number,
  isDarkBoard: boolean,
) {
  const { lo, hi, fFn, gFn, hasG } = metrics;
  if (!fFn || !gFn) return;

  const axis: IntegralRevolutionAxis = item.revolutionAxis ?? 'ox';
  const yaw = item.yaw ?? 30;
  const pitch = item.pitch ?? 22;
  const sweepDeg = Math.max(0, Math.min(360, item.sweepAngle ?? 300));
  const sweepRad = (sweepDeg * Math.PI) / 180;

  // Lấy mẫu bán kính và biên độ 3D để chuẩn hóa vừa khít hộp
  const uSamples = 36;
  const xs: number[] = [];
  const fs: number[] = [];
  const gs: number[] = [];
  let maxRadius = 0.25;
  let minYVal = 0;
  let maxYVal = 0;

  for (let i = 0; i <= uSamples; i += 1) {
    const x = lo + (i / uSamples) * (hi - lo);
    const fv = fFn(x);
    const gv = gFn(x);
    const safeF = Number.isFinite(fv) ? Math.max(-50, Math.min(50, fv)) : 0;
    const safeG = Number.isFinite(gv) ? Math.max(-50, Math.min(50, gv)) : 0;
    xs.push(x);
    fs.push(safeF);
    gs.push(safeG);
    if (axis === 'ox') {
      maxRadius = Math.max(maxRadius, Math.abs(safeF), hasG ? Math.abs(safeG) : 0);
    } else {
      maxRadius = Math.max(maxRadius, Math.abs(x));
      minYVal = Math.min(minYVal, safeF, hasG ? safeG : 0);
      maxYVal = Math.max(maxYVal, safeF, hasG ? safeG : 0);
    }
  }

  const centerX = axis === 'ox' ? (lo + hi) / 2 : 0;
  const centerY = axis === 'ox' ? 0 : (minYVal + maxYVal) / 2;
  const worldSpanX = axis === 'ox' ? Math.max(0.5, hi - lo) : Math.max(0.5, maxRadius * 2);
  const worldSpanY =
    axis === 'ox' ? Math.max(0.5, maxRadius * 2) : Math.max(0.5, maxYVal - minYVal);
  const worldExtent = Math.max(worldSpanX, worldSpanY, maxRadius * 2) * 1.15;
  const scale = (Math.min(plotW, plotH) * 0.78) / Math.max(0.5, worldExtent);
  const cx = plotX + plotW / 2;
  const cy = plotY + plotH * 0.46;

  const project = (p: Vec3) => {
    const shifted: Vec3 = { x: p.x - centerX, y: p.y - centerY, z: p.z };
    const r = rotate3D(shifted, yaw, pitch);
    const persp = 1 / (1 - r.z / Math.max(4, worldExtent * 4.5));
    return {
      px: cx + r.x * scale * persp,
      py: cy - r.y * scale * persp,
      depth: r.z,
    };
  };

  const toPoint = (xVal: number, yVal: number, theta: number): Vec3 => {
    if (axis === 'ox') {
      return { x: xVal, y: yVal * Math.cos(theta), z: yVal * Math.sin(theta) };
    }
    return { x: xVal * Math.cos(theta), y: yVal, z: xVal * Math.sin(theta) };
  };

  ctx.save();

  // Vẽ trục tọa độ 3D (trục quay in đậm nét hơn)
  const axisLen = worldExtent * 0.62;
  const drawAxis3D = (from: Vec3, to: Vec3, label: string, primary: boolean) => {
    const p0 = project(from);
    const p1 = project(to);
    ctx.save();
    ctx.strokeStyle = primary
      ? isDarkBoard
        ? '#F8FAFC'
        : '#0F172A'
      : isDarkBoard
        ? 'rgba(148, 163, 184, 0.42)'
        : 'rgba(15, 23, 42, 0.28)';
    ctx.fillStyle = ctx.strokeStyle;
    ctx.lineWidth = primary ? 1.5 : 1;
    if (!primary) ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(p0.px, p0.py);
    ctx.lineTo(p1.px, p1.py);
    ctx.stroke();
    ctx.setLineDash([]);
    drawArrowHead(ctx, p0.px, p0.py, p1.px, p1.py, primary ? 6 : 4.5);
    ctx.font = 'italic 600 11px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, p1.px + 4, p1.py);
    ctx.restore();
  };

  drawAxis3D(
    { x: centerX - axisLen, y: 0, z: 0 },
    { x: centerX + axisLen, y: 0, z: 0 },
    'x',
    axis === 'ox',
  );
  drawAxis3D(
    { x: 0, y: centerY - axisLen * 0.72, z: 0 },
    { x: 0, y: centerY + axisLen * 0.82, z: 0 },
    'y',
    axis === 'oy',
  );
  drawAxis3D({ x: 0, y: 0, z: -axisLen * 0.6 }, { x: 0, y: 0, z: axisLen * 0.6 }, 'z', false);

  // Vẽ mặt tròn xoay bằng các dải tứ giác sắp xếp độ sâu (Painter's algorithm)
  const thetaSegs = Math.max(6, Math.round((sweepDeg / 360) * 28));
  interface QuadFace {
    readonly pts: readonly { readonly px: number; readonly py: number }[];
    readonly depth: number;
    readonly fill: string;
  }
  const quads: QuadFace[] = [];

  const addSurfaceMesh = (vals: readonly number[], baseColor: string, alphaBoost: number) => {
    if (sweepDeg < 2) return;
    for (let i = 0; i < uSamples; i += 2) {
      const iNext = Math.min(uSamples, i + 2);
      for (let j = 0; j < thetaSegs; j += 1) {
        const t0 = (j / thetaSegs) * sweepRad;
        const t1 = ((j + 1) / thetaSegs) * sweepRad;
        const p00 = project(toPoint(xs[i]!, vals[i]!, t0));
        const p10 = project(toPoint(xs[iNext]!, vals[iNext]!, t0));
        const p11 = project(toPoint(xs[iNext]!, vals[iNext]!, t1));
        const p01 = project(toPoint(xs[i]!, vals[i]!, t1));
        const avgDepth = (p00.depth + p10.depth + p11.depth + p01.depth) / 4;
        const light = 0.55 + 0.45 * Math.cos((t0 + t1) / 2 - 0.6);
        const alpha = Math.max(0.06, Math.min(0.42, alphaBoost * light));
        quads.push({
          pts: [p00, p10, p11, p01],
          depth: avgDepth,
          fill: hexToRgba(baseColor, alpha),
        });
      }
    }
  };

  addSurfaceMesh(fs, item.color, isDarkBoard ? 0.34 : 0.25);
  if (hasG) {
    addSurfaceMesh(gs, item.secondaryColor ?? '#0891B2', isDarkBoard ? 0.28 : 0.2);
  }

  quads.sort((q1, q2) => q1.depth - q2.depth);
  for (const q of quads) {
    ctx.fillStyle = q.fill;
    ctx.beginPath();
    ctx.moveTo(q.pts[0]!.px, q.pts[0]!.py);
    ctx.lineTo(q.pts[1]!.px, q.pts[1]!.py);
    ctx.lineTo(q.pts[2]!.px, q.pts[2]!.py);
    ctx.lineTo(q.pts[3]!.px, q.pts[3]!.py);
    ctx.closePath();
    ctx.fill();
  }

  // Vẽ các vòng vĩ tuyến (phân biệt nét liền phía trước / nét đứt phía sau)
  const drawLatitudeRing = (xVal: number, yVal: number, ringColor: string, lineWidth: number) => {
    if (sweepDeg < 2) return;
    const ringSteps = Math.max(12, Math.round((sweepDeg / 360) * 44));
    for (let j = 0; j < ringSteps; j += 1) {
      const t0 = (j / ringSteps) * sweepRad;
      const t1 = ((j + 1) / ringSteps) * sweepRad;
      const p0 = project(toPoint(xVal, yVal, t0));
      const p1 = project(toPoint(xVal, yVal, t1));
      const isBack = (p0.depth + p1.depth) / 2 < 0;
      ctx.save();
      ctx.strokeStyle = ringColor;
      ctx.lineWidth = lineWidth;
      if (isBack) {
        ctx.setLineDash([3.5, 3]);
        ctx.globalAlpha = 0.55;
      }
      ctx.beginPath();
      ctx.moveTo(p0.px, p0.py);
      ctx.lineTo(p1.px, p1.py);
      ctx.stroke();
      ctx.restore();
    }
  };

  const ringIndices = [0, Math.round(uSamples * 0.33), Math.round(uSamples * 0.66), uSamples];
  for (const idx of ringIndices) {
    const isEnd = idx === 0 || idx === uSamples;
    drawLatitudeRing(xs[idx]!, fs[idx]!, item.color, isEnd ? 1.7 : 1.0);
    if (hasG) {
      drawLatitudeRing(xs[idx]!, gs[idx]!, item.secondaryColor ?? '#0891B2', isEnd ? 1.4 : 0.85);
    }
  }

  // Đường sinh bao ngoài (meridians) tại 0°, 90°, 180°, 270° trong phạm vi sweepAngle
  const meridianAngles = [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2].filter(
    (ang) => ang <= sweepRad + 1e-4,
  );
  if (sweepDeg > 3 && sweepDeg < 358) {
    meridianAngles.push(sweepRad);
  }
  for (const ang of meridianAngles) {
    const isBoundary = Math.abs(ang) < 1e-3 || Math.abs(ang - sweepRad) < 1e-3;
    ctx.save();
    ctx.strokeStyle = item.color;
    ctx.lineWidth = isBoundary ? 2.0 : 1.0;
    ctx.globalAlpha = isBoundary ? 0.95 : 0.45;
    ctx.beginPath();
    for (let i = 0; i <= uSamples; i += 1) {
      const p = project(toPoint(xs[i]!, fs[i]!, ang));
      if (i === 0) ctx.moveTo(p.px, p.py);
      else ctx.lineTo(p.px, p.py);
    }
    ctx.stroke();
    if (hasG) {
      ctx.strokeStyle = item.secondaryColor ?? '#0891B2';
      ctx.beginPath();
      for (let i = 0; i <= uSamples; i += 1) {
        const p = project(toPoint(xs[i]!, gs[i]!, ang));
        if (i === 0) ctx.moveTo(p.px, p.py);
        else ctx.lineTo(p.px, p.py);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  // Tô mặt cắt mở đầu (θ = 0°) và cuối (θ = sweepAngle) khi mở góc < 358°
  const drawProfileCut = (theta: number) => {
    ctx.save();
    ctx.fillStyle = hexToRgba(item.color, isDarkBoard ? 0.36 : 0.28);
    ctx.strokeStyle = item.color;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i <= uSamples; i += 1) {
      const p = project(toPoint(xs[i]!, fs[i]!, theta));
      if (i === 0) ctx.moveTo(p.px, p.py);
      else ctx.lineTo(p.px, p.py);
    }
    for (let i = uSamples; i >= 0; i -= 1) {
      const p = project(toPoint(xs[i]!, hasG ? gs[i]! : 0, theta));
      ctx.lineTo(p.px, p.py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  };
  if (sweepDeg < 358) {
    drawProfileCut(0);
    if (sweepDeg > 6) drawProfileCut(sweepRad);
  }

  // Lát cắt vi phân động (đĩa / vành khăn cho Ox, ống trụ cho Oy) tại x0 = lo + sliceT * (hi - lo)
  if (item.sliceEnabled !== false) {
    const t = Math.max(0.04, Math.min(0.96, item.sliceT ?? 0.55));
    const x0 = lo + t * (hi - lo);
    const f0 = fFn(x0);
    const g0 = gFn(x0);
    const sliceAccent = '#EA580C';
    if (Number.isFinite(f0) && Number.isFinite(g0)) {
      ctx.save();
      if (axis === 'ox') {
        const outerR = Math.max(Math.abs(f0), hasG ? Math.abs(g0) : 0);
        const innerR = hasG ? Math.min(Math.abs(f0), Math.abs(g0)) : 0;
        const steps = 40;
        const maxTheta = sweepDeg < 15 ? Math.PI * 2 : sweepRad;
        ctx.fillStyle = 'rgba(234, 88, 12, 0.30)';
        ctx.strokeStyle = sliceAccent;
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let k = 0; k <= steps; k += 1) {
          const ang = (k / steps) * maxTheta;
          const p = project(toPoint(x0, outerR, ang));
          if (k === 0) ctx.moveTo(p.px, p.py);
          else ctx.lineTo(p.px, p.py);
        }
        if (innerR > 1e-3) {
          for (let k = steps; k >= 0; k -= 1) {
            const ang = (k / steps) * maxTheta;
            const p = project(toPoint(x0, innerR, ang));
            ctx.lineTo(p.px, p.py);
          }
        } else if (maxTheta < Math.PI * 2 - 0.05) {
          const pc = project({ x: x0, y: 0, z: 0 });
          ctx.lineTo(pc.px, pc.py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Bán kính R(x0) & nhãn x0
        const pCenter = project({ x: x0, y: 0, z: 0 });
        const pRim = project(toPoint(x0, outerR, 0));
        ctx.strokeStyle = '#DC2626';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(pCenter.px, pCenter.py);
        ctx.lineTo(pRim.px, pRim.py);
        ctx.stroke();

        ctx.fillStyle = '#DC2626';
        ctx.beginPath();
        ctx.arc(pCenter.px, pCenter.py, 2.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = '600 10px "JetBrains Mono", monospace';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(`R=${outerR.toFixed(2)}`, pRim.px + 5, pRim.py);
        ctx.fillStyle = isDarkBoard ? '#FDBA74' : '#C2410C';
        ctx.fillText(`x₀=${formatTickNumber(x0)}`, pCenter.px + 4, pCenter.py + 12);
      } else {
        // Ống trụ vi phân quanh Oy
        const yBot = Math.min(f0, hasG ? g0 : 0);
        const yTop = Math.max(f0, hasG ? g0 : 0);
        const steps = 32;
        const maxTheta = sweepDeg < 15 ? Math.PI * 2 : sweepRad;
        for (let k = 0; k < steps; k += 1) {
          const a0 = (k / steps) * maxTheta;
          const a1 = ((k + 1) / steps) * maxTheta;
          const b0 = project(toPoint(x0, yBot, a0));
          const b1 = project(toPoint(x0, yBot, a1));
          const t1 = project(toPoint(x0, yTop, a1));
          const t0 = project(toPoint(x0, yTop, a0));
          ctx.fillStyle = 'rgba(234, 88, 12, 0.28)';
          ctx.beginPath();
          ctx.moveTo(b0.px, b0.py);
          ctx.lineTo(b1.px, b1.py);
          ctx.lineTo(t1.px, t1.py);
          ctx.lineTo(t0.px, t0.py);
          ctx.closePath();
          ctx.fill();
        }
        drawLatitudeRing(x0, yTop, sliceAccent, 1.8);
        drawLatitudeRing(x0, yBot, sliceAccent, 1.8);
        const pTop0 = project(toPoint(x0, yTop, 0));
        ctx.fillStyle = '#DC2626';
        ctx.font = '600 10px "JetBrains Mono", monospace';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'bottom';
        ctx.fillText(`x₀=${formatTickNumber(x0)}`, pTop0.px + 5, pTop0.py - 2);
      }
      ctx.restore();
    }
  }

  ctx.restore();
}

function renderCrossSection3DMode(
  ctx: CanvasRenderingContext2D,
  item: InkIntegralVisualItem,
  metrics: ComputedIntegralMetrics,
  plotX: number,
  plotY: number,
  plotW: number,
  plotH: number,
  isDarkBoard: boolean,
) {
  const { lo, hi, fFn, gFn, hasG } = metrics;
  if (!fFn || !gFn) return;

  const shape: IntegralCrossSectionShape = item.crossSectionShape ?? 'square';
  const sliceCount = Math.max(6, Math.min(24, Math.round(item.sliceCount ?? 12)));
  const yaw = item.yaw ?? 38;
  const pitch = item.pitch ?? 28;

  // Khảo sát biên độ đáy (x, y) và chiều cao thiết diện z
  let yMin = 0;
  let yMax = 0;
  let maxZ = 0.5;
  const sampleN = 48;
  for (let i = 0; i <= sampleN; i += 1) {
    const x = lo + (i / sampleN) * (hi - lo);
    const fv = fFn(x);
    const gv = gFn(x);
    const sf = Number.isFinite(fv) ? fv : 0;
    const sg = Number.isFinite(gv) ? gv : 0;
    yMin = Math.min(yMin, sf, hasG ? sg : 0);
    yMax = Math.max(yMax, sf, hasG ? sg : 0);
    const w = Math.abs(sf - sg);
    const h = shape === 'square' ? w : shape === 'equilateral' ? (w * Math.sqrt(3)) / 2 : w * 0.5;
    if (h > maxZ) maxZ = h;
  }

  const centerX = (lo + hi) / 2;
  const centerY = (yMin + yMax) / 2;
  const centerZ = maxZ * 0.32;
  const worldExtent = Math.max(hi - lo, yMax - yMin, maxZ * 1.4, 1) * 1.25;
  const scale = (Math.min(plotW, plotH) * 0.78) / worldExtent;
  const cx = plotX + plotW / 2;
  const cy = plotY + plotH * 0.52;

  // Quy ước: đáy nằm trên mặt phẳng ngang (X, Z_screen = Y_math), chiều cao thiết diện hướng lên trên (Y_screen = Z_math)
  const project = (mx: number, my: number, mz: number) => {
    const r = rotate3D({ x: mx - centerX, y: mz - centerZ, z: my - centerY }, yaw, pitch);
    const persp = 1 / (1 - r.z / Math.max(4, worldExtent * 4.8));
    return {
      px: cx + r.x * scale * persp,
      py: cy - r.y * scale * persp,
      depth: r.z,
    };
  };

  ctx.save();

  // 1. Vẽ mặt phẳng đáy Oxy nghiêng + tô miền đáy giữa f(x) và g(x)
  const padX = (hi - lo) * 0.16;
  const padY = Math.max(0.4, (yMax - yMin) * 0.22);
  const baseCorners = [
    project(lo - padX, yMin - padY, 0),
    project(hi + padX, yMin - padY, 0),
    project(hi + padX, yMax + padY, 0),
    project(lo - padX, yMax + padY, 0),
  ];
  ctx.fillStyle = isDarkBoard ? 'rgba(30, 41, 59, 0.55)' : 'rgba(241, 245, 249, 0.8)';
  ctx.strokeStyle = isDarkBoard ? 'rgba(148, 163, 184, 0.25)' : 'rgba(15, 23, 42, 0.15)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  baseCorners.forEach((pt, idx) => {
    if (idx === 0) ctx.moveTo(pt.px, pt.py);
    else ctx.lineTo(pt.px, pt.py);
  });
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Trục Ox và Oy trên mặt đáy
  const ox0 = project(lo - padX, 0, 0);
  const ox1 = project(hi + padX, 0, 0);
  ctx.strokeStyle = isDarkBoard ? 'rgba(226, 232, 240, 0.55)' : 'rgba(15, 23, 42, 0.45)';
  ctx.fillStyle = ctx.strokeStyle;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(ox0.px, ox0.py);
  ctx.lineTo(ox1.px, ox1.py);
  ctx.stroke();
  drawArrowHead(ctx, ox0.px, ox0.py, ox1.px, ox1.py, 5);
  ctx.font = 'italic 600 10.5px Georgia, serif';
  ctx.fillText('x', ox1.px + 4, ox1.py);

  // Vẽ đường biên f(x) và g(x) trên đáy z = 0
  ctx.fillStyle = hexToRgba(item.color, isDarkBoard ? 0.18 : 0.12);
  ctx.beginPath();
  for (let i = 0; i <= sampleN; i += 1) {
    const x = lo + (i / sampleN) * (hi - lo);
    const fv = fFn(x);
    const p = project(x, Number.isFinite(fv) ? fv : 0, 0);
    if (i === 0) ctx.moveTo(p.px, p.py);
    else ctx.lineTo(p.px, p.py);
  }
  for (let i = sampleN; i >= 0; i -= 1) {
    const x = lo + (i / sampleN) * (hi - lo);
    const gv = gFn(x);
    const p = project(x, Number.isFinite(gv) ? gv : 0, 0);
    ctx.lineTo(p.px, p.py);
  }
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = item.color;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let i = 0; i <= sampleN; i += 1) {
    const x = lo + (i / sampleN) * (hi - lo);
    const fv = fFn(x);
    const p = project(x, Number.isFinite(fv) ? fv : 0, 0);
    if (i === 0) ctx.moveTo(p.px, p.py);
    else ctx.lineTo(p.px, p.py);
  }
  ctx.stroke();

  if (hasG) {
    ctx.strokeStyle = item.secondaryColor ?? '#0891B2';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let i = 0; i <= sampleN; i += 1) {
      const x = lo + (i / sampleN) * (hi - lo);
      const gv = gFn(x);
      const p = project(x, Number.isFinite(gv) ? gv : 0, 0);
      if (i === 0) ctx.moveTo(p.px, p.py);
      else ctx.lineTo(p.px, p.py);
    }
    ctx.stroke();
  }

  // 2. Dựng danh sách thiết diện đứng vuông góc Ox và sắp xếp theo độ sâu
  const targetT = Math.max(0.05, Math.min(0.95, item.sliceT ?? 0.56));
  const highlightIdx = Math.max(
    0,
    Math.min(sliceCount - 1, Math.round(targetT * (sliceCount - 1))),
  );

  interface SlicePoly {
    readonly pts: readonly { readonly px: number; readonly py: number }[];
    readonly depth: number;
    readonly isFeatured: boolean;
    readonly xVal: number;
    readonly topPt: { readonly px: number; readonly py: number };
  }

  const slices: SlicePoly[] = [];
  for (let i = 0; i < sliceCount; i += 1) {
    const t = (i + 0.5) / sliceCount;
    const x = lo + t * (hi - lo);
    const fv = fFn(x);
    const gv = gFn(x);
    if (!Number.isFinite(fv) || !Number.isFinite(gv)) continue;
    const y1 = Math.min(fv, gv);
    const y2 = Math.max(fv, gv);
    const w = y2 - y1;
    if (w < 1e-4) continue;

    const poly3D: { readonly mx: number; readonly my: number; readonly mz: number }[] = [];
    if (shape === 'square') {
      poly3D.push(
        { mx: x, my: y1, mz: 0 },
        { mx: x, my: y2, mz: 0 },
        { mx: x, my: y2, mz: w },
        { mx: x, my: y1, mz: w },
      );
    } else if (shape === 'rect-half') {
      const h = w * 0.5;
      poly3D.push(
        { mx: x, my: y1, mz: 0 },
        { mx: x, my: y2, mz: 0 },
        { mx: x, my: y2, mz: h },
        { mx: x, my: y1, mz: h },
      );
    } else if (shape === 'equilateral') {
      const h = (w * Math.sqrt(3)) / 2;
      poly3D.push(
        { mx: x, my: y1, mz: 0 },
        { mx: x, my: y2, mz: 0 },
        { mx: x, my: (y1 + y2) / 2, mz: h },
      );
    } else {
      // semicircle
      const r = w / 2;
      const ym = (y1 + y2) / 2;
      const arcSteps = 14;
      for (let k = 0; k <= arcSteps; k += 1) {
        const ang = (k / arcSteps) * Math.PI;
        poly3D.push({ mx: x, my: ym - r * Math.cos(ang), mz: r * Math.sin(ang) });
      }
    }

    const projected = poly3D.map((pt) => project(pt.mx, pt.my, pt.mz));
    const avgDepth = projected.reduce((acc, p) => acc + p.depth, 0) / projected.length;
    const topPt = projected.reduce((best, p) => (p.py < best.py ? p : best), projected[0]!);
    slices.push({
      pts: projected,
      depth: avgDepth,
      isFeatured: item.sliceEnabled !== false && i === highlightIdx,
      xVal: x,
      topPt,
    });
  }

  slices.sort((a, b) => a.depth - b.depth);
  for (const sl of slices) {
    ctx.beginPath();
    sl.pts.forEach((pt, idx) => {
      if (idx === 0) ctx.moveTo(pt.px, pt.py);
      else ctx.lineTo(pt.px, pt.py);
    });
    ctx.closePath();
    if (sl.isFeatured) {
      ctx.fillStyle = 'rgba(234, 88, 12, 0.42)';
      ctx.strokeStyle = '#DC2626';
      ctx.lineWidth = 2;
    } else {
      ctx.fillStyle = hexToRgba(item.color, isDarkBoard ? 0.28 : 0.22);
      ctx.strokeStyle = hexToRgba(item.color, isDarkBoard ? 0.85 : 0.72);
      ctx.lineWidth = 1.15;
    }
    ctx.fill();
    ctx.stroke();

    if (sl.isFeatured) {
      ctx.fillStyle = '#DC2626';
      ctx.font = '600 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(`S(${formatTickNumber(sl.xVal)})`, sl.topPt.px, sl.topPt.py - 4);
    }
  }

  ctx.restore();
}

/**
 * Vẽ hoàn chỉnh đối tượng Ứng dụng Tích phân lên Canvas (dùng chung cho Live Canvas, Preview Popover và Xuất PDF).
 */
export function renderIntegralVisual(
  ctx: CanvasRenderingContext2D,
  item: InkIntegralVisualItem,
  isDarkBoard = false,
): void {
  const { x, y, width, height } = item;
  if (width < 20 || height < 20) return;

  const metrics = computeIntegralMetrics(item);

  ctx.save();
  // Khung thẻ sạch có bo góc & nền tương thích Sáng / Bảng tối
  drawRoundedRectPath(ctx, x, y, width, height, 10);
  ctx.fillStyle = isDarkBoard ? '#161D29' : '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = isDarkBoard ? 'rgba(148, 163, 184, 0.30)' : 'rgba(15, 23, 42, 0.14)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.clip();

  // Dải tiêu đề mảnh ở mép trên
  const headerH = 24;
  ctx.fillStyle = isDarkBoard ? 'rgba(30, 41, 59, 0.72)' : 'rgba(248, 250, 252, 0.92)';
  ctx.fillRect(x, y, width, headerH);
  ctx.strokeStyle = isDarkBoard ? 'rgba(148, 163, 184, 0.18)' : 'rgba(15, 23, 42, 0.08)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x, y + headerH);
  ctx.lineTo(x + width, y + headerH);
  ctx.stroke();

  const modeBadge: Record<IntegralVisualMode, string> = {
    'area-2d': 'Diện tích phẳng 2D',
    'revolution-3d':
      (item.revolutionAxis ?? 'ox') === 'oy' ? 'Tròn xoay quanh Oy' : 'Tròn xoay quanh Ox',
    'cross-section-3d': `Thiết diện ${getCrossSectionMeta(item.crossSectionShape ?? 'square').label}`,
  };

  ctx.font = '600 10.5px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = isDarkBoard ? '#E2E8F0' : '#0F172A';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(modeBadge[item.mode], x + 10, y + headerH / 2);

  ctx.font = '500 10px "JetBrains Mono", monospace';
  ctx.fillStyle = isDarkBoard ? '#94A3B8' : '#64748B';
  ctx.textAlign = 'right';
  ctx.fillText(
    `[${formatMathExpressionPretty(item.aExpr)}; ${formatMathExpressionPretty(item.bExpr)}]`,
    x + width - 10,
    y + headerH / 2,
  );

  const plotX = x + 6;
  const plotY = y + headerH + 4;
  const plotW = width - 12;
  const plotH = height - headerH - 8;

  if (!metrics.ok) {
    ctx.fillStyle = isDarkBoard ? '#FCA5A5' : '#DC2626';
    ctx.font = '500 11.5px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(metrics.error ?? 'Biểu thức không hợp lệ', x + width / 2, y + height / 2);
    ctx.restore();
    return;
  }

  if (item.mode === 'area-2d') {
    renderArea2DMode(ctx, item, metrics, plotX, plotY, plotW, plotH, isDarkBoard);
  } else if (item.mode === 'revolution-3d') {
    renderRevolution3DMode(ctx, item, metrics, plotX, plotY, plotW, plotH, isDarkBoard);
  } else {
    renderCrossSection3DMode(ctx, item, metrics, plotX, plotY, plotW, plotH, isDarkBoard);
  }

  if (item.showStats) {
    const statLines: string[] = [];
    if (item.mode === 'area-2d') {
      statLines.push(`S = ∫|f−g|dx ≈ ${formatIntegralValue(metrics.area, true)}`);
      if (
        metrics.signedIntegral !== null &&
        metrics.area !== null &&
        Math.abs(metrics.signedIntegral - metrics.area) > 0.02
      ) {
        statLines.push(`I = ∫(f−g)dx ≈ ${formatIntegralValue(metrics.signedIntegral, true)}`);
      }
      if (item.riemannEnabled && metrics.riemannSum !== null) {
        statLines.push(
          `Rₙ (n=${item.riemannCount ?? 12}) ≈ ${formatIntegralValue(metrics.riemannSum, false)}`,
        );
      }
    } else if (item.mode === 'revolution-3d') {
      if ((item.revolutionAxis ?? 'ox') === 'oy') {
        statLines.push(
          metrics.volumeOy !== null
            ? `Vy = 2π∫x|f−g|dx ≈ ${formatIntegralValue(metrics.volumeOy, true)}`
            : 'Vy: yêu cầu 0 ≤ a < b',
        );
      } else {
        statLines.push(`Vx = π∫|f²−g²|dx ≈ ${formatIntegralValue(metrics.volumeOx, true)}`);
        if (!metrics.hasG && metrics.surfaceAreaOx !== null) {
          statLines.push(
            `Sxq = 2π∫|f|√(1+f'²)dx ≈ ${formatIntegralValue(metrics.surfaceAreaOx, true)}`,
          );
        }
      }
    } else {
      const meta = getCrossSectionMeta(item.crossSectionShape ?? 'square');
      statLines.push(
        `V = ∫${meta.formulaShort}dx ≈ ${formatIntegralValue(metrics.crossSectionVolume, true)}`,
      );
    }
    drawStatsOverlay(ctx, x, y, width, height, statLines, isDarkBoard);
  }

  ctx.restore();
}
