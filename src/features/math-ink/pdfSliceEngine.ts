import {
  PAGE_DIMENSIONS,
  type InkPage,
  type InkPdfBackground,
  type InkStroke,
  type PaperOrientation,
  type PdfLayoutMode,
  type PdfSliceItem,
} from './types';

export const MARGIN_RIGHT_WIDTH_MULTIPLIER = 1.45;
export const SLICE_CONTIGUITY_EPSILON = 0.05;

function makeSliceId(): string {
  return `slice-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

/**
 * Tỉ lệ quy đổi từ tọa độ nguồn ảnh gốc (`naturalWidth`/`naturalHeight`) sang tọa độ hiển thị trên trang giấy (`drawWidth`).
 */
export function getPdfSliceDisplayScale(
  pdfBg: Pick<InkPdfBackground, 'naturalWidth' | 'drawWidth'>,
): number {
  return Math.max(1, pdfBg.drawWidth) / Math.max(1, pdfBg.naturalWidth);
}

/**
 * Chuẩn hóa danh sách lát `PdfSlice` về đơn vị pixel nguồn (`0..naturalHeight`).
 * Tự động tương thích ngược nếu vở cũ từng lưu `sy`/`sh` theo đơn vị canvas thay vì `naturalHeight`.
 */
export function normalizePdfBackgroundSlices(pdfBg: InkPdfBackground): InkPdfBackground {
  if (pdfBg.slices.length === 0) return pdfBg;
  const scale = getPdfSliceDisplayScale(pdfBg);
  if (Math.abs(scale - 1) <= 0.01) return pdfBg;

  const totalSh = pdfBg.slices.reduce((acc, sl) => acc + sl.sh, 0);
  const expectedSrcH = Math.max(1, pdfBg.naturalHeight);
  const expectedLegacyCanvasH = expectedSrcH * scale;

  if (Math.abs(totalSh - expectedLegacyCanvasH) < Math.abs(totalSh - expectedSrcH) * 0.5) {
    const invScale = 1 / scale;
    return {
      ...pdfBg,
      slices: pdfBg.slices.map((sl) => ({
        ...sl,
        sy: sl.sy * invScale,
        sh: sl.sh * invScale,
      })),
    };
  }
  return pdfBg;
}

/**
 * Chuyển đổi lớp nền phiếu bài tập cũ (`worksheetBackground`) sang cấu trúc `InkPdfBackground` có `slices`
 * để công cụ Chèn / Thu khoảng trống (`PdfSlice`) tách đôi ảnh đề mượt mà giống trang PDF.
 */
export function convertWorksheetToPdfBackground(
  page: InkPage,
  naturalWidth: number,
  naturalHeight: number,
  pageWidth: number,
  pageHeight: number,
): InkPage {
  const bg = page.worksheetBackground;
  if (!bg || page.pdfBackground) return page;

  const safeNatW = Math.max(1, naturalWidth);
  const safeNatH = Math.max(1, naturalHeight);
  const margin = 20;
  const maxW = Math.max(80, pageWidth - margin * 2);
  const maxH =
    bg.fitMode === 'top-half'
      ? Math.max(80, pageHeight * 0.48 - margin)
      : Math.max(80, pageHeight - margin * 2);
  const fitScale = Math.min(maxW / safeNatW, maxH / safeNatH);
  const drawWidth = Math.max(40, Math.round(safeNatW * fitScale));
  const drawX = Math.round((pageWidth - drawWidth) / 2);

  return {
    ...page,
    worksheetBackground: null,
    pdfBackground: {
      assetId: bg.id,
      naturalWidth: safeNatW,
      naturalHeight: safeNatH,
      drawWidth,
      drawX,
      layoutMode: 'fit',
      slices: [
        {
          id: makeSliceId(),
          sy: 0,
          sh: safeNatH,
          yCanvas: margin,
        },
      ],
    },
  };
}

/**
 * Tính bề rộng trang hiệu dụng (mặc định theo hướng giấy, hoặc mở rộng +45% cho chế độ Lề nháp phải).
 */
export function getEffectivePageWidth(
  page: Pick<InkPage, 'pageWidth' | 'pdfBackground'>,
  orientation: PaperOrientation = 'portrait',
): number {
  if (
    typeof page.pageWidth === 'number' &&
    Number.isFinite(page.pageWidth) &&
    page.pageWidth > 100
  ) {
    return Math.round(page.pageWidth);
  }
  const baseW = PAGE_DIMENSIONS[orientation].width;
  if (page.pdfBackground?.layoutMode === 'margin-right') {
    return Math.round(baseW * MARGIN_RIGHT_WIDTH_MULTIPLIER);
  }
  return baseW;
}

/**
 * Tính chiều cao trang hiệu dụng (tự động co giãn theo lát PdfSlice + khoảng trống đã chèn).
 */
export function getEffectivePageHeight(
  page: Pick<InkPage, 'pageHeight' | 'pdfBackground'>,
  orientation: PaperOrientation = 'portrait',
): number {
  const baseH = PAGE_DIMENSIONS[orientation].height;
  let maxBottom =
    typeof page.pageHeight === 'number' && Number.isFinite(page.pageHeight) && page.pageHeight > 100
      ? page.pageHeight
      : baseH;
  if (page.pdfBackground && page.pdfBackground.slices.length > 0) {
    const normalized = normalizePdfBackgroundSlices(page.pdfBackground);
    const scale = getPdfSliceDisplayScale(normalized);
    for (let i = 0; i < normalized.slices.length; i += 1) {
      const sl = normalized.slices[i]!;
      maxBottom = Math.max(maxBottom, sl.yCanvas + sl.sh * scale);
    }
  }
  return Math.round(maxBottom);
}

/**
 * Tạo cấu trúc nền `InkPdfBackground` khởi đầu (1 lát nguyên vẹn) cho trang vừa nhập từ PDF.
 * - `sy`, `sh` luôn tính theo tọa độ nguồn ảnh gốc (`0..naturalHeight`).
 * - `yCanvas` và `displayHeight = sh * (drawWidth / naturalWidth)` tính theo tọa độ hiển thị trên trang giấy.
 */
export function createInitialPdfBackground(params: {
  readonly assetId: string;
  readonly naturalWidth: number;
  readonly naturalHeight: number;
  readonly basePageWidth: number;
  readonly layoutMode: PdfLayoutMode;
}): {
  readonly pdfBackground: InkPdfBackground;
  readonly pageWidth: number;
  readonly pageHeight: number;
} {
  const safeNatW = Math.max(1, params.naturalWidth);
  const safeNatH = Math.max(1, params.naturalHeight);
  const drawWidth = params.basePageWidth;
  const drawHeight = Math.round((safeNatH / safeNatW) * drawWidth);
  const pageWidth =
    params.layoutMode === 'margin-right'
      ? Math.round(params.basePageWidth * MARGIN_RIGHT_WIDTH_MULTIPLIER)
      : params.basePageWidth;

  return {
    pdfBackground: {
      assetId: params.assetId,
      naturalWidth: safeNatW,
      naturalHeight: safeNatH,
      drawWidth,
      drawX: 0,
      layoutMode: params.layoutMode,
      slices: [
        {
          id: makeSliceId(),
          sy: 0,
          sh: safeNatH,
          yCanvas: 0,
        },
      ],
    },
    pageWidth,
    pageHeight: drawHeight,
  };
}

/**
 * Hợp nhất hai lát PDF liền kề khi khe trống giữa chúng trên canvas bằng 0 và tọa độ nguồn nối tiếp khớp nhau.
 */
export function mergeContiguousSlices(
  slices: readonly PdfSliceItem[],
  displayScale = 1,
): PdfSliceItem[] {
  if (slices.length <= 1) return [...slices];
  const safeScale = Math.max(1e-4, displayScale);
  const srcEps = SLICE_CONTIGUITY_EPSILON / safeScale;
  const merged: PdfSliceItem[] = [slices[0]!];

  for (let i = 1; i < slices.length; i += 1) {
    const prev = merged[merged.length - 1]!;
    const cur = slices[i]!;
    const canvasTouching =
      Math.abs(prev.yCanvas + prev.sh * safeScale - cur.yCanvas) <= SLICE_CONTIGUITY_EPSILON;
    const sourceContiguous = Math.abs(prev.sy + prev.sh - cur.sy) <= Math.max(0.5, srcEps);

    if (canvasTouching && sourceContiguous) {
      merged[merged.length - 1] = {
        id: prev.id,
        sy: prev.sy,
        sh: prev.sh + cur.sh,
        yCanvas: prev.yCanvas,
      };
    } else {
      merged.push(cur);
    }
  }

  return merged;
}

function getStrokeCenterY(stroke: InkStroke): number | null {
  if (stroke.points.length === 0) return null;
  let minY = stroke.points[0]!.y;
  let maxY = stroke.points[0]!.y;
  for (let i = 1; i < stroke.points.length; i += 1) {
    const y = stroke.points[i]!.y;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  return (minY + maxY) / 2;
}

/**
 * Thuật toán cắt lát `PdfSlice` bất biến (immutable):
 * - Phân biệt chặt tọa độ nguồn (`sy`, `sh` theo `naturalHeight`) và tọa độ canvas (`yCanvas`, `dispH = sh * scale`).
 * - **Mở rộng (`deltaY > 0`):** Nếu `yCut` cắt ngang một lát hiện có, tính `cutOffsetSrc = (yCut - sl.yCanvas) / scale`
 *   để tách thành 2 lát bảo toàn tổng `sh === naturalHeight`, tạo khe giấy trắng `deltaY` ở giữa và dãn `pageHeight += deltaY`.
 * - **Thu gọn (`deltaY < 0`):** Chỉ thu hẹp khe trống xuống tối thiểu `0` (cấm để 2 lát đè lên nhau);
 *   tự hợp nhất (merge) 2 lát liền kề khi khe trống về `0`.
 * - **Dịch chuyển đồng bộ đối tượng dưới đường cắt:** Chỉ tịnh tiến đối tượng có tâm Y (`(minY+maxY)/2`)
 *   nằm hẳn phía dưới `yCut` theo đúng `effectiveDelta`.
 */
export function applySpaceCut(
  page: InkPage,
  yCut: number,
  deltaY: number,
  minPageHeight = PAGE_DIMENSIONS.portrait.height,
): InkPage {
  if (!Number.isFinite(yCut) || !Number.isFinite(deltaY) || Math.abs(deltaY) < 0.01) {
    return page;
  }

  const currentHeight = getEffectivePageHeight(page);
  let effectiveDelta = deltaY;
  let nextPdfBg: InkPdfBackground | null | undefined = page.pdfBackground;
  let pdfScale = 1;

  if (page.pdfBackground && page.pdfBackground.slices.length > 0) {
    const normalizedBg = normalizePdfBackgroundSlices(page.pdfBackground);
    pdfScale = getPdfSliceDisplayScale(normalizedBg);
    const sorted = [...normalizedBg.slices].sort((a, b) => a.yCanvas - b.yCanvas);

    if (deltaY > 0) {
      const nextSlices: PdfSliceItem[] = [];
      for (let i = 0; i < sorted.length; i += 1) {
        const sl = sorted[i]!;
        const dispH = sl.sh * pdfScale;
        const slBottom = sl.yCanvas + dispH;

        if (slBottom <= yCut + SLICE_CONTIGUITY_EPSILON) {
          // Hoàn toàn phía trên đường cắt
          nextSlices.push(sl);
        } else if (sl.yCanvas >= yCut - SLICE_CONTIGUITY_EPSILON) {
          // Hoàn toàn phía dưới đường cắt
          nextSlices.push({
            ...sl,
            yCanvas: sl.yCanvas + deltaY,
          });
        } else {
          // Đường cắt đi xuyên qua lát này -> quy đổi sang tọa độ nguồn ảnh gốc để tách thành đúng 2 lát
          const topDispH = yCut - sl.yCanvas;
          const cutOffsetSrc = topDispH / pdfScale;
          const bottomSrcH = sl.sh - cutOffsetSrc;
          nextSlices.push(
            {
              id: sl.id,
              sy: sl.sy,
              sh: cutOffsetSrc,
              yCanvas: sl.yCanvas,
            },
            {
              id: makeSliceId(),
              sy: sl.sy + cutOffsetSrc,
              sh: bottomSrcH,
              yCanvas: yCut + deltaY,
            },
          );
        }
      }
      nextPdfBg = {
        ...normalizedBg,
        slices: nextSlices,
      };
    } else {
      // Thu gọn (deltaY < 0): tìm khe trống ngay tại hoặc phía trên lát kế tiếp để thu hẹp an toàn >= 0
      const nextSliceIdx = sorted.findIndex((sl) => sl.yCanvas >= yCut - SLICE_CONTIGUITY_EPSILON);
      if (nextSliceIdx === -1) {
        // yCut nằm dưới lát cuối cùng: chỉ cho phép thu phần lề trống cuối trang
        const last = sorted[sorted.length - 1]!;
        const lastBottom = last.yCanvas + last.sh * pdfScale;
        const trailingSpace = Math.max(0, currentHeight - Math.max(minPageHeight, lastBottom));
        effectiveDelta = -Math.min(Math.abs(deltaY), trailingSpace);
        nextPdfBg = normalizedBg;
      } else {
        const targetSlice = sorted[nextSliceIdx]!;
        const prevBottom =
          nextSliceIdx > 0
            ? sorted[nextSliceIdx - 1]!.yCanvas + sorted[nextSliceIdx - 1]!.sh * pdfScale
            : 0;
        const availableGap = Math.max(0, targetSlice.yCanvas - prevBottom);
        if (availableGap <= SLICE_CONTIGUITY_EPSILON) {
          // Không còn khe trống để thu gọn (ngăn chồng lát PDF)
          return page;
        }
        effectiveDelta = -Math.min(Math.abs(deltaY), availableGap);
        const shifted = sorted.map((sl, idx) =>
          idx >= nextSliceIdx ? { ...sl, yCanvas: sl.yCanvas + effectiveDelta } : sl,
        );
        nextPdfBg = {
          ...normalizedBg,
          slices: mergeContiguousSlices(shifted, pdfScale),
        };
      }
    }
  } else if (deltaY < 0) {
    // Trang giấy thường không có PDF: tránh thu ngắn quá kích thước tối thiểu hoặc kéo âm
    const maxShrink = Math.max(0, currentHeight - minPageHeight);
    effectiveDelta = -Math.min(Math.abs(deltaY), maxShrink);
  }

  if (Math.abs(effectiveDelta) < 0.01) {
    return page;
  }

  // Dịch chuyển đồng bộ toàn bộ đối tượng có tâm Y nằm hẳn phía dưới yCut
  const nextStrokes = page.strokes.map((st) => {
    const cy = getStrokeCenterY(st);
    if (cy === null || cy <= yCut) return st;
    return {
      ...st,
      points: st.points.map((p) => ({ ...p, y: p.y + effectiveDelta })),
    };
  });

  const nextShapes = page.shapes.map((sh) => {
    const cy = (sh.y1 + sh.y2) / 2;
    if (cy <= yCut) return sh;
    return { ...sh, y1: sh.y1 + effectiveDelta, y2: sh.y2 + effectiveDelta };
  });

  const nextSolids = page.solids3d.map((s) =>
    s.y + s.height / 2 > yCut ? { ...s, y: s.y + effectiveDelta } : s,
  );

  const nextGraphs = page.graphs.map((g) =>
    g.y + g.height / 2 > yCut ? { ...g, y: g.y + effectiveDelta } : g,
  );

  const nextTables = (page.variationTables ?? []).map((t) =>
    t.y + t.height / 2 > yCut ? { ...t, y: t.y + effectiveDelta } : t,
  );

  const nextIntegralVisuals = (page.integralVisuals ?? []).map((v) =>
    v.y + v.height / 2 > yCut ? { ...v, y: v.y + effectiveDelta } : v,
  );

  const nextTexts = page.texts.map((t) => (t.y > yCut ? { ...t, y: t.y + effectiveDelta } : t));

  const nextImages = page.images.map((im) =>
    im.y + im.height / 2 > yCut ? { ...im, y: im.y + effectiveDelta } : im,
  );

  const nextGeoObjects = (page.geoObjects ?? []).map((obj) =>
    obj.kind === 'geo-point' && obj.pointMode === 'free' && obj.y > yCut
      ? { ...obj, y: Number((obj.y + effectiveDelta).toFixed(2)) }
      : obj,
  );

  const sliceMaxBottom = (nextPdfBg?.slices ?? []).reduce(
    (acc, sl) => Math.max(acc, sl.yCanvas + sl.sh * pdfScale),
    0,
  );
  const nextPageHeight = Math.round(
    Math.max(minPageHeight, currentHeight + effectiveDelta, sliceMaxBottom),
  );

  return {
    ...page,
    pdfBackground: nextPdfBg,
    strokes: nextStrokes,
    shapes: nextShapes,
    solids3d: nextSolids,
    graphs: nextGraphs,
    variationTables: nextTables,
    integralVisuals: nextIntegralVisuals,
    texts: nextTexts,
    images: nextImages,
    geoObjects: nextGeoObjects,
    pageHeight: nextPageHeight,
  };
}

/**
 * Tính các điểm ngắt trang an toàn khi xuất PDF một trang dài đã chèn nhiều khoảng trống:
 * ưu tiên cắt tại giữa khe trống giữa hai lát PDF để không cắt đôi dòng chữ đề bài.
 */
export function computeSafePaginationBands(
  page: Pick<InkPage, 'pageHeight' | 'pdfBackground'>,
  standardPageHeight: number,
): readonly { readonly yStart: number; readonly height: number }[] {
  const totalH = getEffectivePageHeight(page);
  if (totalH <= standardPageHeight + 4) {
    return [{ yStart: 0, height: totalH }];
  }

  const normalizedBg = page.pdfBackground ? normalizePdfBackgroundSlices(page.pdfBackground) : null;
  const scale = normalizedBg ? getPdfSliceDisplayScale(normalizedBg) : 1;
  const slices = [...(normalizedBg?.slices ?? [])].sort((a, b) => a.yCanvas - b.yCanvas);
  const gapCenters: number[] = [];
  for (let i = 0; i < slices.length - 1; i += 1) {
    const aBottom = slices[i]!.yCanvas + slices[i]!.sh * scale;
    const bTop = slices[i + 1]!.yCanvas;
    if (bTop - aBottom >= 12) {
      gapCenters.push((aBottom + bTop) / 2);
    }
  }

  const bands: { readonly yStart: number; readonly height: number }[] = [];
  let cursor = 0;
  while (cursor < totalH - 1) {
    const maxEnd = Math.min(totalH, cursor + standardPageHeight);
    if (maxEnd >= totalH - 2) {
      bands.push({ yStart: cursor, height: totalH - cursor });
      break;
    }

    // Ưu tiên chọn khe trống nằm trong nửa dưới của băng trang hiện tại
    const preferredMin = cursor + standardPageHeight * 0.4;
    let bestCut = maxEnd;
    for (let i = gapCenters.length - 1; i >= 0; i -= 1) {
      const g = gapCenters[i]!;
      if (g >= preferredMin && g <= maxEnd) {
        bestCut = Math.round(g);
        break;
      }
    }

    bands.push({ yStart: cursor, height: Math.max(1, bestCut - cursor) });
    cursor = bestCut;
  }

  return bands;
}
