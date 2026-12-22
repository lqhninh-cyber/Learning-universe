export interface ViewportTransform {
  readonly zoom: number;
  readonly panX: number;
  readonly panY: number;
}

export interface ZoomLimits {
  readonly minZoom?: number;
  readonly maxZoom?: number;
}

export interface WheelZoomInput {
  readonly deltaY: number;
  readonly deltaMode?: number;
  readonly ctrlKey: boolean;
  readonly pageHeight?: number;
}

export interface ScreenPoint2D {
  readonly x: number;
  readonly y: number;
}

export interface PinchPanResult extends ViewportTransform {
  readonly midpoint: ScreenPoint2D;
  readonly deltaMidX: number;
  readonly deltaMidY: number;
  readonly scaleRatio: number;
}

export const DEFAULT_MIN_ZOOM = 0.35;
export const DEFAULT_MAX_ZOOM = 3.0;
export const TOUCHPAD_ZOOM_SENSITIVITY = 0.0025;
export const MOUSE_WHEEL_ZOOM_SENSITIVITY = 0.0012;

export function clampZoomValue(
  zoom: number,
  minZoom = DEFAULT_MIN_ZOOM,
  maxZoom = DEFAULT_MAX_ZOOM,
): number {
  if (!Number.isFinite(zoom)) return 1;
  return Math.min(maxZoom, Math.max(minZoom, zoom));
}

/**
 * Chuẩn hóa `WheelEvent.deltaY` theo `deltaMode` (0 = pixel, 1 = line, 2 = page).
 */
export function normalizeWheelDeltaY(
  deltaY: number,
  deltaMode = 0,
  pageHeight = 800,
): number {
  if (!Number.isFinite(deltaY)) return 0;
  if (deltaMode === 1) return deltaY * 16;
  if (deltaMode === 2) return deltaY * Math.max(100, pageHeight);
  return deltaY;
}

/**
 * Tính tỉ lệ Zoom mới từ sự kiện `wheel`:
 * - Windows Precision Touchpad 2 ngón (`ctrlKey === true`): hàm mũ mượt
 *   `clamp(zoom * Math.exp(-deltaY * 0.0025), minZoom, maxZoom)`.
 * - Chuột lăn thường (`ctrlKey === false`): chuẩn hóa `deltaMode` với bước dịu hơn.
 */
export function computeWheelZoom(
  currentZoom: number,
  wheel: WheelZoomInput,
  limits: ZoomLimits = {},
): number {
  const minZoom = limits.minZoom ?? DEFAULT_MIN_ZOOM;
  const maxZoom = limits.maxZoom ?? DEFAULT_MAX_ZOOM;
  const deltaMode = wheel.deltaMode ?? 0;

  if (wheel.ctrlKey) {
    const effectiveDelta =
      deltaMode === 0
        ? wheel.deltaY
        : normalizeWheelDeltaY(wheel.deltaY, deltaMode, wheel.pageHeight);
    const next = currentZoom * Math.exp(-effectiveDelta * TOUCHPAD_ZOOM_SENSITIVITY);
    return clampZoomValue(next, minZoom, maxZoom);
  }

  const normalized = normalizeWheelDeltaY(wheel.deltaY, deltaMode, wheel.pageHeight);
  const clampedDelta = Math.min(240, Math.max(-240, normalized));
  const next = currentZoom * Math.exp(-clampedDelta * MOUSE_WHEEL_ZOOM_SENSITIVITY);
  return clampZoomValue(next, minZoom, maxZoom);
}

/**
 * Quy đổi tọa độ màn hình (trong khung viewport) sang tọa độ thế giới (world point).
 */
export function screenToWorldPoint(
  screenPoint: ScreenPoint2D,
  transform: ViewportTransform,
): ScreenPoint2D {
  const safeZoom = Math.max(1e-4, transform.zoom);
  return {
    x: (screenPoint.x - transform.panX) / safeZoom,
    y: (screenPoint.y - transform.panY) / safeZoom,
  };
}

/**
 * Tính `(panX, panY)` mới sau khi đổi `zoom` sao cho tọa độ thế giới (world point)
 * ngay dưới con trỏ `(cursorX, cursorY)` đứng yên tuyệt đối.
 */
export function computeAnchoredZoomTransform(
  current: ViewportTransform,
  nextZoomRaw: number,
  anchorScreen: ScreenPoint2D,
  limits: ZoomLimits = {},
): ViewportTransform {
  const minZoom = limits.minZoom ?? DEFAULT_MIN_ZOOM;
  const maxZoom = limits.maxZoom ?? DEFAULT_MAX_ZOOM;
  const nextZoom = clampZoomValue(nextZoomRaw, minZoom, maxZoom);

  const world = screenToWorldPoint(anchorScreen, current);
  return {
    zoom: nextZoom,
    panX: anchorScreen.x - world.x * nextZoom,
    panY: anchorScreen.y - world.y * nextZoom,
  };
}

/**
 * Tính tọa độ `scrollLeft` / `scrollTop` mới cho khung cuộn (scroll viewport)
 * để điểm thế giới `(worldX, worldY)` dưới con trỏ `(clientX, clientY)` đứng yên sau khi đổi zoom.
 */
export function computeAnchoredScrollPosition(params: {
  readonly oldZoom: number;
  readonly newZoom: number;
  readonly clientX: number;
  readonly clientY: number;
  readonly viewportLeft: number;
  readonly viewportTop: number;
  readonly pageRectLeft: number;
  readonly pageRectTop: number;
  readonly nextPageContentLeft: number;
  readonly nextPageContentTop: number;
}): { readonly scrollLeft: number; readonly scrollTop: number } {
  const safeOldZoom = Math.max(1e-4, params.oldZoom);
  const worldX = (params.clientX - params.pageRectLeft) / safeOldZoom;
  const worldY = (params.clientY - params.pageRectTop) / safeOldZoom;

  const cursorInViewportX = params.clientX - params.viewportLeft;
  const cursorInViewportY = params.clientY - params.viewportTop;

  const scrollLeft = Math.max(
    0,
    params.nextPageContentLeft + worldX * params.newZoom - cursorInViewportX,
  );
  const scrollTop = Math.max(
    0,
    params.nextPageContentTop + worldY * params.newZoom - cursorInViewportY,
  );

  return { scrollLeft, scrollTop };
}

/**
 * Tính đồng thời tịnh tiến (pan) và thu phóng (pinch) từ 2 điểm chạm `touch`
 * có giới hạn clamp an toàn và neo điểm thế giới dưới trung điểm 2 ngón tay.
 */
export function computeTwoFingerPinchPan(
  prevA: ScreenPoint2D,
  prevB: ScreenPoint2D,
  currA: ScreenPoint2D,
  currB: ScreenPoint2D,
  current: ViewportTransform,
  limits: ZoomLimits = {},
): PinchPanResult {
  const minZoom = limits.minZoom ?? DEFAULT_MIN_ZOOM;
  const maxZoom = limits.maxZoom ?? DEFAULT_MAX_ZOOM;

  const prevMid: ScreenPoint2D = {
    x: (prevA.x + prevB.x) / 2,
    y: (prevA.y + prevB.y) / 2,
  };
  const currMid: ScreenPoint2D = {
    x: (currA.x + currB.x) / 2,
    y: (currA.y + currB.y) / 2,
  };

  const deltaMidX = currMid.x - prevMid.x;
  const deltaMidY = currMid.y - prevMid.y;

  const prevDist = Math.hypot(prevB.x - prevA.x, prevB.y - prevA.y);
  const currDist = Math.hypot(currB.x - currA.x, currB.y - currA.y);

  if (prevDist < 1 || currDist < 1) {
    return {
      zoom: clampZoomValue(current.zoom, minZoom, maxZoom),
      panX: current.panX + deltaMidX,
      panY: current.panY + deltaMidY,
      midpoint: currMid,
      deltaMidX,
      deltaMidY,
      scaleRatio: 1,
    };
  }

  const rawRatio = currDist / prevDist;
  const safeRatio = Math.min(2.5, Math.max(0.4, rawRatio));
  const nextZoom = clampZoomValue(current.zoom * safeRatio, minZoom, maxZoom);

  // Neo điểm thế giới dưới trung điểm cũ về đúng trung điểm mới (vừa zoom vừa pan không trôi)
  const worldAtPrevMid = screenToWorldPoint(prevMid, current);
  const nextPanX = currMid.x - worldAtPrevMid.x * nextZoom;
  const nextPanY = currMid.y - worldAtPrevMid.y * nextZoom;

  return {
    zoom: nextZoom,
    panX: nextPanX,
    panY: nextPanY,
    midpoint: currMid,
    deltaMidX,
    deltaMidY,
    scaleRatio: nextZoom / Math.max(1e-4, current.zoom),
  };
}
